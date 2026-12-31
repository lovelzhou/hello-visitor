import { DEMO_COVER_MAP } from '../data/demoTrips';
import type { EcoBadge } from '../types/trip';
import {
  IndexedDbTripStorageAdapter,
  TRIPTREE_DB_NAME,
  TRIPTREE_DB_VERSION,
} from './tripDb';
import {
  createOfflinePosterSvgDataUrl,
  TripRepository,
} from './tripRepository';

function resolveBrowserCoverFallback(
  coverFallbackKey: string | undefined,
  ecoBadgeId: EcoBadge['id'],
  title: string
): string {
  if (
    coverFallbackKey &&
    coverFallbackKey in DEMO_COVER_MAP
  ) {
    return DEMO_COVER_MAP[coverFallbackKey as keyof typeof DEMO_COVER_MAP];
  }
  return createOfflinePosterSvgDataUrl(ecoBadgeId, title);
}

let singletonRepo: TripRepository | null = null;

export function getBrowserTripRepository(): TripRepository {
  if (!singletonRepo) {
    const adapter = new IndexedDbTripStorageAdapter(
      TRIPTREE_DB_NAME,
      TRIPTREE_DB_VERSION
    );
    singletonRepo = new TripRepository(adapter, resolveBrowserCoverFallback);
  }
  return singletonRepo;
}

export function getLocalStorageOriginNotice(): string {
  if (typeof window === 'undefined') {
    return '本地存储仅限当前浏览器与当前站点。';
  }
  return `仅保存在当前浏览器 · ${window.location.origin}（不会云同步，预览环境与正式部署站点不互通）`;
}
