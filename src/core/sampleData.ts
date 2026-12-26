import type { Category, Language, PromptItem, ThemePreference, VaultSnapshot } from './storage/types';
import { DEFAULT_AI_MODELS } from '../modules/models/aiModels';
import { DEFAULT_DISC_CONFIG } from '../modules/discs/discCatalog';
import { evaluateMilestones } from '../modules/gamification/engine';

export const DEFAULT_ONBOARDING_CATEGORY_IDS = [
  'cat-coding',
  'cat-writing',
  'cat-design',
] as const;

export function createSampleVaultSnapshot(
  language: Language = 'en',
  themePreference: ThemePreference = 'light',
): VaultSnapshot {
  const now = new Date().toISOString();

  const categories: Category[] = [
    {
      id: 'cat-coding',
      name: 'Coding',
      discConfig: {
        ...DEFAULT_DISC_CONFIG,
        mode: 'artwork',
        presetId: 'art-koi',
        scratches: 18,
        silkscreenMatte: 35,
        sheen: 45,
        catalogTitle: 'CODING',
        catalogNo: 'BS-001',
      },
      order: 0,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'cat-writing',
      name: 'Writing',
      discConfig: {
        ...DEFAULT_DISC_CONFIG,
        mode: 'artwork',
        presetId: 'art-floral',
        scratches: 20,
        silkscreenMatte: 40,
        sheen: 45,
        catalogTitle: 'WRITING',
        catalogNo: 'BS-002',
      },
      order: 1,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'cat-security',
      name: 'Security',
      discConfig: {
        ...DEFAULT_DISC_CONFIG,
        mode: 'metallic',
        presetId: 'cdr-cobalt',
        scratches: 30,
        silkscreenMatte: 45,
        sheen: 55,
        catalogTitle: 'SECURITY',
        catalogNo: 'BS-003',
      },
      order: 2,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'cat-learning',
      name: 'Learning',
      discConfig: {
        ...DEFAULT_DISC_CONFIG,
        mode: 'metallic',
        presetId: 'cdr-magenta',
        scratches: 32,
        silkscreenMatte: 45,
        sheen: 55,
        catalogTitle: 'LEARNING',
        catalogNo: 'BS-004',
      },
      order: 3,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'cat-design',
      name: 'Design',
      discConfig: {
        ...DEFAULT_DISC_CONFIG,
        mode: 'artwork',
        presetId: 'art-wave',
        scratches: 16,
        silkscreenMatte: 30,
        sheen: 45,
        catalogTitle: 'DESIGN',
        catalogNo: 'BS-005',
      },
      order: 4,
      createdAt: now,
      updatedAt: now,
    },
  ];

  const prompts: PromptItem[] = [
    {
      id: 'p-01',
      title: 'Code Reviewer',
      description:
        'Analyze React components for performance, readability, and pattern anti-patterns.',
      content: `Act as a {{role}} reviewing the following {{language}} code. Focus on performance, memory leaks, and best practices. Adhere strictly to constraints: Strict Mode: {{strict_mode}}.

Analyze the code snippet below:
\`\`\`
{{code_snippet}}
\`\`\`

Provide actionable review feedback, architectural notes, and optimized alternatives.`,
      categoryId: 'cat-coding',
      tags: ['React', 'Quality'],
      models: ['claude', 'chatgpt', 'gemini'],
      preferredModelId: 'claude',
      variables: [
        {
          name: 'role',
          type: 'text',
          defaultValue: 'Senior Frontend Engineer',
          required: true,
        },
        {
          name: 'language',
          type: 'select',
          defaultValue: 'TypeScript',
          required: true,
          options: ['TypeScript', 'JavaScript', 'Python', 'Go'],
        },
        {
          name: 'strict_mode',
          type: 'boolean',
          defaultValue: 'true',
          required: false,
          description: 'Enforce strict guidelines',
        },
        {
          name: 'code_snippet',
          type: 'textarea',
          defaultValue:
            'interface User { id: string; name: string; }\nconst greetUser = (user: User): string => {\n  return `Hello, ${user.name}!`;\n}',
          required: true,
        },
      ],
      isFavorite: true,
      useCount: 12,
      lastUsedAt: now,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'p-02',
      title: 'SQL Query Optimizer',
      description:
        'Optimize slow SQL queries, suggest indexes, and review query execution plans.',
      content: 'Optimize this {{dialect}} query and explain index tradeoffs:\n\n{{query}}',
      categoryId: 'cat-coding',
      tags: ['Postgres', 'SQL'],
      models: ['chatgpt', 'claude'],
      preferredModelId: 'chatgpt',
      variables: [
        { name: 'dialect', type: 'text', defaultValue: 'PostgreSQL 16', required: true },
        {
          name: 'query',
          type: 'textarea',
          defaultValue: 'SELECT * FROM prompts WHERE category_id = $1 ORDER BY updated_at DESC;',
          required: false,
        },
      ],
      isFavorite: true,
      useCount: 8,
      lastUsedAt: now,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'p-03',
      title: 'XSS Security Audit',
      description:
        'Inspect frontend inputs, sanitization routines, and CSP headers for XSS vectors.',
      content: `Act as an expert penetration tester specializing in web application security.
Analyze the following {{target_stack}} code for potential Cross-Site Scripting (XSS) injection vectors.

Examine this code snippet:
\`\`\`
{{code_snippet}}
\`\`\`

Identify all inputs, source sinks, reflection points, and unescaped data interpolation.
Assess vulnerability impact based on {{severity_level}} rating.
Provide remediation strategies including robust sanitization, CSP headers, and secure code samples.`,
      categoryId: 'cat-coding',
      tags: ['WebSec', 'OWASP'],
      models: ['claude', 'chatgpt', 'gemini'],
      preferredModelId: 'claude',
      variables: [
        {
          name: 'target_stack',
          type: 'select',
          defaultValue: 'React, Node.js',
          required: true,
          options: ['React, Node.js', 'Next.js', 'Vanilla JS', 'Chrome Extension MV3'],
        },
        {
          name: 'code_snippet',
          type: 'textarea',
          defaultValue: '',
          required: true,
        },
        {
          name: 'severity_level',
          type: 'select',
          defaultValue: 'High',
          required: true,
          options: ['Critical', 'High', 'Medium', 'Low'],
        },
      ],
      isFavorite: true,
      useCount: 9,
      lastUsedAt: now,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'p-04',
      title: 'Unit Test Generator',
      description:
        'Generate comprehensive unit test suites for TypeScript functions and React hooks.',
      content:
        'Write Vitest unit tests covering happy paths and edge cases for {{module_name}}:\n\n{{source}}',
      categoryId: 'cat-coding',
      tags: ['Vitest', 'TS'],
      models: ['chatgpt', 'claude'],
      preferredModelId: 'chatgpt',
      variables: [
        { name: 'module_name', type: 'text', defaultValue: 'variableParser.ts', required: true },
        { name: 'source', type: 'textarea', defaultValue: '', required: false },
      ],
      isFavorite: true,
      useCount: 6,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'p-05',
      title: 'API Schema Designer',
      description:
        'Generate Zod schemas, OpenAPI definitions, and REST endpoint architectures.',
      content:
        'Design a Zod schema and typed contract for {{resource}} with {{auth_mode}} auth (v{{version}}).',
      categoryId: 'cat-coding',
      tags: ['REST', 'Zod'],
      models: ['claude', 'gemini'],
      preferredModelId: 'claude',
      variables: [
        { name: 'resource', type: 'text', defaultValue: 'PromptBackup', required: true },
        {
          name: 'auth_mode',
          type: 'select',
          defaultValue: 'Local-first',
          required: true,
          options: ['Local-first', 'JWT', 'OAuth2'],
        },
        { name: 'version', type: 'number', defaultValue: '1', required: false },
      ],
      isFavorite: true,
      useCount: 5,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'p-06',
      title: 'Regex Debugger',
      description:
        'Explain, debug, and optimize complex regular expressions with test cases.',
      content: 'Explain and benchmark this regular expression for ReDoS safety: {{pattern}}',
      categoryId: 'cat-coding',
      tags: ['Parsing', 'Regex'],
      models: ['gemini', 'chatgpt'],
      preferredModelId: 'gemini',
      variables: [
        { name: 'pattern', type: 'text', defaultValue: '/{{\\s*([\\w-]+)\\s*}}/g', required: true },
      ],
      isFavorite: true,
      useCount: 4,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'p-07',
      title: 'صياغة بريد إلكتروني احترافي',
      description:
        'كتابة رسائل رسمية أو ودّية واضحة ومباشرة بالعربية مع تحكّم دقيق في النبرة والطول.',
      content:
        'اكتب بريداً إلكترونياً احترافياً موجهاً إلى {{المستلم}} حول {{الموضوع}} بنبرة {{النبرة}}.\nإضافة ملخص نقطي: {{ملخص_نقطي}}.',
      categoryId: 'cat-writing',
      tags: ['إيميل', 'عربي'],
      models: ['chatgpt', 'claude', 'gemini'],
      preferredModelId: 'chatgpt',
      variables: [
        { name: 'المستلم', type: 'text', defaultValue: 'مدير المنتج', required: true },
        { name: 'الموضوع', type: 'text', defaultValue: 'تحديث خارطة الطريق', required: true },
        {
          name: 'النبرة',
          type: 'select',
          defaultValue: 'مهنية ودّية',
          required: true,
          options: ['مهنية ودّية', 'رسمية', 'مختصرة ومباشرة'],
        },
        { name: 'ملخص_نقطي', type: 'boolean', defaultValue: 'true', required: false },
      ],
      isFavorite: true,
      useCount: 7,
      lastUsedAt: now,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'p-08',
      title: 'OWASP Threat Model Brief',
      description:
        'Map attack surfaces, trust boundaries, and concrete mitigations before shipping.',
      content: 'Build an OWASP-aligned threat model for {{feature}} running on {{stack}}.',
      categoryId: 'cat-security',
      tags: ['OWASP', 'Threat Model'],
      models: ['claude', 'perplexity'],
      preferredModelId: 'claude',
      variables: [
        { name: 'feature', type: 'text', defaultValue: 'JSON Backup Import', required: true },
        { name: 'stack', type: 'text', defaultValue: 'React + IndexedDB', required: true },
      ],
      isFavorite: false,
      useCount: 4,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'p-09',
      title: 'شرح مفهوم تقني بتدرّج عميق',
      description:
        'يشرح أي مفهوم برمجي من التشبيه البسيط حتى التطبيق العملي وأشهر الأخطاء الشائعة.',
      content: 'اشرح مفهوم {{المفهوم}} بأسلوب عملي مع مثال واقعي و3 أخطاء شائعة.',
      categoryId: 'cat-learning',
      tags: ['تعلم', 'مفاهيم'],
      models: ['gemini', 'claude'],
      preferredModelId: 'gemini',
      variables: [
        { name: 'المفهوم', type: 'text', defaultValue: 'IndexedDB Transactions', required: true },
      ],
      isFavorite: false,
      useCount: 5,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'p-10',
      title: 'Design System Critique',
      description:
        'Audit visual hierarchy, spacing rhythm, contrast, and interaction polish on any UI.',
      content: 'Critique this {{surface_type}} interface for hierarchy, contrast, and motion craft.',
      categoryId: 'cat-design',
      tags: ['UI/UX', 'Critique'],
      models: ['claude', 'gemini'],
      preferredModelId: 'claude',
      variables: [
        { name: 'surface_type', type: 'text', defaultValue: 'Operate Dashboard', required: true },
      ],
      isFavorite: true,
      useCount: 3,
      createdAt: now,
      updatedAt: now,
    },
  ];

  const baseSnapshot: VaultSnapshot = {
    version: 2,
    categories,
    prompts,
    recent: [
      { promptId: 'p-01', usedAt: now, modelId: 'claude' },
      { promptId: 'p-03', usedAt: now, modelId: 'claude' },
      { promptId: 'p-07', usedAt: now, modelId: 'chatgpt' },
    ],
    recentVariableValues: {
      role: ['Senior Frontend Engineer', 'AppSec Architect', 'Staff Full-Stack Engineer'],
      المستلم: ['مدير المنتج', 'فريق التطوير', 'العميل'],
    },
    models: DEFAULT_AI_MODELS.map((m) => ({ ...m })),
    unlockedMilestones: {},
    settings: {
      language,
      themePreference,
      viewMode: 'cards',
      hasExportedBackup: false,
      usedModelIds: ['claude'],
    },
  };

  const { updatedUnlocked } = evaluateMilestones(baseSnapshot);
  return {
    ...baseSnapshot,
    unlockedMilestones: updatedUnlocked,
  };
}

