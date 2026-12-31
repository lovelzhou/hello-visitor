import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Maximize2, Minus, Plus } from 'lucide-react';
import { THEME_DEFINITIONS } from '../theme/tokens';
import type {
  OrbDisplayMetrics,
  RenderedClusterNode,
  RenderedTreeNode,
  ThemeMode,
  TreeCamera,
  TreeWorld,
  Trip,
  ViewportMetrics,
} from '../types/trip';
import { computeViewportMetrics } from '../utils/breakpoints';
import {
  CAMERA_MAX_SCALE,
  CAMERA_MIN_SCALE,
  clampCamera,
  computeClusterZoomCamera,
  computeRenderedTreeNodes,
  DRAG_CLICK_THRESHOLD_PX,
  fitCameraToTree,
  generateTreeWorld,
  getOrbDisplayMetrics,
  zoomCameraAtPoint,
} from '../utils/treeWorld';
import { ClusterOrb, ClusterPopover } from './ClusterOrb';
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

interface StarPoint {
  xRatio: number;
  yRatio: number;
  radius: number;
  phase: number;
}

interface TreeBodyCache {
  canvas: HTMLCanvasElement;
  worldX: number;
  worldY: number;
  worldW: number;
  worldH: number;
  worldRef: TreeWorld | null;
  theme: ThemeMode | null;
}

interface LivingTreeStageProps {
  trips: Trip[];
  selectedTripId: string;
  activatingTripId: string | null;
  returningHighlightId: string | null;
  returningFocusId: string | null;
  savedCamera: TreeCamera | null;
  theme: ThemeMode;
  onCameraCommit: (camera: TreeCamera) => void;
  onClearSavedCamera: () => void;
  onReturnFocusHandled: () => void;
  onSelectTrip: (tripId: string) => void;
}

function createStars(count: number): StarPoint[] {
  const stars: StarPoint[] = [];
  for (let i = 0; i < count; i += 1) {
    const seed = (i + 1) * 7919 + 104729;
    const r1 = ((seed * 31) % 1000) / 1000;
    const r2 = ((seed * 67) % 1000) / 1000;
    const r3 = ((seed * 113) % 1000) / 1000;
    stars.push({
      xRatio: r1,
      yRatio: 0.04 + r2 * 0.44,
      radius: 0.7 + r3 * 1.25,
      phase: r3 * Math.PI * 2,
    });
  }
  return stars;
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
      vx: -14 + r3 * 30,
      vy: 10 + r1 * 22,
      size: 2.2 + r2 * 3.1,
      phase: r3 * Math.PI * 2,
      colorIndex: i % 3,
      rotation: r1 * Math.PI * 2,
      rotationSpeed: (r2 - 0.5) * 1.4,
    });
  }
  return particles;
}

function drawMountainRidge(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  baseYRatio: number,
  amplitude: number,
  peaks: Array<[number, number]>,
  fill: string
) {
  const baseY = height * baseYRatio;
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.moveTo(-40, height + 20);
  ctx.lineTo(-40, baseY);

  let prevX = -40;
  let prevY = baseY;
  for (const [rx, ry] of peaks) {
    const px = rx * width;
    const py = baseY - ry * amplitude;
    const midX = (prevX + px) * 0.5;
    ctx.quadraticCurveTo(prevX + (midX - prevX) * 0.8, prevY, midX, (prevY + py) * 0.5);
    ctx.quadraticCurveTo(px - (px - midX) * 0.6, py, px, py);
    prevX = px;
    prevY = py;
  }

  ctx.lineTo(width + 40, baseY + 12);
  ctx.lineTo(width + 40, height + 20);
  ctx.closePath();
  ctx.fill();
}

function renderLayeredLandscapeCache(
  cache: HTMLCanvasElement,
  width: number,
  height: number,
  dpr: number,
  themeMode: ThemeMode
) {
  const padX = 48;
  const fullW = width + padX * 2;
  cache.width = Math.round(fullW * dpr);
  cache.height = Math.round(height * dpr);
  const ctx = cache.getContext('2d');
  if (!ctx) return;

  const palette = THEME_DEFINITIONS[themeMode].canvas;
  const isNight = themeMode === 'night';

  ctx.save();
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, fullW, height);

  // L0: Atmospheric Sky Gradient
  const skyGrad = ctx.createLinearGradient(0, 0, 0, height);
  skyGrad.addColorStop(0, palette.skyTop);
  skyGrad.addColorStop(0.55, palette.skyMid);
  skyGrad.addColorStop(1, palette.skyBottom);
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, fullW, height);

  // L0b: Soft Celestial Halo (Morning Sun or Moonlit Mist)
  const celX = fullW * (isNight ? 0.87 : 0.78);
  const celY = height * (isNight ? 0.14 : 0.18);
  const haloR = Math.max(width, height) * 0.44;
  const haloGrad = ctx.createRadialGradient(celX, celY, 10, celX, celY, haloR);
  haloGrad.addColorStop(0, palette.sunOrMoonCore);
  haloGrad.addColorStop(0.35, palette.sunOrMoonHalo);
  haloGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = haloGrad;
  ctx.fillRect(0, 0, fullW, height);

  if (isNight) {
    ctx.save();
    ctx.translate(celX, celY);
    ctx.rotate(-0.35);
    ctx.fillStyle = 'rgba(246, 241, 224, 0.86)';
    ctx.beginPath();
    ctx.arc(0, 0, 13, 0.35 * Math.PI, 1.65 * Math.PI, false);
    ctx.quadraticCurveTo(
      -5,
      0,
      13 * Math.cos(0.35 * Math.PI),
      13 * Math.sin(0.35 * Math.PI)
    );
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // L1: Distant Mountain Silhouettes
  drawMountainRidge(
    ctx,
    fullW,
    height,
    0.72,
    height * 0.22,
    [
      [0.08, 0.42],
      [0.24, 0.78],
      [0.41, 0.36],
      [0.58, 0.92],
      [0.76, 0.64],
      [0.92, 0.85],
    ],
    palette.farMountain
  );

  // Horizon Valley Mist Veil
  const mistGrad = ctx.createLinearGradient(0, height * 0.56, 0, height * 0.82);
  mistGrad.addColorStop(0, 'rgba(0, 0, 0, 0)');
  mistGrad.addColorStop(0.45, palette.valleyMist);
  mistGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = mistGrad;
  ctx.fillRect(0, height * 0.54, fullW, height * 0.32);

  // L2: Midground Rolling Woodland Hills
  drawMountainRidge(
    ctx,
    fullW,
    height,
    0.82,
    height * 0.14,
    [
      [0.05, 0.35],
      [0.22, 0.62],
      [0.46, 0.32],
      [0.68, 0.74],
      [0.88, 0.52],
      [1.02, 0.38],
    ],
    palette.midMountain
  );

  // Morning diagonal warm sunbeams or gentle nocturnal moonlight shafts
  const beamCount = isNight ? 2 : 3;
  for (let b = 0; b < beamCount; b += 1) {
    const beamX = fullW * (0.46 + b * 0.15);
    const beamW = fullW * (0.08 + b * 0.018);
    const beamGrad = ctx.createLinearGradient(beamX, 0, beamX - 180, height * 0.85);
    beamGrad.addColorStop(0, palette.sunbeamColor);
    beamGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = beamGrad;
    ctx.beginPath();
    ctx.moveTo(beamX, 0);
    ctx.lineTo(beamX + beamW, 0);
    ctx.lineTo(beamX + beamW - 200, height * 0.88);
    ctx.lineTo(beamX - 200, height * 0.88);
    ctx.closePath();
    ctx.fill();
  }

  ctx.restore();
}

