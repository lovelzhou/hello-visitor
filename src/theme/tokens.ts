import type { ThemeMode } from '../types/trip';

export interface ThemeCanvasPalette {
  skyTop: string;
  skyMid: string;
  skyBottom: string;
  sunOrMoonCore: string;
  sunOrMoonHalo: string;
  farMountain: string;
  midMountain: string;
  valleyMist: string;
  sunbeamColor: string;
  meadowTop: string;
  meadowBottom: string;
  groundShadow: string;
  grassBlade: string;
  trunkDark: string;
  trunkLight: string;
  barkHighlight: string;
  leafTones: [string, string, string, string];
  particleColors: [string, string, string];
  filamentColor: string;
  filamentGlow: string;
  starColor: string;
}

export interface ThemeDefinition {
  id: ThemeMode;
  name: string;
  shortLabel: string;
  description: string;
  canvas: ThemeCanvasPalette;
}

export const THEME_DEFINITIONS: Record<ThemeMode, ThemeDefinition> = {
  morning: {
    id: 'morning',
    name: '晨雾森语',
    shortLabel: '晨雾森语',
    description: '暖白浅色 · 晨光远山与林间飘瓣',
    canvas: {
      skyTop: '#FBF9F4',
      skyMid: '#F2EFE6',
      skyBottom: '#E6EDE5',
      sunOrMoonCore: 'rgba(255, 244, 214, 0.72)',
      sunOrMoonHalo: 'rgba(246, 224, 174, 0.28)',
      farMountain: 'rgba(164, 184, 172, 0.26)',
      midMountain: 'rgba(128, 154, 138, 0.22)',
      valleyMist: 'rgba(251, 249, 244, 0.62)',
      sunbeamColor: 'rgba(255, 242, 206, 0.26)',
      meadowTop: 'rgba(216, 226, 208, 0.72)',
      meadowBottom: 'rgba(198, 212, 190, 0.85)',
      groundShadow: 'rgba(54, 72, 58, 0.17)',
      grassBlade: 'rgba(107, 146, 114, 0.36)',
      trunkDark: '#5A4638',
      trunkLight: '#7B6351',
      barkHighlight: 'rgba(202, 172, 138, 0.34)',
      leafTones: [
        'rgba(107, 158, 120, 0.56)',
        'rgba(138, 184, 146, 0.52)',
        'rgba(178, 207, 168, 0.48)',
        'rgba(217, 184, 130, 0.42)',
      ],
      particleColors: [
        'rgba(232, 192, 182, 0.74)',
        'rgba(245, 224, 212, 0.70)',
        'rgba(217, 184, 130, 0.60)',
      ],
      filamentColor: 'rgba(150, 116, 66, 0.64)',
      filamentGlow: 'rgba(200, 138, 59, 0.36)',
      starColor: 'rgba(255, 255, 255, 0)',
    },
  },
  night: {
    id: 'night',
    name: '暮色星萤',
    shortLabel: '暮色星萤',
    description: '暗夜深色 · 远山月雾与星点流萤',
    canvas: {
      skyTop: '#0B131E',
      skyMid: '#132030',
      skyBottom: '#1B2D3A',
      sunOrMoonCore: 'rgba(232, 240, 244, 0.38)',
      sunOrMoonHalo: 'rgba(98, 182, 165, 0.16)',
      farMountain: 'rgba(19, 34, 49, 0.72)',
      midMountain: 'rgba(15, 28, 40, 0.84)',
      valleyMist: 'rgba(98, 164, 174, 0.12)',
      sunbeamColor: 'rgba(156, 204, 218, 0.08)',
      meadowTop: 'rgba(22, 42, 48, 0.88)',
      meadowBottom: 'rgba(13, 24, 34, 0.96)',
      groundShadow: 'rgba(4, 9, 14, 0.48)',
      grassBlade: 'rgba(98, 182, 165, 0.22)',
      trunkDark: '#2A2422',
      trunkLight: '#453B36',
      barkHighlight: 'rgba(142, 176, 182, 0.22)',
      leafTones: [
        'rgba(28, 66, 71, 0.66)',
        'rgba(41, 89, 92, 0.58)',
        'rgba(62, 120, 114, 0.50)',
        'rgba(109, 157, 136, 0.36)',
      ],
      particleColors: [
        'rgba(232, 193, 112, 0.92)',
        'rgba(248, 224, 156, 0.86)',
        'rgba(98, 182, 165, 0.76)',
      ],
      filamentColor: 'rgba(232, 193, 112, 0.68)',
      filamentGlow: 'rgba(232, 193, 112, 0.44)',
      starColor: 'rgba(232, 238, 246, 0.78)',
    },
  },
};

export function getNextTheme(current: ThemeMode): ThemeMode {
  return current === 'morning' ? 'night' : 'morning';
}
