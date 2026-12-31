import type {
  BranchSegment,
  LeafNode,
  OrbScreenPosition,
  TreeAnchor,
  TreeGeometry,
} from '../types/trip';

function createSeededRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

interface AnchorSpec {
  relX: number;
  relY: number;
  stringLenRatio: number;
  swayPhase: number;
  swayAmp: number;
  depthFactor: number;
}

const DESKTOP_ANCHOR_SPECS: AnchorSpec[] = [
  { relX: 0.45, relY: 0.25, stringLenRatio: 0.085, swayPhase: 0.2, swayAmp: 5.5, depthFactor: 0.85 },
  { relX: 0.72, relY: 0.21, stringLenRatio: 0.095, swayPhase: 1.7, swayAmp: 6.2, depthFactor: 1.05 },
  { relX: 0.56, relY: 0.44, stringLenRatio: 0.08, swayPhase: 3.1, swayAmp: 4.8, depthFactor: 0.92 },
  { relX: 0.83, relY: 0.42, stringLenRatio: 0.085, swayPhase: 4.4, swayAmp: 5.8, depthFactor: 1.1 },
];

const COMPACT_ANCHOR_SPECS: AnchorSpec[] = [
  { relX: 0.26, relY: 0.23, stringLenRatio: 0.075, swayPhase: 0.3, swayAmp: 3.2, depthFactor: 0.7 },
  { relX: 0.73, relY: 0.24, stringLenRatio: 0.08, swayPhase: 1.9, swayAmp: 3.5, depthFactor: 0.85 },
  { relX: 0.28, relY: 0.46, stringLenRatio: 0.075, swayPhase: 3.2, swayAmp: 3.0, depthFactor: 0.8 },
  { relX: 0.72, relY: 0.47, stringLenRatio: 0.075, swayPhase: 4.5, swayAmp: 3.4, depthFactor: 0.9 },
];

