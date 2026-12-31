export type ThemeMode = 'morning' | 'night';

export type AppView = 'tree' | 'workbench';

export type EcoCategory = 'coast' | 'highland' | 'heritage' | 'snow';

export interface EcoBadge {
  id: EcoCategory;
  label: string;
  seasonLabel: string;
  accentHex: string;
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
  tripCount: number;
  demoCount: number;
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
  opacity: number;
  swayAmp: number;
}

export interface TreeAnchor {
  index: number;
  branchTipX: number;
  branchTipY: number;
  stringLength: number;
  swayPhase: number;
  swayAmp: number;
  depthFactor: number;
}

export interface TreeGeometry {
  width: number;
  height: number;
  trunkBaseX: number;
  trunkBaseY: number;
  branches: BranchSegment[];
  leaves: LeafNode[];
  anchors: TreeAnchor[];
}

export interface OrbScreenPosition {
  tipX: number;
  tipY: number;
  orbX: number;
  orbY: number;
}
