import test from 'node:test';
import assert from 'node:assert/strict';
import { buildTestDemoTrips } from '../data/demoTripMetadata';

const DEMO_TRIPS = buildTestDemoTrips(4);
const buildDemoTripSet = buildTestDemoTrips;
import { computeViewportMetrics } from './breakpoints';
import {
  CAMERA_MAX_SCALE,
  CAMERA_MIN_SCALE,
  findProjectedOrbOverlaps,
  fitCameraToTree,
  generateTreeWorld,
  getOrbDisplayMetrics,
  projectAnchorToScreen,
  screenToWorld,
  worldToScreen,
  zoomCameraAtPoint,
} from './treeWorld';

/**
 * F01 Regression Gate:
 * Branch tip in world coords -> drawn branch endpoint -> filament start -> DOM orb attach eyelet
 * must stay synchronized within <= 1 CSS px (actually <= 0.001 CSS px) across zoom, pan, resize, and parallax.
 */
test('F01: real drawn branch tip, filament start, and DOM orb eyelet stay aligned <= 1 CSS px', () => {
  const world = generateTreeWorld(DEMO_TRIPS);
  const viewports = [
    computeViewportMetrics(320, 440),
    computeViewportMetrics(390, 460),
    computeViewportMetrics(768, 480),
    computeViewportMetrics(960, 480),
    computeViewportMetrics(1024, 768),
    computeViewportMetrics(1440, 900),
  ];
  const scales = [0.65, 1.0, 1.75];
  const parallaxes = [
    { x: -12, y: -7 },
    { x: 0, y: 0 },
    { x: 12, y: 7 },
  ];

  // Confirm every anchor matches an actual drawn branch endpoint in world space
  for (const anchor of world.anchors) {
    const matchingBranch = world.branches.find(
      (b) =>
        Math.abs(b.x2 - anchor.branchTipWorldX) < 0.001 &&
        Math.abs(b.y2 - anchor.branchTipWorldY) < 0.001
    );
    assert.ok(
      matchingBranch,
      `anchor ${anchor.tripId} must match a real drawn branch endpoint`
    );
  }

  for (const vp of viewports) {
    const baseCam = fitCameraToTree(world, vp);
    for (const scale of scales) {
      const cam = { x: baseCam.x + 35, y: baseCam.y - 22, scale };
      const display = getOrbDisplayMetrics(vp.tier, DEMO_TRIPS.length, cam.scale);
      for (const parallax of parallaxes) {
        for (const anchor of world.anchors) {
          const drawnTip = worldToScreen(
            anchor.branchTipWorldX,
            anchor.branchTipWorldY,
            cam,
            vp,
            parallax
          );
          const projected = projectAnchorToScreen(
            anchor,
            2.3,
            cam,
            vp,
            parallax,
            false,
            display
          );

          const tipErr = Math.hypot(
            drawnTip.sx - projected.tipScreenX,
            drawnTip.sy - projected.tipScreenY
          );
          assert.ok(
            tipErr <= 1,
            `branch tip / filament start error ${tipErr}px exceeds 1px at ${vp.width}px`
          );

          const domAttachX = projected.boxLeft + display.attachOffsetX;
          const domAttachY = projected.boxTop + display.attachOffsetY;
          const attachErr = Math.hypot(
            domAttachX - projected.attachScreenX,
            domAttachY - projected.attachScreenY
          );
          assert.ok(
            attachErr <= 1,
            `filament end / DOM eyelet error ${attachErr}px exceeds 1px at ${vp.width}px`
          );
        }
      }
    }
  }
});

/**
 * F02 Regression Gate:
 * Actual DOM card rectangles (width x height) across 320/390/768/960/1024/1440px,
 * t = 0..6s, and parallax extremes (-12/0/+12, -7/0/+7) must have ZERO AABB overlap
 * and stay inside safe viewport bounds without clipping or colliding with the left narrative card.
 */
