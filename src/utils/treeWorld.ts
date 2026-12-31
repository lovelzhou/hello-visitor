import type {
  BranchSegment,
  BreakpointTier,
  LeafNode,
  OrbDisplayMetrics,
  ProjectedOrb,
  RenderedClusterNode,
  RenderedTreeNode,
  TreeAnchor,
  TreeCamera,
  TreeTimeBand,
  TreeWorld,
  Trip,
  ViewportMetrics,
} from '../types/trip';
import { compareTripsChronologicallyAsc, formatDateRange } from './tripStats';

export const CAMERA_MIN_SCALE = 0.25;
export const CAMERA_MAX_SCALE = 2.4;
export const DRAG_CLICK_THRESHOLD_PX = 7;

function createSeededRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 0xffffffff;
  };
}

export function hashString(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/**
 * Returns the real rendered DOM dimensions & filament eyelet offset for a single memory orb.
 * Used identically by MemoryOrb.tsx, LivingTreeStage.tsx, clustering, and collision tests.
 */
export function getOrbDisplayMetrics(
  tier: BreakpointTier,
  tripCount: number,
  cameraScale: number
): OrbDisplayMetrics {
  if (tripCount > 12 && cameraScale < 0.88) {
    return {
      mode: 'dense-seed',
      width: 54,
      height: 54,
      attachOffsetX: 27,
      attachOffsetY: 6,
    };
  }

  if (tier === 'mobile') {
    return {
      mode: 'mobile-medallion',
      width: 116,
      height: 92,
      attachOffsetX: 58,
      attachOffsetY: 6,
    };
  }

  if (tier === 'laptop') {
    return {
      mode: 'desktop-capsule',
      width: 184,
      height: 66,
      attachOffsetX: 92,
      attachOffsetY: 6,
    };
  }

  return {
    mode: 'desktop-capsule',
    width: 196,
    height: 68,
    attachOffsetX: 98,
    attachOffsetY: 6,
  };
}

/**
 * Returns the real rendered DOM dimensions for an expandable cluster node.
 */
export function getClusterDisplayMetrics(tier: BreakpointTier): {
  width: number;
  height: number;
  attachOffsetX: number;
  attachOffsetY: number;
} {
  if (tier === 'mobile') {
    return {
      width: 134,
      height: 56,
      attachOffsetX: 67,
      attachOffsetY: 6,
    };
  }
  return {
    width: 158,
    height: 64,
    attachOffsetX: 79,
    attachOffsetY: 6,
  };
}

interface RawTimeBand {
  id: string;
  label: string;
  startYear: number;
  endYear: number;
  trips: Trip[];
}

/**
 * Groups chronologically sorted trips into adaptive yearly/multi-year time bands (max 5 bands).
 * Oldest band comes first (placed nearest to trunk root); newest band last (placed nearest to crown).
 */
function buildChronologicalBands(sortedTrips: Trip[]): RawTimeBand[] {
  if (sortedTrips.length === 0) {
    return [];
  }

  const byYear = new Map<number, Trip[]>();
  for (const trip of sortedTrips) {
    const list = byYear.get(trip.year);
    if (list) {
      list.push(trip);
    } else {
      byYear.set(trip.year, [trip]);
    }
  }

  const years = Array.from(byYear.keys()).sort((a, b) => a - b);
  const maxBands = 5;

  if (years.length <= maxBands) {
    return years.map((year) => ({
      id: `band-${year}`,
      label: `${year}`,
      startYear: year,
      endYear: year,
      trips: byYear.get(year) ?? [],
    }));
  }

  // Merge contiguous years evenly into at most 5 truthful range bands
  const bands: RawTimeBand[] = [];
  const step = Math.ceil(years.length / maxBands);
  for (let i = 0; i < years.length; i += step) {
    const slice = years.slice(i, i + step);
    const startYear = slice[0];
    const endYear = slice[slice.length - 1];
    const combined: Trip[] = [];
    for (const y of slice) {
      combined.push(...(byYear.get(y) ?? []));
    }
    bands.push({
      id: `band-${startYear}-${endYear}`,
      label: startYear === endYear ? `${startYear}` : `${startYear}–${endYear}`,
      startYear,
      endYear,
      trips: combined,
    });
  }
  return bands;
}

/**
 * Generates a deterministic, input-order-invariant, F09-chronological living tree in World Coordinates.
 * - Trunk base at (0, 0), crown grows upward into negative Y.
 * - Oldest journeys sit closest to the roots (larger Y); newest journeys sit highest near the crown (smaller Y).
 * - Within each horizontal row of a time band, journeys progress strictly left-to-right by (date asc, id asc).
 * - Every anchor connects to an actual drawn branch whose exact endpoint (x2, y2) IS (branchTipWorldX, branchTipWorldY).
 */
export function generateTreeWorld(trips: Trip[]): TreeWorld {
  // Canonical F09 sort -> guarantees 100% input-order invariance
  const sortedTrips = [...trips].sort(compareTripsChronologicallyAsc);
  const count = sortedTrips.length;
  const rand = createSeededRandom(20261231 + count * 17);
  const branches: BranchSegment[] = [];
  const leaves: LeafNode[] = [];

  const trunkBaseX = 0;
  const trunkBaseY = 0;

  const rawBands = buildChronologicalBands(sortedTrips);

  // Determine clean rows per band so nodes never stack vertically on top of each other
  const maxColsPerRow =
    count <= 4 ? 2 : count <= 8 ? 4 : count <= 20 ? 5 : 7;

  interface PlannedRow {
    bandIndex: number;
    rowIndexInBand: number;
    trips: Trip[];
  }

  const plannedRows: PlannedRow[] = [];
  for (let bIdx = 0; bIdx < rawBands.length; bIdx += 1) {
    const bandTrips = rawBands[bIdx].trips;
    const rowCount = Math.max(1, Math.ceil(bandTrips.length / maxColsPerRow));
    const perRow = Math.ceil(bandTrips.length / rowCount);
    for (let r = 0; r < rowCount; r += 1) {
      const slice = bandTrips.slice(r * perRow, (r + 1) * perRow);
      if (slice.length > 0) {
        plannedRows.push({ bandIndex: bIdx, rowIndexInBand: r, trips: slice });
      }
    }
  }

  const totalRows = plannedRows.length;
  const maxRowItems = plannedRows.reduce(
    (acc, r) => Math.max(acc, r.trips.length),
    0
  );

  // World scale adapts smoothly from tender sapling (0) -> classic 4-orb -> grand ancient tree (50)
  const expansionFactor =
    count === 0
      ? 0.54
      : count <= 4
        ? 1
        : Math.min(2.6, 1 + Math.sqrt(count - 4) * 0.25);

  const bottomRowY = count <= 4 ? -252 : -235;
  const rowStepY =
    count <= 4 ? 268 : count <= 8 ? 198 : count <= 20 ? 156 : 138;
  const bandGapBonusY = count <= 4 ? 0 : 28;

  // Compute exact world Y for each planned row (strictly decreasing = higher up for newer rows!)
  const rowWorldY: number[] = [];
  let cursorY = bottomRowY;
  for (let i = 0; i < totalRows; i += 1) {
    if (i > 0) {
      const crossedBand =
        plannedRows[i].bandIndex !== plannedRows[i - 1].bandIndex;
      cursorY -= rowStepY + (crossedBand ? bandGapBonusY : 0);
    }
    rowWorldY.push(cursorY);
  }

  const topAnchorY = totalRows > 0 ? rowWorldY[totalRows - 1] : -240;
  const trunkHeight = Math.round(
    count === 0
      ? 235
      : Math.max(300, Math.min(540, Math.abs(topAnchorY) * 0.58))
  );
  const trunkBaseThickness =
    count === 0 ? 14 : Math.min(42, 29 + Math.sqrt(count) * 1.5);

  // Curved organic trunk built from 3 smoothly tapered connected segments
  const t1x = -12 * Math.min(1.4, expansionFactor * 0.72);
  const t1y = -trunkHeight * 0.38;
  const t2x = 8 * Math.min(1.4, expansionFactor * 0.62);
  const t2y = -trunkHeight * 0.72;
  const crownX = -6 * Math.min(1.4, expansionFactor * 0.5);
  const crownY = -trunkHeight;

  branches.push(
    {
      x1: trunkBaseX,
      y1: trunkBaseY,
      cx: -18 * Math.min(1.3, expansionFactor),
      cy: -trunkHeight * 0.18,
      x2: t1x,
      y2: t1y,
      thickness: trunkBaseThickness,
      depth: 0,
    },
    {
      x1: t1x,
      y1: t1y,
      cx: -4,
      cy: -trunkHeight * 0.56,
      x2: t2x,
      y2: t2y,
      thickness: trunkBaseThickness * 0.74,
      depth: 0,
    },
    {
      x1: t2x,
      y1: t2y,
      cx: 10,
      cy: -trunkHeight * 0.87,
      x2: crownX,
      y2: crownY,
      thickness: trunkBaseThickness * 0.54,
      depth: 1,
    }
  );

  // Flared organic surface roots into the meadow hillock
  const rootSpan = 68 * Math.min(1.45, expansionFactor);
  branches.push(
    {
      x1: -4,
      y1: -22,
      cx: -rootSpan * 0.4,
      cy: -4,
      x2: -rootSpan,
      y2: 12,
      thickness: trunkBaseThickness * 0.48,
      depth: 1,
    },
    {
      x1: 4,
      y1: -18,
      cx: rootSpan * 0.42,
      cy: -2,
      x2: rootSpan * 1.05,
      y2: 12,
      thickness: trunkBaseThickness * 0.44,
      depth: 1,
    }
  );

  const growBranch = (
    x: number,
    y: number,
    angle: number,
    length: number,
    thickness: number,
    depth: number,
    maxDepth: number
  ) => {
    const bend = (rand() - 0.5) * 0.3;
    const x2 = x + Math.cos(angle) * length;
    const y2 = y + Math.sin(angle) * length;
    const midAngle = angle + bend;
    const cx = x + Math.cos(midAngle) * length * 0.54;
    const cy = y + Math.sin(midAngle) * length * 0.54;

    branches.push({ x1: x, y1: y, cx, cy, x2, y2, thickness, depth });

    if (depth >= 2) {
      const leafBatch = depth === maxDepth ? 3 : 2;
      for (let i = 0; i < leafBatch; i += 1) {
        const t = 0.25 + rand() * 0.85;
        const bx = (1 - t) * (1 - t) * x + 2 * (1 - t) * t * cx + t * t * x2;
        const by = (1 - t) * (1 - t) * y + 2 * (1 - t) * t * cy + t * t * y2;
        const spread = (14 + rand() * 34) * Math.min(1.4, expansionFactor);
        const a = rand() * Math.PI * 2;
        leaves.push({
          x: bx + Math.cos(a) * spread,
          y: by + Math.sin(a) * spread * 0.76,
          radiusX: (11 + rand() * 14) * Math.min(1.25, 0.85 + expansionFactor * 0.15),
          radiusY: (7 + rand() * 9) * Math.min(1.25, 0.85 + expansionFactor * 0.15),
          angle: rand() * Math.PI,
          phase: rand() * Math.PI * 2,
          speed: 0.55 + rand() * 0.75,
          toneIndex: Math.floor(rand() * 4),
          swayAmp: 2.2 + rand() * 3.8,
        });
      }
    }

    if (depth >= maxDepth) {
      return;
    }

    const childCount = depth === 1 ? 3 : 2;
    for (let c = 0; c < childCount; c += 1) {
      const spreadFactor = childCount === 3 ? c - 1 : c === 0 ? -0.64 : 0.64;
      const nextAngle =
        angle + spreadFactor * (0.4 + rand() * 0.2) + (rand() - 0.5) * 0.12;
      const nextLength = length * (0.68 + rand() * 0.14);
      const nextThickness = Math.max(1.8, thickness * 0.64);
      growBranch(x2, y2, nextAngle, nextLength, nextThickness, depth + 1, maxDepth);
    }
  };

  const canopyRadius =
    count === 0
      ? 180
      : count <= 4
        ? 320
        : Math.round(
            Math.max(
              330,
              Math.abs(topAnchorY) * 0.64,
              maxRowItems * 96
            )
          );

  if (count === 0) {
    growBranch(crownX, crownY, -Math.PI * 0.72, 95, 7, 1, 3);
    growBranch(crownX, crownY, -Math.PI * 0.3, 102, 7, 1, 3);
  } else {
    const baseLimbLen = Math.min(275, Math.max(135, canopyRadius * 0.44));
    growBranch(t2x, t2y, -Math.PI * 0.8, baseLimbLen * 1.04, trunkBaseThickness * 0.44, 1, 4);
    growBranch(crownX, crownY, -Math.PI * 0.63, baseLimbLen * 0.96, trunkBaseThickness * 0.4, 1, 4);
    growBranch(crownX, crownY, -Math.PI * 0.37, baseLimbLen * 0.98, trunkBaseThickness * 0.4, 1, 4);
    growBranch(t2x, t2y + 8, -Math.PI * 0.21, baseLimbLen * 1.06, trunkBaseThickness * 0.44, 1, 4);
  }

  // Place anchors strictly following F09:
  // - Vertical: oldest band nearest trunk root, newest band highest near crown
  // - Horizontal within row: strictly left-to-right ascending by (date asc, id asc)
  const anchors: TreeAnchor[] = [];
  const bandYTracker = new Map<number, { top: number; bottom: number }>();

  const colSpacingX =
    count <= 4 ? 430 : count <= 8 ? 228 : count <= 20 ? 196 : 168;

  let globalIndex = 0;
  for (let rIdx = 0; rIdx < plannedRows.length; rIdx += 1) {
    const row = plannedRows[rIdx];
    const baseY = rowWorldY[rIdx];
    const n = row.trips.length;
    const band = rawBands[row.bandIndex];

    // Gentle tree-crown width envelope: middle bands slightly wider than very bottom/top
    const rowProgress =
      totalRows <= 1 ? 0.5 : rIdx / (totalRows - 1);
    const crownEnvelope =
      count <= 4 ? 1 : 0.9 + Math.sin(rowProgress * Math.PI) * 0.18;

    const effectiveSpacing = colSpacingX * crownEnvelope;

    for (let c = 0; c < n; c += 1) {
      const trip = row.trips[c];
      const h = hashString(trip.id);

      let wx: number;
      if (n === 1) {
        // Keep single-trip rows slightly off the main trunk centerline so filament stays crisp
        wx = rIdx % 2 === 0 ? -135 : 135;
      } else {
        wx = (c - (n - 1) / 2) * effectiveSpacing;
      }

      // Subtle organic micro-stagger (<= 10 world units) that NEVER crosses row/band order
      const archLift =
        n > 2
          ? -Math.sin((c / (n - 1)) * Math.PI) * 14
          : 0;
      const organicY = ((h % 13) - 6) * 1.1;
      const wy = Math.round((baseY + archLift + organicY) * 10) / 10;

      const stringLen = count <= 4 ? 46 : count <= 10 ? 40 : 34;

      // Connect each anchor to an actual drawn branch whose exact endpoint IS (wx, wy)
      const originX = wx < 0 ? crownX - 6 : t2x + 6;
      const originY =
        wy < -trunkHeight * 0.95
          ? crownY
          : wy < -trunkHeight * 0.58
            ? t2y
            : t1y;
      const midX = (originX + wx) * 0.5;
      const midY = Math.min(originY, wy) - 28;

      branches.push({
        x1: originX,
        y1: originY,
        cx: midX,
        cy: midY,
        x2: wx,
        y2: wy,
        thickness: count > 15 ? 2.6 : 4.2,
        depth: 2,
      });

      if (leaves.length < 340) {
        const localLeaves = count > 20 ? 1 : 3;
        for (let k = 0; k < localLeaves; k += 1) {
          const angle = -Math.PI + (k + 0.5) * (Math.PI / localLeaves);
          leaves.push({
            x: wx + Math.cos(angle) * 24,
            y: wy + Math.sin(angle) * 14 - 8,
            radiusX: 14,
            radiusY: 9,
            angle: angle * 0.4,
            phase: ((h % 628) / 100) + k,
            speed: 0.72,
            toneIndex: (globalIndex + k) % 4,
            swayAmp: 2.2,
          });
        }
      }

      anchors.push({
        tripId: trip.id,
        bandId: band.id,
        date: trip.date,
        year: trip.year,
        rowIndex: rIdx,
        orderInRow: c,
        index: globalIndex,
        branchTipWorldX: wx,
        branchTipWorldY: wy,
        stringLengthWorld: stringLen,
        swayPhase: (h % 628) / 100,
        swayAmpWorld: count > 10 ? 2.2 : 3.2,
      });

      const tracker = bandYTracker.get(row.bandIndex);
      if (tracker) {
        tracker.top = Math.min(tracker.top, wy);
        tracker.bottom = Math.max(tracker.bottom, wy);
      } else {
        bandYTracker.set(row.bandIndex, { top: wy, bottom: wy });
      }

      globalIndex += 1;
    }
  }

  // Finalize Time Bands metadata for subtle world-space year labels
  const timeBands: TreeTimeBand[] = rawBands.map((band, bIdx) => {
    const span = bandYTracker.get(bIdx) ?? { top: -300, bottom: -300 };
    return {
      id: band.id,
      label: band.label,
      startYear: band.startYear,
      endYear: band.endYear,
      minDate: band.trips[0]?.date ?? `${band.startYear}-01-01`,
      maxDate: band.trips[band.trips.length - 1]?.date ?? `${band.endYear}-12-31`,
      worldYTop: span.top,
      worldYBottom: span.bottom,
      worldYCenter: (span.top + span.bottom) * 0.5,
      tripIds: band.trips.map((t) => t.id),
    };
  });

  // Compute exact world bounding box enclosing all branches, leaves, and hanging orbs
  let minX = -220;
  let maxX = 220;
  let minY = -460;
  let maxY = 40;

  for (const b of branches) {
    minX = Math.min(minX, b.x1, b.cx, b.x2);
    maxX = Math.max(maxX, b.x1, b.cx, b.x2);
    minY = Math.min(minY, b.y1, b.cy, b.y2);
    maxY = Math.max(maxY, b.y1, b.cy, b.y2);
  }
  for (const l of leaves) {
    minX = Math.min(minX, l.x - l.radiusX);
    maxX = Math.max(maxX, l.x + l.radiusX);
    minY = Math.min(minY, l.y - l.radiusY);
    maxY = Math.max(maxY, l.y + l.radiusY);
  }
  for (const a of anchors) {
    minX = Math.min(minX, a.branchTipWorldX - 110);
    maxX = Math.max(maxX, a.branchTipWorldX + 110);
    minY = Math.min(minY, a.branchTipWorldY - 40);
    maxY = Math.max(maxY, a.branchTipWorldY + a.stringLengthWorld + 110);
  }

  const pad = 48;
  minX -= pad;
  maxX += pad;
  minY -= pad;
  maxY += 28;

  return {
    trunkBaseX,
    trunkBaseY,
    canopyRadius,
    bounds: {
      minX,
      maxX,
      minY,
      maxY,
      width: maxX - minX,
      height: maxY - minY,
    },
    timeBands,
    branches,
    leaves,
    anchors,
  };
}

/**
 * Single source of truth for projecting World Coordinates to CSS Screen Pixels.
 * Used identically by Canvas tree/filaments AND DOM MemoryOrb positioning (0.00px drift).
 */
export function worldToScreen(
  wx: number,
  wy: number,
  camera: TreeCamera,
  viewport: ViewportMetrics,
  parallax: { x: number; y: number }
): { sx: number; sy: number } {
  return {
    sx: viewport.focalX + (wx - camera.x) * camera.scale + parallax.x,
    sy: viewport.focalY + (wy - camera.y) * camera.scale + parallax.y,
  };
}

export function screenToWorld(
  sx: number,
  sy: number,
  camera: TreeCamera,
  viewport: ViewportMetrics,
  parallax: { x: number; y: number }
): { wx: number; wy: number } {
  return {
    wx: camera.x + (sx - viewport.focalX - parallax.x) / camera.scale,
    wy: camera.y + (sy - viewport.focalY - parallax.y) / camera.scale,
  };
}

export function clampCamera(
  camera: TreeCamera,
  world: TreeWorld
): TreeCamera {
  const scale = Math.min(
    CAMERA_MAX_SCALE,
    Math.max(CAMERA_MIN_SCALE, camera.scale)
  );
  const padX = Math.max(200, world.bounds.width * 0.28);
  const padY = Math.max(160, world.bounds.height * 0.28);
  const x = Math.min(
    world.bounds.maxX + padX,
    Math.max(world.bounds.minX - padX, camera.x)
  );
  const y = Math.min(
    world.bounds.maxY + padY,
    Math.max(world.bounds.minY - padY, camera.y)
  );
  return { x, y, scale };
}

/**
 * Zooms smoothly around a screen point (cursor or pinch center) while keeping the exact world point fixed.
 */
export function zoomCameraAtPoint(
  camera: TreeCamera,
  targetScale: number,
  screenX: number,
  screenY: number,
  viewport: ViewportMetrics,
  world: TreeWorld,
  parallax: { x: number; y: number } = { x: 0, y: 0 }
): TreeCamera {
  const clampedScale = Math.min(
    CAMERA_MAX_SCALE,
    Math.max(CAMERA_MIN_SCALE, targetScale)
  );
  const worldBefore = screenToWorld(screenX, screenY, camera, viewport, parallax);
  const nextX =
    worldBefore.wx - (screenX - viewport.focalX - parallax.x) / clampedScale;
  const nextY =
    worldBefore.wy - (screenY - viewport.focalY - parallax.y) / clampedScale;
  return clampCamera({ x: nextX, y: nextY, scale: clampedScale }, world);
}

/**
 * Computes the ideal default "全树视角" camera framing the living tree AND all hanging orbs/clusters
 * cleanly inside the viewport safe zone across 320/390/768/960/1024/1440px with 0 clipping.
 */
export function fitCameraToTree(
  world: TreeWorld,
  viewport: ViewportMetrics
): TreeCamera {
  const availW = Math.max(220, viewport.safeRight - viewport.safeLeft);
  const availH = Math.max(240, viewport.safeBottom - viewport.safeTop);

  const probeScale = Math.min(1.15, Math.max(CAMERA_MIN_SCALE, availW / world.bounds.width));
  const orbMetrics = getOrbDisplayMetrics(
    viewport.tier,
    world.anchors.length,
    probeScale
  );
  const clusterMetrics = getClusterDisplayMetrics(viewport.tier);
  const maxBoxW = Math.max(orbMetrics.width, world.anchors.length > 4 ? clusterMetrics.width : 0);
  const maxBoxH = Math.max(orbMetrics.height, world.anchors.length > 4 ? clusterMetrics.height : 0);

  const reqMinX = world.bounds.minX;
  const reqMaxX = world.bounds.maxX;
  const reqMinY = world.bounds.minY;
  const reqMaxY = Math.max(world.bounds.maxY, 32);

  if (world.anchors.length > 0) {
    let anchorMinX = Infinity;
    let anchorMaxX = -Infinity;
    let anchorMinY = Infinity;
    let anchorMaxY = -Infinity;
    for (const a of world.anchors) {
      anchorMinX = Math.min(anchorMinX, a.branchTipWorldX);
      anchorMaxX = Math.max(anchorMaxX, a.branchTipWorldX);
      anchorMinY = Math.min(anchorMinY, a.branchTipWorldY);
      anchorMaxY = Math.max(anchorMaxY, a.branchTipWorldY + a.stringLengthWorld);
    }

    const parallaxMarginX = viewport.tier === 'mobile' ? 6 : 18;
    const parallaxMarginY = viewport.tier === 'mobile' ? 6 : 14;
    const usableWForAnchors = Math.max(
      100,
      availW - maxBoxW - parallaxMarginX * 2
    );
    const usableHForAnchors = Math.max(
      100,
      availH - maxBoxH - parallaxMarginY * 2
    );

    const anchorSpanX = Math.max(120, anchorMaxX - anchorMinX);
    const anchorSpanY = Math.max(120, anchorMaxY - anchorMinY);

    const scaleByAnchorsX = usableWForAnchors / anchorSpanX;
    const scaleByAnchorsY = usableHForAnchors / anchorSpanY;
    const scaleByTreeW = (availW * 0.96) / Math.max(260, reqMaxX - reqMinX);
    const scaleByTreeH = (availH * 0.95) / Math.max(280, reqMaxY - reqMinY);

    const rawFitScale =
      world.anchors.length <= 4
        ? Math.min(scaleByAnchorsX, scaleByAnchorsY, scaleByTreeH * 1.12, 1.12)
        : Math.min(scaleByAnchorsX, scaleByAnchorsY, scaleByTreeW, scaleByTreeH, 1.12);

    const scale = Math.min(
      CAMERA_MAX_SCALE,
      Math.max(CAMERA_MIN_SCALE, rawFitScale)
    );

    const centerWorldX = (anchorMinX + anchorMaxX) * 0.5;
    const safeCenterY = (viewport.safeTop + viewport.safeBottom) * 0.5;
    const orbShiftDownWorld = (maxBoxH * 0.45) / scale;
    const topVisualY = Math.min(anchorMinY, reqMinY * 0.78);
    const bottomVisualY = Math.max(anchorMaxY + orbShiftDownWorld, 18);
    const centerWorldY = (topVisualY + bottomVisualY) * 0.5;

    const adjustedCamY = centerWorldY + (viewport.focalY - safeCenterY) / scale;

    return clampCamera({ x: centerWorldX, y: adjustedCamY, scale }, world);
  }

  // Empty tree (0 trips)
  const scale = Math.min(
    1.1,
    Math.max(
      CAMERA_MIN_SCALE,
      Math.min(
        (availW * 0.78) / world.bounds.width,
        (availH * 0.82) / world.bounds.height
      )
    )
  );
  const centerWorldX = (reqMinX + reqMaxX) * 0.5;
  const centerWorldY = (reqMinY + reqMaxY) * 0.5;
  const safeCenterY = (viewport.safeTop + viewport.safeBottom) * 0.5;
  return clampCamera(
    {
      x: centerWorldX,
      y: centerWorldY + (viewport.focalY - safeCenterY) / scale,
      scale,
    },
    world
  );
}

/**
 * Projects a single anchor into exact screen coordinates for BOTH Canvas filament and DOM MemoryOrb.
 */
export function projectAnchorToScreen(
  anchor: TreeAnchor,
  timeSec: number,
  camera: TreeCamera,
  viewport: ViewportMetrics,
  parallax: { x: number; y: number },
  reducedMotion: boolean,
  display: OrbDisplayMetrics
): ProjectedOrb {
  const tip = worldToScreen(
    anchor.branchTipWorldX,
    anchor.branchTipWorldY,
    camera,
    viewport,
    parallax
  );

  const pendulumX = reducedMotion
    ? 0
    : Math.sin(timeSec * 1.1 + anchor.swayPhase) *
      anchor.swayAmpWorld *
      Math.min(1.2, camera.scale);

  const stringLenPx = anchor.stringLengthWorld * camera.scale;
  const attachScreenX = tip.sx + pendulumX;
  const attachScreenY = tip.sy + stringLenPx;

  const boxLeft = attachScreenX - display.attachOffsetX;
  const boxTop = attachScreenY - display.attachOffsetY;

  return {
    tripId: anchor.tripId,
    bandId: anchor.bandId,
    tipScreenX: tip.sx,
    tipScreenY: tip.sy,
    attachScreenX,
    attachScreenY,
    boxLeft,
    boxTop,
    boxWidth: display.width,
    boxHeight: display.height,
  };
}

export interface RectOverlap {
  a: string;
  b: string;
  overlapX: number;
  overlapY: number;
}

export interface BoxLike {
  id?: string;
  tripId?: string;
  boxLeft: number;
  boxTop: number;
  boxWidth: number;
  boxHeight: number;
}

export function findBoxOverlaps(
  boxes: BoxLike[],
  padding = 0
): RectOverlap[] {
  const overlaps: RectOverlap[] = [];
  for (let i = 0; i < boxes.length; i += 1) {
    for (let j = i + 1; j < boxes.length; j += 1) {
      const a = boxes[i];
      const b = boxes[j];
      const ax1 = a.boxLeft - padding;
      const ay1 = a.boxTop - padding;
      const ax2 = a.boxLeft + a.boxWidth + padding;
      const ay2 = a.boxTop + a.boxHeight + padding;

      const bx1 = b.boxLeft - padding;
      const by1 = b.boxTop - padding;
      const bx2 = b.boxLeft + b.boxWidth + padding;
      const by2 = b.boxTop + b.boxHeight + padding;

      const ox = Math.min(ax2, bx2) - Math.max(ax1, bx1);
      const oy = Math.min(ay2, by2) - Math.max(ay1, by1);
      if (ox > 0 && oy > 0) {
        overlaps.push({
          a: a.id ?? a.tripId ?? String(i),
          b: b.id ?? b.tripId ?? String(j),
          overlapX: ox,
          overlapY: oy,
        });
      }
    }
  }
  return overlaps;
}

export function findProjectedOrbOverlaps(
  orbs: ProjectedOrb[],
  padding = 0
): RectOverlap[] {
  return findBoxOverlaps(orbs, padding);
}

/**
 * Computes real-rectangle collision-free rendered nodes (individual orbs + expandable clusters)
 * for the current camera & viewport.
 * - Uses ACTUAL DOM card rectangles (never world-center distance approximations).
 * - Preserves chronological order inside clusters and computes truthful minDate..maxDate ranges.
 * - Guarantees 0 pairwise AABB overlap across ALL rendered nodes at any density (0/4/8/20/50) and viewport.
 * - Guarantees 100% member conservation (every tripId belongs to exactly one single or cluster node).
 */
export function computeRenderedTreeNodes(
  world: TreeWorld,
  timeSec: number,
  camera: TreeCamera,
  viewport: ViewportMetrics,
  parallax: { x: number; y: number },
  reducedMotion: boolean
): RenderedTreeNode[] {
  if (world.anchors.length === 0) {
    return [];
  }

  const display = getOrbDisplayMetrics(
    viewport.tier,
    world.anchors.length,
    camera.scale
  );
  const clusterMetrics = getClusterDisplayMetrics(viewport.tier);

  const items: RenderedTreeNode[] = world.anchors.map((anchor) => {
    const proj = projectAnchorToScreen(
      anchor,
      timeSec,
      camera,
      viewport,
      parallax,
      reducedMotion,
      display
    );
    return {
      kind: 'single',
      id: anchor.tripId,
      tripId: anchor.tripId,
      bandId: anchor.bandId,
      anchor,
      tipScreenX: proj.tipScreenX,
      tipScreenY: proj.tipScreenY,
      attachScreenX: proj.attachScreenX,
      attachScreenY: proj.attachScreenY,
      boxLeft: proj.boxLeft,
      boxTop: proj.boxTop,
      boxWidth: proj.boxWidth,
      boxHeight: proj.boxHeight,
    };
  });

  // Merge any colliding real DOM rectangles into truthful chronological clusters (preferring same time band)
  const gapPx = 4;
  const maxIterations = items.length * 2 + 8;

  for (let iter = 0; iter < maxIterations; iter += 1) {
    let bestI = -1;
    let bestJ = -1;
    let bestScore = Infinity;

    for (let i = 0; i < items.length; i += 1) {
      const a = items[i];
      for (let j = i + 1; j < items.length; j += 1) {
        const b = items[j];
        const ox =
          Math.min(a.boxLeft + a.boxWidth + gapPx, b.boxLeft + b.boxWidth + gapPx) -
          Math.max(a.boxLeft - gapPx, b.boxLeft - gapPx);
        const oy =
          Math.min(a.boxTop + a.boxHeight + gapPx, b.boxTop + b.boxHeight + gapPx) -
          Math.max(a.boxTop - gapPx, b.boxTop - gapPx);

        if (ox > 0 && oy > 0) {
          const acx = a.boxLeft + a.boxWidth * 0.5;
          const acy = a.boxTop + a.boxHeight * 0.5;
          const bcx = b.boxLeft + b.boxWidth * 0.5;
          const bcy = b.boxTop + b.boxHeight * 0.5;
          const sameBandBonus = a.bandId === b.bandId ? 0 : 10000;
          const dist = Math.hypot(acx - bcx, acy - bcy) + sameBandBonus;
          if (dist < bestScore) {
            bestScore = dist;
            bestI = i;
            bestJ = j;
          }
        }
      }
    }

    if (bestI === -1 || bestJ === -1) {
      break;
    }

    const first = items[bestI];
    const second = items[bestJ];
    const combinedAnchors = [
      ...(first.kind === 'single' ? [first.anchor] : first.anchors),
      ...(second.kind === 'single' ? [second.anchor] : second.anchors),
    ].sort((a, b) => {
      const d = a.date.localeCompare(b.date);
      return d !== 0 ? d : a.tripId.localeCompare(b.tripId);
    });

    const minDate = combinedAnchors[0].date;
    const maxDate = combinedAnchors[combinedAnchors.length - 1].date;
    const dateRangeLabel = formatDateRange(minDate, maxDate);

    // Anchor cluster visually to its representative median branch tip so the filament connects to a real drawn branch
    const repAnchor = combinedAnchors[Math.floor(combinedAnchors.length / 2)];
    let sumWX = 0;
    let sumWY = 0;
    for (const a of combinedAnchors) {
      sumWX += a.branchTipWorldX;
      sumWY += a.branchTipWorldY;
    }
    const focusWorldX = sumWX / combinedAnchors.length;
    const focusWorldY = sumWY / combinedAnchors.length;

    const repTip = worldToScreen(
      repAnchor.branchTipWorldX,
      repAnchor.branchTipWorldY,
      camera,
      viewport,
      parallax
    );
    const pendulumX = reducedMotion
      ? 0
      : Math.sin(timeSec * 1.05 + repAnchor.swayPhase) *
        Math.min(2.2, repAnchor.swayAmpWorld) *
        Math.min(1.1, camera.scale);
    const attachScreenX = repTip.sx + pendulumX;
    const attachScreenY = repTip.sy + repAnchor.stringLengthWorld * camera.scale;

    const merged: RenderedClusterNode = {
      kind: 'cluster',
      id: `cluster:${combinedAnchors[0].tripId}:${combinedAnchors[combinedAnchors.length - 1].tripId}:${combinedAnchors.length}`,
      bandId: repAnchor.bandId,
      tripIds: combinedAnchors.map((a) => a.tripId),
      anchors: combinedAnchors,
      count: combinedAnchors.length,
      minDate,
      maxDate,
      dateRangeLabel,
      focusWorldX,
      focusWorldY,
      tipScreenX: repTip.sx,
      tipScreenY: repTip.sy,
      attachScreenX,
      attachScreenY,
      boxLeft: attachScreenX - clusterMetrics.attachOffsetX,
      boxTop: attachScreenY - clusterMetrics.attachOffsetY,
      boxWidth: clusterMetrics.width,
      boxHeight: clusterMetrics.height,
    };

    // Replace bestI with merged cluster and remove bestJ
    items.splice(bestJ, 1);
    items[bestI] = merged;
  }

  return items;
}

/**
 * Computes a target camera that smoothly zooms into a cluster so its member orbs spread apart cleanly.
 */
export function computeClusterZoomCamera(
  cluster: RenderedClusterNode,
  viewport: ViewportMetrics,
  world: TreeWorld,
  currentScale: number
): TreeCamera {
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  for (const a of cluster.anchors) {
    minX = Math.min(minX, a.branchTipWorldX);
    maxX = Math.max(maxX, a.branchTipWorldX);
    minY = Math.min(minY, a.branchTipWorldY);
    maxY = Math.max(maxY, a.branchTipWorldY + a.stringLengthWorld);
  }
  const spanX = Math.max(180, maxX - minX + 180);
  const spanY = Math.max(150, maxY - minY + 140);
  const availW = Math.max(220, viewport.safeRight - viewport.safeLeft);
  const availH = Math.max(220, viewport.safeBottom - viewport.safeTop);
  const desiredScale = Math.min(
    CAMERA_MAX_SCALE,
    Math.max(
      currentScale * 1.55,
      Math.min(availW / spanX, availH / spanY, 1.45)
    )
  );
  return clampCamera(
    {
      x: (minX + maxX) * 0.5,
      y: (minY + maxY) * 0.5,
      scale: desiredScale,
    },
    world
  );
}