function renderTreeBranchesCache(
  cache: TreeBodyCache,
  world: TreeWorld,
  themeMode: ThemeMode
) {
  const pad = 64;
  const worldX = Math.floor(world.bounds.minX - pad);
  const worldY = Math.floor(world.bounds.minY - pad);
  const worldW = Math.ceil(world.bounds.width + pad * 2);
  const worldH = Math.ceil(world.bounds.height + pad * 2);
  const scale = worldW > 1800 ? 1 : 1.5;

  cache.canvas.width = Math.max(64, Math.round(worldW * scale));
  cache.canvas.height = Math.max(64, Math.round(worldH * scale));
  cache.worldX = worldX;
  cache.worldY = worldY;
  cache.worldW = worldW;
  cache.worldH = worldH;
  cache.worldRef = world;
  cache.theme = themeMode;

  const ctx = cache.canvas.getContext('2d');
  if (!ctx) return;

  const palette = THEME_DEFINITIONS[themeMode].canvas;
  ctx.save();
  ctx.setTransform(scale, 0, 0, scale, -worldX * scale, -worldY * scale);
  ctx.clearRect(worldX, worldY, worldW, worldH);

  // Subtle F09 time-band growth-ring guides & muted year labels along left side of tree world
  if (world.timeBands.length > 0) {
    const labelX = world.bounds.minX + 18;
    const guideRight = world.bounds.maxX - 28;
    ctx.save();
    ctx.font = '600 13px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.textBaseline = 'middle';
    for (const band of world.timeBands) {
      const y = band.worldYCenter;
      ctx.strokeStyle =
        themeMode === 'night'
          ? 'rgba(232, 193, 112, 0.10)'
          : 'rgba(47, 93, 80, 0.10)';
      ctx.lineWidth = 1;
      ctx.setLineDash([4, 6]);
      ctx.beginPath();
      ctx.moveTo(labelX + 54, y);
      ctx.lineTo(guideRight, y);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillStyle =
        themeMode === 'night'
          ? 'rgba(232, 193, 112, 0.52)'
          : 'rgba(47, 93, 80, 0.54)';
      ctx.fillText(band.label, labelX, y);
    }
    ctx.restore();
  }

  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const seg of world.branches) {
    const startW = seg.thickness;
    const endW =
      seg.depth === 0 ? seg.thickness * 0.72 : Math.max(1.4, seg.thickness * 0.64);
    const steps = seg.depth <= 1 ? 8 : 3;

    ctx.strokeStyle = seg.depth <= 1 ? palette.trunkDark : palette.trunkLight;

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

function drawWorldMeadow(
  ctx: CanvasRenderingContext2D,
  world: TreeWorld,
  themeMode: ThemeMode
) {
  const palette = THEME_DEFINITIONS[themeMode].canvas;
  const spanX = Math.max(2400, world.canopyRadius * 5.2);

  const meadowGrad = ctx.createLinearGradient(0, -32, 0, 320);
  meadowGrad.addColorStop(0, palette.meadowTop);
  meadowGrad.addColorStop(0.55, palette.meadowBottom);
  meadowGrad.addColorStop(1, palette.meadowBottom);
  ctx.fillStyle = meadowGrad;
  ctx.beginPath();
  ctx.moveTo(-spanX, 520);
  ctx.lineTo(-spanX, 64);
  ctx.bezierCurveTo(-spanX * 0.42, 42, -320, -18, 0, -16);
  ctx.bezierCurveTo(320, -14, spanX * 0.42, 46, spanX, 68);
  ctx.lineTo(spanX, 520);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle =
    themeMode === 'night'
      ? 'rgba(130, 176, 174, 0.14)'
      : 'rgba(255, 252, 240, 0.42)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-spanX * 0.55, 40);
  ctx.bezierCurveTo(-300, -17, -140, -16, 0, -16);
  ctx.bezierCurveTo(140, -16, 300, -14, spanX * 0.55, 44);
  ctx.stroke();

  const shadowRadiusX = Math.max(175, world.canopyRadius * 0.62);
  const shadowGrad = ctx.createRadialGradient(0, 6, 12, 0, 6, shadowRadiusX);
  shadowGrad.addColorStop(0, palette.groundShadow);
  shadowGrad.addColorStop(0.7, palette.groundShadow);
  shadowGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = shadowGrad;
  ctx.beginPath();
  ctx.ellipse(0, 8, shadowRadiusX, 26, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = palette.grassBlade;
  ctx.lineWidth = 1.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  for (let i = -12; i <= 12; i += 1) {
    const gx = i * 32 + ((i * 19) % 13);
    const gy = 3 + Math.min(28, (gx * gx) / 14000);
    const gh = 9 + ((Math.abs(i) * 7) % 10);
    ctx.moveTo(gx, gy);
    ctx.quadraticCurveTo(
      gx + (i % 2 === 0 ? 4 : -4),
      gy - gh * 0.6,
      gx + (i % 2 === 0 ? 7 : -6),
      gy - gh
    );
  }
  ctx.stroke();
}

function getNodesSignature(nodes: RenderedTreeNode[]): string {
  return nodes.map((n) => `${n.kind}:${n.id}`).join('|');
}

export function LivingTreeStage({
  trips,
  selectedTripId,
  activatingTripId,
  returningHighlightId,
  returningFocusId,
  savedCamera,
  theme,
  onCameraCommit,
  onClearSavedCamera,
  onReturnFocusHandled,
  onSelectTrip,
}: LivingTreeStageProps) {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const landscapeCacheRef = useRef<HTMLCanvasElement | null>(null);
  const treeCacheRef = useRef<TreeBodyCache | null>(null);
  // Stable ID -> DOM element mapping (never relies on array indices!)
  const nodeDomRefs = useRef<Map<string, HTMLButtonElement>>(new Map());
  const particlesRef = useRef<AmbientParticle[]>([]);
  const starsRef = useRef<StarPoint[]>(createStars(34));

  const themeRef = useRef<ThemeMode>(theme);
  themeRef.current = theme;

  const onCameraCommitRef = useRef(onCameraCommit);
  onCameraCommitRef.current = onCameraCommit;

  const reducedMotionRef = useRef<boolean>(false);
  const finePointerRef = useRef<boolean>(true);
  const parallaxTargetRef = useRef({ x: 0, y: 0 });
  const parallaxCurrentRef = useRef({ x: 0, y: 0 });

  const world = useMemo(() => generateTreeWorld(trips), [trips]);
  const worldRef = useRef<TreeWorld>(world);
  worldRef.current = world;

  const tripById = useMemo(() => {
    const map = new Map<string, Trip>();
    for (const trip of trips) {
      map.set(trip.id, trip);
    }
    return map;
  }, [trips]);

  const viewportRef = useRef<ViewportMetrics>(computeViewportMetrics(1200, 820));
  const initialCamera = savedCamera
    ? clampCamera(savedCamera, world)
    : fitCameraToTree(world, viewportRef.current);
  const cameraRef = useRef<TreeCamera>(initialCamera);
  const cameraTargetRef = useRef<TreeCamera | null>(null);
  const hasRestoredCameraRef = useRef<boolean>(savedCamera !== null);
  const needsDrawRef = useRef<boolean>(true);

  const activePointersRef = useRef<Map<number, { x: number; y: number }>>(new Map());
  const dragOriginRef = useRef<{ x: number; y: number; camX: number; camY: number } | null>(null);
  const pinchStateRef = useRef<{ dist: number; scale: number; midX: number; midY: number } | null>(null);
  const didDragRef = useRef<boolean>(false);
  const suppressClickUntilRef = useRef<number>(0);
  const wheelCommitTimerRef = useRef<number | null>(null);

  const [viewportMetrics, setViewportMetrics] = useState<ViewportMetrics>(
    viewportRef.current
  );
  const [zoomPercent, setZoomPercent] = useState<number>(() =>
    Math.round(initialCamera.scale * 100)
  );
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const [renderedNodes, setRenderedNodes] = useState<RenderedTreeNode[]>(() =>
    computeRenderedTreeNodes(
      world,
      0,
      initialCamera,
      viewportRef.current,
      { x: 0, y: 0 },
      true
    )
  );
  const renderedSigRef = useRef<string>(getNodesSignature(renderedNodes));
  const [activeCluster, setActiveCluster] = useState<RenderedClusterNode | null>(null);

  const currentOrbDisplay = useMemo<OrbDisplayMetrics>(
    () =>
      getOrbDisplayMetrics(
        viewportMetrics.tier,
        trips.length,
        zoomPercent / 100
      ),
    [viewportMetrics.tier, trips.length, zoomPercent]
  );

  const shouldSuppressClick = useCallback(
    () => performance.now() < suppressClickUntilRef.current,
    []
  );

  const syncRenderedTopology = useCallback(
    (nodes: RenderedTreeNode[], scale: number) => {
      const pct = Math.round(scale * 100);
      setZoomPercent((prev) => (prev === pct ? prev : pct));
      const sig = getNodesSignature(nodes);
      if (renderedSigRef.current !== sig) {
        renderedSigRef.current = sig;
        setRenderedNodes(nodes);
      }
    },
    []
  );

  const handleResetCamera = useCallback(() => {
    setActiveCluster(null);
    onClearSavedCamera();
    const target = fitCameraToTree(worldRef.current, viewportRef.current);
    if (reducedMotionRef.current) {
      cameraRef.current = target;
      cameraTargetRef.current = null;
      onCameraCommitRef.current({ ...target });
      const nodes = computeRenderedTreeNodes(
        worldRef.current,
        0,
        target,
        viewportRef.current,
        { x: 0, y: 0 },
        true
      );
      syncRenderedTopology(nodes, target.scale);
    } else {
      cameraTargetRef.current = target;
      onCameraCommitRef.current({ ...target });
    }
    needsDrawRef.current = true;
  }, [onClearSavedCamera, syncRenderedTopology]);

  const handleZoomByFactor = useCallback(
    (factor: number) => {
      const vp = viewportRef.current;
      const baseCam = cameraTargetRef.current ?? cameraRef.current;
      const next = zoomCameraAtPoint(
        baseCam,
        baseCam.scale * factor,
        vp.focalX,
        vp.focalY,
        vp,
        worldRef.current,
        parallaxCurrentRef.current
      );
      onCameraCommitRef.current({ ...next });
      if (reducedMotionRef.current) {
        cameraRef.current = next;
        cameraTargetRef.current = null;
        const nodes = computeRenderedTreeNodes(
          worldRef.current,
          0,
          next,
          vp,
          { x: 0, y: 0 },
          true
        );
        syncRenderedTopology(nodes, next.scale);
      } else {
        cameraTargetRef.current = next;
      }
      needsDrawRef.current = true;
    },
    [syncRenderedTopology]
  );

  const handleZoomIntoCluster = useCallback(
    (cluster: RenderedClusterNode) => {
      const vp = viewportRef.current;
      const next = computeClusterZoomCamera(
        cluster,
        vp,
        worldRef.current,
        cameraRef.current.scale
      );
      onCameraCommitRef.current({ ...next });
      if (reducedMotionRef.current) {
        cameraRef.current = next;
        cameraTargetRef.current = null;
        const nodes = computeRenderedTreeNodes(
          worldRef.current,
          0,
          next,
          vp,
          { x: 0, y: 0 },
          true
        );
        syncRenderedTopology(nodes, next.scale);
      } else {
        cameraTargetRef.current = next;
      }
      needsDrawRef.current = true;
    },
    [syncRenderedTopology]
  );

  // When trip dataset changes (e.g. CRUD add/delete or demoCount), refresh world & fit if no saved camera
  const prevTripSignatureRef = useRef<string>(
    trips.map((t) => `${t.id}:${t.date}`).join(',')
  );
  useEffect(() => {
    const nextSig = trips.map((t) => `${t.id}:${t.date}`).join(',');
    if (prevTripSignatureRef.current !== nextSig) {
      prevTripSignatureRef.current = nextSig;
      setActiveCluster(null);
      const nextCam = fitCameraToTree(world, viewportRef.current);
      cameraRef.current = nextCam;
      cameraTargetRef.current = null;
      const nodes = computeRenderedTreeNodes(
        world,
        0,
        nextCam,
        viewportRef.current,
        { x: 0, y: 0 },
        reducedMotionRef.current
      );
      syncRenderedTopology(nodes, nextCam.scale);
      needsDrawRef.current = true;
    }
  }, [trips, world, syncRenderedTopology]);

  // Restore keyboard focus cleanly to the returned orb (or its cluster) when returning from Workbench
  useEffect(() => {
    if (!returningFocusId) {
      return;
    }
    const raf = requestAnimationFrame(() => {
      let targetBtn = nodeDomRefs.current.get(returningFocusId);
      if (!targetBtn) {
        const containingCluster = renderedNodes.find(
          (n) => n.kind === 'cluster' && n.tripIds.includes(returningFocusId)
        );
        if (containingCluster) {
          targetBtn = nodeDomRefs.current.get(containingCluster.id);
        }
      }
      targetBtn?.focus({ preventScroll: true });
      onReturnFocusHandled();
    });
    return () => cancelAnimationFrame(raf);
  }, [returningFocusId, renderedNodes, onReturnFocusHandled]);

  // Refresh landscape cache on theme change without resetting camera or selection
  useEffect(() => {
    const cache = landscapeCacheRef.current;
    const vp = viewportRef.current;
    if (cache) {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      renderLayeredLandscapeCache(cache, vp.width, vp.height, dpr, theme);
    }
    needsDrawRef.current = true;
  }, [theme]);

  useEffect(() => {
    const container = stageRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) {
      return;
    }

    if (!landscapeCacheRef.current) {
      landscapeCacheRef.current = document.createElement('canvas');
    }
    if (!treeCacheRef.current) {
      treeCacheRef.current = {
        canvas: document.createElement('canvas'),
        worldX: 0,
        worldY: 0,
        worldW: 1,
        worldH: 1,
        worldRef: null,
        theme: null,
      };
    }

    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    const pointerQuery = window.matchMedia('(pointer: fine)');
    reducedMotionRef.current = motionQuery.matches;
    finePointerRef.current = pointerQuery.matches;

    let rafId = 0;
    let lastNow = performance.now();
    let idleAccumSec = 0;
    let elapsedSec = 0;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const updateSize = (w: number, h: number, isFirstMeasure: boolean) => {
      const safeW = Math.max(320, Math.round(w));
      const safeH = Math.max(360, Math.round(h));
      dpr = Math.min(window.devicePixelRatio || 1, 2);

      canvas.width = Math.round(safeW * dpr);
      canvas.height = Math.round(safeH * dpr);
      canvas.style.width = `${safeW}px`;
      canvas.style.height = `${safeH}px`;

      const prevVp = viewportRef.current;
      const nextVp = computeViewportMetrics(safeW, safeH);
      viewportRef.current = nextVp;
      setViewportMetrics((prev) =>
        prev.width === nextVp.width && prev.height === nextVp.height
          ? prev
          : nextVp
      );

      // Preserve restored camera on initial mount after returning from Workbench!
      if (isFirstMeasure && hasRestoredCameraRef.current) {
        cameraRef.current = clampCamera(cameraRef.current, worldRef.current);
      } else if (
        !isFirstMeasure &&
        prevVp.width === nextVp.width &&
        prevVp.height === nextVp.height
      ) {
        cameraRef.current = clampCamera(cameraRef.current, worldRef.current);
      } else {
        const fitted = fitCameraToTree(worldRef.current, nextVp);
        cameraRef.current = fitted;
        cameraTargetRef.current = null;
      }

      const nodes = computeRenderedTreeNodes(
        worldRef.current,
        elapsedSec,
        cameraRef.current,
        nextVp,
        parallaxCurrentRef.current,
        reducedMotionRef.current
      );
      syncRenderedTopology(nodes, cameraRef.current.scale);

      if (landscapeCacheRef.current) {
        renderLayeredLandscapeCache(
          landscapeCacheRef.current,
          safeW,
          safeH,
          dpr,
          themeRef.current
        );
      }

      const particleCount =
        nextVp.tier === 'mobile' ? 14 : themeRef.current === 'night' ? 24 : 16;
      particlesRef.current = createAmbientParticles(safeW, safeH, particleCount);
      needsDrawRef.current = true;
    };

    const drawFrame = (dt: number) => {
      const ctx = canvas.getContext('2d');
      const landscape = landscapeCacheRef.current;
      const vp = viewportRef.current;
      const currWorld = worldRef.current;
      if (!ctx || !landscape) {
        return;
      }

      const reduced = reducedMotionRef.current;
      const isNight = themeRef.current === 'night';
      const palette = THEME_DEFINITIONS[themeRef.current].canvas;

      if (cameraTargetRef.current) {
        const target = cameraTargetRef.current;
        const k = 1 - Math.exp(-10 * dt);
        const cam = cameraRef.current;
        cam.x += (target.x - cam.x) * k;
        cam.y += (target.y - cam.y) * k;
        cam.scale += (target.scale - cam.scale) * k;

        if (
          Math.abs(target.x - cam.x) < 0.3 &&
          Math.abs(target.y - cam.y) < 0.3 &&
          Math.abs(target.scale - cam.scale) < 0.002
        ) {
          cameraRef.current = { ...target };
          cameraTargetRef.current = null;
        }
      }

      if (reduced || !finePointerRef.current || vp.tier === 'mobile') {
        parallaxCurrentRef.current.x = 0;
        parallaxCurrentRef.current.y = 0;
      } else {
        const damp = 1 - Math.exp(-6.5 * dt);
        parallaxCurrentRef.current.x +=
          (parallaxTargetRef.current.x - parallaxCurrentRef.current.x) * damp;
        parallaxCurrentRef.current.y +=
          (parallaxTargetRef.current.y - parallaxCurrentRef.current.y) * damp;
      }

      const px = parallaxCurrentRef.current.x;
      const py = parallaxCurrentRef.current.y;
      const cam = cameraRef.current;

      ctx.save();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      // L0–L2: Blit cached multi-layer atmospheric landscape
      const bgShiftX = Math.max(-36, Math.min(36, -cam.x * 0.04 + px * 0.25));
      ctx.drawImage(landscape, -48 + bgShiftX, 0, vp.width + 96, vp.height);

      // Sparse calm twinkling stars in Night theme
      if (isNight) {
        ctx.fillStyle = palette.starColor;
        for (const star of starsRef.current) {
          const twinkle = reduced
            ? 0.65
            : 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(elapsedSec * 1.2 + star.phase));
          ctx.globalAlpha = twinkle * 0.72;
          ctx.beginPath();
          ctx.arc(
            star.xRatio * vp.width + px * 0.12,
            star.yRatio * vp.height + py * 0.08,
            star.radius,
            0,
            Math.PI * 2
          );
          ctx.fill();
        }
        ctx.globalAlpha = 1;
      }

      // L3: World-space meadow, cached trunk/branches/year-bands & watercolor foliage
      ctx.save();
      ctx.translate(vp.focalX + px, vp.focalY + py);
      ctx.scale(cam.scale, cam.scale);
      ctx.translate(-cam.x, -cam.y);

      drawWorldMeadow(ctx, currWorld, themeRef.current);

      const treeCache = treeCacheRef.current;
      if (treeCache) {
        if (
          treeCache.worldRef !== currWorld ||
          treeCache.theme !== themeRef.current
        ) {
          renderTreeBranchesCache(treeCache, currWorld, themeRef.current);
        }
        ctx.drawImage(
          treeCache.canvas,
          treeCache.worldX,
          treeCache.worldY,
          treeCache.worldW,
          treeCache.worldH
        );
      }

      const leafStep =
        currWorld.leaves.length > 260 ||
        (vp.tier === 'mobile' && currWorld.leaves.length > 160)
          ? 2
          : 1;
      for (let tone = 0; tone < palette.leafTones.length; tone += 1) {
        ctx.fillStyle = palette.leafTones[tone];
        ctx.beginPath();
        for (let idx = 0; idx < currWorld.leaves.length; idx += leafStep) {
          const leaf = currWorld.leaves[idx];
          if (leaf.toneIndex !== tone) continue;
          const swayX = reduced
            ? 0
            : Math.sin(elapsedSec * leaf.speed + leaf.phase) * leaf.swayAmp;
          const swayY = reduced
            ? 0
            : Math.cos(elapsedSec * leaf.speed * 0.8 + leaf.phase) *
              (leaf.swayAmp * 0.45);
          const lx = leaf.x + swayX;
          const ly = leaf.y + swayY;
          const rot =
            leaf.angle +
            (reduced ? 0 : Math.sin(elapsedSec * 0.85 + leaf.phase) * 0.09);
          const sx = lx + Math.cos(rot) * leaf.radiusX;
          const sy = ly + Math.sin(rot) * leaf.radiusX;
          ctx.moveTo(sx, sy);
          ctx.ellipse(lx, ly, leaf.radiusX, leaf.radiusY, rot, 0, Math.PI * 2);
        }
        ctx.fill();
      }
      ctx.restore();

      // L4: Real-rectangle collision-free rendered nodes (singles + clusters) + exact filament synchronization
      const nodes = computeRenderedTreeNodes(
        currWorld,
        elapsedSec,
        cam,
        vp,
        { x: px, y: py },
        reduced
      );
      syncRenderedTopology(nodes, cam.scale);

      for (const node of nodes) {
        const midX = (node.tipScreenX + node.attachScreenX) * 0.5;
        const midY = (node.tipScreenY + node.attachScreenY) * 0.5;

        ctx.strokeStyle = palette.filamentGlow;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(node.tipScreenX, node.tipScreenY);
        ctx.quadraticCurveTo(midX, midY + 4, node.attachScreenX, node.attachScreenY);
        ctx.stroke();

        ctx.strokeStyle = palette.filamentColor;
        ctx.lineWidth = 1.15;
        ctx.beginPath();
        ctx.moveTo(node.tipScreenX, node.tipScreenY);
        ctx.quadraticCurveTo(midX, midY + 4, node.attachScreenX, node.attachScreenY);
        ctx.stroke();

        ctx.fillStyle = palette.filamentGlow;
        ctx.beginPath();
        ctx.arc(node.tipScreenX, node.tipScreenY, 3.2, 0, Math.PI * 2);
        ctx.fill();

        const domEl = nodeDomRefs.current.get(node.id);
        if (domEl) {
          domEl.style.transform = `translate3d(${node.boxLeft.toFixed(1)}px, ${node.boxTop.toFixed(1)}px, 0)`;
        }
      }

      // L5: Ambient Petals (Morning) or Fireflies (Night), strictly dt-driven
      for (const p of particlesRef.current) {
        if (!reduced && dt > 0) {
          if (isNight) {
            p.x += (Math.sin(elapsedSec * 0.65 + p.phase) * 14 + p.vx * 0.35) * dt;
            p.y += (Math.cos(elapsedSec * 0.55 + p.phase) * 11 - 4) * dt;
          } else {
            p.x += (p.vx + Math.sin(elapsedSec * 0.8 + p.phase) * 10) * dt;
            p.y += p.vy * dt;
            p.rotation += p.rotationSpeed * dt;
          }
          if (p.y > vp.height + 12) {
            p.y = -10;
            p.x = (p.x + vp.width * 0.37) % vp.width;
          } else if (p.y < -12) {
            p.y = vp.height * 0.85;
          }
          if (p.x > vp.width + 12) p.x = -8;
          if (p.x < -12) p.x = vp.width + 8;
        }

        const drawX = p.x + px * 0.55;
        const drawY = p.y + py * 0.55;

        if (isNight) {
          const pulse = reduced
            ? 0.72
            : 0.32 + 0.68 * (0.5 + 0.5 * Math.sin(elapsedSec * 2.0 + p.phase));
          ctx.globalAlpha = pulse * 0.3;
          ctx.fillStyle = palette.particleColors[p.colorIndex];
          ctx.beginPath();
          ctx.arc(drawX, drawY, p.size * 2.6, 0, Math.PI * 2);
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

    const tick = (now: number) => {
      if (document.hidden) {
        rafId = 0;
        return;
      }
      const dt = Math.min(0.05, Math.max(0, (now - lastNow) / 1000));
      lastNow = now;

      if (reducedMotionRef.current) {
        if (needsDrawRef.current || cameraTargetRef.current) {
          needsDrawRef.current = false;
          drawFrame(dt);
        }
        rafId = 0;
        return;
      }

      const activeInteraction =
        needsDrawRef.current ||
        cameraTargetRef.current !== null ||
        dragOriginRef.current !== null ||
        pinchStateRef.current !== null;

      idleAccumSec += dt;
      if (activeInteraction || idleAccumSec >= 0.032) {
        const stepDt = Math.min(0.05, idleAccumSec);
        idleAccumSec = 0;
        needsDrawRef.current = false;
        elapsedSec += stepDt;
        drawFrame(stepDt);
      }

      rafId = requestAnimationFrame(tick);
    };

    const ensureLoop = () => {
      if (document.hidden) return;
      if (reducedMotionRef.current) {
        drawFrame(0);
        return;
      }
      if (!rafId) {
        lastNow = performance.now();
        rafId = requestAnimationFrame(tick);
      }
    };

    const handlePointerDown = (event: PointerEvent) => {
      const targetEl = event.target as HTMLElement | null;
      if (targetEl?.closest('[data-canvas-control="true"]')) {
        return;
      }

      activePointersRef.current.set(event.pointerId, {
        x: event.clientX,
        y: event.clientY,
      });

      if (activePointersRef.current.size === 1) {
        cameraTargetRef.current = null;
        didDragRef.current = false;
        dragOriginRef.current = {
          x: event.clientX,
          y: event.clientY,
          camX: cameraRef.current.x,
          camY: cameraRef.current.y,
        };
      } else if (activePointersRef.current.size === 2) {
        const pts = Array.from(activePointersRef.current.values());
        const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
        pinchStateRef.current = {
          dist: Math.max(10, dist),
          scale: cameraRef.current.scale,
          midX: (pts[0].x + pts[1].x) * 0.5,
          midY: (pts[0].y + pts[1].y) * 0.5,
        };
        didDragRef.current = true;
      }
    };

    const handlePointerMove = (event: PointerEvent) => {
      const rect = container.getBoundingClientRect();

      if (
        !dragOriginRef.current &&
        finePointerRef.current &&
        !reducedMotionRef.current &&
        rect.width > 0 &&
        rect.height > 0
      ) {
        const nx = ((event.clientX - rect.left) / rect.width - 0.5) * 2;
        const ny = ((event.clientY - rect.top) / rect.height - 0.5) * 2;
        parallaxTargetRef.current.x = Math.max(-1, Math.min(1, nx)) * 12;
        parallaxTargetRef.current.y = Math.max(-1, Math.min(1, ny)) * 7;
      }

      if (!activePointersRef.current.has(event.pointerId)) {
        return;
      }
      activePointersRef.current.set(event.pointerId, {
        x: event.clientX,
        y: event.clientY,
      });

      if (activePointersRef.current.size === 2 && pinchStateRef.current) {
        const pts = Array.from(activePointersRef.current.values());
        const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
        const factor = dist / pinchStateRef.current.dist;
        const midX = (pts[0].x + pts[1].x) * 0.5 - rect.left;
        const midY = (pts[0].y + pts[1].y) * 0.5 - rect.top;
        const nextCam = zoomCameraAtPoint(
          cameraRef.current,
          pinchStateRef.current.scale * factor,
          midX,
          midY,
          viewportRef.current,
          worldRef.current,
          parallaxCurrentRef.current
        );
        cameraRef.current = nextCam;
        needsDrawRef.current = true;
        if (reducedMotionRef.current) drawFrame(0);
        return;
      }

      if (dragOriginRef.current && activePointersRef.current.size === 1) {
        const dx = event.clientX - dragOriginRef.current.x;
        const dy = event.clientY - dragOriginRef.current.y;
        const dist = Math.hypot(dx, dy);

        if (!didDragRef.current && dist >= DRAG_CLICK_THRESHOLD_PX) {
          didDragRef.current = true;
          setIsDragging(true);
        }

        if (didDragRef.current) {
          const scale = cameraRef.current.scale;
          cameraRef.current = clampCamera(
            {
              x: dragOriginRef.current.camX - dx / scale,
              y: dragOriginRef.current.camY - dy / scale,
              scale,
            },
            worldRef.current
          );
          needsDrawRef.current = true;
          if (reducedMotionRef.current) drawFrame(0);
        }
      }
    };

    const handlePointerUpOrCancel = (event: PointerEvent) => {
      const wasActive = activePointersRef.current.delete(event.pointerId);
      if (!wasActive) {
        return;
      }

      if (didDragRef.current) {
        // Suppress accidental click right after drag/pinch; on pointercancel release cleanly without blocking later clicks
        suppressClickUntilRef.current =
          event.type === 'pointercancel' ? 0 : performance.now() + 140;
        onCameraCommitRef.current({ ...cameraRef.current });
      }
      if (activePointersRef.current.size < 2) {
        pinchStateRef.current = null;
      }
      if (activePointersRef.current.size === 0) {
        dragOriginRef.current = null;
        didDragRef.current = false;
        setIsDragging(false);
      }
    };

    const handlePointerLeave = () => {
      parallaxTargetRef.current.x = 0;
      parallaxTargetRef.current.y = 0;
    };

    const handleWheel = (event: WheelEvent) => {
      const rect = container.getBoundingClientRect();
      const sx = event.clientX - rect.left;
      const sy = event.clientY - rect.top;
      const zoomFactor = event.deltaY < 0 ? 1.12 : 0.89;
      cameraTargetRef.current = null;
      const nextCam = zoomCameraAtPoint(
        cameraRef.current,
        cameraRef.current.scale * zoomFactor,
        sx,
        sy,
        viewportRef.current,
        worldRef.current,
        parallaxCurrentRef.current
      );
      if (nextCam.scale !== cameraRef.current.scale) {
        event.preventDefault();
        cameraRef.current = nextCam;
        needsDrawRef.current = true;
        if (reducedMotionRef.current) drawFrame(0);
        if (wheelCommitTimerRef.current !== null) {
          window.clearTimeout(wheelCommitTimerRef.current);
        }
        wheelCommitTimerRef.current = window.setTimeout(() => {
          wheelCommitTimerRef.current = null;
          onCameraCommitRef.current({ ...cameraRef.current });
        }, 120);
      }
    };

    const handleMotionChange = (event: MediaQueryListEvent) => {
      reducedMotionRef.current = event.matches;
      if (event.matches) {
        cancelAnimationFrame(rafId);
        rafId = 0;
        drawFrame(0);
      } else {
        ensureLoop();
      }
    };

    const handleVisibilityChange = () => {
      if (document.hidden) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      } else {
        ensureLoop();
      }
    };

    updateSize(container.clientWidth, container.clientHeight, true);
    ensureLoop();

    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const { width, height } = entry.contentRect;
        if (width > 0 && height > 0) {
          updateSize(width, height, false);
          drawFrame(0);
        }
      }
    });
    resizeObserver.observe(container);

    container.addEventListener('pointerdown', handlePointerDown);
    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    window.addEventListener('pointerup', handlePointerUpOrCancel);
    window.addEventListener('pointercancel', handlePointerUpOrCancel);
    container.addEventListener('pointerleave', handlePointerLeave);
    container.addEventListener('wheel', handleWheel, { passive: false });
    motionQuery.addEventListener('change', handleMotionChange);
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      cancelAnimationFrame(rafId);
      if (wheelCommitTimerRef.current !== null) {
        window.clearTimeout(wheelCommitTimerRef.current);
      }
      resizeObserver.disconnect();
      container.removeEventListener('pointerdown', handlePointerDown);
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUpOrCancel);
      window.removeEventListener('pointercancel', handlePointerUpOrCancel);
      container.removeEventListener('pointerleave', handlePointerLeave);
      container.removeEventListener('wheel', handleWheel);
      motionQuery.removeEventListener('change', handleMotionChange);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [syncRenderedTopology]);

  // Synchronize newly mounted single/cluster DOM node transforms immediately (also supports reduced-motion static repaint)
  useEffect(() => {
    for (const node of renderedNodes) {
      const domEl = nodeDomRefs.current.get(node.id);
      if (domEl) {
        domEl.style.transform = `translate3d(${node.boxLeft.toFixed(1)}px, ${node.boxTop.toFixed(1)}px, 0)`;
      }
    }
    if (!reducedMotionRef.current) return;
    const canvas = canvasRef.current;
    const landscape = landscapeCacheRef.current;
    if (!canvas || !landscape) return;

    const vp = viewportRef.current;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    renderLayeredLandscapeCache(landscape, vp.width, vp.height, dpr, theme);
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const cam = cameraRef.current;
    const currWorld = worldRef.current;
    const palette = THEME_DEFINITIONS[theme].canvas;

    ctx.save();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.drawImage(landscape, -48, 0, vp.width + 96, vp.height);
    ctx.save();
    ctx.translate(vp.focalX, vp.focalY);
    ctx.scale(cam.scale, cam.scale);
    ctx.translate(-cam.x, -cam.y);
    drawWorldMeadow(ctx, currWorld, theme);
    const treeCache = treeCacheRef.current;
    if (treeCache) {
      if (treeCache.worldRef !== currWorld || treeCache.theme !== theme) {
        renderTreeBranchesCache(treeCache, currWorld, theme);
      }
      ctx.drawImage(
        treeCache.canvas,
        treeCache.worldX,
        treeCache.worldY,
        treeCache.worldW,
        treeCache.worldH
      );
    }
    for (let tone = 0; tone < palette.leafTones.length; tone += 1) {
      ctx.fillStyle = palette.leafTones[tone];
      ctx.beginPath();
      for (const leaf of currWorld.leaves) {
        if (leaf.toneIndex !== tone) continue;
        const sx = leaf.x + Math.cos(leaf.angle) * leaf.radiusX;
        const sy = leaf.y + Math.sin(leaf.angle) * leaf.radiusX;
        ctx.moveTo(sx, sy);
        ctx.ellipse(leaf.x, leaf.y, leaf.radiusX, leaf.radiusY, leaf.angle, 0, Math.PI * 2);
      }
      ctx.fill();
    }
    ctx.restore();

    for (const node of renderedNodes) {
      ctx.strokeStyle = palette.filamentColor;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(node.tipScreenX, node.tipScreenY);
      ctx.lineTo(node.attachScreenX, node.attachScreenY);
      ctx.stroke();
    }
    ctx.restore();
  }, [theme, world, renderedNodes]);

  const atMinZoom = zoomPercent <= Math.round(CAMERA_MIN_SCALE * 100) + 1;
  const atMaxZoom = zoomPercent >= Math.round(CAMERA_MAX_SCALE * 100) - 1;

  const activeClusterTrips = useMemo(() => {
    if (!activeCluster) return [];
    return activeCluster.tripIds
      .map((id) => tripById.get(id))
      .filter((t): t is Trip => Boolean(t));
  }, [activeCluster, tripById]);

  return (
    <div
      ref={stageRef}
      data-testid="living-tree-stage"
      data-theme={theme}
      data-zoom={zoomPercent}
      data-cam-x={Math.round(cameraRef.current.x)}
      data-cam-y={Math.round(cameraRef.current.y)}
      data-node-count={trips.length}
      data-rendered-count={renderedNodes.length}
      style={{ touchAction: 'none' }}
      className={`relative h-[460px] w-full overflow-hidden select-none sm:h-[500px] lg:h-screen lg:min-h-[700px] ${
        isDragging ? 'cursor-grabbing' : 'cursor-grab'
      }`}
    >
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        data-testid="living-tree-canvas"
        className="block h-full w-full"
      />

      {/* Synchronized World-Space DOM Memory Orbs & Expandable Chronological Clusters (keyed by stable ID) */}
      <div
        aria-label="旅树上的记忆灯球"
        className="pointer-events-none absolute inset-0"
      >
        {renderedNodes.map((node) => {
          if (node.kind === 'single') {
            const trip = tripById.get(node.tripId);
            if (!trip) return null;
            return (
              <div key={node.id} className="pointer-events-auto">
                <MemoryOrb
                  ref={(el) => {
                    if (el) {
                      nodeDomRefs.current.set(node.id, el);
                    } else {
                      nodeDomRefs.current.delete(node.id);
                    }
                  }}
                  trip={trip}
                  theme={theme}
                  display={currentOrbDisplay}
                  isSelected={trip.id === selectedTripId}
                  isActivating={trip.id === activatingTripId}
                  isReturningHighlight={trip.id === returningHighlightId}
                  shouldSuppressClick={shouldSuppressClick}
                  onSelect={onSelectTrip}
                />
              </div>
            );
          }

          const members = node.tripIds
            .map((id) => tripById.get(id))
            .filter((t): t is Trip => Boolean(t));

          return (
            <div key={node.id} className="pointer-events-auto">
              <ClusterOrb
                ref={(el) => {
                  if (el) {
                    nodeDomRefs.current.set(node.id, el);
                  } else {
                    nodeDomRefs.current.delete(node.id);
                  }
                }}
                cluster={node}
                memberTrips={members}
                isSelected={node.tripIds.includes(selectedTripId)}
                shouldSuppressClick={shouldSuppressClick}
                onExpandCluster={(c) => setActiveCluster(c)}
              />
            </div>
          );
        })}
      </div>

      {/* Empty state whisper when 0 journeys */}
      {trips.length === 0 && (
        <div className="pointer-events-none absolute inset-x-0 bottom-16 flex justify-center px-4 lg:left-[424px]">
          <p className="rounded-full border border-[var(--tt-border-subtle)] px-4 py-1.5 text-xs text-[var(--tt-text-secondary)] tt-glass-l1">
            枝芽初萌 · 暂无旅程记录，等待种下第一段远方
          </p>
        </div>
      )}

      {/* Fixed Map-Style Zoom & Full-Tree Reset Toolbar */}
      <div
        data-canvas-control="true"
        role="toolbar"
        aria-label="画布视角缩放控制"
        className="absolute bottom-3 right-3 z-20 flex items-center gap-1 rounded-2xl border border-[var(--tt-border-subtle)] p-1 shadow-[var(--tt-shadow-soft)] tt-glass-l1 sm:bottom-5 sm:right-6"
      >
        <button
          type="button"
          onClick={() => handleZoomByFactor(0.84)}
          disabled={atMinZoom}
          aria-label="缩小画布"
          className="tt-interactive flex h-11 w-11 items-center justify-center rounded-xl text-[var(--tt-text-primary)] hover:bg-[var(--tt-surface-2)] disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
        >
          <Minus className="h-4 w-4" aria-hidden="true" />
        </button>

        <span
          aria-live="polite"
          className="min-w-[46px] text-center font-mono text-xs font-medium text-[var(--tt-text-secondary)] tabular-nums"
        >
          {zoomPercent}%
        </span>

        <button
          type="button"
          onClick={() => handleZoomByFactor(1.2)}
          disabled={atMaxZoom}
          aria-label="放大画布"
          className="tt-interactive flex h-11 w-11 items-center justify-center rounded-xl text-[var(--tt-text-primary)] hover:bg-[var(--tt-surface-2)] disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
        </button>

        <span
          aria-hidden="true"
          className="mx-0.5 h-5 w-px bg-[var(--tt-border-subtle)]"
        />

        <button
          type="button"
          onClick={handleResetCamera}
          aria-label="回到全树视角"
          className="tt-interactive inline-flex h-11 items-center gap-1.5 rounded-xl px-3 text-xs font-medium text-[var(--tt-text-primary)] hover:bg-[var(--tt-surface-2)] cursor-pointer whitespace-nowrap"
        >
          <Maximize2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span className="hidden sm:inline">回到全树</span>
        </button>
      </div>

      {/* Accessible Expandable Cluster Member List */}
      <ClusterPopover
        cluster={activeCluster}
        memberTrips={activeClusterTrips}
        theme={theme}
        onClose={() => setActiveCluster(null)}
        onZoomIntoCluster={handleZoomIntoCluster}
        onSelectTrip={onSelectTrip}
      />
    </div>
  );
}
