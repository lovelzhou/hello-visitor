import { useEffect, useRef, useState } from 'react';
import { THEME_DEFINITIONS } from '../theme/tokens';
import type { ThemeMode, TreeGeometry, Trip } from '../types/trip';
import { computeOrbPosition, generateTreeGeometry } from '../utils/treeLayout';
import { MemoryOrb } from './MemoryOrb';

interface AmbientParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  phase: number;
  colorIndex: number;
  rotation: number;
  rotationSpeed: number;
}

interface LivingTreeStageProps {
  trips: Trip[];
  selectedTripId: string;
  theme: ThemeMode;
  onSelectTrip: (tripId: string) => void;
}

function createAmbientParticles(
  width: number,
  height: number,
  count: number
): AmbientParticle[] {
  const particles: AmbientParticle[] = [];
  for (let i = 0; i < count; i += 1) {
    const seed = (i + 1) * 9301 + 49297;
    const r1 = ((seed * 37) % 1000) / 1000;
    const r2 = ((seed * 73) % 1000) / 1000;
    const r3 = ((seed * 131) % 1000) / 1000;
    particles.push({
      x: r1 * width,
      y: r2 * height * 0.85,
      vx: -0.2 + r3 * 0.44,
      vy: 0.14 + r1 * 0.32,
      size: 2.4 + r2 * 3.4,
      phase: r3 * Math.PI * 2,
      colorIndex: i % 3,
      rotation: r1 * Math.PI * 2,
      rotationSpeed: (r2 - 0.5) * 0.025,
    });
  }
  return particles;
}

function renderStaticBackdrop(
  offscreen: HTMLCanvasElement,
  geo: TreeGeometry,
  width: number,
  height: number,
  dpr: number,
  themeMode: ThemeMode
) {
  offscreen.width = Math.round(width * dpr);
  offscreen.height = Math.round(height * dpr);
  const ctx = offscreen.getContext('2d');
  if (!ctx) {
    return;
  }

  const palette = THEME_DEFINITIONS[themeMode].canvas;
  const isNight = themeMode === 'night';

  ctx.save();
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, width, height);

  // 1. Atmospheric sky gradient
  const bgGrad = ctx.createLinearGradient(0, 0, 0, height);
  bgGrad.addColorStop(0, palette.skyTop);
  bgGrad.addColorStop(0.58, palette.skyMid);
  bgGrad.addColorStop(1, palette.skyBottom);
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, width, height);

  // 2. Soft radial mist / moonlight behind canopy
  const glowX = geo.trunkBaseX;
  const glowY = height * 0.38;
  const glowRadius = Math.max(width, height) * 0.48;
  const mistGrad = ctx.createRadialGradient(
    glowX,
    glowY,
    18,
    glowX,
    glowY,
    glowRadius
  );
  mistGrad.addColorStop(0, palette.mistGlow);
  mistGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = mistGrad;
  ctx.fillRect(0, 0, width, height);

  // 3. Soft diagonal morning sunbeams or subtle moonbeam shafts
  const beamCount = isNight ? 2 : 3;
  for (let b = 0; b < beamCount; b += 1) {
    const beamX = width * (0.48 + b * 0.16);
    const beamWidth = width * (0.09 + b * 0.02);
    const beamGrad = ctx.createLinearGradient(
      beamX,
      0,
      beamX - 180,
      height * 0.85
    );
    beamGrad.addColorStop(0, palette.sunbeamColor);
    beamGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = beamGrad;
    ctx.beginPath();
    ctx.moveTo(beamX, 0);
    ctx.lineTo(beamX + beamWidth, 0);
    ctx.lineTo(beamX + beamWidth - 210, height * 0.9);
    ctx.lineTo(beamX - 210, height * 0.9);
    ctx.closePath();
    ctx.fill();
  }

  // 4. Soft organic mossy ground mound under trunk base
  const moundGrad = ctx.createRadialGradient(
    geo.trunkBaseX,
    geo.trunkBaseY + 6,
    8,
    geo.trunkBaseX,
    geo.trunkBaseY + 6,
    Math.min(width * 0.24, 240)
  );
  moundGrad.addColorStop(
    0,
    isNight ? 'rgba(24, 52, 54, 0.45)' : 'rgba(130, 152, 118, 0.28)'
  );
  moundGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = moundGrad;
  ctx.beginPath();
  ctx.ellipse(
    geo.trunkBaseX,
    geo.trunkBaseY + 2,
    Math.min(width * 0.22, 220),
    34,
    0,
    0,
    Math.PI * 2
  );
  ctx.fill();

  // 5. Smoothly tapered organic trunk and multi-level branches
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const seg of geo.branches) {
    const startW = seg.thickness;
    const endW =
      seg.depth === 0 ? seg.thickness * 0.72 : Math.max(1.2, seg.thickness * 0.62);
    const steps = seg.depth <= 1 ? 14 : 6;

    const branchGrad = ctx.createLinearGradient(seg.x1, seg.y1, seg.x2, seg.y2);
    branchGrad.addColorStop(0, palette.trunkDark);
    branchGrad.addColorStop(1, palette.trunkLight);
    ctx.strokeStyle = branchGrad;

    let prevX = seg.x1;
    let prevY = seg.y1;
    for (let s = 1; s <= steps; s += 1) {
      const t = s / steps;
      const omt = 1 - t;
      const nx = omt * omt * seg.x1 + 2 * omt * t * seg.cx + t * t * seg.x2;
      const ny = omt * omt * seg.y1 + 2 * omt * t * seg.cy + t * t * seg.y2;
      ctx.lineWidth = startW + (endW - startW) * t;
      ctx.beginPath();
      ctx.moveTo(prevX, prevY);
      ctx.lineTo(nx, ny);
      ctx.stroke();
      prevX = nx;
      prevY = ny;
    }

    if (seg.depth === 0) {
      ctx.strokeStyle = palette.barkHighlight;
      ctx.lineWidth = Math.max(1.2, seg.thickness * 0.12);
      ctx.beginPath();
      ctx.moveTo(seg.x1 - seg.thickness * 0.18, seg.y1);
      ctx.quadraticCurveTo(
        seg.cx - seg.thickness * 0.15,
        seg.cy,
        seg.x2 - endW * 0.14,
        seg.y2
      );
      ctx.stroke();
    }
  }

  ctx.restore();
}

