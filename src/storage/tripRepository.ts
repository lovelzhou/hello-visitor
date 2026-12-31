import { DEMO_TRIP_SEEDS, ECO_BADGES } from '../data/demoTripMetadata';
import type { EcoBadge, Trip, TripPaletteSwatch } from '../types/trip';
import { compareTripsChronologicallyDesc } from '../utils/tripStats';
import {
  TripStorageError,
  type StoredMediaRecord,
  type StoredTripRecord,
  type TripStorageAdapter,
} from './tripDb';

export interface TripDraftInput {
  title: string;
  subtitle?: string;
  location: string;
  province: string;
  date: string; // YYYY-MM-DD
  ecoBadgeId: EcoBadge['id'];
  treeQuote?: string;
  proseText?: string;
  coverAlt?: string;
  /** Optional raw image Blob stored directly in IndexedDB `media` store (ready for M2-02 compression/thumbnails). */
  coverBlob?: Blob | null;
  /** When editing, set true to explicitly clear an existing uploaded cover Blob and revert to fallback card cover. */
  removeCoverMedia?: boolean;
}

export interface ObjectUrlBridge {
  createObjectURL: (blob: Blob) => string;
  revokeObjectURL: (url: string) => void;
}

export type CoverFallbackResolver = (
  coverFallbackKey: string | undefined,
  ecoBadgeId: EcoBadge['id'],
  title: string
) => string;

const DEFAULT_PALETTES_BY_ECO: Record<EcoBadge['id'], TripPaletteSwatch[]> = {
  coast: [
    { name: '海雾碧青', hex: '#4B8E8D', note: '近海浪色' },
    { name: '晨曦米雾', hex: '#E8E3D5', note: '海天微光' },
    { name: '黑松深翠', hex: '#32523B', note: '海岸松林' },
    { name: '礁石浅砂', hex: '#B3A28E', note: '海岸浅滩' },
  ],
  highland: [
    { name: '胡杨鎏金', hex: '#D99426', note: '林间秋阳' },
    { name: '高原晴空', hex: '#6DA1C9', note: '山谷晴天' },
    { name: '雪峰黛青', hex: '#52657A', note: '远峰岩壁' },
    { name: '河谷草褐', hex: '#7D6344', note: '林下草色' },
  ],
  heritage: [
    { name: '刺桐灯红', hex: '#D65A38', note: '檐下暖灯' },
    { name: '古厝砖赭', hex: '#964734', note: '红砖老墙' },
    { name: '暮雨青蓝', hex: '#38516B', note: '蓝调暮色' },
    { name: '石板润墨', hex: '#3A3A3D', note: '青石巷陌' },
  ],
  snow: [
    { name: '天池靛蓝', hex: '#23698C', note: '冬日深水' },
    { name: '雾凇霜白', hex: '#EEF2F5', note: '枝头新雪' },
    { name: '冷杉苍绿', hex: '#394D46', note: '冬林暗影' },
    { name: '寒雾晴空', hex: '#C6D9E5', note: '晴雪微光' },
  ],
};

function parseIsoYear(isoDate: string): number {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate.trim());
  if (!match) {
    throw new TripStorageError(
      'VALIDATION_ERROR',
      '旅程日期格式无效，请选择完整的年-月-日（YYYY-MM-DD）。'
    );
  }
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (year < 1900 || year > 2100 || month < 1 || month > 12 || day < 1 || day > 31) {
    throw new TripStorageError(
      'VALIDATION_ERROR',
      '旅程日期超出有效范围，请检查后重试。'
    );
  }
  return year;
}

