import assert from 'node:assert/strict';
import test from 'node:test';
import { MemoryTripStorageAdapter, TripStorageError } from './tripDb';
import {
  createOfflinePosterSvgDataUrl,
  TripRepository,
  type ObjectUrlBridge,
} from './tripRepository';
import { generateTreeWorld } from '../utils/treeWorld';
import { computeGrowthStats, groupTripsByYear } from '../utils/tripStats';

function createMockUrlBridge(): ObjectUrlBridge & {
  created: string[];
  revoked: string[];
} {
  let seq = 0;
  const created: string[] = [];
  const revoked: string[] = [];
  return {
    created,
    revoked,
    createObjectURL: () => {
      seq += 1;
      const url = `blob:triptree-test/${seq}`;
      created.push(url);
      return url;
    },
    revokeObjectURL: (url: string) => {
      revoked.push(url);
    },
  };
}

function createTestRepo(adapter = new MemoryTripStorageAdapter()) {
  const urlBridge = createMockUrlBridge();
  const repo = new TripRepository(
    adapter,
    (key, eco, title) =>
      key && !key.startsWith('eco:')
        ? `${key}.jpg`
        : createOfflinePosterSvgDataUrl(eco, title),
    urlBridge
  );
  return { adapter, repo, urlBridge };
}

test('M2-01 first-run seeds demo trips ONCE and NEVER re-seeds after user deletes all trips', async () => {
  const { adapter, repo } = createTestRepo();

  // First visit seeds 4 demo trips
  const initial = await repo.initAndListTrips();
  assert.equal(initial.length, 4);
  assert.equal(await adapter.getMeta<boolean>('demoSeeded'), true);

  // Simulate deleting every single trip
  for (const trip of initial) {
    await repo.deleteTrip(trip.id);
  }
  assert.equal((await repo.listTrips()).length, 0);

  // Simulate page reload (new TripRepository instance against same persistent storage)
  const { repo: reloadedRepo } = createTestRepo(adapter);
  const afterReload = await reloadedRepo.initAndListTrips();
  assert.equal(
    afterReload.length,
    0,
    'After user deletes all trips, reload must NOT automatically re-seed demo trips'
  );
});

