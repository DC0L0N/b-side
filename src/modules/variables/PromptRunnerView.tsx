import { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Check,
  Copy,
  ExternalLink,
  Pencil,
  RotateCcw,
  Sparkles,
  Star,
} from 'lucide-react';
import type {
  AIModelDefinition,
  Language,
  PromptItem,
  VariableType,
} from '../../core/storage/types';
import type { ShelfCategoryItem } from '../discs/NewCategoryDiscModal';
import { CompactDisc } from '../discs/CompactDisc';
import { SlidingCapsule } from '../../components/ui/SlidingCapsule';
import {
  getInitialVariableValues,
  getMissingRequiredVariables,
  interpolatePromptSegments,
  renderFinalPromptText,
} from './variableParser';

interface PromptRunnerViewProps {
  prompt: PromptItem;
  category?: ShelfCategoryItem;
  models: AIModelDefinition[];
  recentVariableValues: Record<string, string[]>;
  language: Language;
  onBack: () => void;
  onEditTemplate: (prompt: PromptItem) => void;
  onToggleFavorite: (promptId: string) => void;
  onExecute: (payload: {
    prompt: PromptItem;
    finalText: string;
    model?: AIModelDefinition;
    usedValues: Record<string, string>;
    openExternal: boolean;
  }) => void;
}

