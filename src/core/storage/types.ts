import type { DiscRenderConfig } from '../../modules/discs/discCatalog';

export type Language = 'ar' | 'en';
export type ThemeMode = 'light' | 'dark';
export type ThemePreference = 'light' | 'dark' | 'system';
export type ViewMode = 'cards' | 'list';
export type NavSection = 'vault' | 'favorites' | 'recent' | 'settings';

export interface Category {
  id: string;
  name: string;
  discConfig: DiscRenderConfig;
  bakedDataUrl?: string;
  order: number;
  createdAt: string;
  updatedAt: string;
}

export type VariableType = 'text' | 'textarea' | 'select' | 'number' | 'boolean';

export interface PromptVariable {
  name: string;
  label?: string;
  type: VariableType;
  defaultValue?: string;
  required: boolean;
  description?: string;
  options?: string[];
}

export interface AIModelDefinition {
  id: string;
  name: string;
  url: string;
  shortCode: string;
  color: string;
  enabled: boolean;
  isCustom?: boolean;
}

export interface PromptItem {
  id: string;
  title: string;
  description?: string;
  content: string;
  categoryId: string | null;
  tags: string[];
  models: string[];
  preferredModelId?: string;
  variables: PromptVariable[];
  isFavorite: boolean;
  useCount: number;
  lastUsedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface RecentPromptEntry {
  promptId: string;
  usedAt: string;
  modelId?: string;
}

export type MilestoneId =
  | 'first_prompt'
  | 'disc_architect'
  | 'prompt_builder'
  | 'organized_library'
  | 'backup_ready'
  | 'prompt_curator';

export interface VaultSettings {
  language: Language;
  themePreference: ThemePreference;
  viewMode: ViewMode;
  hasExportedBackup: boolean;
  usedModelIds: string[];
  /** ISO time of the last full JSON backup export. */
  lastBackupAt?: string;
  /** Number of library edits (prompts / discs / models) since the last JSON backup. */
  editsSinceBackup?: number;
  /** ISO time of the first edit that is not yet covered by a backup. */
  pendingEditsSince?: string;
  /** ISO time until which the backup reminder stays hidden ("Later"). */
  backupSnoozedUntil?: string;
}

/** A past saved state of a prompt, kept in a separate IndexedDB store (max 10 per prompt). */
export interface PromptRevision {
  id: string;
  promptId: string;
  savedAt: string;
  title: string;
  description?: string;
  content: string;
  variables: PromptVariable[];
}

export type PromptHistoryMap = Record<string, PromptRevision[]>;

export interface VaultSnapshot {
  version: 2;
  categories: Category[];
  prompts: PromptItem[];
  recent: RecentPromptEntry[];
  recentVariableValues: Record<string, string[]>;
  models: AIModelDefinition[];
  unlockedMilestones: Partial<Record<MilestoneId, string>>;
  settings: VaultSettings;
}

export interface VaultRepository {
  readonly adapterName: string;
  load(): Promise<VaultSnapshot>;
  save(snapshot: VaultSnapshot): Promise<void>;
  resetToSample(): Promise<VaultSnapshot>;
  clearAll(): Promise<VaultSnapshot>;
}
