import type { AIModelDefinition } from '../../core/storage/types';

export const DEFAULT_AI_MODELS: AIModelDefinition[] = [
  {
    id: 'chatgpt',
    name: 'ChatGPT',
    url: 'https://chatgpt.com/',
    shortCode: 'GPT',
    color: '#10A37F',
    enabled: true,
  },
  {
    id: 'claude',
    name: 'Claude',
    url: 'https://claude.ai/new',
    shortCode: 'CLD',
    color: '#D97757',
    enabled: true,
  },
  {
    id: 'gemini',
    name: 'Gemini',
    url: 'https://gemini.google.com/app',
    shortCode: 'GEM',
    color: '#3B82F6',
    enabled: true,
  },
  {
    id: 'perplexity',
    name: 'Perplexity',
    url: 'https://www.perplexity.ai/',
    shortCode: 'PPLX',
    color: '#0D9488',
    enabled: true,
  },
  {
    id: 'deepseek',
    name: 'DeepSeek',
    url: 'https://chat.deepseek.com/',
    shortCode: 'DSK',
    color: '#4F46E5',
    enabled: true,
  },
  {
    id: 'copilot',
    name: 'Copilot',
    url: 'https://copilot.microsoft.com/',
    shortCode: 'CPL',
    color: '#0284C7',
    enabled: false,
  },
];

export function getModelById(models: AIModelDefinition[], id?: string): AIModelDefinition | undefined {
  if (!id) return undefined;
  return models.find((m) => m.id === id);
}
