export const MOTION_TIMINGS = {
  pressMs: 110,
  orbPulseLeadMs: 140,
  enterWorkbenchMs: 460,
  returnTreeMs: 400,
  nodeCrossfadeMs: 260,
  themeCrossfadeMs: 380,
  reducedMotionMs: 90,
  returnHighlightDurationMs: 1200,
} as const;

export function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function safeScrollToTop(): void {
  if (typeof window === 'undefined') {
    return;
  }
  window.scrollTo({
    top: 0,
    behavior: prefersReducedMotion() ? 'auto' : 'smooth',
  });
}
