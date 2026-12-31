import type { ThemeMode } from '../types/trip';

export interface ThemeDefinition {
  id: ThemeMode;
  name: string;
  shortLabel: string;
  description: string;
  canvas: {
    skyTop: string;
    skyMid: string;
    skyBottom: string;
    mistGlow: string;
    sunbeamColor: string;
    trunkDark: string;
    trunkLight: string;
    barkHighlight: string;
    leafTones: [string, string, string, string, string];
    particleColors: [string, string, string];
    filamentColor: string;
    filamentGlow: string;
  };
}

export const THEME_DEFINITIONS: Record<ThemeMode, ThemeDefinition> = {
  morning: {
    id: 'morning',
    name: '晨雾森语',
    shortLabel: '晨雾森语',
    description: '暖白浅色 · 晨光林雾与飘落花瓣',
    canvas: {
      skyTop: '#F8F6EE',
      skyMid: '#F1EFE4',
      skyBottom: '#E6E4D6',
      mistGlow: 'rgba(246, 224, 174, 0.34)',
      sunbeamColor: 'rgba(255, 241, 200, 0.24)',
      trunkDark: '#4D3C30',
      trunkLight: '#735B49',
      barkHighlight: 'rgba(186, 157, 126, 0.36)',
      leafTones: [
        'rgba(89, 134, 96, 0.62)',
        'rgba(116, 159, 114, 0.56)',
        'rgba(148, 181, 134, 0.52)',
        'rgba(67, 108, 80, 0.58)',
        'rgba(196, 178, 116, 0.45)',
      ],
      particleColors: [
        'rgba(235, 198, 186, 0.72)',
        'rgba(245, 223, 210, 0.68)',
        'rgba(222, 188, 146, 0.58)',
      ],
      filamentColor: 'rgba(140, 112, 68, 0.58)',
      filamentGlow: 'rgba(217, 167, 74, 0.42)',
    },
  },
  night: {
    id: 'night',
    name: '暮色星萤',
    shortLabel: '暮色星萤',
    description: '暗夜深色 · 月雾松影与流萤微光',
    canvas: {
      skyTop: '#081018',
      skyMid: '#0E1B26',
      skyBottom: '#152530',
      mistGlow: 'rgba(92, 156, 168, 0.16)',
      sunbeamColor: 'rgba(148, 196, 214, 0.08)',
      trunkDark: '#1A2329',
      trunkLight: '#2E3B42',
      barkHighlight: 'rgba(130, 166, 176, 0.22)',
      leafTones: [
        'rgba(34, 86, 84, 0.66)',
        'rgba(48, 108, 100, 0.58)',
        'rgba(26, 66, 72, 0.68)',
        'rgba(68, 128, 116, 0.46)',
        'rgba(116, 156, 148, 0.34)',
      ],
      particleColors: [
        'rgba(246, 206, 112, 0.92)',
        'rgba(255, 229, 156, 0.84)',
        'rgba(182, 232, 188, 0.72)',
      ],
      filamentColor: 'rgba(232, 194, 114, 0.62)',
      filamentGlow: 'rgba(246, 206, 112, 0.52)',
    },
  },
};

export function getNextTheme(current: ThemeMode): ThemeMode {
  return current === 'morning' ? 'night' : 'morning';
}
