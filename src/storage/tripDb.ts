import type { Trip } from '../types/trip';

export const TRIPTREE_DB_NAME = 'triptree_local_db';
export const TRIPTREE_DB_VERSION = 1;

export const STORE_META = 'meta';
export const STORE_TRIPS = 'trips';
export const STORE_MEDIA = 'media';

export type TripStorageErrorCode =
  | 'QUOTA_EXCEEDED'
  | 'IDB_UNAVAILABLE'
  | 'TRANSACTION_ABORTED'
  | 'VALIDATION_ERROR'
  | 'NOT_FOUND';

export class TripStorageError extends Error {
  readonly code: TripStorageErrorCode;
  readonly causeError?: unknown;

  constructor(code: TripStorageErrorCode, message: string, causeError?: unknown) {
    super(message);
    this.name = 'TripStorageError';
    this.code = code;
    this.causeError = causeError;
  }
}

export interface StoredMetaRecord {
  key: string;
  value: unknown;
  updatedAt: number;
}

/**
 * Durable IndexedDB record for a Trip.
 * Ephemeral `blob:` Object URLs are NEVER stored here; only durable `coverMediaId` / `coverFallbackKey`.
 */
export interface StoredTripRecord extends Omit<Trip, 'coverImage'> {
  coverMediaId?: string;
  coverFallbackKey?: string;
  mediaIds: string[];
  createdAt: number;
  updatedAt: number;
}

/**
 * Durable IndexedDB Blob record for cover & gallery media.
 * Includes optional `thumbBlob` and dimension metadata ready for M2-02 client-side compression & thumbnails.
 */
export interface StoredMediaRecord {
  id: string;
  tripId: string;
  role: 'cover' | 'gallery';
  mimeType: string;
  sizeBytes: number;
  width?: number;
  height?: number;
  alt: string;
  createdAt: number;
  blob: Blob;
  thumbBlob?: Blob;
}

export interface TripStorageAdapter {
  getMeta<T>(key: string): Promise<T | undefined>;
  getAllTrips(): Promise<StoredTripRecord[]>;
  getTrip(id: string): Promise<StoredTripRecord | undefined>;
  getMedia(id: string): Promise<StoredMediaRecord | undefined>;
  getAllMediaForTrip(tripId: string): Promise<StoredMediaRecord[]>;
  /**
   * Atomically seeds initial demo trips if and only if `meta.demoSeeded` is not yet set.
   * Resolves ONLY after the IndexedDB transaction commits (`tx.oncomplete`).
   */
  seedInitialTripsIfNeeded(trips: StoredTripRecord[]): Promise<boolean>;
  /**
   * Atomically persists a trip along with optional new/updated media blobs and orphaned media deletions.
   * Resolves ONLY after the IndexedDB transaction commits (`tx.oncomplete`).
   */
  putTripWithMedia(
    trip: StoredTripRecord,
    putMedia?: StoredMediaRecord[],
    deleteMediaIds?: string[]
  ): Promise<void>;
  /**
   * Atomically deletes a trip and all media blobs linked to `tripId`.
   * Returns deleted media IDs ONLY after the transaction commits (`tx.oncomplete`).
   */
  deleteTripCascade(tripId: string): Promise<string[]>;
}

export function classifyStorageError(err: unknown): TripStorageError {
  if (err instanceof TripStorageError) {
    return err;
  }
  const domErr = err as { name?: string; code?: number; message?: string } | null;
  const name = domErr?.name ?? '';
  const msg = domErr?.message ?? String(err ?? '');
  const code = domErr?.code;

  if (
    name === 'QuotaExceededError' ||
    name === 'NS_ERROR_DOM_QUOTA_REACHED' ||
    code === 22 ||
    /quota/i.test(msg)
  ) {
    return new TripStorageError(
      'QUOTA_EXCEEDED',
      '浏览器本地存储空间已满，未能保存此次更改。当前表单内容已完整保留，请清理部分图片或释放空间后重试。',
      err
    );
  }

  return new TripStorageError(
    'TRANSACTION_ABORTED',
    '本地数据库写入失败或事务被中断，此次更改未生效。当前表单内容已保留，请重试。',
    err
  );
}

