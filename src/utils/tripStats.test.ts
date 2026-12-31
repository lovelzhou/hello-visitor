import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeGrowthStats,
  formatChineseDate,
  formatShortDate,
  getTimeGreeting,
  groupTripsByYear,
} from './tripStats';
import { buildTestDemoTrips } from '../data/demoTripMetadata';

const DEMO_TRIPS = buildTestDemoTrips(4);
const buildDemoTripSet = buildTestDemoTrips;

test('returns Chinese time-of-day greetings across all periods', () => {
  assert.match(getTimeGreeting(7), /晨露/);
  assert.match(getTimeGreeting(10), /上午/);
  assert.match(getTimeGreeting(15), /午后/);
  assert.match(getTimeGreeting(19), /暮色/);
  assert.match(getTimeGreeting(23), /夜深/);
});

test('formats ISO dates consistently into YYYY.MM.DD and Chinese full dates', () => {
  assert.equal(formatChineseDate('2026-02-06'), '2026年2月6日');
  assert.equal(formatShortDate('2026-02-06'), '2026.02.06');
});

test('groups trips descending by year and descending by date within each year', () => {
  const groups = groupTripsByYear([...DEMO_TRIPS].reverse());
  assert.equal(groups.length, 2);
  assert.equal(groups[0].year, 2026);
  assert.deepEqual(
    groups[0].trips.map((t) => t.id),
    ['demo-changbai-snow', 'demo-quanzhou-lanterns']
  );
  assert.equal(groups[1].year, 2025);
  assert.deepEqual(
    groups[1].trips.map((t) => t.id),
    ['demo-sichuan-autumn', 'demo-qingdao-sea']
  );
});

test('maps DESIGN.md growth tiers (0, 1-2, 3-5, 6-10, 11+) with monotonic progress', () => {
  const counts = [0, 1, 2, 3, 4, 5, 6, 8, 10, 11, 20, 50];
  let prevProgress = -1;

  for (const c of counts) {
    const stats = computeGrowthStats(buildDemoTripSet(c));
    assert.ok(
      stats.progressPercent >= prevProgress,
      `progress must be monotonic: count=${c}, prev=${prevProgress}, curr=${stats.progressPercent}`
    );
    prevProgress = stats.progressPercent;
  }

  assert.equal(computeGrowthStats(buildDemoTripSet(0)).stageName, '种子初埋');
  assert.equal(computeGrowthStats(buildDemoTripSet(1)).stageName, '破土萌芽');
  assert.equal(computeGrowthStats(buildDemoTripSet(4)).stageName, '枝叶初展');
  assert.equal(computeGrowthStats(buildDemoTripSet(8)).stageName, '繁荫成林');
  assert.equal(computeGrowthStats(buildDemoTripSet(20)).stageName, '岁月古树');
});