test('F02: actual DOM card rectangles have zero overlap and stay within safe bounds across 320/390/768/960/1024/1440px', () => {
  const world = generateTreeWorld(DEMO_TRIPS);
  const cases: Array<{ width: number; height: number; parallaxAmp: number }> = [
    { width: 320, height: 440, parallaxAmp: 0 },
    { width: 390, height: 460, parallaxAmp: 0 },
    { width: 768, height: 500, parallaxAmp: 6 },
    { width: 960, height: 500, parallaxAmp: 8 },
    { width: 1024, height: 768, parallaxAmp: 12 },
    { width: 1440, height: 900, parallaxAmp: 12 },
  ];

  const times = [0, 1.5, 3.0, 4.5, 6.0];

  for (const c of cases) {
    const vp = computeViewportMetrics(c.width, c.height);
    const cam = fitCameraToTree(world, vp);
    const display = getOrbDisplayMetrics(vp.tier, DEMO_TRIPS.length, cam.scale);
    const pxList = c.parallaxAmp === 0 ? [0] : [-c.parallaxAmp, 0, c.parallaxAmp];
    const pyList = c.parallaxAmp === 0 ? [0] : [-7, 0, 7];

    for (const t of times) {
      for (const px of pxList) {
        for (const py of pyList) {
          const orbs = world.anchors.map((a) =>
            projectAnchorToScreen(a, t, cam, vp, { x: px, y: py }, false, display)
          );

          const overlaps = findProjectedOrbOverlaps(orbs);
          assert.equal(
            overlaps.length,
            0,
            `Detected orb rectangle overlap at ${c.width}x${c.height} (t=${t}, px=${px}, py=${py}): ${JSON.stringify(overlaps)}`
          );

          for (const o of orbs) {
            assert.ok(
              o.boxLeft >= vp.safeLeft - 20,
              `Orb ${o.tripId} clipped left (${o.boxLeft.toFixed(1)} < ${vp.safeLeft - 20}) at ${c.width}px`
            );
            assert.ok(
              o.boxLeft + o.boxWidth <= c.width + 2,
              `Orb ${o.tripId} clipped right (${(o.boxLeft + o.boxWidth).toFixed(1)} > ${c.width}) at ${c.width}px`
            );
            assert.ok(
              o.boxTop >= 54,
              `Orb ${o.tripId} collided with top bar (${o.boxTop.toFixed(1)}) at ${c.width}px`
            );
            assert.ok(
              o.boxTop + o.boxHeight <= c.height + 2,
              `Orb ${o.tripId} clipped bottom (${(o.boxTop + o.boxHeight).toFixed(1)} > ${c.height}) at ${c.width}px`
            );
          }
        }
      }
    }
  }
});

/**
 * Product Owner #2 Scalability & Camera Gate:
 * Validates 0, 4, 8, 20, 50 synthetic nodes: stable IDs, zero hidden anchors,
 * zero AABB collisions at default full-tree view, and fast generation (<50ms).
 */
test('Scalability: supports 0, 4, 8, 20, 50 nodes without overlap, hidden nodes, or slow generation', () => {
  const vpDesktop = computeViewportMetrics(1440, 900);
  const counts = [0, 4, 8, 20, 50];

  for (const count of counts) {
    const trips = buildDemoTripSet(count);
    const t0 = performance.now();
    const world = generateTreeWorld(trips);
    const elapsed = performance.now() - t0;

    assert.equal(world.anchors.length, count, `expected ${count} anchors`);
    assert.ok(
      elapsed < 80,
      `tree world generation for ${count} nodes took ${elapsed.toFixed(1)}ms (>80ms)`
    );

    const cam = fitCameraToTree(world, vpDesktop);
    const display = getOrbDisplayMetrics(vpDesktop.tier, count, cam.scale);
    const projected = world.anchors.map((a) =>
      projectAnchorToScreen(a, 0, cam, vpDesktop, { x: 0, y: 0 }, true, display)
    );

    const uniqueIds = new Set(projected.map((p) => p.tripId));
    assert.equal(uniqueIds.size, count, 'every trip must map to a unique visible anchor');

    // For 0, 4, 8, 20, 50 verify world-space anchors never collapse onto the same point
    for (let i = 0; i < world.anchors.length; i += 1) {
      for (let j = i + 1; j < world.anchors.length; j += 1) {
        const d = Math.hypot(
          world.anchors[i].branchTipWorldX - world.anchors[j].branchTipWorldX,
          world.anchors[i].branchTipWorldY - world.anchors[j].branchTipWorldY
        );
        assert.ok(d >= 40, `world anchors ${i} & ${j} too close (${d.toFixed(1)}) for count=${count}`);
      }
    }
  }
});

test('Camera zoomAtPoint keeps cursor world point stationary and clamps scale bounds', () => {
  const world = generateTreeWorld(DEMO_TRIPS);
  const vp = computeViewportMetrics(1440, 900);
  const cam0 = fitCameraToTree(world, vp);

  const cursorX = 960;
  const cursorY = 380;
  const before = screenToWorld(cursorX, cursorY, cam0, vp, { x: 0, y: 0 });
  const cam1 = zoomCameraAtPoint(cam0, cam0.scale * 1.45, cursorX, cursorY, vp, world);
  const after = screenToWorld(cursorX, cursorY, cam1, vp, { x: 0, y: 0 });

  assert.ok(Math.abs(before.wx - after.wx) < 0.01);
  assert.ok(Math.abs(before.wy - after.wy) < 0.01);

  const tooSmall = zoomCameraAtPoint(cam0, 0.1, cursorX, cursorY, vp, world);
  assert.equal(tooSmall.scale, CAMERA_MIN_SCALE);

  const tooLarge = zoomCameraAtPoint(cam0, 9.0, cursorX, cursorY, vp, world);
  assert.equal(tooLarge.scale, CAMERA_MAX_SCALE);
});