test('M2-01 CRUD + Blob storage + historical backfill + same-day two trips integrate cleanly with F09 tree & stats', async () => {
  const { adapter, repo, urlBridge } = createTestRepo();
  await repo.initAndListTrips();

  // Create a historical 2024 trip with a real Blob cover
  const coverBlob1 = new Blob([new Uint8Array([137, 80, 78, 71, 1, 2, 3, 4])], {
    type: 'image/png',
  });
  const historical = await repo.createTrip({
    title: '敦煌鸣沙山',
    location: '甘肃 · 敦煌',
    province: '甘肃',
    date: '2024-05-01',
    ecoBadgeId: 'highland',
    treeQuote: '大漠驼铃落日圆。',
    proseText: '第一段手记。\n第二段手记。',
    coverBlob: coverBlob1,
  });

  assert.equal(historical.year, 2024);
  assert.equal(historical.isDemo, false);
  assert.ok(historical.coverMediaId, 'coverMediaId must be assigned');
  assert.ok(
    historical.coverImage.startsWith('blob:triptree-test/'),
    'Hydrated coverImage should be an ephemeral Object URL'
  );

  // Verify stored IndexedDB trip record NEVER persists ephemeral blob: URL
  const rawStored = await adapter.getTrip(historical.id);
  assert.ok(rawStored);
  assert.equal('coverImage' in rawStored, false, 'Must never persist coverImage blob URL');

  // Verify real Blob persisted in media store
  const persistedBlob = await repo.getMediaBlob(historical.coverMediaId!);
  assert.ok(persistedBlob);
  assert.equal(persistedBlob.size, coverBlob1.size);

  // Create TWO trips on the exact same day
  const sameDayA = await repo.createTrip({
    title: '西湖晨雾',
    location: '浙江 · 杭州',
    province: '浙江',
    date: '2025-08-20',
    ecoBadgeId: 'heritage',
  });
  const sameDayB = await repo.createTrip({
    title: '钱塘晚风',
    location: '浙江 · 杭州',
    province: '浙江',
    date: '2025-08-20',
    ecoBadgeId: 'coast',
  });

  const allTrips = await repo.listTrips();
  assert.equal(allTrips.length, 7);

  // Verify shared single-source F09 Tree + Timeline + Stats
  const world = generateTreeWorld(allTrips);
  const anchorById = new Map(world.anchors.map((a) => [a.tripId, a]));
  const histAnchor = anchorById.get(historical.id)!;
  const qingdaoAnchor = anchorById.get('demo-qingdao-sea')!;
  const aAnchor = anchorById.get(sameDayA.id)!;
  const bAnchor = anchorById.get(sameDayB.id)!;

  assert.ok(
    histAnchor.branchTipWorldY > qingdaoAnchor.branchTipWorldY,
    'Historical 2024 backfill must sit closer to trunk root than 2025 trips'
  );
  assert.notEqual(
    aAnchor.branchTipWorldX,
    bAnchor.branchTipWorldX,
    'Same-day trips must receive distinct deterministic branch anchors'
  );

  const groups = groupTripsByYear(allTrips);
  assert.deepEqual(
    groups.map((g) => g.year),
    [2026, 2025, 2024]
  );

  const stats = computeGrowthStats(allTrips);
  assert.equal(stats.tripCount, 7);
  assert.equal(stats.level, 3); // 6-10 -> Lv.3 繁茂林冠

  // Update trip date and replace cover Blob -> old Object URL must be revoked & old media deleted
  const oldMediaId = historical.coverMediaId!;
  const coverBlob2 = new Blob([new Uint8Array([9, 8, 7, 6, 5, 4])], {
    type: 'image/webp',
  });
  const updated = await repo.updateTrip(historical.id, {
    title: '敦煌星夜',
    location: '甘肃 · 敦煌',
    province: '甘肃',
    date: '2026-09-10',
    ecoBadgeId: 'highland',
    coverBlob: coverBlob2,
  });

  assert.equal(updated.year, 2026);
  assert.notEqual(updated.coverMediaId, oldMediaId);
  assert.equal(
    await adapter.getMedia(oldMediaId),
    undefined,
    'Replaced old media record must be deleted from media store'
  );
  assert.equal(urlBridge.revoked.length, 1, 'Replaced cover Object URL must be revoked');

  // Cascade delete removes trip + its media Blob + revokes active Object URL
  const newMediaId = updated.coverMediaId!;
  await repo.deleteTrip(historical.id);
  assert.equal(await adapter.getTrip(historical.id), undefined);
  assert.equal(await adapter.getMedia(newMediaId), undefined);
  assert.equal(urlBridge.revoked.length, 2);
});

test('M2-01 QuotaExceededError and transaction abort reject cleanly without corrupting existing data', async () => {
  const { adapter, repo } = createTestRepo();
  const initial = await repo.initAndListTrips();
  assert.equal(initial.length, 4);

  // Inject QuotaExceededError on next write
  adapter.nextWriteFailure = 'QUOTA_EXCEEDED';
  await assert.rejects(
    () =>
      repo.createTrip({
        title: '超出配额的旅程',
        location: '西藏 · 拉萨',
        province: '西藏',
        date: '2026-05-01',
        ecoBadgeId: 'highland',
        coverBlob: new Blob([new Uint8Array(64)], { type: 'image/jpeg' }),
      }),
    (err: unknown) =>
      err instanceof TripStorageError && err.code === 'QUOTA_EXCEEDED'
  );

  // Existing trips must remain completely untouched
  const afterQuotaFail = await repo.listTrips();
  assert.equal(afterQuotaFail.length, 4);

  // Inject Transaction Abort on update
  adapter.nextWriteFailure = 'TRANSACTION_ABORTED';
  await assert.rejects(
    () =>
      repo.updateTrip('demo-qingdao-sea', {
        title: '被中断的修改',
        location: '山东 · 青岛',
        province: '山东',
        date: '2025-07-18',
        ecoBadgeId: 'coast',
      }),
    (err: unknown) =>
      err instanceof TripStorageError && err.code === 'TRANSACTION_ABORTED'
  );

  const unchanged = await adapter.getTrip('demo-qingdao-sea');
  assert.equal(unchanged?.title, '青岛看海');
});
