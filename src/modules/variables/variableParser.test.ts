import { describe, expect, it } from 'vitest';
import type { PromptVariable } from '../../core/storage/types';
import {
  extractVariableNames,
  getInitialVariableValues,
  getMissingRequiredVariables,
  interpolatePromptSegments,
  renderFinalPromptText,
  syncPromptVariables,
} from './variableParser';

describe('variableParser', () => {
  it('extracts unique Latin and Arabic variable names in order of appearance', () => {
    const content =
      'Review {{code_snippet}} for {{role}}, translate summary to {{اللغة}}, repeat {{role}} and {{النبرة-العامة}}.';
    expect(extractVariableNames(content)).toEqual([
      'code_snippet',
      'role',
      'اللغة',
      'النبرة-العامة',
    ]);
  });

  it('syncPromptVariables preserves existing metadata while adding newly detected tokens', () => {
    const existing: PromptVariable[] = [
      {
        name: 'role',
        type: 'select',
        defaultValue: 'Staff Engineer',
        required: true,
        options: ['Staff Engineer', 'AppSec Lead'],
      },
      {
        name: 'removed_var',
        type: 'text',
        defaultValue: 'old',
        required: false,
      },
    ];

    const synced = syncPromptVariables('Act as {{role}} reviewing {{target}}.', existing);
    expect(synced).toHaveLength(2);
    expect(synced[0]).toEqual(existing[0]);
    expect(synced[1]).toMatchObject({
      name: 'target',
      type: 'text',
      required: true,
    });
  });

  it('interpolates values, formats booleans as Yes/No, and flags missing required variables', () => {
    const defs: PromptVariable[] = [
      { name: 'role', type: 'text', defaultValue: 'Engineer', required: true },
      { name: 'strict', type: 'boolean', defaultValue: 'true', required: false },
      { name: 'snippet', type: 'textarea', defaultValue: '', required: true },
      { name: 'notes', type: 'text', defaultValue: '', required: false },
    ];

    const initial = getInitialVariableValues(defs);
    expect(initial).toEqual({
      role: 'Engineer',
      strict: 'true',
      snippet: '',
      notes: '',
    });

    const missing = getMissingRequiredVariables(initial, defs);
    expect(missing.map((v) => v.name)).toEqual(['snippet']);

    const segments = interpolatePromptSegments(
      'Role: {{role}} | Strict: {{strict}} | Code: {{snippet}} | Extra: {{notes}}',
      initial,
      defs,
    );
    expect(segments.find((s) => s.varName === 'strict')?.text).toBe('Yes');
    expect(segments.find((s) => s.varName === 'snippet')?.isRequiredMissing).toBe(true);

    const rendered = renderFinalPromptText(
      'Role: {{role}} | Strict: {{strict}} | Extra:{{notes}}',
      { role: 'AppSec Lead', strict: 'false', snippet: 'const x = 1;', notes: '' },
      defs,
    );
    expect(rendered).toBe('Role: AppSec Lead | Strict: No | Extra:');
  });
});
