export type PersistState = 'persisted' | 'best-effort' | 'unsupported';

function storageManager(): StorageManager | null {
  if (typeof navigator === 'undefined' || !navigator.storage) return null;
  if (typeof navigator.storage.persisted !== 'function') return null;
  return navigator.storage;
}

/** Reads whether the browser has granted durable (non-evictable) storage for this origin. */
export async function getPersistState(): Promise<PersistState> {
  const sm = storageManager();
  if (!sm) return 'unsupported';
  try {
    return (await sm.persisted()) ? 'persisted' : 'best-effort';
  } catch {
    return 'unsupported';
  }
}

/**
 * Asks for durable storage. Chromium decides silently (engagement heuristics);
 * Firefox may show a permission prompt. Safe to call repeatedly.
 */
export async function requestPersistentStorage(): Promise<PersistState> {
  const sm = storageManager();
  if (!sm || typeof sm.persist !== 'function') return 'unsupported';
  try {
    if (await sm.persisted()) return 'persisted';
    return (await sm.persist()) ? 'persisted' : 'best-effort';
  } catch {
    return 'unsupported';
  }
}

let silentRequestDone = false;

/** Fire-and-forget silent request, at most once per session (called after saving a prompt). */
export function ensurePersistentStorageOnce(): void {
  if (silentRequestDone) return;
  silentRequestDone = true;
  void requestPersistentStorage();
}