export function generateTreeGeometry(
  width: number,
  height: number,
  nodeCount: number,
  isCompact: boolean
): TreeGeometry {
  const safeW = Math.max(320, width);
  const safeH = Math.max(460, height);
  const rand = createSeededRandom(20261231);

  const trunkBaseX = isCompact ? safeW * 0.52 : safeW * 0.65;
  const trunkBaseY = safeH * 0.98;
  const scale = Math.min(safeW / (isCompact ? 420 : 1200), safeH / 820);

  const branches: BranchSegment[] = [];
  const leaves: LeafNode[] = [];

  // Organic curved trunk built from 3 gracefully rising segments
  const t1x = trunkBaseX - safeW * (isCompact ? 0.02 : 0.014);
  const t1y = safeH * 0.78;
  const t2x = trunkBaseX + safeW * (isCompact ? 0.012 : 0.01);
  const t2y = safeH * 0.58;
  const crownX = trunkBaseX - safeW * (isCompact ? 0.008 : 0.012);
  const crownY = safeH * 0.45;

  branches.push(
    {
      x1: trunkBaseX,
      y1: trunkBaseY,
      cx: trunkBaseX - safeW * 0.028,
      cy: safeH * 0.88,
      x2: t1x,
      y2: t1y,
      thickness: Math.max(18, 30 * scale),
      depth: 0,
    },
    {
      x1: t1x,
      y1: t1y,
      cx: trunkBaseX - safeW * 0.01,
      cy: safeH * 0.68,
      x2: t2x,
      y2: t2y,
      thickness: Math.max(13, 21 * scale),
      depth: 0,
    },
    {
      x1: t2x,
      y1: t2y,
      cx: trunkBaseX + safeW * 0.012,
      cy: safeH * 0.51,
      x2: crownX,
      y2: crownY,
      thickness: Math.max(9, 14 * scale),
      depth: 1,
    }
  );

  // Graceful flared roots anchoring the trunk seamlessly into the ground
  branches.push(
    {
      x1: trunkBaseX - 5 * scale,
      y1: trunkBaseY - 26 * scale,
      cx: trunkBaseX - 24 * scale,
      cy: trunkBaseY - 4 * scale,
      x2: trunkBaseX - 72 * scale,
      y2: trunkBaseY + 14,
      thickness: Math.max(9, 15 * scale),
      depth: 1,
    },
    {
      x1: trunkBaseX + 5 * scale,
      y1: trunkBaseY - 22 * scale,
      cx: trunkBaseX + 26 * scale,
      cy: trunkBaseY - 2 * scale,
      x2: trunkBaseX + 76 * scale,
      y2: trunkBaseY + 14,
      thickness: Math.max(8, 14 * scale),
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
    const bend = (rand() - 0.5) * 0.34;
    const x2 = x + Math.cos(angle) * length;
    const y2 = y + Math.sin(angle) * length;
    const midAngle = angle + bend;
    const cx = x + Math.cos(midAngle) * length * 0.55;
    const cy = y + Math.sin(midAngle) * length * 0.55;

    branches.push({
      x1: x,
      y1: y,
      cx,
      cy,
      x2,
      y2,
      thickness,
      depth,
    });

    // Scatter lush watercolor leaves along upper branches (~240-280 total on desktop)
    if (depth >= 2) {
      const clusterCount = isCompact
        ? depth === 4
          ? 2
          : 1
        : depth === 4
          ? 3
          : 2;
      for (let i = 0; i < clusterCount; i += 1) {
        const t = 0.25 + rand() * 0.85;
        const bx = (1 - t) * (1 - t) * x + 2 * (1 - t) * t * cx + t * t * x2;
        const by = (1 - t) * (1 - t) * y + 2 * (1 - t) * t * cy + t * t * y2;
        const spread = (14 + rand() * 40) * Math.max(0.75, scale);
        const a = rand() * Math.PI * 2;
        leaves.push({
          x: bx + Math.cos(a) * spread,
          y: by + Math.sin(a) * spread * 0.78,
          radiusX: (11 + rand() * 16) * Math.max(0.78, scale),
          radiusY: (7 + rand() * 10) * Math.max(0.78, scale),
          angle: rand() * Math.PI,
          phase: rand() * Math.PI * 2,
          speed: 0.55 + rand() * 0.85,
          toneIndex: Math.floor(rand() * 5),
          opacity: 0.34 + rand() * 0.42,
          swayAmp: 2.2 + rand() * 4.2,
        });
      }
    }

    if (depth >= maxDepth) {
      return;
    }

    const childCount = depth === 1 ? 3 : 2;
    for (let c = 0; c < childCount; c += 1) {
      const spreadFactor = childCount === 3 ? c - 1 : c === 0 ? -0.65 : 0.65;
      const nextAngle =
        angle + spreadFactor * (0.42 + rand() * 0.22) + (rand() - 0.5) * 0.14;
      const nextLength = length * (0.68 + rand() * 0.14);
      const nextThickness = Math.max(1.4, thickness * 0.66);
      growBranch(x2, y2, nextAngle, nextLength, nextThickness, depth + 1, maxDepth);
    }
  };

  // Primary graceful limbs spreading wide to frame the canopy
  const baseLimbLen = Math.min(safeW, safeH) * (isCompact ? 0.23 : 0.21);
  growBranch(t2x, t2y, -Math.PI * 0.78, baseLimbLen * 1.05, Math.max(6, 10 * scale), 1, 4);
  growBranch(crownX, crownY, -Math.PI * 0.62, baseLimbLen * 0.95, Math.max(5.5, 9 * scale), 1, 4);
  growBranch(crownX, crownY, -Math.PI * 0.36, baseLimbLen * 0.98, Math.max(5.5, 9 * scale), 1, 4);
  growBranch(t2x, t2y + safeH * 0.02, -Math.PI * 0.2, baseLimbLen * 1.08, Math.max(6, 10 * scale), 1, 4);

  // Build dedicated graceful hanging boughs leading directly to each memory orb anchor
  const specs = isCompact ? COMPACT_ANCHOR_SPECS : DESKTOP_ANCHOR_SPECS;
  const anchors: TreeAnchor[] = [];
  const count = Math.max(0, nodeCount);

  for (let i = 0; i < count; i += 1) {
    const spec = specs[i % specs.length];
    const extraRing = Math.floor(i / specs.length);
    const tipX = safeW * spec.relX + extraRing * 28;
    const tipY = safeH * spec.relY + extraRing * 18;

    const originX = tipX < crownX ? crownX - 6 : t2x + 6;
    const originY = tipY < safeH * 0.34 ? crownY : t2y;
    const midX = (originX + tipX) * 0.5;
    const midY = Math.min(originY, tipY) - safeH * 0.05;

    branches.push({
      x1: originX,
      y1: originY,
      cx: midX,
      cy: midY,
      x2: tipX,
      y2: tipY,
      thickness: Math.max(2.6, 4.4 * scale),
      depth: 2,
    });

    // Add soft foliage framing around each hanging branch tip
    const tipLeaves = isCompact ? 6 : 10;
    for (let l = 0; l < tipLeaves; l += 1) {
      const a = rand() * Math.PI * 2;
      const dist = (10 + rand() * 32) * Math.max(0.75, scale);
      leaves.push({
        x: tipX + Math.cos(a) * dist,
        y: tipY - 8 + Math.sin(a) * dist * 0.72,
        radiusX: (9 + rand() * 12) * Math.max(0.75, scale),
        radiusY: (5 + rand() * 7) * Math.max(0.75, scale),
        angle: rand() * Math.PI,
        phase: rand() * Math.PI * 2,
        speed: 0.6 + rand() * 0.7,
        toneIndex: Math.floor(rand() * 5),
        opacity: 0.36 + rand() * 0.38,
        swayAmp: 2.5 + rand() * 3.5,
      });
    }

    anchors.push({
      index: i,
      branchTipX: tipX,
      branchTipY: tipY,
      stringLength: Math.max(42, Math.min(86, safeH * spec.stringLenRatio)),
      swayPhase: spec.swayPhase,
      swayAmp: spec.swayAmp,
      depthFactor: spec.depthFactor,
    });
  }

  return {
    width: safeW,
    height: safeH,
    trunkBaseX,
    trunkBaseY,
    branches,
    leaves,
    anchors,
  };
}

export function computeOrbPosition(
  anchor: TreeAnchor,
  timeSec: number,
  parallaxX: number,
  parallaxY: number,
  reducedMotion: boolean,
  bounds: { width: number; height: number; orbHalfWidth: number; orbHeight: number }
): OrbScreenPosition {
  const swayX = reducedMotion
    ? 0
    : Math.sin(timeSec * 0.95 + anchor.swayPhase) * anchor.swayAmp;
  const swayY = reducedMotion
    ? 0
    : Math.cos(timeSec * 0.72 + anchor.swayPhase * 1.2) * (anchor.swayAmp * 0.42);
  const px = reducedMotion ? 0 : parallaxX * anchor.depthFactor;
  const py = reducedMotion ? 0 : parallaxY * anchor.depthFactor;

  const tipX = anchor.branchTipX + swayX * 0.55 + px;
  const tipY = anchor.branchTipY + swayY * 0.5 + py;

  const pendulumX = reducedMotion
    ? 0
    : Math.sin(timeSec * 1.15 + anchor.swayPhase + 0.6) * (anchor.swayAmp * 0.65);

  const rawOrbX = tipX + pendulumX;
  const rawOrbY = tipY + anchor.stringLength;

  const margin = 14;
  const minX = bounds.orbHalfWidth + margin;
  const maxX = Math.max(minX, bounds.width - bounds.orbHalfWidth - margin);
  const minY = 76;
  const maxY = Math.max(minY, bounds.height - bounds.orbHeight - margin);

  return {
    tipX,
    tipY,
    orbX: Math.min(maxX, Math.max(minX, rawOrbX)),
    orbY: Math.min(maxY, Math.max(minY, rawOrbY)),
  };
}
