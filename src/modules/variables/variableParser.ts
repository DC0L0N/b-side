import type { PromptVariable } from '../../core/storage/types';

/**
 * Matches {{variable_name}} supporting Latin, Arabic letters, digits, underscores, and hyphens.
 */
export const VARIABLE_TOKEN_REGEX = /{{\s*([a-zA-Z0-9_\u0600-\u06FF-]+)\s*}}/g;

export function extractVariableNames(content: string): string[] {
  const seen = new Set<string>();
  const ordered: string[] = [];
  const regex = new RegExp(VARIABLE_TOKEN_REGEX.source, 'g');
  let match: RegExpExecArray | null = regex.exec(content);

  while (match !== null) {
    const rawName = match[1]?.trim();
    if (rawName && !seen.has(rawName)) {
      seen.add(rawName);
      ordered.push(rawName);
    }
    match = regex.exec(content);
  }
  return ordered;
}

/**
 * Synchronizes detected {{variables}} in content with existing variable metadata.
 * Preserves user-configured types, defaults, options, and descriptions.
 */
export function syncPromptVariables(
  content: string,
  existing: PromptVariable[],
): PromptVariable[] {
  const detected = extractVariableNames(content);
  const existingMap = new Map(existing.map((v) => [v.name, v]));

  return detected.map((name) => {
    const prev = existingMap.get(name);
    if (prev) return prev;
    return {
      name,
      type: 'text',
      defaultValue: '',
      required: true,
      description: '',
      options: [],
    };
  });
}

export interface PreviewSegment {
  type: 'text' | 'variable';
  text: string;
  varName?: string;
  isFilled?: boolean;
  isRequiredMissing?: boolean;
}

export function getInitialVariableValues(variables: PromptVariable[]): Record<string, string> {
  const values: Record<string, string> = {};
  for (const v of variables) {
    if (v.type === 'boolean') {
      values[v.name] = v.defaultValue === 'true' ? 'true' : 'false';
    } else if (v.type === 'select') {
      values[v.name] = v.defaultValue || v.options?.[0] || '';
    } else {
      values[v.name] = v.defaultValue ?? '';
    }
  }
  return values;
}

export function interpolatePromptSegments(
  content: string,
  values: Record<string, string>,
  definitions: PromptVariable[],
): PreviewSegment[] {
  const defMap = new Map(definitions.map((v) => [v.name, v]));
  const segments: PreviewSegment[] = [];
  const regex = new RegExp(VARIABLE_TOKEN_REGEX.source, 'g');

  let lastIndex = 0;
  let match: RegExpExecArray | null = regex.exec(content);

  while (match !== null) {
    if (match.index > lastIndex) {
      segments.push({
        type: 'text',
        text: content.slice(lastIndex, match.index),
      });
    }

    const varName = match[1].trim();
    const def = defMap.get(varName);
    const rawVal = values[varName];

    let resolved = '';
    let isFilled = false;

    if (def?.type === 'boolean') {
      resolved = rawVal === 'true' ? 'Yes' : 'No';
      isFilled = true;
    } else if (rawVal !== undefined && rawVal.trim().length > 0) {
      resolved = rawVal;
      isFilled = true;
    }

    const isRequiredMissing = !isFilled && (def?.required ?? true);

    segments.push({
      type: 'variable',
      varName,
      text: isFilled ? resolved : `{{${varName}}}`,
      isFilled,
      isRequiredMissing,
    });

    lastIndex = match.index + match[0].length;
    match = regex.exec(content);
  }

  if (lastIndex < content.length) {
    segments.push({
      type: 'text',
      text: content.slice(lastIndex),
    });
  }

  return segments;
}

export function renderFinalPromptText(
  content: string,
  values: Record<string, string>,
  definitions: PromptVariable[],
): string {
  const segments = interpolatePromptSegments(content, values, definitions);
  return segments
    .map((seg) => {
      if (seg.type === 'text') return seg.text;
      if (seg.isFilled) return seg.text;
      const def = definitions.find((v) => v.name === seg.varName);
      if (def && !def.required) return '';
      return seg.text;
    })
    .join('');
}

export function getMissingRequiredVariables(
  values: Record<string, string>,
  definitions: PromptVariable[],
): PromptVariable[] {
  return definitions.filter((def) => {
    if (!def.required || def.type === 'boolean') return false;
    const val = values[def.name];
    return !val || val.trim().length === 0;
  });
}

export function hasRequiredUnfilledDefaults(variables: PromptVariable[]): boolean {
  return variables.some(
    (v) => v.required && v.type !== 'boolean' && (!v.defaultValue || v.defaultValue.trim() === ''),
  );
}
