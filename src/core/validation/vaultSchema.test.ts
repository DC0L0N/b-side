import { describe, expect, it } from 'vitest';
import { createSampleVaultSnapshot } from '../sampleData';
import {
  exportVaultToMarkdown,
  mergeVaultSnapshots,
  parseAndValidateBackupJson,
  serializeVaultToJson,
} from '../export/vaultExporter';
import { validateCustomModelInput, vaultSnapshotSchema } from './vaultSchema';

describe('vaultSchema & vaultExporter', () => {
  it('validates a serialized v2 sample vault snapshot cleanly', () => {
    const sample = createSampleVaultSnapshot('en', 'dark');
    const json = serializeVaultToJson(sample);
    const parsed = parseAndValidateBackupJson(json, sample);

    expect(parsed.ok).toBe(true);
    if (parsed.ok) {
      expect(parsed.stats.categories).toBe(sample.categories.length);
      expect(parsed.stats.prompts).toBe(sample.prompts.length);
      expect(parsed.stats.conflictingPromptIds).toBe(sample.prompts.length);
    }
  });

  it('rejects javascript: URLs and unsafe image data URIs (XSS defense)', () => {
    const badModel = validateCustomModelInput('EvilAI', 'javascript:alert(1)');
    expect(badModel.success).toBe(false);

    const goodModel = validateCustomModelInput('Mistral', 'https://chat.mistral.ai/');
    expect(goodModel.success).toBe(true);

    const sample = createSampleVaultSnapshot('en', 'dark');
    const tampered = {
      ...sample,
      categories: [
        {
          ...sample.categories[0],
          bakedDataUrl: 'data:image/svg+xml;base64,PHN2Zz48c2NyaXB0PmFsZXJ0KDEpPC9zY3JpcHQ+PC9zdmc+',
        },
      ],
    };
    const res = vaultSnapshotSchema.safeParse(tampered);
    expect(res.success).toBe(false);
  });

  it('merges incoming backup safely without deleting local prompts and prefers newer updatedAt', () => {
    const current = createSampleVaultSnapshot('en', 'dark');
    const futureIso = '2099-01-01T00:00:00.000Z';

    const incoming = {
      ...createSampleVaultSnapshot('en', 'dark'),
      prompts: [
        {
          ...current.prompts[0],
          title: 'Code Reviewer v2',
          updatedAt: futureIso,
        },
        {
          ...current.prompts[0],
          id: 'p-brand-new',
          title: 'Brand New Imported Prompt',
          updatedAt: futureIso,
        },
      ],
    };

    const merged = mergeVaultSnapshots(current, incoming);
    expect(merged.prompts.length).toBe(current.prompts.length + 1);
    expect(merged.prompts.find((p) => p.id === current.prompts[0].id)?.title).toBe(
      'Code Reviewer v2',
    );
    expect(merged.prompts.some((p) => p.id === 'p-brand-new')).toBe(true);
  });

  it('exports Obsidian-friendly Markdown containing frontmatter, discs, and fenced prompts', () => {
    const sample = createSampleVaultSnapshot('en', 'dark');
    const md = exportVaultToMarkdown(sample);

    expect(md).toContain('title: Prompt Vault Export');
    expect(md).toContain('## Code Reviewer');
    expect(md).toContain('- **Disc:** Coding');
    expect(md).toContain('```text');
  });
});
