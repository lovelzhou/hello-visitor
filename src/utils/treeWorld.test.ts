import test from 'node:test';
import assert from 'node:assert/strict';
import { buildTestDemoTrips } from '../data/demoTripMetadata';
import { computeViewportMetrics } from './breakpoints';
const TEST_DEMO_TRIPS = buildTestDemoTrips(4);
import {
  CAMERA_MAX_SCALE,
  CAMERA_MIN_SCALE,
  computeClusterZoomCamera,
  computeRenderedTreeNodes,
  findBoxOverlaps,
  findProjectedOrbOverlaps,
  fitCameraToTree,
  generateTreeWorld,
  getOrbDisplayMetrics,
  projectAnchorToScreen,
  screenToWorld,
  worldToScreen,
  zoomCameraAtPoint,
} from './treeWorld';
import type { RenderedClusterNode, Trip } from '../types/trip';

test('F01: real drawn branch tip, filament start, and DOM orb eyelet stay aligned <= 1 CSS px', () => {
  const world = generateTreeWorld(TEST_DEMO_TRIPS);
  const viewports = [
    computeViewportMetrics(320, 460),
    computeViewportMetrics(390, 460),
    computeViewportMetrics(768, 500),
    computeViewportMetrics(960, 500),
    computeViewportMetrics(1024, 768),
    computeViewportMetrics(1440, 900),
  ];

  for (const vp of viewports) {
    const baseCam = fitCameraToTree(world, vp);
    const cameras = [
      baseCam,
      zoomCameraAtPoint(baseCam, baseCam.scale * 1.45, vp.focalX, vp.focalY, vp, world),
      { ...baseCam, x: baseCam.x + 120, y: baseCam.y - 60 },
    ];

    for (const cam of cameras) {
      const display = getOrbDisplayMetrics(vp.tier, world.anchors.length, cam.scale);
      for (const parallax of [
        { x: 0, y: 0 },
        { x: 12, y: -7 },
        { x: -12, y: 7 },
      ]) {
        for (const anchor of world.anchors) {
          const matchingBranch = world.branches.find(
            (b) =>
              Math.abs(b.x2 - anchor.branchTipWorldX) < 0.001 &&
              Math.abs(b.y2 - anchor.branchTipWorldY) < 0.001
          );
          assert.ok(
            matchingBranch,
            `Anchor ${anchor.tripId} must attach to an actual drawn branch endpoint`
          );

          const branchScreenTip = worldToScreen(
            matchingBranch.x2,
            matchingBranch.y2,
            cam,
            vp,
            parallax
          );
          const proj = projectAnchorToScreen(
            anchor,
            1.7,
            cam,
            vp,
            parallax,
            false,
            display
          );

          const tipErr = Math.hypot(
            proj.tipScreenX - branchScreenTip.sx,
            proj.tipScreenY - branchScreenTip.sy
          );
          assert.ok(tipErr <= 1, `Branch tip drift ${tipErr}px > 1 CSS px`);

          const eyeletX = proj.boxLeft + display.attachOffsetX;
          const eyeletY = proj.boxTop + display.attachOffsetY;
          const eyeletErr = Math.hypot(
            eyeletX - proj.attachScreenX,
            eyeletY - proj.attachScreenY
          );
          assert.ok(eyeletErr <= 1, `DOM eyelet drift ${eyeletErr}px > 1 CSS px`);
        }
      }
    }
  }
});