export function LivingTreeStage({
  trips,
  selectedTripId,
  theme,
  onSelectTrip,
}: LivingTreeStageProps) {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const backdropCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const orbRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const geometryRef = useRef<TreeGeometry | null>(null);
  const particlesRef = useRef<AmbientParticle[]>([]);
  const themeRef = useRef<ThemeMode>(theme);
  const reducedMotionRef = useRef<boolean>(false);
  const parallaxTargetRef = useRef({ x: 0, y: 0 });
  const parallaxCurrentRef = useRef({ x: 0, y: 0 });
  const rebuildBackdropRef = useRef<(() => void) | null>(null);
  const [stageSize, setStageSize] = useState({ width: 1200, height: 820 });

  themeRef.current = theme;
  const isCompact = stageSize.width < 960;

  useEffect(() => {
    const container = stageRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) {
      return;
    }

    if (!backdropCanvasRef.current) {
      backdropCanvasRef.current = document.createElement('canvas');
    }

    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    reducedMotionRef.current = mediaQuery.matches;

    let rafId = 0;
    let timerId = 0;
    let startTime = performance.now();
    let currentWidth = Math.max(320, container.clientWidth);
    let currentHeight = Math.max(460, container.clientHeight);
    let dpr = Math.min(window.devicePixelRatio || 1, 1.5);

    const refreshStaticLayer = () => {
      const geo = geometryRef.current;
      const backdrop = backdropCanvasRef.current;
      if (!geo || !backdrop) {
        return;
      }
      renderStaticBackdrop(
        backdrop,
        geo,
        currentWidth,
        currentHeight,
        dpr,
        themeRef.current
      );
    };

    const rebuildScene = (w: number, h: number) => {
      currentWidth = Math.max(320, w);
      currentHeight = Math.max(460, h);
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);

      canvas.width = Math.round(currentWidth * dpr);
      canvas.height = Math.round(currentHeight * dpr);
      canvas.style.width = `${currentWidth}px`;
      canvas.style.height = `${currentHeight}px`;

      const compact = currentWidth < 960;
      geometryRef.current = generateTreeGeometry(
        currentWidth,
        currentHeight,
        trips.length,
        compact
      );
      const particleCount = compact ? 14 : 26;
      particlesRef.current = createAmbientParticles(
        currentWidth,
        currentHeight,
        particleCount
      );
      refreshStaticLayer();
      setStageSize((prev) =>
        prev.width === currentWidth && prev.height === currentHeight
          ? prev
          : { width: currentWidth, height: currentHeight }
      );
    };

    const drawFrame = (now: number) => {
      const ctx = canvas.getContext('2d');
      const geo = geometryRef.current;
      const backdrop = backdropCanvasRef.current;
      if (!ctx || !geo || !backdrop) {
        return;
      }

      const reduced = reducedMotionRef.current;
      const timeSec = reduced ? 0 : (now - startTime) / 1000;
      const palette = THEME_DEFINITIONS[themeRef.current].canvas;
      const isNight = themeRef.current === 'night';

      if (reduced) {
        parallaxCurrentRef.current.x = 0;
        parallaxCurrentRef.current.y = 0;
      } else {
        parallaxCurrentRef.current.x +=
          (parallaxTargetRef.current.x - parallaxCurrentRef.current.x) * 0.08;
        parallaxCurrentRef.current.y +=
          (parallaxTargetRef.current.y - parallaxCurrentRef.current.y) * 0.08;
      }

      const px = parallaxCurrentRef.current.x;
      const py = parallaxCurrentRef.current.y;

      ctx.save();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      // 1. Blit pre-rendered static sky, sunbeams, trunk, and multi-level branches
      ctx.drawImage(backdrop, 0, 0, currentWidth, currentHeight);

      // 2. Layered translucent watercolor foliage canopy batched by tone
      for (let tone = 0; tone < palette.leafTones.length; tone += 1) {
        ctx.fillStyle = palette.leafTones[tone];
        ctx.beginPath();
        for (const leaf of geo.leaves) {
          if (leaf.toneIndex !== tone) {
            continue;
          }
          const swayX = reduced
            ? 0
            : Math.sin(timeSec * leaf.speed + leaf.phase) * leaf.swayAmp;
          const swayY = reduced
            ? 0
            : Math.cos(timeSec * leaf.speed * 0.8 + leaf.phase) *
              (leaf.swayAmp * 0.45);
          const lx = leaf.x + swayX + px * 0.7;
          const ly = leaf.y + swayY + py * 0.6;
          const rot =
            leaf.angle +
            (reduced ? 0 : Math.sin(timeSec * 0.85 + leaf.phase) * 0.1);
          const startX = lx + Math.cos(rot) * leaf.radiusX;
          const startY = ly + Math.sin(rot) * leaf.radiusX;
          ctx.moveTo(startX, startY);
          ctx.ellipse(lx, ly, leaf.radiusX, leaf.radiusY, rot, 0, Math.PI * 2);
        }
        ctx.fill();
      }

      // 3. Synchronized glowing filaments & DOM MemoryOrb transforms
      const compactNow = currentWidth < 960;
      const orbHalfWidth = compactNow ? 72 : 84;
      const orbHeight = compactNow ? 112 : 122;

      for (let i = 0; i < geo.anchors.length; i += 1) {
        const anchor = geo.anchors[i];
        const pos = computeOrbPosition(anchor, timeSec, px, py, reduced, {
          width: currentWidth,
          height: currentHeight,
          orbHalfWidth,
          orbHeight,
        });

        const midX = (pos.tipX + pos.orbX) * 0.5;
        const midY = (pos.tipY + pos.orbY) * 0.5;

        ctx.strokeStyle = palette.filamentGlow;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(pos.tipX, pos.tipY);
        ctx.quadraticCurveTo(midX, midY + 4, pos.orbX, pos.orbY + 8);
        ctx.stroke();

        ctx.strokeStyle = palette.filamentColor;
        ctx.lineWidth = 1.15;
        ctx.beginPath();
        ctx.moveTo(pos.tipX, pos.tipY);
        ctx.quadraticCurveTo(midX, midY + 4, pos.orbX, pos.orbY + 8);
        ctx.stroke();

        ctx.fillStyle = palette.filamentGlow;
        ctx.beginPath();
        ctx.arc(pos.tipX, pos.tipY, 3.4, 0, Math.PI * 2);
        ctx.fill();

        const orbEl = orbRefs.current[i];
        if (orbEl) {
          orbEl.style.transform = `translate3d(${(pos.orbX - orbHalfWidth).toFixed(1)}px, ${pos.orbY.toFixed(1)}px, 0)`;
        }
      }

      // 4. Drifting morning petals or glowing twilight fireflies
      for (const p of particlesRef.current) {
        if (!reduced) {
          if (isNight) {
            p.x += Math.sin(timeSec * 0.7 + p.phase) * 0.45 + p.vx * 0.35;
            p.y += Math.cos(timeSec * 0.6 + p.phase) * 0.35 - 0.1;
          } else {
            p.x += p.vx * 1.4 + Math.sin(timeSec * 0.8 + p.phase) * 0.32;
            p.y += p.vy * 1.4;
            p.rotation += p.rotationSpeed;
          }
          if (p.y > currentHeight + 12) {
            p.y = -10;
            p.x = (p.x + currentWidth * 0.37) % currentWidth;
          } else if (p.y < -12) {
            p.y = currentHeight * 0.85;
          }
          if (p.x > currentWidth + 12) p.x = -8;
          if (p.x < -12) p.x = currentWidth + 8;
        }

        const drawX = p.x + px * 0.5;
        const drawY = p.y + py * 0.5;

        if (isNight) {
          const pulse = reduced
            ? 0.78
            : 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(timeSec * 2.1 + p.phase));
          ctx.globalAlpha = pulse * 0.32;
          ctx.fillStyle = palette.particleColors[p.colorIndex];
          ctx.beginPath();
          ctx.arc(drawX, drawY, p.size * 2.5, 0, Math.PI * 2);
          ctx.fill();

          ctx.globalAlpha = pulse;
          ctx.beginPath();
          ctx.arc(drawX, drawY, p.size * 0.85, 0, Math.PI * 2);
          ctx.fill();
          ctx.globalAlpha = 1;
        } else {
          ctx.fillStyle = palette.particleColors[p.colorIndex];
          ctx.beginPath();
          ctx.ellipse(
            drawX,
            drawY,
            p.size * 1.4,
            p.size * 0.72,
            p.rotation,
            0,
            Math.PI * 2
          );
          ctx.fill();
        }
      }

      ctx.restore();
    };

    const stopLoop = () => {
      cancelAnimationFrame(rafId);
      window.clearTimeout(timerId);
    };

    const startLoop = () => {
      stopLoop();
      if (reducedMotionRef.current || document.hidden) {
        drawFrame(performance.now());
        return;
      }
      const tick = (now: number) => {
        drawFrame(now);
        timerId = window.setTimeout(() => {
          rafId = requestAnimationFrame(tick);
        }, 40);
      };
      rafId = requestAnimationFrame(tick);
    };

    const handlePointerMove = (event: PointerEvent) => {
      if (reducedMotionRef.current) {
        return;
      }
      const rect = container.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) {
        return;
      }
      const nx = ((event.clientX - rect.left) / rect.width - 0.5) * 2;
      const ny = ((event.clientY - rect.top) / rect.height - 0.5) * 2;
      parallaxTargetRef.current.x = Math.max(-1, Math.min(1, nx)) * 12;
      parallaxTargetRef.current.y = Math.max(-1, Math.min(1, ny)) * 7;
    };

    const handlePointerLeave = () => {
      parallaxTargetRef.current.x = 0;
      parallaxTargetRef.current.y = 0;
    };

    const handleMotionChange = (event: MediaQueryListEvent) => {
      reducedMotionRef.current = event.matches;
      startTime = performance.now();
      startLoop();
    };

    const handleVisibilityChange = () => {
      if (document.hidden) {
        stopLoop();
      } else {
        startLoop();
      }
    };

    rebuildBackdropRef.current = () => {
      refreshStaticLayer();
      drawFrame(performance.now());
    };

    rebuildScene(container.clientWidth, container.clientHeight);
    startLoop();

    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const { width, height } = entry.contentRect;
        if (width > 0 && height > 0) {
          rebuildScene(width, height);
          drawFrame(performance.now());
        }
      }
    });
    resizeObserver.observe(container);

    container.addEventListener('pointermove', handlePointerMove, {
      passive: true,
    });
    container.addEventListener('pointerleave', handlePointerLeave);
    mediaQuery.addEventListener('change', handleMotionChange);
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      rebuildBackdropRef.current = null;
      stopLoop();
      resizeObserver.disconnect();
      container.removeEventListener('pointermove', handlePointerMove);
      container.removeEventListener('pointerleave', handlePointerLeave);
      mediaQuery.removeEventListener('change', handleMotionChange);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [trips.length]);

  useEffect(() => {
    rebuildBackdropRef.current?.();
  }, [theme]);

  return (
    <div
      ref={stageRef}
      data-testid="living-tree-stage"
      data-theme={theme}
      className="relative h-[500px] w-full overflow-hidden lg:h-screen lg:min-h-[720px]"
    >
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        data-testid="living-tree-canvas"
        className="block h-full w-full"
      />

      <div
        aria-label="旅树上的记忆灯球"
        className="pointer-events-none absolute inset-0"
      >
        {trips.map((trip, index) => (
          <div key={trip.id} className="pointer-events-auto">
            <MemoryOrb
              ref={(el) => {
                orbRefs.current[index] = el;
              }}
              trip={trip}
              isSelected={trip.id === selectedTripId}
              isCompact={isCompact}
              onSelect={onSelectTrip}
            />
          </div>
        ))}
      </div>
    </div>
  );
}
