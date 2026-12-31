import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeGrowthStats,
  formatChineseDate,
  formatShortDate,
  getTimeGreeting,
  groupTripsByYear,
} from './tripStats';
import type { Trip } from '../types/trip';

const sampleTrips: Trip[] = [
  {
    id: 't1',
    title: '长白山初雪',
    subtitle: '雪山初雪',
    location: '吉林 · 长白山',
    province: '吉林',
    date: '2026-11-24',
    year: 2026,
    ecoBadge: { id: 'snow', label: '林海初雪', seasonLabel: '初冬', accentHex: '#3B7EA1' },
    coverImage: 'a.jpg',
    coverAlt: 'a',
    assetAttribution: 'demo',
    treeQuote: 'q',
    prose: ['p'],
    palette: [],
    photoCount: 1,
    isDemo: true,
  },
  {
    id: 't2',
    title: '泉州烟火',
    subtitle: '红砖古巷',
    location: '福建 · 泉州',
    province: '福建',
    date: '2026-02-06',
    year: 2026,
    ecoBadge: { id: 'heritage', label: '古巷烟火', seasonLabel: '新春', accentHex: '#C2593A' },
    coverImage: 'b.jpg',
    coverAlt: 'b',
    assetAttribution: 'demo',
    treeQuote: 'q',
    prose: ['p'],
    palette: [],
    photoCount: 2,
    isDemo: true,
  },
  {
    id: 't3',
    title: '青岛看海',
    subtitle: '海岸晨雾',
    location: '山东 · 青岛',
    province: '山东',
    date: '2025-07-18',
    year: 2025,
    ecoBadge: { id: 'coast', label: '海风拾贝', seasonLabel: '盛夏', accentHex: '#2F7A78' },
    coverImage: 'c.jpg',
    coverAlt: 'c',
    assetAttribution: 'demo',
    treeQuote: 'q',
    prose: ['p'],
    palette: [],
    photoCount: 1,
    isDemo: true,
  },
];

test('returns Chinese time-of-day greetings across all periods', () => {
  assert.match(getTimeGreeting(7), /晨露/);
  assert.match(getTimeGreeting(10), /上午/);
  assert.match(getTimeGreeting(15), /午后/);
  assert.match(getTimeGreeting(19), /暮色/);
  assert.match(getTimeGreeting(23), /夜深/);
});

test('formats ISO dates consistently into Chinese and short dot formats', () => {
  assert.equal(formatChineseDate('2026-02-06'), '2026年2月6日');
  assert.equal(formatShortDate('2026-02-06'), '2026.02.06');
});

test('groups trips descending by year and descending by date within each year', () => {
  const groups = groupTripsByYear([...sampleTrips].reverse());
  assert.equal(groups.length, 2);
  assert.equal(groups[0].year, 2026);
  assert.deepEqual(
    groups[0].trips.map((t) => t.id),
    ['t1', 't2']
  );
  assert.equal(groups[1].year, 2025);
  assert.deepEqual(
    groups[1].trips.map((t) => t.id),
    ['t3']
  );
});

test('computes deterministic growth stats from local trips', () => {
  const stats = computeGrowthStats(sampleTrips);
  assert.equal(stats.tripCount, 3);
  assert.equal(stats.demoCount, 3);
  assert.equal(stats.provinceCount, 3);
  assert.equal(stats.ecoBadgeCount, 3);
  assert.equal(stats.photoCount, 4);
  assert.equal(stats.level, 2);
  assert.equal(stats.stageName, '青枝舒展');
  assert.equal(stats.yearSpanLabel, '2025—2026');
});