test('F02: classic 4 demo orbs have zero overlaps, zero clusters, and stay inside viewport across 320/390/768/960/1024/1440px', () => {
  const world = generateTreeWorld(TEST_DEMO_TRIPS);
  const cases = [
    { width: 320, height: 460 },
    { width: 390, height: 460 },
    { width: 768, height: 500 },
    { width: 960, height: 500 },
    { width: 1024, height: 768 },
    { width: 1440, height: 900 },
  ];

  for (const { width, height } of cases) {
    const vp = computeViewportMetrics(width, height);
    const cam = fitCameraToTree(world, vp);
    const display = getOrbDisplayMetrics(vp.tier, world.anchors.length, cam.scale);
    const parallaxCases =
      vp.tier === 'mobile'
        ? [{ x: 0, y: 0 }]
        : [
            { x: 0, y: 0 },
            { x: 12, y: 7 },
            { x: -12, y: -7 },
          ];

    for (const t of [0, 1.5, 3.0, 4.5, 6.0]) {
      for (const parallax of parallaxCases) {
        const rendered = computeRenderedTreeNodes(
          world,
          t,
          cam,
          vp,
          parallax,
          false
        );
        assert.equal(
          rendered.length,
          4,
          `4-trip showcase should render 4 unclustered orbs at ${width}x${height}`
        );
        assert.ok(
          rendered.every((n) => n.kind === 'single'),
          `All 4 showcase orbs should remain unclustered at ${width}x${height}`
        );

        const projected = world.anchors.map((a) =>
          projectAnchorToScreen(a, t, cam, vp, parallax, false, display)
        );
        const overlaps = findProjectedOrbOverlaps(projected, 0);
        assert.equal(
          overlaps.length,
          0,
          `Overlap at ${width}x${height} t=${t}: ${JSON.stringify(overlaps)}`
        );

        for (const p of projected) {
          assert.ok(
            p.boxLeft >= 0 && p.boxLeft + p.boxWidth <= width,
            `Orb ${p.tripId} clipped horizontally at ${width}x${height}: [${p.boxLeft}, ${p.boxLeft + p.boxWidth}]`
          );
          assert.ok(
            p.boxTop >= 0 && p.boxTop + p.boxHeight <= height,
            `Orb ${p.tripId} clipped vertically at ${width}x${height}: [${p.boxTop}, ${p.boxTop + p.boxHeight}]`
          );
        }
      }
    }
  }
});