function validateDraftInput(input: TripDraftInput): {
  title: string;
  subtitle: string;
  location: string;
  province: string;
  date: string;
  year: number;
  ecoBadge: EcoBadge;
  treeQuote: string;
  prose: string[];
  coverAlt: string;
} {
  const title = input.title.trim();
  const location = input.location.trim();
  const province = input.province.trim();
  const date = input.date.trim();

  if (!title) {
    throw new TripStorageError('VALIDATION_ERROR', '请填写旅程标题。');
  }
  if (!location) {
    throw new TripStorageError('VALIDATION_ERROR', '请填写旅程地点（如：浙江 · 杭州）。');
  }
  if (!province) {
    throw new TripStorageError('VALIDATION_ERROR', '请填写所在省份或地区。');
  }
  const year = parseIsoYear(date);
  const ecoBadge = ECO_BADGES[input.ecoBadgeId] ?? ECO_BADGES.highland;

  const subtitle =
    input.subtitle?.trim() || `${location} · ${ecoBadge.label}记忆片段`;
  const treeQuote =
    input.treeQuote?.trim() ||
    `把 ${location} 的微风与光影，安静收进这枚枝梢年轮。`;
  const proseLines = (input.proseText ?? '')
    .split(/\r?\n+/)
    .map((line) => line.trim())
    .filter(Boolean);
  const prose =
    proseLines.length > 0
      ? proseLines
      : [`记录于 ${date} 的 ${location} 之旅。可在后续随时补充更多文字与照片。`];
  const coverAlt = input.coverAlt?.trim() || `${title}（${location}）旅程封面`;

  return {
    title,
    subtitle,
    location,
    province,
    date,
    year,
    ecoBadge,
    treeQuote,
    prose,
    coverAlt,
  };
}

