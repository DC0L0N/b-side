import type { MilestoneId, PromptItem, VaultSnapshot } from '../../core/storage/types';
import { extractVariableNames } from '../variables/variableParser';

export interface CraftCheck {
  id: 'title' | 'category' | 'description' | 'tags' | 'variables';
  done: boolean;
}

export interface CraftEvaluation {
  score: number;
  level: 'draft' | 'solid' | 'crafted';
  checks: CraftCheck[];
}

export function calculateCraftScore(
  prompt: Pick<PromptItem, 'title' | 'description' | 'content' | 'categoryId' | 'tags' | 'variables'>,
): CraftEvaluation {
  const detectedCount = Math.max(
    prompt.variables.length,
    extractVariableNames(prompt.content).length,
  );

  const checks: CraftCheck[] = [
    { id: 'title', done: prompt.title.trim().length >= 3 },
    { id: 'category', done: Boolean(prompt.categoryId) },
    {
      id: 'description',
      done: Boolean(prompt.description && prompt.description.trim().length >= 8),
    },
    { id: 'tags', done: prompt.tags.length >= 1 },
    { id: 'variables', done: detectedCount >= 1 },
  ];

  const doneCount = checks.filter((c) => c.done).length;
  const score = Math.round((doneCount / checks.length) * 100);
  const level: CraftEvaluation['level'] =
    score >= 100 ? 'crafted' : score >= 60 ? 'solid' : 'draft';

  return { score, level, checks };
}

export interface MilestoneDefinition {
  id: MilestoneId;
  index: string;
  titleEn: string;
  titleAr: string;
  descEn: string;
  descAr: string;
  check: (snapshot: VaultSnapshot) => boolean;
}

/**
 * 6 Meaningful Vault Mastery Milestones matching interfaces 2 mockups (6) & (7):
 */
export const MILESTONE_DEFINITIONS: MilestoneDefinition[] = [
  {
    id: 'first_prompt',
    index: '01',
    titleEn: 'FIRST PROMPT',
    titleAr: 'البرومبت الأول',
    descEn: 'Save your first prompt template to the vault.',
    descAr: 'حفظ أول قالب برومبت في الخزنة.',
    check: (s) => s.prompts.length >= 1,
  },
  {
    id: 'disc_architect',
    index: '02',
    titleEn: 'DISC ARCHITECT',
    titleAr: 'معماري الأسطوانات',
    descEn: 'Press at least 3 custom category discs onto your shelf.',
    descAr: 'تجهيز 3 أسطوانات تصنيف على الرف.',
    check: (s) => s.categories.length >= 3,
  },
  {
    id: 'prompt_builder',
    index: '03',
    titleEn: 'PROMPT BUILDER',
    titleAr: 'صانع القوالب الذكية',
    descEn: 'Craft a dynamic prompt containing {{variables}}.',
    descAr: 'بناء قالب ذكي يحتوي على متغيرات {{...}}.',
    check: (s) =>
      s.prompts.some(
        (p) => p.variables.length >= 1 || extractVariableNames(p.content).length >= 1,
      ),
  },
  {
    id: 'organized_library',
    index: '04',
    titleEn: 'ORGANIZED LIBRARY',
    titleAr: 'مكتبة منظّمة',
    descEn: 'Tag at least 80% of your prompt library.',
    descAr: 'وسم 80% على الأقل من برومبتات مكتبتك.',
    check: (s) => {
      if (s.prompts.length < 3) return false;
      const tagged = s.prompts.filter((p) => p.tags.length > 0).length;
      return tagged / s.prompts.length >= 0.8;
    },
  },
  {
    id: 'backup_ready',
    index: '05',
    titleEn: 'BACKUP READY',
    titleAr: 'نسخة احتياطية آمنة',
    descEn: 'Export a portable JSON or Markdown backup.',
    descAr: 'تصدير أول نسخة احتياطية JSON أو Markdown.',
    check: (s) => s.settings.hasExportedBackup,
  },
  {
    id: 'prompt_curator',
    index: '06',
    titleEn: 'PROMPT CURATOR',
    titleAr: 'مُنسّق محترف',
    descEn: 'Use prompts across 2+ AI models and craft 5+ complete templates.',
    descAr: 'استخدام برومبتاتك مع نموذجين مختلفين وإتقان 5 قوالب كاملة.',
    check: (s) =>
      s.settings.usedModelIds.length >= 2 &&
      s.prompts.filter((p) => calculateCraftScore(p).score === 100).length >= 5,
  },
];

export function evaluateMilestones(snapshot: VaultSnapshot): {
  updatedUnlocked: Partial<Record<MilestoneId, string>>;
  newlyUnlocked: MilestoneId[];
} {
  const updatedUnlocked: Partial<Record<MilestoneId, string>> = {
    ...snapshot.unlockedMilestones,
  };
  const newlyUnlocked: MilestoneId[] = [];
  const now = new Date().toISOString();

  for (const def of MILESTONE_DEFINITIONS) {
    if (!updatedUnlocked[def.id] && def.check(snapshot)) {
      updatedUnlocked[def.id] = now;
      newlyUnlocked.push(def.id);
    }
  }

  return { updatedUnlocked, newlyUnlocked };
}

export function computeMasterySummary(snapshot: VaultSnapshot) {
  const unlockedCount = MILESTONE_DEFINITIONS.filter((m) =>
    Boolean(snapshot.unlockedMilestones[m.id]),
  ).length;
  const totalMilestones = MILESTONE_DEFINITIONS.length;
  const masteryPercent = Math.round((unlockedCount / totalMilestones) * 100);

  const totalTemplates = snapshot.prompts.length;
  const taggedCount = snapshot.prompts.filter((p) => p.tags.length > 0).length;
  const taggedPercent =
    totalTemplates > 0 ? Math.round((taggedCount / totalTemplates) * 100) : 0;

  return {
    unlockedCount,
    totalMilestones,
    masteryPercent,
    totalTemplates,
    taggedPercent,
    totalDiscs: snapshot.categories.length,
  };
}