test('F09: chronological layout is input-order invariant, places oldest near root & newest near crown, orders left-to-right, and supports historical backfill & same-day ID tie-breaks', () => {
  // 1. Input-order invariance (reversed & shuffled arrays yield identical coordinates)
  const wOriginal = generateTreeWorld(TEST_DEMO_TRIPS);
  const wReversed = generateTreeWorld([...TEST_DEMO_TRIPS].reverse());
  const wShuffled = generateTreeWorld([
    TEST_DEMO_TRIPS[2],
    TEST_DEMO_TRIPS[0],
    TEST_DEMO_TRIPS[3],
    TEST_DEMO_TRIPS[1],
  ]);

  assert.deepEqual(
    wOriginal.anchors.map((a) => [a.tripId, a.branchTipWorldX, a.branchTipWorldY, a.bandId]),
    wReversed.anchors.map((a) => [a.tripId, a.branchTipWorldX, a.branchTipWorldY, a.bandId])
  );
  assert.deepEqual(
    wOriginal.anchors.map((a) => [a.tripId, a.branchTipWorldX, a.branchTipWorldY, a.bandId]),
    wShuffled.anchors.map((a) => [a.tripId, a.branchTipWorldX, a.branchTipWorldY, a.bandId])
  );

  // 2. Oldest (2025) sits lower (larger Y, closer to trunk base 0) than newest (2026)
  const qingdao = wOriginal.anchors.find((a) => a.tripId === 'demo-qingdao-sea')!;
  const sichuan = wOriginal.anchors.find((a) => a.tripId === 'demo-sichuan-autumn')!;
  const quanzhou = wOriginal.anchors.find((a) => a.tripId === 'demo-quanzhou-lanterns')!;
  const changbai = wOriginal.anchors.find((a) => a.tripId === 'demo-changbai-snow')!;

  assert.ok(qingdao.branchTipWorldY > quanzhou.branchTipWorldY);
  assert.ok(sichuan.branchTipWorldY > changbai.branchTipWorldY);
  // Within same year row, left -> right strictly follows date ascending
  assert.ok(qingdao.branchTipWorldX < sichuan.branchTipWorldX);
  assert.ok(quanzhou.branchTipWorldX < changbai.branchTipWorldX);

  // 3. Historical backfill + same-day two trips (stable ID tie-break)
  const historicalTrip: Trip = {
    ...TEST_DEMO_TRIPS[0],
    id: 'backfill-dali-2024',
    title: '大理苍山',
    date: '2024-05-01',
    year: 2024,
    isDemo: false,
  };
  const sameDayA: Trip = {
    ...TEST_DEMO_TRIPS[0],
    id: 'trip-2025-08-20-a',
    title: '同日清晨',
    date: '2025-08-20',
    year: 2025,
    isDemo: false,
  };
  const sameDayB: Trip = {
    ...TEST_DEMO_TRIPS[0],
    id: 'trip-2025-08-20-b',
    title: '同日黄昏',
    date: '2025-08-20',
    year: 2025,
    isDemo: false,
  };

  // Deliberately append out-of-order (B before A, 2024 at end)
  const withBackfill = generateTreeWorld([
    ...TEST_DEMO_TRIPS,
    sameDayB,
    historicalTrip,
    sameDayA,
  ]);

  const a2024 = withBackfill.anchors.find((a) => a.tripId === historicalTrip.id)!;
  const aQingdao = withBackfill.anchors.find((a) => a.tripId === 'demo-qingdao-sea')!;
  const aSameA = withBackfill.anchors.find((a) => a.tripId === sameDayA.id)!;
  const aSameB = withBackfill.anchors.find((a) => a.tripId === sameDayB.id)!;
  const aSichuan = withBackfill.anchors.find((a) => a.tripId === 'demo-sichuan-autumn')!;
  const aChangbai = withBackfill.anchors.find((a) => a.tripId === 'demo-changbai-snow')!;

  // 2024 historical backfill enters lowest time band near root (larger Y than 2025 & 2026)
  assert.ok(a2024.branchTipWorldY > aQingdao.branchTipWorldY);
  assert.ok(aQingdao.branchTipWorldY > aChangbai.branchTipWorldY);
  // Within 2025 row: 07-18 < 08-20 (a) < 08-20 (b) < 10-12 left-to-right
  assert.ok(aQingdao.branchTipWorldX < aSameA.branchTipWorldX);
  assert.ok(aSameA.branchTipWorldX < aSameB.branchTipWorldX);
  assert.ok(aSameB.branchTipWorldX < aSichuan.branchTipWorldX);
});

