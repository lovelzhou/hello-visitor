import type { BreakpointTier, ViewportMetrics } from '../types/trip';

export const BREAKPOINTS = {
  tablet: 768,
  laptop: 1024,
  desktop: 1280,
} as const;

export function getBreakpointTier(width: number): BreakpointTier {
  if (width >= BREAKPOINTS.desktop) return 'desktop';
  if (width >= BREAKPOINTS.laptop) return 'laptop';
  if (width >= BREAKPOINTS.tablet) return 'tablet';
  return 'mobile';
}

export function computeViewportMetrics(
  width: number,
  height: number
): ViewportMetrics {
  const safeW = Math.max(320, width);
  const safeH = Math.max(360, height);
  const tier = getBreakpointTier(safeW);

  if (tier === 'desktop') {
    // Left narrative panel is left-10 (40px) + 360px = 400px; leave 24px margin
    const safeLeft = 424;
    const safeRight = safeW - 24;
    const safeTop = 76;
    const safeBottom = safeH - 28;
    return {
      width: safeW,
      height: safeH,
      tier,
      focalX: (safeLeft + safeRight) * 0.5,
      focalY: safeH * 0.53,
      safeLeft,
      safeRight,
      safeTop,
      safeBottom,
    };
  }

  if (tier === 'laptop') {
    // Left narrative panel is left-6 (24px) + 308px = 332px; leave 20px margin
    const safeLeft = 352;
    const safeRight = safeW - 20;
    const safeTop = 74;
    const safeBottom = safeH - 24;
    return {
      width: safeW,
      height: safeH,
      tier,
      focalX: (safeLeft + safeRight) * 0.5,
      focalY: safeH * 0.53,
      safeLeft,
      safeRight,
      safeTop,
      safeBottom,
    };
  }

  if (tier === 'tablet') {
    const safeLeft = 20;
    const safeRight = safeW - 20;
    const safeTop = 74;
    const safeBottom = safeH - 24;
    return {
      width: safeW,
      height: safeH,
      tier,
      focalX: safeW * 0.5,
      focalY: safeH * 0.54,
      safeLeft,
      safeRight,
      safeTop,
      safeBottom,
    };
  }

  // mobile (<768px): compact tree stage above narrative card
  const safeLeft = 10;
  const safeRight = safeW - 10;
  const safeTop = 64;
  const safeBottom = safeH - 16;
  return {
    width: safeW,
    height: safeH,
    tier,
    focalX: safeW * 0.5,
    focalY: safeH * 0.54,
    safeLeft,
    safeRight,
    safeTop,
    safeBottom,
  };
}