function requestToPromise<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(classifyStorageError(request.error));
  });
}

function waitForTransaction(tx: IDBTransaction): Promise<void> {
  return new Promise<void>((resolve, reject) => {
    let settled = false;
    tx.oncomplete = () => {
      if (!settled) {
        settled = true;
        resolve();
      }
    };
    tx.onerror = () => {
      if (!settled) {
        settled = true;
        reject(classifyStorageError(tx.error));
      }
    };
    tx.onabort = () => {
      if (!settled) {
        settled = true;
        reject(classifyStorageError(tx.error ?? new Error('Transaction aborted')));
      }
    };
  });
}

export class IndexedDbTripStorageAdapter implements TripStorageAdapter {
  private dbPromise: Promise<IDBDatabase> | null = null;
  private readonly dbName: string;
  private readonly dbVersion: number;

  constructor(
    dbName: string = TRIPTREE_DB_NAME,
    dbVersion: number = TRIPTREE_DB_VERSION
  ) {
    this.dbName = dbName;
    this.dbVersion = dbVersion;
  }

  private openDb(): Promise<IDBDatabase> {
    if (this.dbPromise) {
      return this.dbPromise;
    }

    if (typeof indexedDB === 'undefined') {
      return Promise.reject(
        new TripStorageError(
          'IDB_UNAVAILABLE',
          '当前浏览器环境不支持或已禁用 IndexedDB 本地存储（例如部分无痕模式）。'
        )
      );
    }

    this.dbPromise = new Promise<IDBDatabase>((resolve, reject) => {
      let req: IDBOpenDBRequest;
      try {
        req = indexedDB.open(this.dbName, this.dbVersion);
      } catch (err) {
        this.dbPromise = null;
        reject(
          new TripStorageError(
            'IDB_UNAVAILABLE',
            '无法打开本地 IndexedDB 数据库，请检查浏览器隐私或存储权限。',
            err
          )
        );
        return;
      }

      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_META)) {
          db.createObjectStore(STORE_META, { keyPath: 'key' });
        }
        if (!db.objectStoreNames.contains(STORE_TRIPS)) {
          const tripStore = db.createObjectStore(STORE_TRIPS, { keyPath: 'id' });
          tripStore.createIndex('by_date', 'date', { unique: false });
          tripStore.createIndex('by_year', 'year', { unique: false });
          tripStore.createIndex('by_updatedAt', 'updatedAt', { unique: false });
        }
        if (!db.objectStoreNames.contains(STORE_MEDIA)) {
          const mediaStore = db.createObjectStore(STORE_MEDIA, { keyPath: 'id' });
          mediaStore.createIndex('by_tripId', 'tripId', { unique: false });
        }
      };

      req.onsuccess = () => {
        const db = req.result;
        db.onversionchange = () => {
          db.close();
          this.dbPromise = null;
        };
        resolve(db);
      };

      req.onerror = () => {
        this.dbPromise = null;
        reject(classifyStorageError(req.error));
      };