test('Dense scalability (0/4/8/20/50) at 390px & 1440px: 0 real-rectangle overlaps, 0 default-fit clipping, 100% member conservation, and expandable clusters', () => {
  const counts = [0, 4, 8, 20, 50];
  const viewports = [
    computeViewportMetrics(390, 460),
    computeViewportMetrics(1440, 900),
  ];

  for (const count of counts) {
    const trips = buildTestDemoTrips(count);
    const t0 = performance.now();
    const world = generateTreeWorld(trips);
    const elapsedMs = performance.now() - t0;

    assert.equal(world.anchors.length, count);
    assert.ok(elapsedMs < 80, `Tree generation for ${count} nodes took ${elapsedMs.toFixed(1)}ms`);

    const expectedIds = new Set(trips.map((t) => t.id));

    for (const vp of viewports) {
      const fitCam = fitCameraToTree(world, vp);

      // Test default full-tree view AND zoomed-in view
      const testCameras = [
        { label: 'fit', cam: fitCam, checkClip: true },
        {
          label: 'zoomed-1.6x',
          cam: zoomCameraAtPoint(fitCam, fitCam.scale * 1.6, vp.focalX, vp.focalY, vp, world),
          checkClip: false,
        },
      ];

      for (const { label, cam, checkClip } of testCameras) {
        const rendered = computeRenderedTreeNodes(
          world,
          0,
          cam,
          vp,
          { x: 0, y: 0 },
          true
        );

        // 1. ZERO real-rectangle pairwise overlap across ALL rendered singles + clusters
        const overlaps = findBoxOverlaps(rendered, 0);
        assert.equal(
          overlaps.length,
          0,
          `Real-rect overlap for count=${count} at ${vp.width}x${vp.height} (${label}): ${JSON.stringify(overlaps)}`
        );

        // 2. 100% trip ID conservation across singles + clusters
        const coveredIds = new Set<string>();
        for (const node of rendered) {
          if (node.kind === 'single') {
            assert.ok(!coveredIds.has(node.tripId), `Duplicate single ${node.tripId}`);
            coveredIds.add(node.tripId);
          } else {
            assert.equal(node.count, node.tripIds.length);
            assert.ok(node.count >= 2);
            assert.ok(node.minDate <= node.maxDate);
            assert.ok(node.dateRangeLabel.length > 0);
            for (const id of node.tripIds) {
              assert.ok(!coveredIds.has(id), `Duplicate cluster member ${id}`);
              coveredIds.add(id);
            }
          }
        }
        assert.equal(
          coveredIds.size,
          expectedIds.size,
          `Member conservation failed for count=${count} at ${vp.width}x${vp.height}`
        );

        // 3. Default full-tree fit keeps every rendered node inside viewport bounds (0 clipping)
        if (checkClip) {
          for (const node of rendered) {
            assert.ok(
              node.boxLeft >= -1 && node.boxLeft + node.boxWidth <= vp.width + 1,
              `Node ${node.id} clipped horizontally at ${vp.width}x${vp.height} (count=${count}): [${node.boxLeft.toFixed(1)}, ${(node.boxLeft + node.boxWidth).toFixed(1)}]`
            );
            assert.ok(
              node.boxTop >= -1 && node.boxTop + node.boxHeight <= vp.height + 1,
              `Node ${node.id} clipped vertically at ${vp.width}x${vp.height} (count=${count}): [${node.boxTop.toFixed(1)}, ${(node.boxTop + node.boxHeight).toFixed(1)}]`
            );
          }
        }

        // 4. Verify cluster zoom helper produces a higher-scale valid camera
        const firstCluster = rendered.find(
          (n): n is RenderedClusterNode => n.kind === 'cluster'
        );
        if (firstCluster && label === 'fit') {
          const zoomedClusterCam = computeClusterZoomCamera(
            firstCluster,
            vp,
            world,
            cam.scale
          );
          assert.ok(zoomedClusterCam.scale > cam.scale);
          assert.ok(zoomedClusterCam.scale <= CAMERA_MAX_SCALE);
        }
      }
    }
  }
});

test('Camera zoomAtPoint keeps cursor world point stationary and clamps scale bounds', () => {
  const world = generateTreeWorld(TEST_DEMO_TRIPS);
  const vp = computeViewportMetrics(1440, 900);
  const cam = fitCameraToTree(world, vp);

  const cursorX = 980;
  const cursorY = 390;
  const before = screenToWorld(cursorX, cursorY, cam, vp, { x: 0, y: 0 });
  const zoomed = zoomCameraAtPoint(cam, cam.scale * 1.6, cursorX, cursorY, vp, world);
  const after = screenToWorld(cursorX, cursorY, zoomed, vp, { x: 0, y: 0 });

  assert.ok(Math.hypot(after.wx - before.wx, after.wy - before.wy) < 0.01);

  const tooSmall = zoomCameraAtPoint(cam, 0.01, cursorX, cursorY, vp, world);
  assert.equal(tooSmall.scale, CAMERA_MIN_SCALE);

  const tooBig = zoomCameraAtPoint(cam, 99, cursorX, cursorY, vp, world);
  assert.equal(tooBig.scale, CAMERA_MAX_SCALE);
});