export function createCuratedVaultSnapshot(
  selectedCategoryIds: readonly string[],
  language: Language = 'en',
  themePreference: ThemePreference = 'light',
): VaultSnapshot {
  if (selectedCategoryIds.length === 0) {
    return createEmptySnapshot(language, themePreference);
  }
  const full = createSampleVaultSnapshot(language, themePreference);
  const keepCats = new Set(selectedCategoryIds);
  const categories = full.categories
    .filter((c) => keepCats.has(c.id))
    .map((c, idx) => ({ ...c, order: idx }));
  const prompts = full.prompts.filter((p) => p.categoryId !== null && keepCats.has(p.categoryId));
  const keptPromptIds = new Set(prompts.map((p) => p.id));
  const recent = full.recent.filter((r) => keptPromptIds.has(r.promptId));

  const curated: VaultSnapshot = {
    ...full,
    categories,
    prompts,
    recent,
    unlockedMilestones: {},
  };
  const { updatedUnlocked } = evaluateMilestones(curated);
  return {
    ...curated,
    unlockedMilestones: updatedUnlocked,
  };
}

export function createEmptySnapshot(
  language: Language = 'en',
  themePreference: ThemePreference = 'light',
): VaultSnapshot {
  return {
    version: 2,
    categories: [],
    prompts: [],
    recent: [],
    recentVariableValues: {},
    models: DEFAULT_AI_MODELS.map((m) => ({ ...m })),
    unlockedMilestones: {},
    settings: {
      language,
      themePreference,
      viewMode: 'cards',
      hasExportedBackup: false,
      usedModelIds: [],
    },
  };
}
