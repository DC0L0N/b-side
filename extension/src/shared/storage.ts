import type { Language, ThemeMode, VaultSnapshot } from '../../../src/core/storage/types';
import { createSampleVaultSnapshot } from '../../../src/core/sampleData';

export const VAULT_STORAGE_KEY = 'pv_ext_vault_v1';
export const PREFS_STORAGE_KEY = 'pv_ext_prefs_v1';

export interface ExtensionPrefs {
  showFloatingButton: boolean;
  lastSyncedAt?: string;
  languageOverride?: Language;
  themeOverride?: ThemeMode;
}

export const DEFAULT_EXT_PREFS: ExtensionPrefs = {
  showFloatingButton: true,
};

export interface ExtensionVaultState {
  snapshot: VaultSnapshot;
  prefs: ExtensionPrefs;
}

export const SUPPORTED_AI_HOSTS = [
  'chatgpt.com',
  'chat.openai.com',
  'claude.ai',
  'gemini.google.com',
  'www.perplexity.ai',
  'perplexity.ai',
  'chat.deepseek.com',
] as const;

export function isSupportedAiUrl(url?: string): boolean {
  if (!url) return false;
  try {
    const parsed = new URL(url);
    return (SUPPORTED_AI_HOSTS as readonly string[]).includes(parsed.hostname);
  } catch {
    return false;
  }
}

export function getChromeStorage(): chrome.storage.StorageArea | null {
  if (typeof chrome !== 'undefined' && chrome.storage?.local) {
    return chrome.storage.local;
  }
  return null;
}

/**
 * Strips heavy baked base64 images when saving inside extension storage so
 * large custom CD libraries stay comfortably inside chrome.storage.local quota.
 */
export function compactSnapshotForExtension(snapshot: VaultSnapshot): VaultSnapshot {
  return {
    ...snapshot,
    categories: snapshot.categories.map((c) => ({
      ...c,
      bakedDataUrl: undefined,
    })),
  };
}

export async function loadExtensionState(): Promise<ExtensionVaultState> {
  const area = getChromeStorage();
  if (!area) {
    return {
      snapshot: createSampleVaultSnapshot('en', 'light'),
      prefs: DEFAULT_EXT_PREFS,
    };
  }
  const data = await area.get([VAULT_STORAGE_KEY, PREFS_STORAGE_KEY]);
  const snapshot =
    (data[VAULT_STORAGE_KEY] as VaultSnapshot | undefined) ??
    createSampleVaultSnapshot('en', 'light');
  const prefs: ExtensionPrefs = {
    ...DEFAULT_EXT_PREFS,
    ...((data[PREFS_STORAGE_KEY] as Partial<ExtensionPrefs> | undefined) ?? {}),
  };
  return { snapshot, prefs };
}

export async function saveExtensionSnapshot(
  snapshot: VaultSnapshot,
  syncedAt: string = new Date().toISOString(),
): Promise<VaultSnapshot> {
  const area = getChromeStorage();
  const compact = compactSnapshotForExtension(snapshot);
  if (area) {
    const prev = await area.get(PREFS_STORAGE_KEY);
    const prefs: ExtensionPrefs = {
      ...DEFAULT_EXT_PREFS,
      ...((prev[PREFS_STORAGE_KEY] as Partial<ExtensionPrefs> | undefined) ?? {}),
      lastSyncedAt: syncedAt,
    };
    await area.set({
      [VAULT_STORAGE_KEY]: compact,
      [PREFS_STORAGE_KEY]: prefs,
    });
  }
  return compact;
}

export async function saveExtensionPrefs(patch: Partial<ExtensionPrefs>): Promise<ExtensionPrefs> {
  const area = getChromeStorage();
  if (!area) return { ...DEFAULT_EXT_PREFS, ...patch };
  const prev = await area.get(PREFS_STORAGE_KEY);
  const next: ExtensionPrefs = {
    ...DEFAULT_EXT_PREFS,
    ...((prev[PREFS_STORAGE_KEY] as Partial<ExtensionPrefs> | undefined) ?? {}),
    ...patch,
  };
  await area.set({ [PREFS_STORAGE_KEY]: next });
  return next;
}

export function resolveExtensionLanguage(state: ExtensionVaultState): Language {
  return state.prefs.languageOverride ?? state.snapshot.settings.language ?? 'en';
}

export function resolveExtensionTheme(state: ExtensionVaultState): ThemeMode {
  if (state.prefs.themeOverride) return state.prefs.themeOverride;
  const pref = state.snapshot.settings.themePreference;
  if (pref === 'dark' || pref === 'light') return pref;
  return typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-color-scheme: dark)').matches
    ? 'dark'
    : 'light';
}

export function getDiscAccentHex(presetId?: string): string {
  switch (presetId) {
    case 'art-koi':
      return '#DC2626';
    case 'art-floral':
      return '#B91C1C';
    case 'art-wave':
      return '#1D4ED8';
    case 'art-swans':
      return '#52525B';
    case 'cdr-cobalt':
      return '#2563EB';
    case 'cdr-magenta':
      return '#E11D48';
    case 'cdr-gold':
      return '#D97706';
    case 'cdr-emerald':
      return '#10B981';
    case 'cdr-violet':
      return '#7C3AED';
    case 'cdr-silver':
      return '#64748B';
    case 'cdr-graphite':
      return '#3F3F46';
    default:
      return '#184234';
  }
}
