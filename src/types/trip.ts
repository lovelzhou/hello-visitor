export type ThemeMode = 'morning' | 'night';

export type AppView = 'tree' | 'workbench';

export type TransitionPhase =
  | 'idle'
  | 'entering-workbench'
  | 'returning-tree';

export type BreakpointTier = 'mobile' | 'tablet' | 'laptop' | 'desktop';

export type EcoCategory = 'coast' | 'highland' | 'heritage' | 'snow';

export interface EcoBadge {
  id: EcoCategory;
  label: string;
  seasonLabel: string;
  accentLight: string;
  accentDark: string;
}

export interface TripPaletteSwatch {
  name: string;
  hex: string;
  note: string;
}

export interface Trip {
  id: string;
  title: string;
  subtitle: string;
  location: string;
  province: string;
  date: string; // ISO YYYY-MM-DD
  year: number;
  ecoBadge: EcoBadge;
  coverImage: string;
  coverAlt: string;
  assetAttribution: string;
  treeQuote: string;
  prose: string[];
  palette: TripPaletteSwatch[];
  photoCount: number;
  isDemo: boolean;
}

export interface YearGroup {
  year: number;
  trips: Trip[];
}

export interface GrowthStats {
  level: number;
  stageName: string;
  stageSummary: string;
  progressPercent: number;
  progressRuleLabel: string;
  tripCount: number;
  demoCount: number;
  userCount: number;
  provinceCount: number;
  ecoBadgeCount: number;
  photoCount: number;
  yearSpanLabel: string;
}

export interface BranchSegment {
  x1: number;
  y1: number;
  cx: number;
  cy: number;
  x2: number;
  y2: number;
  thickness: number;
  depth: number;
}

export interface LeafNode {
  x: number;
  y: number;
  radiusX: number;
  radiusY: number;
  angle: number;
  phase: number;
  speed: number;
  toneIndex: number;
  swayAmp: number;
}

export interface TreeAnchor {
  tripId: string;
  index: number;
  branchTipWorldX: number;
  branchTipWorldY: number;
  stringLengthWorld: number;
  swayPhase: number;
  swayAmpWorld: number;
}

export interface TreeWorldBounds {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  width: number;
  height: number;
}

export interface TreeWorld {
  trunkBaseX: number;
  trunkBaseY: number;
  canopyRadius: number;
  bounds: TreeWorldBounds;
  branches: BranchSegment[];
  leaves: LeafNode[];
  anchors: TreeAnchor[];
}

export interface TreeCamera {
  /** World X coordinate shown at viewport focal X */
  x: number;
  /** World Y coordinate shown at viewport focal Y */
  y: number;
  /** Scale multiplier (CSS px per world unit) */
  scale: number;
}

export interface ViewportMetrics {
  width: number;
  height: number;
  tier: BreakpointTier;
  /** Screen X/Y where camera (x, y) projects */
  focalX: number;
  focalY: number;
  /** Safe rect where default full-tree view should place orbs */
  safeLeft: number;
  safeRight: number;
  safeTop: number;
  safeBottom: number;
}

export interface OrbDisplayMetrics {
  mode: 'desktop-capsule' | 'mobile-medallion' | 'dense-seed';
  width: number;
  height: number;
  attachOffsetX: number;
  attachOffsetY: number;
}

export interface ProjectedOrb {
  tripId: string;
  tipScreenX: number;
  tipScreenY: number;
  attachScreenX: number;
  attachScreenY: number;
  boxLeft: number;
  boxTop: number;
  boxWidth: number;
  boxHeight: number;
}
