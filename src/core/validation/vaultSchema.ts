import { z } from 'zod';

const SAFE_HTTP_URL = z
  .string()
  .trim()
  .url('Invalid URL format')
  .refine(
    (val) => /^https?:\/\//i.test(val),
    'Only http:// and https:// URLs are allowed',
  );

const SAFE_IMAGE_SRC = z
  .string()
  .refine(
    (val) =>
      val.startsWith('/assets/discs/') ||
      /^data:image\/(png|jpeg|jpg|webp);base64,/i.test(val),
    'Unsafe or unsupported image data format',
  );

export const discRenderConfigSchema = z.object({
  mode: z.enum(['artwork', 'metallic', 'custom', 'blank']),
  presetId: z.string().min(1).max(64),
  customImageUrl: SAFE_IMAGE_SRC.optional(),
  zoom: z.number().min(0.5).max(3.5),
  rotation: z.number().min(-360).max(360),
  panX: z.number().min(-1.5).max(1.5),
  panY: z.number().min(-1.5).max(1.5),
  scratches: z.number().min(0).max(100),
  silkscreenMatte: z.number().min(0).max(100),
  sheen: z.number().min(0).max(100),
  showRetroMetadata: z.boolean(),
  catalogTitle: z.string().max(64),
  catalogNo: z.string().max(24),
});

export const categorySchema = z.object({
  id: z.string().min(1).max(80),
  name: z.string().trim().min(1, 'Category name is required').max(48),
  discConfig: discRenderConfigSchema,
  bakedDataUrl: SAFE_IMAGE_SRC.optional(),
  order: z.number().int().min(0),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export const promptVariableSchema = z.object({
  name: z.string().trim().min(1).max(64),
  label: z.string().max(80).optional(),
  type: z.enum(['text', 'textarea', 'select', 'number', 'boolean']),
  defaultValue: z.string().max(4000).optional(),
  required: z.boolean(),
  description: z.string().max(240).optional(),
  options: z.array(z.string().max(120)).max(50).optional(),
});

export const aiModelSchema = z.object({
  id: z.string().min(1).max(64),
  name: z.string().trim().min(1).max(48),
  url: SAFE_HTTP_URL,
  shortCode: z.string().min(1).max(8),
  color: z.string().regex(/^#[0-9a-fA-F]{3,8}$/, 'Invalid hex color'),
  enabled: z.boolean(),
  isCustom: z.boolean().optional(),
});

export const promptItemSchema = z.object({
  id: z.string().min(1).max(80),
  title: z.string().trim().min(1, 'Prompt title is required').max(140),
  description: z.string().max(400).optional(),
  content: z.string().min(1, 'Prompt content is required').max(30000),
  categoryId: z.string().min(1).max(80).nullable(),
  tags: z.array(z.string().trim().min(1).max(40)).max(24),
  models: z.array(z.string().min(1).max(64)).max(20),
  preferredModelId: z.string().min(1).max(64).optional(),
  variables: z.array(promptVariableSchema).max(40),
  isFavorite: z.boolean(),
  useCount: z.number().int().min(0),
  lastUsedAt: z.string().optional(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export const recentPromptEntrySchema = z.object({
  promptId: z.string().min(1).max(80),
  usedAt: z.string(),
  modelId: z.string().max(64).optional(),
});

export const milestoneIdSchema = z.enum([
  'first_prompt',
  'disc_architect',
  'prompt_builder',
  'organized_library',
  'backup_ready',
  'prompt_curator',
]);

export const vaultSettingsSchema = z.object({
  language: z.enum(['ar', 'en']),
  themePreference: z.enum(['light', 'dark', 'system']),
  viewMode: z.enum(['cards', 'list']),
  hasExportedBackup: z.boolean(),
  usedModelIds: z.array(z.string().max(64)).max(40),
  lastBackupAt: z.string().max(40).optional(),
  editsSinceBackup: z.number().int().min(0).max(100000).optional(),
  pendingEditsSince: z.string().max(40).optional(),
  backupSnoozedUntil: z.string().max(40).optional(),
});

export const vaultSnapshotSchema = z.object({
  version: z.literal(2),
  categories: z.array(categorySchema).max(100),
  prompts: z.array(promptItemSchema).max(2000),
  recent: z.array(recentPromptEntrySchema).max(50),
  recentVariableValues: z.record(z.string(), z.array(z.string().max(4000)).max(5)),
  models: z.array(aiModelSchema).max(40),
  unlockedMilestones: z
    .object({
      first_prompt: z.string().optional(),
      disc_architect: z.string().optional(),
      prompt_builder: z.string().optional(),
      organized_library: z.string().optional(),
      backup_ready: z.string().optional(),
      prompt_curator: z.string().optional(),
    })
    .optional()
    .default({}),
  settings: vaultSettingsSchema,
});

export type ValidatedVaultSnapshot = z.infer<typeof vaultSnapshotSchema>;

export const promptRevisionSchema = z.object({
  id: z.string().min(1).max(120),
  promptId: z.string().min(1).max(80),
  savedAt: z.string().max(40),
  title: z.string().max(140),
  description: z.string().max(400).optional(),
  content: z.string().max(30000),
  variables: z.array(promptVariableSchema).max(40),
});

export const promptHistoryMapSchema = z.record(
  z.string().max(80),
  z.array(promptRevisionSchema).max(10),
);

/** Backup file = vault snapshot + optional per-prompt revision history (older backups stay valid). */
export const backupFileSchema = vaultSnapshotSchema.extend({
  history: promptHistoryMapSchema.optional(),
});

export function validateCustomModelInput(name: string, url: string) {
  return z
    .object({
      name: z.string().trim().min(1, 'Model name is required').max(40),
      url: SAFE_HTTP_URL,
    })
    .safeParse({ name, url });
}
