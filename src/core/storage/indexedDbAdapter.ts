import type { PromptHistoryMap, PromptRevision, VaultRepository, VaultSnapshot } from './types';
import { promptHistoryMapSchema, vaultSnapshotSchema } from '../validation/vaultSchema';
import { createEmptySnapshot, createSampleVaultSnapshot } from '../sampleData';

const DB_NAME = 'prompt-vault-db';
const DB_VERSION = 2;
const STORE_NAME = 'vault_state';
/** Separate store so revision history never bloats the primary snapshot. Key = promptId. */
const HISTORY_STORE = 'prompt_history';
const HISTORY_FALLBACK_LS_KEY = 'prompt_vault_history_fallback_v1';
const SNAPSHOT_KEY = 'primary_snapshot_v3';
const LEGACY_V2_KEY = 'primary_snapshot_v2';
const FALLBACK_LS_KEY = 'prompt_vault_idb_fallback_v3';
export const ONBOARDING_DONE_KEY = 'pv_onboarding_done_v1';

function markExistingUserOnboarded(): void {
  try {
    if (typeof window !== 'undefined' && !window.localStorage.getItem(ONBOARDING_DONE_KEY)) {
      window.localStorage.setItem(ONBOARDING_DONE_KEY, '1');
    }
  } catch {
    // Ignore storage restrictions
  }
}

function openVaultDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
      if (!db.objectStoreNames.contains(HISTORY_STORE)) {
        db.createObjectStore(HISTORY_STORE);
      }
    };
    request.onsuccess = () => {
      const db = request.result;
      // Let a newer tab/version upgrade the schema instead of blocking it forever.
      db.onversionchange = () => db.close();
      resolve(db);
    };
    request.onerror = () => reject(request.error ?? new Error('Failed to open IndexedDB'));
  });
}

function readKeyFromDb(db: IDBDatabase, key: string): Promise<unknown> {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readonly');
    const store = tx.objectStore(STORE_NAME);
    const req = store.get(key);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error('Failed to read from IndexedDB'));
  });
}

function writeSnapshotToDb(db: IDBDatabase, snapshot: VaultSnapshot): Promise<void> {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    store.put(snapshot, SNAPSHOT_KEY);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error('Failed to write to IndexedDB'));
    tx.onabort = () => reject(tx.error ?? new Error('IndexedDB write transaction aborted'));
  });
}

/**
 * Production Local-First IndexedDB Adapter with serialized write queue
 * (eliminates concurrent overwrite races) and Zod read-boundary validation.
 */
export class IndexedDbVaultAdapter implements VaultRepository {
  readonly adapterName = 'IndexedDB';
  private dbPromise: Promise<IDBDatabase> | null = null;
  private writeChain: Promise<void> = Promise.resolve();

  private getDb(): Promise<IDBDatabase> {
    if (!this.dbPromise) {
      this.dbPromise = openVaultDatabase().catch((err) => {
        this.dbPromise = null;
        throw err;
      });
    }
    return this.dbPromise;
  }

  async load(): Promise<VaultSnapshot> {
    try {
      const db = await this.getDb();
      const rawV3 = await readKeyFromDb(db, SNAPSHOT_KEY);
      if (rawV3) {
        const parsed = vaultSnapshotSchema.safeParse(rawV3);
        if (parsed.success) {
          markExistingUserOnboarded();
          return parsed.data as VaultSnapshot;
        }
      }

      // Smoothly migrate any prior v2 vault while adopting the Warm Editorial Light default
      const rawV2 = await readKeyFromDb(db, LEGACY_V2_KEY);
      if (rawV2) {
        const parsed = vaultSnapshotSchema.safeParse(rawV2);
        if (parsed.success) {
          const migrated: VaultSnapshot = {
            ...(parsed.data as VaultSnapshot),
            settings: {
              ...(parsed.data as VaultSnapshot).settings,
              themePreference: 'light',
            },
          };
          markExistingUserOnboarded();
          await this.save(migrated);
          return migrated;
        }
      }
    } catch {
      try {
        const rawLs = window.localStorage.getItem(FALLBACK_LS_KEY);
        if (rawLs) {
          const parsed = vaultSnapshotSchema.safeParse(JSON.parse(rawLs));
          if (parsed.success) {
            markExistingUserOnboarded();
            return parsed.data as VaultSnapshot;
          }
        }
      } catch {
        // Ignore corrupt fallback
      }
    }

    const seeded = createSampleVaultSnapshot('en', 'light');
    await this.save(seeded);
    return seeded;
  }

  async save(snapshot: VaultSnapshot): Promise<void> {
    this.writeChain = this.writeChain
      .catch(() => {})
      .then(async () => {
        try {
          const db = await this.getDb();
          await writeSnapshotToDb(db, snapshot);
        } catch {
          try {
            window.localStorage.setItem(FALLBACK_LS_KEY, JSON.stringify(snapshot));
          } catch {
            // Ignore storage quota overflow
          }
        }
      });
    return this.writeChain;
  }