      req.onblocked = () => {
        this.dbPromise = null;
        reject(
          new TripStorageError(
            'TRANSACTION_ABORTED',
            '本地数据库升级被其他标签页占用，请关闭多余标签页后重试。'
          )
        );
      };
    });

    return this.dbPromise;
  }

  async getMeta<T>(key: string): Promise<T | undefined> {
    const db = await this.openDb();
    const tx = db.transaction(STORE_META, 'readonly');
    const txDone = waitForTransaction(tx);
    const reqPromise = requestToPromise<StoredMetaRecord | undefined>(
      tx.objectStore(STORE_META).get(key)
    );
    const [record] = await Promise.all([reqPromise, txDone]);
    return record?.value as T | undefined;
  }

  async getAllTrips(): Promise<StoredTripRecord[]> {
    const db = await this.openDb();
    const tx = db.transaction(STORE_TRIPS, 'readonly');
    const txDone = waitForTransaction(tx);
    const reqPromise = requestToPromise<StoredTripRecord[]>(
      tx.objectStore(STORE_TRIPS).getAll()
    );
    const [records] = await Promise.all([reqPromise, txDone]);
    return records;
  }

  async getTrip(id: string): Promise<StoredTripRecord | undefined> {
    const db = await this.openDb();
    const tx = db.transaction(STORE_TRIPS, 'readonly');
    const txDone = waitForTransaction(tx);
    const reqPromise = requestToPromise<StoredTripRecord | undefined>(
      tx.objectStore(STORE_TRIPS).get(id)
    );
    const [record] = await Promise.all([reqPromise, txDone]);
    return record;
  }

  async getMedia(id: string): Promise<StoredMediaRecord | undefined> {
    const db = await this.openDb();
    const tx = db.transaction(STORE_MEDIA, 'readonly');
    const txDone = waitForTransaction(tx);
    const reqPromise = requestToPromise<StoredMediaRecord | undefined>(
      tx.objectStore(STORE_MEDIA).get(id)
    );
    const [record] = await Promise.all([reqPromise, txDone]);
    return record;
  }

  async getAllMediaForTrip(tripId: string): Promise<StoredMediaRecord[]> {
    const db = await this.openDb();
    const tx = db.transaction(STORE_MEDIA, 'readonly');
    const txDone = waitForTransaction(tx);
    const index = tx.objectStore(STORE_MEDIA).index('by_tripId');
    const reqPromise = requestToPromise<StoredMediaRecord[]>(
      index.getAll(IDBKeyRange.only(tripId))
    );
    const [records] = await Promise.all([reqPromise, txDone]);
    return records;
  }

  async seedInitialTripsIfNeeded(trips: StoredTripRecord[]): Promise<boolean> {
    const db = await this.openDb();
    const tx = db.transaction([STORE_META, STORE_TRIPS], 'readwrite');
    const metaStore = tx.objectStore(STORE_META);
    const tripStore = tx.objectStore(STORE_TRIPS);
    const txDone = waitForTransaction(tx);

    let didSeed = false;

    const flagReq = metaStore.get('demoSeeded');
    flagReq.onsuccess = () => {
      const existingFlag = flagReq.result as StoredMetaRecord | undefined;
      if (existingFlag?.value === true) {
        return;
      }

      const countReq = tripStore.count();
      countReq.onsuccess = () => {
        const now = Date.now();
        if (countReq.result === 0) {
          for (const trip of trips) {
            tripStore.put(trip);
          }
          didSeed = true;
        }
        metaStore.put({
          key: 'demoSeeded',
          value: true,
          updatedAt: now,
        } satisfies StoredMetaRecord);
        metaStore.put({
          key: 'schemaVersion',
          value: this.dbVersion,
          updatedAt: now,
        } satisfies StoredMetaRecord);
      };
    };

    await txDone;
    return didSeed;
  }

  async putTripWithMedia(
    trip: StoredTripRecord,
    putMedia: StoredMediaRecord[] = [],
    deleteMediaIds: string[] = []
  ): Promise<void> {
    const db = await this.openDb();
    const tx = db.transaction([STORE_TRIPS, STORE_MEDIA], 'readwrite');
    const tripStore = tx.objectStore(STORE_TRIPS);
    const mediaStore = tx.objectStore(STORE_MEDIA);

    const txDone = waitForTransaction(tx);

    try {
      for (const media of putMedia) {
        mediaStore.put(media);
      }
      for (const mediaId of deleteMediaIds) {
        mediaStore.delete(mediaId);
      }
      tripStore.put(trip);
    } catch (err) {
      // Suppress unhandled rejection from txDone since we are synchronously rethrowing the classified error
      txDone.catch(() => undefined);
      try {
        tx.abort();
      } catch {
        // Ignore secondary abort errors
      }
      throw classifyStorageError(err);
    }

    await txDone;
  }

  async deleteTripCascade(tripId: string): Promise<string[]> {
    const db = await this.openDb();
    const tx = db.transaction([STORE_TRIPS, STORE_MEDIA], 'readwrite');
    const tripStore = tx.objectStore(STORE_TRIPS);
    const mediaStore = tx.objectStore(STORE_MEDIA);
    const mediaIndex = mediaStore.index('by_tripId');
    const txDone = waitForTransaction(tx);

    const deletedMediaIds: string[] = [];
    const keysReq = mediaIndex.getAllKeys(IDBKeyRange.only(tripId));
    keysReq.onsuccess = () => {
      const linkedKeys = keysReq.result ?? [];
      for (const key of linkedKeys) {
        deletedMediaIds.push(String(key));
        mediaStore.delete(key);
      }
      tripStore.delete(tripId);
    };

    await txDone;
    return deletedMediaIds;
  }
}

