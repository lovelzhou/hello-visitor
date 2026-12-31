import type {
  BranchSegment,
  BreakpointTier,
  LeafNode,
  OrbDisplayMetrics,
  ProjectedOrb,
  TreeAnchor,
  TreeCamera,
  TreeWorld,
  Trip,
  ViewportMetrics,
} from '../types/trip';

export const CAMERA_MIN_SCALE = 0.45;
export const CAMERA_MAX_SCALE = 2.4;
export const DRAG_CLICK_THRESHOLD_PX = 6;

function hashString(input: string): number {
  let hash = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function createSeededRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

export function getOrbDisplayMetrics(
  tier: BreakpointTier,
  tripCount: number,
  cameraScale: number
): OrbDisplayMetrics {
  if (tripCount > 10 && cameraScale < 1.05) {
    return {
      mode: 'dense-seed',
      width: 56,
      height: 56,
      attachOffsetX: 28,
      attachOffsetY: 5,
    };
  }

  if (tier === 'mobile') {
    return {
      mode: 'mobile-medallion',
      width: 116,
      height: 92,
      attachOffsetX: 58,
      attachOffsetY: 5,
    };
  }

  if (tier === 'tablet') {
    return {
      mode: 'desktop-capsule',
      width: 172,
      height: 76,
      attachOffsetX: 86,
      attachOffsetY: 5,
    };
  }

  if (tier === 'laptop') {
    return {
      mode: 'desktop-capsule',
      width: 176,
      height: 78,
      attachOffsetX: 88,
      attachOffsetY: 5,
    };
  }

  return {
    mode: 'desktop-capsule',
    width: 192,
    height: 82,
    attachOffsetX: 96,
    attachOffsetY: 5,
  };
}

interface AnchorCandidate {
  tripId: string;
  index: number;
  x: number;
  y: number;
  stringLen: number;
  swayPhase: number;
  swayAmp: number;
}

const SIGNATURE_FOUR_SLOTS: Array<{ x: number; y: number; stringLen: number }> = [
  { x: -190, y: -515, stringLen: 44 },
  { x: 185, y: -535, stringLen: 46 },
  { x: -180, y: -245, stringLen: 44 },
  { x: 190, y: -255, stringLen: 44 },
];

function resolveWorldAnchorCollisions(
  candidates: AnchorCandidate[],
  minSepX: number,
  minSepY: number
) {
  const iterations = candidates.length > 20 ? 36 : 24;
  for (let iter = 0; iter < iterations; iter += 1) {
    let moved = false;
    for (let i = 0; i < candidates.length; i += 1) {
      for (let j = i + 1; j < candidates.length; j += 1) {
        const a = candidates[i];
        const b = candidates[j];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const overlapX = minSepX - Math.abs(dx);
        const overlapY = minSepY - Math.abs(dy);

        if (overlapX > 0 && overlapY > 0) {
          moved = true;
          if (overlapX < overlapY) {
            const push = overlapX * 0.54 + 1;
            const sign = dx >= 0 ? 1 : -1;
            a.x -= sign * push;
            b.x += sign * push;
          } else {
            const push = overlapY * 0.54 + 1;
            const sign = dy >= 0 ? 1 : -1;
            a.y -= sign * push;
            b.y += sign * push;
          }
        }
      }
    }
    // Keep all anchors above trunk root level and away from trunk center spine
    for (const c of candidates) {
      if (c.y > -175) c.y = -175;
      if (Math.abs(c.x) < 48 && c.y > -320) {
        c.x = c.x < 0 ? -56 : 56;
      }
    }
    if (!moved) break;
  }
}

/**
 * Generates a deterministic, expandable living tree in World Coordinates (trunk base at 0,0).
 * Tree geometry is independent of theme, mouse movement, resize, or camera zoom.
 */
export function generateTreeWorld(trips: Trip[]): TreeWorld {
  const count = trips.length;
  const rand = createSeededRandom(20261231 + count * 17);
  const branches: BranchSegment[] = [];
  const leaves: LeafNode[] = [];

  const trunkBaseX = 0;
  const trunkBaseY = 0;

  // Scale canopy gracefully with trip count (0 = tender sapling, 4 = classic, 8/20/50 = grand ancient tree)
  const expansionFactor =
    count === 0
      ? 0.52
      : count <= 4
        ? 1
        : Math.min(2.6, 1 + Math.sqrt(count - 4) * 0.24);

  const trunkHeight = Math.round(310 * Math.min(1.55, 0.72 + expansionFactor * 0.28));
  const trunkBaseThickness = count === 0 ? 14 : Math.min(40, 29 + Math.sqrt(count) * 1.4);

  // Curved organic trunk built from 3 smoothly tapered connected segments
  const t1x = -12 * expansionFactor * 0.7;
  const t1y = -trunkHeight * 0.38;
  const t2x = 8 * expansionFactor * 0.6;
  const t2y = -trunkHeight * 0.72;
  const crownX = -6 * expansionFactor * 0.5;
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
  const rootSpan = 68 * Math.min(1.4, expansionFactor);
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
    const bend = (rand() - 0.5) * 0.32;
    const x2 = x + Math.cos(angle) * length;
    const y2 = y + Math.sin(angle) * length;
    const midAngle = angle + bend;
    const cx = x + Math.cos(midAngle) * length * 0.54;
    const cy = y + Math.sin(midAngle) * length * 0.54;

    branches.push({ x1: x, y1: y, cx, cy, x2, y2, thickness, depth });

    // Layered watercolor leaves leaving 25-35% natural breathing space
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

  if (count === 0) {
    // Tender sapling shoots for empty state (0 trips)
    growBranch(crownX, crownY, -Math.PI * 0.72, 95, 7, 1, 3);
    growBranch(crownX, crownY, -Math.PI * 0.3, 102, 7, 1, 3);
  } else {
    const baseLimbLen = 135 * Math.min(1.9, expansionFactor);
    const maxDepth = count >= 20 ? 4 : 4;
    growBranch(t2x, t2y, -Math.PI * 0.8, baseLimbLen * 1.04, trunkBaseThickness * 0.44, 1, maxDepth);
    growBranch(crownX, crownY, -Math.PI * 0.63, baseLimbLen * 0.96, trunkBaseThickness * 0.4, 1, maxDepth);
    growBranch(crownX, crownY, -Math.PI * 0.37, baseLimbLen * 0.98, trunkBaseThickness * 0.4, 1, maxDepth);
    growBranch(t2x, t2y + 8, -Math.PI * 0.21, baseLimbLen * 1.06, trunkBaseThickness * 0.44, 1, maxDepth);
  }

  // Build stable-ID anchor candidates dynamically for ANY count (0..50+)
  const candidates: AnchorCandidate[] = [];
  const canopyRadius =
    count === 0 ? 180 : count <= 4 ? 320 : Math.round(310 + Math.sqrt(count) * 76);

  if (count > 0 && count <= 4) {
    for (let i = 0; i < count; i += 1) {
      const trip = trips[i];
      const h = hashString(trip.id);
      const slot = SIGNATURE_FOUR_SLOTS[i];
      candidates.push({
        tripId: trip.id,
        index: i,
        x: slot.x,
        y: slot.y,
        stringLen: slot.stringLen,
        swayPhase: ((h % 628) / 100),
        swayAmp: 3.4 + ((h >>> 8) % 18) * 0.1,
      });
    }
  } else if (count > 4) {
    // Golden-angle upper canopy distribution anchored by stable trip ID hash
    const goldenAngle = 2.39996323;
    const crownCenterY = -trunkHeight - canopyRadius * 0.24;
    for (let i = 0; i < count; i += 1) {
      const trip = trips[i];
      const h = hashString(trip.id);
      const ringProgress = (i + 0.65) / count;
      const radial = Math.sqrt(ringProgress) * canopyRadius * 0.96;
      const theta = i * goldenAngle + ((h % 360) * Math.PI) / 1800;
      const x = Math.cos(theta) * radial * 1.18;
      // Keep canopy balanced as a broad natural arch above trunk
      const rawY = crownCenterY + Math.sin(theta) * radial * 0.68;
      const y = Math.min(-185, rawY);

      candidates.push({
        tripId: trip.id,
        index: i,
        x,
        y,
        stringLen: count > 10 ? 34 : 44,
        swayPhase: ((h % 628) / 100),
        swayAmp: count > 10 ? 2.4 : 3.2,
      });
    }

    // Separate anchors cleanly in world space so orbs never collide
    const minSepX = count > 10 ? 115 : 210;
    const minSepY = count > 10 ? 96 : 145;
    resolveWorldAnchorCollisions(candidates, minSepX, minSepY);
  }

  // Connect every anchor directly to an actual drawn branch whose exact endpoint IS branchTipWorld
  const anchors: TreeAnchor[] = [];
  for (const c of candidates) {
    const originX = c.x < 0 ? crownX - 6 : t2x + 6;
    const originY = c.y < -trunkHeight * 1.05 ? crownY : t2y;
    const midX = (originX + c.x) * 0.5;
    const midY = Math.min(originY, c.y) - 34;

    branches.push({
      x1: originX,
      y1: originY,
      cx: midX,
      cy: midY,
      x2: c.x,
      y2: c.y,
      thickness: count > 15 ? 2.8 : 4.2,
      depth: 2,
    });

    // Add soft foliage framing around every hanging bough tip (capped for 50-node perf)
    const tipLeafCount = count > 20 ? 3 : 6;
    for (let l = 0; l < tipLeafCount; l += 1) {
      const a = rand() * Math.PI * 2;
      const dist = 12 + rand() * 26;
      leaves.push({
        x: c.x + Math.cos(a) * dist,
        y: c.y - 6 + Math.sin(a) * dist * 0.72,
        radiusX: 10 + rand() * 11,
        radiusY: 6 + rand() * 7,
        angle: rand() * Math.PI,
        phase: rand() * Math.PI * 2,
        speed: 0.6 + rand() * 0.65,
        toneIndex: Math.floor(rand() * 4),
        swayAmp: 2.2 + rand() * 3.0,
      });
    }

    anchors.push({
      tripId: c.tripId,
      index: c.index,
      branchTipWorldX: c.x,
      branchTipWorldY: c.y,
      stringLengthWorld: c.stringLen,
      swayPhase: c.swayPhase,
      swayAmpWorld: c.swayAmp,
    });
  }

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
  const padX = Math.max(180, world.bounds.width * 0.25);
  const padY = Math.max(140, world.bounds.height * 0.25);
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
 * Computes the ideal default "全树视角" camera that frames the living tree and all hanging orbs
 * cleanly inside the viewport safe zone across 320/390/768/960/1024/1440px without clipping or overlap.
 */
export function fitCameraToTree(
  world: TreeWorld,
  viewport: ViewportMetrics
): TreeCamera {
  const availW = Math.max(220, viewport.safeRight - viewport.safeLeft);
  const availH = Math.max(240, viewport.safeBottom - viewport.safeTop);

  // Compute exact world span needed by anchors + their real DOM card footprint + parallax safety margin
  const probeScale = Math.min(1.15, Math.max(0.5, availW / world.bounds.width));
  const orbMetrics = getOrbDisplayMetrics(
    viewport.tier,
    world.anchors.length,
    probeScale
  );

  let reqMinX = world.bounds.minX;
  let reqMaxX = world.bounds.maxX;
  let reqMinY = world.bounds.minY;
  let reqMaxY = Math.max(world.bounds.maxY, 32);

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

    const parallaxMarginX = viewport.tier === 'mobile' ? 4 : 18;
    const parallaxMarginY = viewport.tier === 'mobile' ? 4 : 12;
    const usableWForAnchors = Math.max(
      120,
      availW - orbMetrics.width - parallaxMarginX * 2
    );
    const usableHForAnchors = Math.max(
      120,
      availH - orbMetrics.height - parallaxMarginY * 2
    );

    const anchorSpanX = Math.max(120, anchorMaxX - anchorMinX);
    const anchorSpanY = Math.max(120, anchorMaxY - anchorMinY);

    const scaleByAnchorsX = usableWForAnchors / anchorSpanX;
    const scaleByAnchorsY = usableHForAnchors / anchorSpanY;
    const scaleByTreeW = (availW * 0.96) / Math.max(260, reqMaxX - reqMinX);
    const scaleByTreeH = (availH * 0.95) / Math.max(280, reqMaxY - reqMinY);

    const scale = Math.min(
      CAMERA_MAX_SCALE,
      Math.max(
        CAMERA_MIN_SCALE,
        Math.min(scaleByAnchorsX, scaleByAnchorsY, scaleByTreeW, scaleByTreeH, 1.15)
      )
    );

    // Center horizontally on anchors/tree, vertically so orbs & trunk sit harmoniously in safe zone
    const centerWorldX = (anchorMinX + anchorMaxX) * 0.5;
    const safeCenterY = (viewport.safeTop + viewport.safeBottom) * 0.5;
    const orbHalfShiftWorld = (orbMetrics.height * 0.42) / scale;
    const centerWorldY =
      (Math.min(anchorMinY, reqMinY * 0.78) +
        Math.max(anchorMaxY + orbHalfShiftWorld, 18)) *
      0.5;

    // Offset camera Y so centerWorldY maps directly to safeCenterY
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
 * Filament start = exact worldToScreen(branchTipWorldX, branchTipWorldY).
 * Filament end = DOM orb attachment eyelet = (boxLeft + attachOffsetX, boxTop + attachOffsetY).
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

export function findProjectedOrbOverlaps(
  orbs: ProjectedOrb[],
  padding = 0
): RectOverlap[] {
  const overlaps: RectOverlap[] = [];
  for (let i = 0; i < orbs.length; i += 1) {
    for (let j = i + 1; j < orbs.length; j += 1) {
      const a = orbs[i];
      const b = orbs[j];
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
        overlaps.push({ a: a.tripId, b: b.tripId, overlapX: ox, overlapY: oy });
      }
    }
  }
  return overlaps;
}