  async resetToSample(): Promise<VaultSnapshot> {
    const current = await this.load().catch(() => null);
    const fresh = createSampleVaultSnapshot(
      current?.settings.language ?? 'en',
      current?.settings.themePreference ?? 'light',
    );
    await this.save(fresh);
    return fresh;
  }

  async clearAll(): Promise<VaultSnapshot> {
    const current = await this.load().catch(() => null);
    const empty = createEmptySnapshot(
      current?.settings.language ?? 'en',
      current?.settings.themePreference ?? 'light',
    );
    await this.save(empty);
    return empty;
  }
}

export const vaultRepository: VaultRepository = new IndexedDbVaultAdapter();

function historyRequest<T>(
  db: IDBDatabase,
  mode: IDBTransactionMode,
  run: (store: IDBObjectStore) => IDBRequest<T> | void,
): Promise<T | undefined> {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(HISTORY_STORE, mode);
    const req = run(tx.objectStore(HISTORY_STORE));
    let result: T | undefined;
    if (req) req.onsuccess = () => (result = req.result);
    tx.oncomplete = () => resolve(result);
    tx.onerror = () => reject(tx.error ?? new Error('History transaction failed'));
    tx.onabort = () => reject(tx.error ?? new Error('History transaction aborted'));
  });
}

function readHistoryFallback(): PromptHistoryMap {
  try {
    const raw = window.localStorage.getItem(HISTORY_FALLBACK_LS_KEY);
    if (!raw) return {};
    const parsed = promptHistoryMapSchema.safeParse(JSON.parse(raw));
    return parsed.success ? (parsed.data as PromptHistoryMap) : {};
  } catch {
    return {};
  }
}

function writeHistoryFallback(map: PromptHistoryMap) {
  try {
    window.localStorage.setItem(HISTORY_FALLBACK_LS_KEY, JSON.stringify(map));
  } catch {
    // Ignore quota overflow
  }
}

/**
 * Per-prompt revision history (max 10 each) in its own IndexedDB object store,
 * with the same serialized write queue + Zod read validation as the vault snapshot.
 */
export class PromptHistoryRepository {
  private dbPromise: Promise<IDBDatabase> | null = null;
  private writeChain: Promise<unknown> = Promise.resolve();

  private getDb(): Promise<IDBDatabase> {
    if (!this.dbPromise) {
      this.dbPromise = openVaultDatabase().catch((err) => {
        this.dbPromise = null;
        throw err;
      });
    }
    return this.dbPromise;
  }

  private enqueue<T>(job: () => Promise<T>): Promise<T> {
    const next = this.writeChain.catch(() => {}).then(job);
    this.writeChain = next;
    return next;
  }

  async list(promptId: string): Promise<PromptRevision[]> {
    await this.writeChain.catch(() => {});
    try {
      const db = await this.getDb();
      const raw = await historyRequest<unknown>(db, 'readonly', (s) => s.get(promptId));
      const parsed = promptHistoryMapSchema.safeParse({ [promptId]: raw ?? [] });
      return parsed.success ? ((parsed.data[promptId] ?? []) as PromptRevision[]) : [];
    } catch {
      return readHistoryFallback()[promptId] ?? [];
    }
  }

  async listAll(): Promise<PromptHistoryMap> {
    await this.writeChain.catch(() => {});
    try {
      const db = await this.getDb();
      const keys = ((await historyRequest<IDBValidKey[]>(db, 'readonly', (s) => s.getAllKeys())) ??
        []) as IDBValidKey[];
      const values = ((await historyRequest<unknown[]>(db, 'readonly', (s) => s.getAll())) ??
        []) as unknown[];
      const map: Record<string, unknown> = {};
      keys.forEach((k, i) => {
        map[String(k)] = values[i];
      });
      const parsed = promptHistoryMapSchema.safeParse(map);
      return parsed.success ? (parsed.data as PromptHistoryMap) : {};
    } catch {
      return readHistoryFallback();
    }
  }

  save(promptId: string, revisions: PromptRevision[]): Promise<void> {
    return this.enqueue(async () => {
      try {
        const db = await this.getDb();
        await historyRequest(db, 'readwrite', (s) => {
          s.put(revisions, promptId);
        });
      } catch {
        writeHistoryFallback({ ...readHistoryFallback(), [promptId]: revisions });
      }
    });
  }

  replaceAll(map: PromptHistoryMap): Promise<void> {
    return this.enqueue(async () => {
      try {
        const db = await this.getDb();
        await historyRequest(db, 'readwrite', (s) => {
          s.clear();
          for (const [promptId, list] of Object.entries(map)) {
            if (list.length > 0) s.put(list, promptId);
          }
        });
      } catch {
        writeHistoryFallback(map);
      }
    });
  }

  clear(): Promise<void> {
    return this.replaceAll({});
  }
}

export const promptHistoryRepository = new PromptHistoryRepository();