function createStableId(prefix: string): string {
  const ts = Date.now().toString(36);
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}-${ts}-${rand}`;
}

export function buildDemoSeedRecords(now = Date.now()): StoredTripRecord[] {
  return DEMO_TRIP_SEEDS.map(({ coverKey, ...seed }, index) => ({
    ...seed,
    coverFallbackKey: coverKey,
    mediaIds: [],
    createdAt: now - (DEMO_TRIP_SEEDS.length - index) * 1000,
    updatedAt: now - (DEMO_TRIP_SEEDS.length - index) * 1000,
  }));
}

export function createOfflinePosterSvgDataUrl(
  ecoBadgeId: EcoBadge['id'],
  title: string
): string {
  const palette = DEFAULT_PALETTES_BY_ECO[ecoBadgeId] ?? DEFAULT_PALETTES_BY_ECO.highland;
  const c0 = palette[0]?.hex ?? '#4B8E8D';
  const c1 = palette[1]?.hex ?? '#E8E3D5';
  const c2 = palette[2]?.hex ?? '#32523B';
  const safeTitle = title
    .slice(0, 12)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 500" width="800" height="500">
    <defs>
      <linearGradient id="bg" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="${c1}"/>
        <stop offset="58%" stop-color="${c0}" stop-opacity="0.72"/>
        <stop offset="100%" stop-color="${c2}"/>
      </linearGradient>
    </defs>
    <rect width="800" height="500" fill="url(#bg)"/>
    <circle cx="640" cy="118" r="56" fill="#FFFDF8" fill-opacity="0.28"/>
    <path d="M0 360 Q220 265 440 340 T800 320 L800 500 L0 500 Z" fill="${c2}" fill-opacity="0.45"/>
    <path d="M0 410 Q280 345 540 400 T800 385 L800 500 L0 500 Z" fill="${c2}" fill-opacity="0.72"/>
    <text x="56" y="448" fill="#F8F5EE" fill-opacity="0.88" font-family="serif" font-size="30" letter-spacing="2">${safeTitle}</text>
  </svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

const defaultObjectUrlBridge: ObjectUrlBridge = {
  createObjectURL: (blob: Blob) => URL.createObjectURL(blob),
  revokeObjectURL: (url: string) => URL.revokeObjectURL(url),
};

export class TripRepository {
  private readonly adapter: TripStorageAdapter;
  private readonly resolveFallbackCover: CoverFallbackResolver;
  private readonly urlBridge: ObjectUrlBridge;
  /** mediaId -> active ephemeral blob: Object URL (never persisted to IndexedDB) */
  private readonly activeMediaUrls = new Map<string, string>();

  constructor(
    adapter: TripStorageAdapter,
    resolveFallbackCover: CoverFallbackResolver,
    urlBridge: ObjectUrlBridge = defaultObjectUrlBridge
  ) {
    this.adapter = adapter;
    this.resolveFallbackCover = resolveFallbackCover;
    this.urlBridge = urlBridge;
  }

  private getOrCreateMediaUrl(mediaId: string, blob: Blob): string {
    const existing = this.activeMediaUrls.get(mediaId);
    if (existing) {
      return existing;
    }
    const created = this.urlBridge.createObjectURL(blob);
    this.activeMediaUrls.set(mediaId, created);
    return created;
  }

  private revokeMediaUrl(mediaId: string): void {
    const existing = this.activeMediaUrls.get(mediaId);
    if (existing) {
      this.urlBridge.revokeObjectURL(existing);
      this.activeMediaUrls.delete(mediaId);
    }
  }

  private async hydrateTrip(record: StoredTripRecord): Promise<Trip> {
    let coverImage = this.resolveFallbackCover(
      record.coverFallbackKey,
      record.ecoBadge.id,
      record.title
    );

    if (record.coverMediaId) {
      const media = await this.adapter.getMedia(record.coverMediaId);
      if (media?.blob) {
        coverImage = this.getOrCreateMediaUrl(media.id, media.blob);
      }
    }

    return {
      ...record,
      coverImage,
    };
  }

  /**
   * Initializes the versioned local DB:
   * - Seeds the 4 demo trips ONCE on the very first visit (`meta.demoSeeded` unset).
   * - If the user has deleted all trips later, returns `[]` and NEVER auto re-seeds.
   */
  async initAndListTrips(): Promise<Trip[]> {
    const seedRecords = buildDemoSeedRecords();
    await this.adapter.seedInitialTripsIfNeeded(seedRecords);
    return this.listTrips();
  }

  async listTrips(): Promise<Trip[]> {
    const records = await this.adapter.getAllTrips();
    const hydrated = await Promise.all(records.map((r) => this.hydrateTrip(r)));
    return hydrated.sort(compareTripsChronologicallyDesc);
  }

  async createTrip(input: TripDraftInput): Promise<Trip> {
    const valid = validateDraftInput(input);
    const now = Date.now();
    const tripId = createStableId('trip');

    const putMedia: StoredMediaRecord[] = [];
    let coverMediaId: string | undefined;
    const mediaIds: string[] = [];

    if (input.coverBlob && input.coverBlob.size > 0) {
      coverMediaId = createStableId('media');
      mediaIds.push(coverMediaId);
      putMedia.push({
        id: coverMediaId,
        tripId,
        role: 'cover',
        mimeType: input.coverBlob.type || 'image/jpeg',
        sizeBytes: input.coverBlob.size,
        alt: valid.coverAlt,
        createdAt: now,
        blob: input.coverBlob,
      });
    }

    const record: StoredTripRecord = {
      id: tripId,
      title: valid.title,
      subtitle: valid.subtitle,
      location: valid.location,
      province: valid.province,
      date: valid.date,
      year: valid.year,
      ecoBadge: valid.ecoBadge,
      coverAlt: valid.coverAlt,
      coverMediaId,
      coverFallbackKey: coverMediaId ? undefined : `eco:${valid.ecoBadge.id}`,
      mediaIds,
      assetAttribution: coverMediaId
        ? '本地照片（已以 Blob 形式存入本机 IndexedDB）'
        : '本地记录 · 离线色卡封面（可随时编辑补充照片）',
      treeQuote: valid.treeQuote,
      prose: valid.prose,
      palette: DEFAULT_PALETTES_BY_ECO[valid.ecoBadge.id],
      photoCount: coverMediaId ? 1 : 0,
      isDemo: false,
      createdAt: now,
      updatedAt: now,
    };

    // Wait strictly for transaction commit before creating Object URLs or returning success
    await this.adapter.putTripWithMedia(record, putMedia, []);

    return this.hydrateTrip(record);
  }

  async updateTrip(tripId: string, input: TripDraftInput): Promise<Trip> {
    const existing = await this.adapter.getTrip(tripId);
    if (!existing) {
      throw new TripStorageError('NOT_FOUND', '未找到要编辑的旅程记录，可能已被删除。');
    }

    const valid = validateDraftInput(input);
    const now = Date.now();
    const putMedia: StoredMediaRecord[] = [];
    const deleteMediaIds: string[] = [];

    let coverMediaId = existing.coverMediaId;
    let coverFallbackKey = existing.coverFallbackKey;
    let mediaIds = [...existing.mediaIds];
    let assetAttribution = existing.assetAttribution;
    let photoCount = existing.photoCount;

    if (input.coverBlob && input.coverBlob.size > 0) {
      const nextMediaId = createStableId('media');
      putMedia.push({
        id: nextMediaId,
        tripId,
        role: 'cover',
        mimeType: input.coverBlob.type || 'image/jpeg',
        sizeBytes: input.coverBlob.size,
        alt: valid.coverAlt,
        createdAt: now,
        blob: input.coverBlob,
      });
      if (existing.coverMediaId) {
        deleteMediaIds.push(existing.coverMediaId);
        mediaIds = mediaIds.filter((id) => id !== existing.coverMediaId);
      }
      coverMediaId = nextMediaId;
      coverFallbackKey = undefined;
      mediaIds.unshift(nextMediaId);
      assetAttribution = '本地照片（已以 Blob 形式存入本机 IndexedDB）';
      photoCount = Math.max(1, mediaIds.length);
    } else if (input.removeCoverMedia && existing.coverMediaId) {
      deleteMediaIds.push(existing.coverMediaId);
      mediaIds = mediaIds.filter((id) => id !== existing.coverMediaId);
      coverMediaId = undefined;
      coverFallbackKey = existing.coverFallbackKey ?? `eco:${valid.ecoBadge.id}`;
      assetAttribution = '本地记录 · 离线色卡封面（可随时编辑补充照片）';
      photoCount = mediaIds.length;
    }

    const updatedRecord: StoredTripRecord = {
      ...existing,
      title: valid.title,
      subtitle: valid.subtitle,
      location: valid.location,
      province: valid.province,
      date: valid.date,
      year: valid.year,
      ecoBadge: valid.ecoBadge,
      coverAlt: valid.coverAlt,
      coverMediaId,
      coverFallbackKey,
      mediaIds,
      assetAttribution,
      treeQuote: valid.treeQuote,
      prose: valid.prose,
      palette:
        existing.ecoBadge.id === valid.ecoBadge.id
          ? existing.palette
          : DEFAULT_PALETTES_BY_ECO[valid.ecoBadge.id],
      photoCount,
      updatedAt: now,
    };

    // Wait strictly for transaction commit before revoking old Object URLs
    await this.adapter.putTripWithMedia(updatedRecord, putMedia, deleteMediaIds);

    for (const removedId of deleteMediaIds) {
      this.revokeMediaUrl(removedId);
    }

    return this.hydrateTrip(updatedRecord);
  }

  async deleteTrip(tripId: string): Promise<void> {
    const deletedMediaIds = await this.adapter.deleteTripCascade(tripId);
    for (const mediaId of deletedMediaIds) {
      this.revokeMediaUrl(mediaId);
    }
  }

  async getMediaBlob(mediaId: string): Promise<Blob | null> {
    const media = await this.adapter.getMedia(mediaId);
    return media?.blob ?? null;
  }

  getActiveObjectUrlCount(): number {
    return this.activeMediaUrls.size;
  }

  dispose(): void {
    for (const url of this.activeMediaUrls.values()) {
      this.urlBridge.revokeObjectURL(url);
    }
    this.activeMediaUrls.clear();
  }
}