/**
 * Deterministic in-memory adapter matching IndexedDB's atomic transaction semantics,
 * with explicit fault-injection hooks for Node unit testing (QuotaExceededError, transaction abort).
 */
export class MemoryTripStorageAdapter implements TripStorageAdapter {
  private readonly meta = new Map<string, StoredMetaRecord>();
  private readonly trips = new Map<string, StoredTripRecord>();
  private readonly media = new Map<string, StoredMediaRecord>();

  nextWriteFailure: 'QUOTA_EXCEEDED' | 'TRANSACTION_ABORTED' | null = null;

  private maybeThrowWriteFailure(): void {
    const failure = this.nextWriteFailure;
    this.nextWriteFailure = null;
    if (failure === 'QUOTA_EXCEEDED') {
      throw classifyStorageError(
        Object.assign(new Error('Quota exceeded'), { name: 'QuotaExceededError' })
      );
    }
    if (failure === 'TRANSACTION_ABORTED') {
      throw classifyStorageError(new Error('Simulated transaction abort'));
    }
  }

  async getMeta<T>(key: string): Promise<T | undefined> {
    return this.meta.get(key)?.value as T | undefined;
  }

  async getAllTrips(): Promise<StoredTripRecord[]> {
    return Array.from(this.trips.values()).map((t) => ({
      ...t,
      prose: [...t.prose],
      palette: t.palette.map((p) => ({ ...p })),
      mediaIds: [...t.mediaIds],
    }));
  }

  async getTrip(id: string): Promise<StoredTripRecord | undefined> {
    const found = this.trips.get(id);
    if (!found) return undefined;
    return {
      ...found,
      prose: [...found.prose],
      palette: found.palette.map((p) => ({ ...p })),
      mediaIds: [...found.mediaIds],
    };
  }

  async getMedia(id: string): Promise<StoredMediaRecord | undefined> {
    const found = this.media.get(id);
    return found ? { ...found } : undefined;
  }

  async getAllMediaForTrip(tripId: string): Promise<StoredMediaRecord[]> {
    return Array.from(this.media.values())
      .filter((m) => m.tripId === tripId)
      .map((m) => ({ ...m }));
  }

  async seedInitialTripsIfNeeded(trips: StoredTripRecord[]): Promise<boolean> {
    this.maybeThrowWriteFailure();
    if (this.meta.get('demoSeeded')?.value === true) {
      return false;
    }
    const now = Date.now();
    let didSeed = false;
    if (this.trips.size === 0) {
      for (const trip of trips) {
        this.trips.set(trip.id, { ...trip });
      }
      didSeed = true;
    }
    this.meta.set('demoSeeded', {
      key: 'demoSeeded',
      value: true,
      updatedAt: now,
    });
    return didSeed;
  }

  async putTripWithMedia(
    trip: StoredTripRecord,
    putMedia: StoredMediaRecord[] = [],
    deleteMediaIds: string[] = []
  ): Promise<void> {
    this.maybeThrowWriteFailure();
    for (const m of putMedia) {
      this.media.set(m.id, { ...m });
    }
    for (const id of deleteMediaIds) {
      this.media.delete(id);
    }
    this.trips.set(trip.id, { ...trip });
  }

  async deleteTripCascade(tripId: string): Promise<string[]> {
    this.maybeThrowWriteFailure();
    const deletedMediaIds: string[] = [];
    for (const [id, m] of this.media.entries()) {
      if (m.tripId === tripId) {
        this.media.delete(id);
        deletedMediaIds.push(id);
      }
    }
    this.trips.delete(tripId);
    return deletedMediaIds;
  }
}
