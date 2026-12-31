import test from 'node:test';
import assert from 'node:assert/strict';
import { computeOrbPosition, generateTreeGeometry } from './treeLayout';

test('generates deterministic multi-level branches, watercolor leaves, and 4 well-separated desktop anchors', () => {
  const geo = generateTreeGeometry(1440, 900, 4, false);

  assert.equal(geo.anchors.length, 4);
  assert.ok(geo.branches.length > 35, 'should generate multi-level procedural branches');
  assert.ok(geo.leaves.length > 150, 'should generate rich watercolor canopy leaves');

  // Verify pairwise spacing between all 4 desktop orbs so they do not overlap
  const positions = geo.anchors.map((anchor) =>
    computeOrbPosition(anchor, 0, 0, 0, true, {
      width: 1440,
      height: 900,
      orbHalfWidth: 84,
      orbHeight: 112,
    })
  );

  for (let i = 0; i < positions.length; i += 1) {
    assert.ok(positions[i].orbX >= 98 && positions[i].orbX <= 1440 - 98);
    assert.ok(positions[i].orbY >= 76 && positions[i].orbY <= 900 - 112);
    for (let j = i + 1; j < positions.length; j += 1) {
      const dx = positions[i].orbX - positions[j].orbX;
      const dy = positions[i].orbY - positions[j].orbY;
      const distance = Math.hypot(dx, dy);
      assert.ok(
        distance >= 190,
        `expected anchors ${i} and ${j} separated by >=190px, got ${distance.toFixed(1)}px`
      );
    }
  }
});

test('reducedMotion freezes orb sway and mouse parallax identically across timestamps', () => {
  const geo = generateTreeGeometry(1440, 900, 4, false);
  const anchor = geo.anchors[0];
  const bounds = { width: 1440, height: 900, orbHalfWidth: 84, orbHeight: 112 };

  const p1 = computeOrbPosition(anchor, 0, 12, -8, true, bounds);
  const p2 = computeOrbPosition(anchor, 4.5, -15, 10, true, bounds);

  assert.deepEqual(p1, p2);
});

test('normal mode applies bounded wind sway and parallax without leaving viewport', () => {
  const geo = generateTreeGeometry(390, 620, 4, true);
  const bounds = { width: 390, height: 620, orbHalfWidth: 68, orbHeight: 96 };

  for (const anchor of geo.anchors) {
    const pos = computeOrbPosition(anchor, 2.4, 18, -12, false, bounds);
    assert.ok(Number.isFinite(pos.orbX) && Number.isFinite(pos.orbY));
    assert.ok(pos.orbX >= bounds.orbHalfWidth + 14);
    assert.ok(pos.orbX <= bounds.width - bounds.orbHalfWidth - 14);
    assert.ok(pos.orbY >= 76);
    assert.ok(pos.orbY <= bounds.height - bounds.orbHeight - 14);
  }
});