function formatVarLabel(name: string): string {
  return name.replace(/[_-]+/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}

function formatVarType(type: VariableType, isAr: boolean): string {
  const map: Record<VariableType, { ar: string; en: string }> = {
    text: { ar: 'نص', en: 'Text' },
    textarea: { ar: 'نص طويل', en: 'Multiline' },
    select: { ar: 'اختيار', en: 'Select' },
    number: { ar: 'رقم', en: 'Number' },
    boolean: { ar: 'نعم / لا', en: 'Toggle' },
  };
  return isAr ? map[type].ar : map[type].en;
}

function formatVarCount(count: number, isAr: boolean): string {
  if (isAr) {
    if (count === 0) return 'بدون متغيرات';
    if (count === 1) return 'متغير واحد';
    if (count === 2) return 'متغيران';
    if (count <= 10) return `${count} متغيرات`;
    return `${count} متغيراً`;
  }
  if (count === 0) return 'No variables';
  return count === 1 ? '1 variable' : `${count} variables`;
}

/**
 * Warm Frosted Editorial Prompt Runner
 * - Airy translucent glass panels over subtle CD ambient glow
 * - Natural human labels & full Arabic localization (zero terminal brackets or `//`)
 * - Preserves user input state safely across Copy/Favorite actions (keyed on promptId)
 */
export function PromptRunnerView({
  prompt,
  category,
  models,
  recentVariableValues,
  language,
  onBack,
  onEditTemplate,
  onToggleFavorite,
  onExecute,
}: PromptRunnerViewProps) {
  const [values, setValues] = useState<Record<string, string>>(() =>
    getInitialVariableValues(prompt.variables),
  );
  const [selectedModelId, setSelectedModelId] = useState<string>(
    () =>
      prompt.preferredModelId ||
      prompt.models[0] ||
      models.find((m) => m.enabled)?.id ||
      '',
  );
  const [justCopied, setJustCopied] = useState(false);

  const isAr = language === 'ar';
  const BackArrow = isAr ? ArrowRight : ArrowLeft;
  const promptId = prompt.id;

  const availableModels = useMemo(() => {
    const enabled = models.filter((m) => m.enabled);
    if (prompt.models.length === 0) return enabled;
    const linked = prompt.models
      .map((id) => models.find((m) => m.id === id))
      .filter((m): m is AIModelDefinition => Boolean(m));
    return linked.length > 0 ? linked : enabled;
  }, [prompt.models, models]);

  useEffect(() => {
    setValues(getInitialVariableValues(prompt.variables));
    setSelectedModelId(
      prompt.preferredModelId ||
        prompt.models[0] ||
        models.find((m) => m.enabled)?.id ||
        '',
    );
    setJustCopied(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [promptId]);

  const segments = interpolatePromptSegments(prompt.content, values, prompt.variables);
  const finalText = renderFinalPromptText(prompt.content, values, prompt.variables);
  const missingRequired = getMissingRequiredVariables(values, prompt.variables);
  const selectedModel =
    availableModels.find((m) => m.id === selectedModelId) ?? availableModels[0];

  const handleFieldChange = (name: string, nextVal: string) => {
    setValues((prev) => ({ ...prev, [name]: nextVal }));
  };

  const handleReset = () => {
    setValues(getInitialVariableValues(prompt.variables));
  };

  const handleTrigger = (openExternal: boolean) => {
    if (missingRequired.length > 0) return;
    onExecute({
      prompt,
      finalText,
      model: selectedModel,
      usedValues: values,
      openExternal,
    });
    setJustCopied(true);
    window.setTimeout(() => setJustCopied(false), 1800);
  };

  return (
    <motion.main
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -6 }}
      transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
      className="mx-auto max-w-[1280px] px-4 pb-20 pt-7 md:px-8"
    >
      {/* Breadcrumb */}
      <div className="mb-4 flex items-center gap-2 text-xs font-medium">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 transition-colors hover:bg-black/[0.04] dark:hover:bg-white/[0.06]"
          style={{ color: 'var(--pv-text-secondary)' }}
        >
          <BackArrow size={14} />
          <span>{isAr ? 'العودة إلى المكتبة' : 'Back to Vault'}</span>
        </button>
        {category && (
          <>
            <span style={{ color: 'var(--pv-text-muted)' }}>·</span>
            <span style={{ color: 'var(--pv-text-muted)' }}>
              <bdi>{category.name}</bdi>
            </span>
          </>
        )}
      </div>

      {/* Editorial Header */}
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div className="flex min-w-0 items-center gap-4">
          <CompactDisc
            presetId={category?.discConfig.presetId ?? 'blank'}
            customSrc={category?.bakedDataUrl}
            size={56}
            alt={category?.name ?? prompt.title}
          />
          <div className="min-w-0 text-start">
            <div className="flex items-center gap-2.5">
              <h1 className="font-editorial truncate text-start text-2xl font-semibold tracking-tight sm:text-[30px]">
                <bdi>{prompt.title}</bdi>
              </h1>
              <button
                type="button"
                onClick={() => onToggleFavorite(prompt.id)}
                aria-label={prompt.isFavorite ? 'Remove favorite' : 'Add favorite'}
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full transition-colors hover:bg-black/[0.04] dark:hover:bg-white/[0.06]"
                style={{ color: prompt.isFavorite ? '#D99B16' : 'var(--pv-text-muted)' }}
              >
                <Star size={17} fill={prompt.isFavorite ? '#D99B16' : 'none'} />
              </button>
            </div>
            {prompt.description && (
              <p
                className="mt-1 max-w-2xl text-start text-sm"
                style={{ color: 'var(--pv-text-secondary)' }}
              >
                <bdi>{prompt.description}</bdi>
              </p>
            )}
          </div>
        </div>

        <button
          type="button"
          onClick={() => onEditTemplate(prompt)}
          className="inline-flex h-10 shrink-0 items-center gap-2 rounded-full border px-4 text-xs font-medium transition-colors hover:border-current"
          style={{
            backgroundColor: 'var(--pv-glass)',
            borderColor: 'var(--pv-border-strong)',
            color: 'var(--pv-text)',
          }}
        >
          <Pencil size={13.5} />
          <span>{isAr ? 'تعديل القالب' : 'Edit template'}</span>
        </button>
      </div>

      {/* Two-Column Frosted Workspace */}
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        {/* Start Panel: Variables & Model Selector */}
        <section className="pv-glass-card rounded-3xl p-6 lg:col-span-6">
          <div className="mb-5 flex items-center justify-between gap-2">
            <div className="flex items-baseline gap-2.5">
              <h2 className="font-editorial text-lg font-semibold">
                {isAr ? 'تعبئة المتغيرات' : 'Fill variables'}
              </h2>
              <span className="text-xs" style={{ color: 'var(--pv-text-muted)' }}>
                {formatVarCount(prompt.variables.length, isAr)}
              </span>
            </div>

            {prompt.variables.length > 0 && (
              <button
                type="button"
                onClick={handleReset}
                className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium transition-colors hover:bg-black/[0.04] dark:hover:bg-white/[0.06]"
                style={{ color: 'var(--pv-text-muted)' }}
              >
                <RotateCcw size={12} />
                <span>{isAr ? 'إعادة ضبط' : 'Reset'}</span>
              </button>
            )}
          </div>

          {/* Soft Frosted Sliding Model Picker */}
          {availableModels.length > 0 && (
            <div className="mb-6">
              <div
                className="mb-2 text-xs font-medium"
                style={{ color: 'var(--pv-text-secondary)' }}
              >
                {isAr ? 'النموذج المستهدف' : 'Target AI model'}
              </div>
              <div className="no-scrollbar max-w-full overflow-x-auto pb-1">
                <SlidingCapsule
                  layoutId="pv-runner-models"
                  surface="subtrack"
                  indicatorTone="ink"
                  size="sm"
                  value={selectedModel?.id ?? availableModels[0].id}
                  onChange={setSelectedModelId}
                  options={availableModels.map((model) => {
                    const active = selectedModel?.id === model.id;
                    const isPreferred = prompt.preferredModelId === model.id;
                    return {
                      id: model.id,
                      label: (
                        <span dir="ltr" className="inline-flex items-center gap-1.5 [unicode-bidi:isolate]">
                          <span>{model.name}</span>
                          {isPreferred && (
                            <Star
                              size={10}
                              fill={active ? 'currentColor' : '#D99B16'}
                              className={active ? '' : 'text-amber-500'}
                            />
                          )}
                        </span>
                      ),
                    };
                  })}
                />
              </div>
            </div>
          )}

          {/* Variable Fields */}
          {prompt.variables.length === 0 ? (
            <div
              className="rounded-2xl border p-5 text-sm leading-relaxed"
              style={{
                backgroundColor: 'var(--pv-bg-elevated)',
                borderColor: 'var(--pv-border)',
                color: 'var(--pv-text-secondary)',
              }}
            >
              <div className="flex items-center gap-2 font-medium" style={{ color: 'var(--pv-text)' }}>
                <Sparkles size={15} />
                <span>{isAr ? 'قالب جاهز للاستخدام المباشر' : 'Ready to copy right away'}</span>
              </div>
              <p className="mt-1.5 text-xs" style={{ color: 'var(--pv-text-muted)' }}>
                {isAr
                  ? 'هذا البرومبت لا يتطلب إدخال متغيرات. يمكنك نسخه مباشرة أو فتحه في النموذج المختار.'
                  : 'This prompt has no dynamic fields. Copy it or launch it straight into your AI model.'}
              </p>
            </div>
          ) : (
            <div className="space-y-5">
              {prompt.variables.map((v) => {
                const currentVal = values[v.name] ?? '';
                const recents = recentVariableValues[v.name.toLowerCase()] ?? [];
                const isMissing = v.required && v.type !== 'boolean' && !currentVal.trim();

                return (
                  <div key={v.name} className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <label
                        htmlFor={`var-${v.name}`}
                        className="text-start text-[13px] font-medium"
                        style={{ color: 'var(--pv-text)' }}
                      >
                        <bdi>{v.label || formatVarLabel(v.name)}</bdi>
                        {v.required && v.type !== 'boolean' && (
                          <span className="ms-1 text-rose-500" aria-hidden="true">
                            *
                          </span>
                        )}
                      </label>
                      <span
                        className="rounded-full px-2 py-0.5 text-[11px]"
                        style={{
                          backgroundColor: 'var(--pv-surface-subtle)',
                          color: 'var(--pv-text-muted)',
                        }}
                      >
                        {formatVarType(v.type, isAr)}
                      </span>
                    </div>

                    {/* Soft Whisper Recent Value Chips */}
                    {recents.length > 0 && v.type !== 'boolean' && (
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-[11px]" style={{ color: 'var(--pv-text-muted)' }}>
                          {isAr ? 'مستخدم مؤخراً:' : 'Recent:'}
                        </span>
                        {recents.map((chip) => {
                          const selectedChip = currentVal === chip;
                          return (
                            <button
                              key={chip}
                              type="button"
                              onClick={() => handleFieldChange(v.name, chip)}
                              dir="auto"
                              className="max-w-[200px] truncate rounded-full border px-2.5 py-0.5 text-[11px] font-medium transition-colors"
                              style={{
                                backgroundColor: selectedChip
                                  ? 'var(--pv-status-bg)'
                                  : 'var(--pv-surface-solid)',
                                borderColor: selectedChip
                                  ? 'var(--pv-status-border)'
                                  : 'var(--pv-border)',
                                color: selectedChip
                                  ? 'var(--pv-status-text)'
                                  : 'var(--pv-text-secondary)',
                              }}
                            >
                              {chip}
                            </button>
                          );
                        })}
                      </div>
                    )}

                    {/* Control by Variable Type */}
                    {v.type === 'boolean' ? (
                      <div
                        className="flex items-center justify-between rounded-2xl border px-4 py-3"
                        style={{
                          backgroundColor: 'var(--pv-surface-solid)',
                          borderColor: 'var(--pv-border)',
                        }}
                      >
                        <span className="text-xs" style={{ color: 'var(--pv-text-secondary)' }}>
                          {v.description ||
                            (currentVal === 'true'
                              ? isAr
                                ? 'مُفعّل (نعم)'
                                : 'Enabled (Yes)'
                              : isAr
                                ? 'غير مُفعّل (لا)'
                                : 'Disabled (No)')}
                        </span>
                        <button
                          id={`var-${v.name}`}
                          type="button"
                          role="switch"
                          aria-checked={currentVal === 'true'}
                          onClick={() =>
                            handleFieldChange(v.name, currentVal === 'true' ? 'false' : 'true')
                          }
                          className="relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors"
                          style={{
                            backgroundColor:
                              currentVal === 'true' ? '#168055' : 'var(--pv-border-strong)',
                          }}
                        >
                          <span
                            className={`inline-block h-4.5 w-4.5 transform rounded-full bg-white shadow transition-transform ${
                              currentVal === 'true'
                                ? isAr
                                  ? '-translate-x-5.5'
                                  : 'translate-x-5.5'
                                : isAr
                                  ? '-translate-x-1'
                                  : 'translate-x-1'
                            }`}
                          />
                        </button>
                      </div>
                    ) : v.type === 'select' && v.options && v.options.length > 0 ? (
                      <select
                        id={`var-${v.name}`}
                        dir="auto"
                        value={currentVal}
                        onChange={(e) => handleFieldChange(v.name, e.target.value)}
                        className="w-full rounded-2xl border px-3.5 py-2.5 text-sm outline-none transition-colors focus:border-current"
                        style={{
                          backgroundColor: 'var(--pv-surface-solid)',
                          borderColor: isMissing ? '#E11D48' : 'var(--pv-border-strong)',
                          color: 'var(--pv-text)',
                        }}
                      >
                        {v.options.map((opt) => (
                          <option key={opt} value={opt}>
                            {opt}
                          </option>
                        ))}
                      </select>
                    ) : v.type === 'textarea' ? (
                      <textarea
                        id={`var-${v.name}`}
                        dir={currentVal.trim() ? 'auto' : isAr ? 'rtl' : 'ltr'}
                        rows={5}
                        value={currentVal}
                        onChange={(e) => handleFieldChange(v.name, e.target.value)}
                        placeholder={
                          v.description ||
                          (isAr ? `أدخل ${v.name} هنا…` : `Enter ${formatVarLabel(v.name)}…`)
                        }
                        className="font-mono-code w-full resize-y rounded-2xl border px-4 py-3 text-start text-[13px] leading-relaxed outline-none transition-colors focus:border-current"
                        style={{
                          backgroundColor: 'var(--pv-surface-solid)',
                          borderColor: isMissing ? '#E11D48' : 'var(--pv-border-strong)',
                          color: 'var(--pv-text)',
                        }}
                      />
                    ) : (
                      <input
                        id={`var-${v.name}`}
                        type={v.type === 'number' ? 'number' : 'text'}
                        dir={currentVal.trim() ? 'auto' : isAr ? 'rtl' : 'ltr'}
                        value={currentVal}
                        onChange={(e) => handleFieldChange(v.name, e.target.value)}
                        placeholder={
                          v.description ||
                          (isAr ? `أدخل ${v.name}…` : `Enter ${formatVarLabel(v.name)}…`)
                        }
                        className="w-full rounded-2xl border px-3.5 py-2.5 text-start text-sm outline-none transition-colors focus:border-current"
                        style={{
                          backgroundColor: 'var(--pv-surface-solid)',
                          borderColor: isMissing ? '#E11D48' : 'var(--pv-border-strong)',
                          color: 'var(--pv-text)',
                        }}
                      />
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* End Panel: Live Assembled Editorial Output */}
        <section className="pv-glass-card flex flex-col rounded-3xl p-6 lg:sticky lg:top-24 lg:col-span-6">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-editorial text-lg font-semibold">
              {isAr ? 'النص النهائي الجاهز' : 'Assembled prompt'}
            </h2>

            <span
              className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium"
              style={
                missingRequired.length > 0
                  ? {
                      backgroundColor: 'rgba(225, 29, 72, 0.08)',
                      borderColor: 'rgba(225, 29, 72, 0.25)',
                      color: '#E11D48',
                    }
                  : {
                      backgroundColor: 'var(--pv-status-bg)',
                      borderColor: 'var(--pv-status-border)',
                      color: 'var(--pv-status-text)',
                    }
              }
            >
              <span>{selectedModel?.name ?? (isAr ? 'أي نموذج' : 'Any AI')}</span>
              <span className="opacity-40">·</span>
              <span>
                {missingRequired.length > 0
                  ? isAr
                    ? `ينقص ${missingRequired.length} حقل مطلوب`
                    : `${missingRequired.length} required missing`
                  : isAr
                    ? 'جاهز للنسخ'
                    : 'Ready'}
              </span>
            </span>
          </div>

          {/* Assembled Text Preview Surface */}
          <div
            dir="auto"
            className="font-mono-code min-h-[280px] flex-1 whitespace-pre-wrap break-words rounded-2xl border p-5 text-[13px] leading-[1.85]"
            style={{
              backgroundColor: 'var(--pv-surface-solid)',
              borderColor: 'var(--pv-border)',
              color: 'var(--pv-text)',
            }}
          >
            {segments.map((seg, idx) => {
              if (seg.type === 'text') return <span key={idx}>{seg.text}</span>;

              const isMultiline = seg.text.includes('\n');
              if (isMultiline) {
                return (
                  <span
                    key={idx}
                    className="my-1.5 block whitespace-pre-wrap break-words rounded-xl border px-3 py-2 text-[12.5px]"
                    style={{
                      backgroundColor: 'var(--pv-bg-elevated)',
                      borderColor: 'var(--pv-border-strong)',
                      color: 'var(--pv-text)',
                    }}
                  >
                    {seg.text}
                  </span>
                );
              }

              return (
                <span
                  key={idx}
                  className="mx-0.5 inline-block rounded-lg border px-2 py-0.5 text-[12.5px] font-medium"
                  style={
                    seg.isRequiredMissing
                      ? {
                          backgroundColor: 'rgba(225, 29, 72, 0.08)',
                          borderColor: 'rgba(225, 29, 72, 0.28)',
                          color: '#E11D48',
                        }
                      : {
                          backgroundColor: 'var(--pv-status-bg)',
                          borderColor: 'var(--pv-status-border)',
                          color: 'var(--pv-status-text)',
                        }
                  }
                >
                  {seg.text}
                </span>
              );
            })}
          </div>

          {missingRequired.length > 0 && (
            <div className="mt-3 flex items-center gap-2 text-xs text-rose-600 dark:text-rose-400">
              <AlertCircle size={14} className="shrink-0" />
              <span>
                {isAr
                  ? `يرجى تعبئة الحقول المطلوبة أولاً: ${missingRequired.map((m) => m.name).join('، ')}`
                  : `Fill required fields before copying: ${missingRequired.map((m) => formatVarLabel(m.name)).join(', ')}`}
              </span>
            </div>
          )}

          {/* Clean Editorial Action Row */}
          <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                disabled={missingRequired.length > 0}
                onClick={() => handleTrigger(false)}
                className="inline-flex h-11 items-center gap-2 rounded-full px-5 text-xs font-semibold transition-transform active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-45"
                style={{
                  backgroundColor: 'var(--pv-ink)',
                  color: 'var(--pv-ink-contrast)',
                }}
              >
                {justCopied ? <Check size={14} /> : <Copy size={14} />}
                <span>
                  {justCopied
                    ? isAr
                      ? 'تم النسخ بنجاح'
                      : 'Copied to clipboard'
                    : isAr
                      ? 'نسخ البرومبت'
                      : 'Copy prompt'}
                </span>
              </button>

              {selectedModel && (
                <button
                  type="button"
                  disabled={missingRequired.length > 0}
                  onClick={() => handleTrigger(true)}
                  className="inline-flex h-11 items-center gap-2 rounded-full border px-4 text-xs font-medium transition-colors hover:border-current disabled:cursor-not-allowed disabled:opacity-45"
                  style={{
                    backgroundColor: 'var(--pv-surface-solid)',
                    borderColor: 'var(--pv-border-strong)',
                    color: 'var(--pv-text)',
                  }}
                >
                  <span>
                    {isAr ? `نسخ وفتح في ${selectedModel.name}` : `Open in ${selectedModel.name}`}
                  </span>
                  <ExternalLink size={13} />
                </button>
              )}
            </div>

            <span
              className="tabular-nums text-xs"
              style={{ color: 'var(--pv-text-muted)' }}
            >
              {isAr ? `${finalText.length} حرفاً` : `${finalText.length} chars`}
            </span>
          </div>
        </section>
      </div>
    </motion.main>
  );
}
