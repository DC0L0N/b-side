import { useCallback, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { toast } from 'sonner';
import {
  ArrowLeft,
  ArrowRight,
  Clock3,
  Code2,
  Plus,
  SlidersHorizontal,
  Sparkles,
  Star,
  Tag,
  X,
} from 'lucide-react';
import type {
  AIModelDefinition,
  Language,
  PromptItem,
  PromptRevision,
  PromptVariable,
  VariableType,
} from '../../core/storage/types';
import { PromptHistoryPanel } from '../history/PromptHistoryPanel';
import type { ShelfCategoryItem } from '../discs/NewCategoryDiscModal';
import { CompactDisc } from '../discs/CompactDisc';
import { syncPromptVariables } from '../variables/variableParser';
import { calculateCraftScore } from '../gamification/engine';
import { CraftRing } from '../../components/ui/CraftRing';

interface PromptEditorViewProps {
  editingPrompt: PromptItem | null;
  defaultCategoryId: string | null;
  categories: ShelfCategoryItem[];
  models: AIModelDefinition[];
  allExistingTags: string[];
  language: Language;
  onCancel: () => void;
  /** Loads saved revisions of the prompt being edited (History panel). */
  onLoadHistory?: (promptId: string) => Promise<PromptRevision[]>;
  onSave: (payload: {
    id?: string;
    title: string;
    description: string;
    content: string;
    categoryId: string | null;
    tags: string[];
    models: string[];
    preferredModelId?: string;
    variables: PromptVariable[];
  }) => void;
}

const VARIABLE_TYPES: VariableType[] = ['text', 'textarea', 'select', 'number', 'boolean'];

function variableTypeLabel(t: VariableType, isAr: boolean): string {
  const map: Record<VariableType, { ar: string; en: string }> = {
    text: { ar: 'نص قصير', en: 'Short text' },
    textarea: { ar: 'نص طويل / كود', en: 'Multiline text' },
    select: { ar: 'قائمة اختيارات', en: 'Dropdown select' },
    number: { ar: 'رقم', en: 'Number' },
    boolean: { ar: 'تبديل (نعم / لا)', en: 'Yes / No toggle' },
  };
  return isAr ? map[t].ar : map[t].en;
}

/**
 * Warm Frosted Editorial Prompt Editor
 * - Editorial Serif headings, calm natural labels, and warm translucent glass panels
 * - Visual miniature Category Disc selector + Tags with autocomplete + Linked AI models
 * - Live {{variable}} detection with helpful starter empty state when no variables exist yet
 */
export function PromptEditorView({
  editingPrompt,
  defaultCategoryId,
  categories,
  models,
  allExistingTags,
  language,
  onCancel,
  onLoadHistory,
  onSave,
}: PromptEditorViewProps) {
  const enabledModels = useMemo(() => models.filter((m) => m.enabled), [models]);

  const [title, setTitle] = useState(editingPrompt?.title ?? '');
  const [description, setDescription] = useState(editingPrompt?.description ?? '');
  const [categoryId, setCategoryId] = useState<string | null>(
    editingPrompt ? editingPrompt.categoryId : defaultCategoryId,
  );
  const [tags, setTags] = useState<string[]>(editingPrompt?.tags ?? []);
  const [addingTag, setAddingTag] = useState(false);
  const [tagDraft, setTagDraft] = useState('');
  const [selectedModels, setSelectedModels] = useState<string[]>(
    editingPrompt?.models ?? (enabledModels[0] ? [enabledModels[0].id] : []),
  );
  const [preferredModelId, setPreferredModelId] = useState<string | undefined>(
    editingPrompt?.preferredModelId ?? enabledModels[0]?.id,
  );
  const [content, setContent] = useState(editingPrompt?.content ?? '');
  const [variables, setVariables] = useState<PromptVariable[]>(() =>
    editingPrompt ? syncPromptVariables(editingPrompt.content, editingPrompt.variables) : [],
  );
  const [errorMsg, setErrorMsg] = useState('');
  const [historyOpen, setHistoryOpen] = useState(false);

  const editingPromptId = editingPrompt?.id;
  const loadRevisions = useCallback(
    () =>
      editingPromptId && onLoadHistory
        ? onLoadHistory(editingPromptId)
        : Promise.resolve<PromptRevision[]>([]),
    [editingPromptId, onLoadHistory],
  );

  const handleRestoreRevision = (rev: PromptRevision) => {
    const before = { title, description, content, variables };
    setTitle(rev.title);
    setDescription(rev.description ?? '');
    setContent(rev.content);
    setVariables(syncPromptVariables(rev.content, rev.variables));
    setHistoryOpen(false);
    toast(language === 'ar' ? 'تمت الاستعادة في المحرر — احفظ لتثبيتها' : 'Restored into the editor — save to keep it', {
      action: {
        label: language === 'ar' ? 'تراجع' : 'Undo',
        onClick: () => {
          setTitle(before.title);
          setDescription(before.description);
          setContent(before.content);
          setVariables(before.variables);
        },
      },
    });
  };

  const templateRef = useRef<HTMLTextAreaElement | null>(null);
  const isAr = language === 'ar';
  const BackArrow = isAr ? ArrowRight : ArrowLeft;

  const craft = useMemo(
    () =>
      calculateCraftScore({
        title,
        description,
        content,
        categoryId,
        tags,
        variables,
      }),
    [title, description, content, categoryId, tags, variables],
  );

  const activeCategory = categories.find((c) => c.id === categoryId);

  const tagSuggestions = useMemo(() => {
    const q = tagDraft.trim().toLowerCase();
    return allExistingTags
      .filter((t) => !tags.includes(t) && (q === '' || t.toLowerCase().includes(q)))
      .slice(0, 5);
  }, [allExistingTags, tags, tagDraft]);

  const handleContentChange = (nextContent: string) => {
    setContent(nextContent);
    setVariables((prev) => syncPromptVariables(nextContent, prev));
  };

  const handleInsertVariable = (suggestedName?: string) => {
    const baseName = suggestedName ?? (isAr ? 'متغير' : 'variable');
    let candidate = baseName;
    let idx = 2;
    while (variables.some((v) => v.name === candidate)) {
      candidate = `${baseName}_${idx++}`;
    }
    const token = `{{${candidate}}}`;
    const el = templateRef.current;
    if (el) {
      const start = el.selectionStart ?? content.length;
      const end = el.selectionEnd ?? content.length;
      const next = `${content.slice(0, start)}${token}${content.slice(end)}`;
      handleContentChange(next);
      window.requestAnimationFrame(() => {
        el.focus();
        el.setSelectionRange(start + token.length, start + token.length);
      });
    } else {
      handleContentChange(`${content}${content ? ' ' : ''}${token}`);
    }
  };

  const addTag = (raw: string) => {
    const clean = raw.trim();
    if (!clean || tags.includes(clean)) return;
    setTags((prev) => [...prev, clean]);
    setTagDraft('');
    setAddingTag(false);
  };

  const toggleModel = (modelId: string) => {
    setSelectedModels((prev) => {
      if (prev.includes(modelId)) {
        const next = prev.filter((id) => id !== modelId);
        if (preferredModelId === modelId) {
          setPreferredModelId(next[0]);
        }
        return next;
      }
      const next = [...prev, modelId];
      if (!preferredModelId) setPreferredModelId(modelId);
      return next;
    });
  };

  const updateVariable = (name: string, patch: Partial<PromptVariable>) => {
    setVariables((prev) => prev.map((v) => (v.name === name ? { ...v, ...patch } : v)));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setErrorMsg(isAr ? 'يرجى كتابة عنوان للبرومبت.' : 'Please enter a prompt title.');
      return;
    }
    if (!content.trim()) {
      setErrorMsg(isAr ? 'يرجى كتابة نص قالب البرومبت.' : 'Please write the prompt template.');
      return;
    }
    setErrorMsg('');
    onSave({
      id: editingPrompt?.id,
      title: title.trim(),
      description: description.trim(),
      content,
      categoryId,
      tags,
      models: selectedModels,
      preferredModelId:
        preferredModelId && selectedModels.includes(preferredModelId)
          ? preferredModelId
          : selectedModels[0],
      variables: syncPromptVariables(content, variables),
    });
  };

  return (
    <motion.main
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -6 }}
      transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
      className="mx-auto max-w-[1280px] px-4 pb-20 pt-7 md:px-8"
    >
      <form onSubmit={handleSubmit}>
        {/* Breadcrumb */}
        <div className="mb-3 flex items-center gap-2 text-xs font-medium">
          <button
            type="button"
            onClick={onCancel}
            className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 transition-colors hover:bg-black/[0.04] dark:hover:bg-white/[0.06]"
            style={{ color: 'var(--pv-text-secondary)' }}
          >
            <BackArrow size={14} />
            <span>{isAr ? 'العودة إلى المكتبة' : 'Back to Vault'}</span>
          </button>
          {activeCategory && (
            <>
              <span style={{ color: 'var(--pv-text-muted)' }}>·</span>
              <span style={{ color: 'var(--pv-text-muted)' }}>
                <bdi>{activeCategory.name}</bdi>
              </span>
            </>
          )}
        </div>

        {/* Page Header + Craft Ring + Actions */}
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <h1 className="font-editorial text-2xl font-semibold tracking-tight sm:text-[30px]">
              {editingPrompt
                ? isAr
                  ? 'تعديل البرومبت'
                  : 'Edit Prompt'
                : isAr
                  ? 'إنشاء برومبت جديد'
                  : 'New Prompt'}
            </h1>
            <div
              className="hidden items-center gap-2 rounded-full border px-3 py-1 sm:inline-flex"
              style={{
                backgroundColor: 'var(--pv-glass)',
                borderColor: 'var(--pv-border)',
              }}
              title={isAr ? 'اكتمال تفاصيل القالب' : 'Template completeness'}
            >
              <CraftRing score={craft.score} size={22} />
              <span className="text-xs font-medium" style={{ color: 'var(--pv-text-secondary)' }}>
                {isAr ? `الاكتمال ${craft.score}%` : `${craft.score}% crafted`}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            {editingPrompt && onLoadHistory && (
              <button
                type="button"
                onClick={() => setHistoryOpen(true)}
                className="inline-flex h-10 items-center gap-1.5 rounded-full border px-4 text-xs font-medium transition-colors hover:border-current"
                style={{
                  backgroundColor: 'var(--pv-glass)',
                  borderColor: 'var(--pv-border-strong)',
                  color: 'var(--pv-text-secondary)',
                }}
              >
                <Clock3 size={14} />
                <span>{isAr ? 'السجل' : 'History'}</span>
              </button>
            )}
            <button
              type="button"
              onClick={onCancel}
              className="inline-flex h-10 items-center rounded-full border px-5 text-xs font-medium transition-colors hover:border-current"
              style={{
                backgroundColor: 'var(--pv-glass)',
                borderColor: 'var(--pv-border-strong)',
                color: 'var(--pv-text-secondary)',
              }}
            >
              {isAr ? 'إلغاء' : 'Cancel'}
            </button>
            <button
              type="submit"
              className="inline-flex h-10 items-center rounded-full px-6 text-xs font-semibold transition-transform active:scale-[0.98]"
              style={{
                backgroundColor: 'var(--pv-ink)',
                color: 'var(--pv-ink-contrast)',
              }}
            >
              {isAr ? 'حفظ البرومبت' : 'Save prompt'}
            </button>
          </div>
        </div>

        {errorMsg && (
          <div className="mb-5 rounded-2xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-xs font-medium text-rose-600 dark:text-rose-400">
            {errorMsg}
          </div>
        )}

        {/* Two-Column Frosted Editor */}
        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
          {/* Start Panel: Metadata, Disc Picker & Template */}
          <section className="pv-glass-card space-y-6 rounded-3xl p-6 lg:col-span-7">
            {/* Title */}
            <div>
              <label
                htmlFor="editor-title"
                className="mb-2 block text-[13px] font-medium"
                style={{ color: 'var(--pv-text)' }}
              >
                {isAr ? 'عنوان البرومبت' : 'Title'}
              </label>
              <input
                id="editor-title"
                type="text"
                dir={title.trim() ? 'auto' : isAr ? 'rtl' : 'ltr'}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={isAr ? 'مثال: مراجعة كود React باحترافية' : 'e.g. React Code Reviewer'}
                className="w-full rounded-2xl border px-4 py-2.5 text-start text-sm font-medium outline-none transition-colors focus:border-current"
                style={{
                  backgroundColor: 'var(--pv-surface-solid)',
                  borderColor: 'var(--pv-border-strong)',
                  color: 'var(--pv-text)',
                }}
              />
            </div>

            {/* Description */}
            <div>
              <label
                htmlFor="editor-desc"
                className="mb-2 block text-[13px] font-medium"
                style={{ color: 'var(--pv-text)' }}
              >
                {isAr ? 'وصف مختصر' : 'Description'}{' '}
                <span className="font-normal" style={{ color: 'var(--pv-text-muted)' }}>
                  ({isAr ? 'اختياري' : 'optional'})
                </span>
              </label>
              <input
                id="editor-desc"
                type="text"
                dir={description.trim() ? 'auto' : isAr ? 'rtl' : 'ltr'}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder={
                  isAr
                    ? 'متى تستخدم هذا البرومبت وما النتيجة المتوقعة منه؟'
                    : 'Briefly describe when to use this prompt…'
                }
                className="w-full rounded-2xl border px-4 py-2.5 text-start text-sm outline-none transition-colors focus:border-current"
                style={{
                  backgroundColor: 'var(--pv-surface-solid)',
                  borderColor: 'var(--pv-border-strong)',
                  color: 'var(--pv-text)',
                }}
              />
            </div>

            {/* Visual Miniature Category Disc Picker */}
            <div>
              <span
                className="mb-3 block text-[13px] font-medium"
                style={{ color: 'var(--pv-text)' }}
              >
                {isAr ? 'أسطوانة التصنيف' : 'Category disc'}
              </span>
              <div className="flex flex-wrap items-start gap-3">
                {categories.map((cat) => {
                  const selected = categoryId === cat.id;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setCategoryId(selected ? null : cat.id)}
                      className="group flex w-[76px] flex-col items-center gap-1.5 rounded-2xl p-2 transition-all"
                      style={{
                        backgroundColor: selected ? 'var(--pv-surface-solid)' : 'transparent',
                        boxShadow: selected ? 'var(--pv-shadow-card)' : undefined,
                      }}
                    >
                      <CompactDisc
                        presetId={cat.discConfig.presetId}
                        customSrc={cat.bakedDataUrl}
                        size={48}
                        active={selected}
                        alt={cat.name}
                      />
                      <span
                        className={`w-full truncate text-center text-[11.5px] ${
                          selected ? 'font-semibold' : 'font-normal'
                        }`}
                        style={{
                          color: selected ? 'var(--pv-text)' : 'var(--pv-text-muted)',
                        }}
                      >
                        <bdi>{cat.name}</bdi>
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Tags */}
            <div>
              <span
                className="mb-2 block text-[13px] font-medium"
                style={{ color: 'var(--pv-text)' }}
              >
                {isAr ? 'الوسوم' : 'Tags'}
              </span>
              <div className="flex flex-wrap items-center gap-2">
                {tags.map((tag) => (
                  <span
                    key={tag}
                    dir="auto"
                    className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium"
                    style={{
                      backgroundColor: 'var(--pv-surface-solid)',
                      borderColor: 'var(--pv-border-strong)',
                      color: 'var(--pv-text)',
                    }}
                  >
                    <span>{tag}</span>
                    <button
                      type="button"
                      onClick={() => setTags((prev) => prev.filter((t) => t !== tag))}
                      aria-label={`Remove ${tag}`}
                      className="opacity-55 hover:opacity-100"
                    >
                      <X size={11} />
                    </button>
                  </span>
                ))}

                {addingTag ? (
                  <div className="relative">
                    <input
                      type="text"
                      dir={tagDraft.trim() ? 'auto' : isAr ? 'rtl' : 'ltr'}
                      autoFocus
                      value={tagDraft}
                      onChange={(e) => setTagDraft(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          addTag(tagDraft);
                        } else if (e.key === 'Escape') {
                          setAddingTag(false);
                          setTagDraft('');
                        }
                      }}
                      onBlur={() => {
                        if (tagDraft.trim()) addTag(tagDraft);
                        else setAddingTag(false);
                      }}
                      placeholder={isAr ? 'اكتب وسماً واضغط Enter…' : 'Type tag & Enter…'}
                      className="w-40 rounded-full border px-3 py-1 text-start text-xs outline-none"
                      style={{
                        backgroundColor: 'var(--pv-surface-solid)',
                        borderColor: 'var(--pv-ink)',
                        color: 'var(--pv-text)',
                      }}
                    />
                    {tagSuggestions.length > 0 && (
                      <div
                        className="absolute start-0 top-9 z-20 w-44 rounded-2xl border p-1.5 backdrop-blur-xl"
                        style={{
                          backgroundColor: 'var(--pv-glass-strong)',
                          borderColor: 'var(--pv-border-strong)',
                          boxShadow: 'var(--pv-shadow-card)',
                        }}
                      >
                        {tagSuggestions.map((sug) => (
                          <button
                            key={sug}
                            type="button"
                            onMouseDown={(e) => {
                              e.preventDefault();
                              addTag(sug);
                            }}
                            dir="auto"
                            className="flex w-full items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-start text-xs hover:bg-black/[0.04] dark:hover:bg-white/[0.06]"
                          >
                            <Tag size={11} className="opacity-60" />
                            <span>{sug}</span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setAddingTag(true)}
                    className="inline-flex items-center gap-1 rounded-full border border-dashed px-3 py-1 text-xs font-medium transition-colors hover:border-current"
                    style={{
                      borderColor: 'var(--pv-border-strong)',
                      color: 'var(--pv-text-secondary)',
                    }}
                  >
                    <Plus size={12} />
                    <span>{isAr ? 'إضافة وسم' : 'Add tag'}</span>
                  </button>
                )}
              </div>
            </div>

            {/* Linked AI Models */}
            <div>
              <div className="mb-2 flex items-baseline justify-between gap-2">
                <span className="text-[13px] font-medium" style={{ color: 'var(--pv-text)' }}>
                  {isAr ? 'النماذج المرتبطة' : 'Compatible AI models'}
                </span>
                <span className="text-[11px]" style={{ color: 'var(--pv-text-muted)' }}>
                  {isAr ? 'اضغط النجمة لتعيين النموذج المفضّل' : 'Click ★ to set preferred default'}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {enabledModels.map((model) => {
                  const selected = selectedModels.includes(model.id);
                  const isPreferred = selected && preferredModelId === model.id;
                  return (
                    <div
                      key={model.id}
                      className="inline-flex items-center overflow-hidden rounded-full border transition-all"
                      style={{
                        backgroundColor: selected
                          ? 'var(--pv-ink)'
                          : 'var(--pv-surface-solid)',
                        borderColor: selected ? 'var(--pv-ink)' : 'var(--pv-border-strong)',
                        color: selected ? 'var(--pv-ink-contrast)' : 'var(--pv-text-secondary)',
                      }}
                    >
                      <button
                        type="button"
                        onClick={() => toggleModel(model.id)}
                        className="px-3.5 py-1.5 text-xs font-medium"
                      >
                        {model.name}
                      </button>
                      {selected && (
                        <button
                          type="button"
                          onClick={() => setPreferredModelId(model.id)}
                          title={isAr ? 'تعيين كنموذج مفضّل' : 'Set as preferred'}
                          className="pe-3 ps-0.5 transition-transform active:scale-90"
                        >
                          <Star
                            size={11.5}
                            fill={isPreferred ? '#EAB308' : 'none'}
                            className={isPreferred ? 'text-amber-400' : 'opacity-55'}
                          />
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Prompt Template Textarea */}
            <div>
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <label
                  htmlFor="editor-template"
                  className="text-[13px] font-medium"
                  style={{ color: 'var(--pv-text)' }}
                >
                  {isAr ? 'قالب البرومبت' : 'Prompt template'}
                </label>
                <button
                  type="button"
                  onClick={() => handleInsertVariable()}
                  className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition-colors hover:border-current"
                  style={{
                    backgroundColor: 'var(--pv-surface-solid)',
                    borderColor: 'var(--pv-border-strong)',
                    color: 'var(--pv-text)',
                  }}
                >
                  <Plus size={12} />
                  <span>{isAr ? 'إدراج متغير {{...}}' : 'Insert {{variable}}'}</span>
                </button>
              </div>
              <textarea
                ref={templateRef}
                id="editor-template"
                dir={content.trim() ? 'auto' : isAr ? 'rtl' : 'ltr'}
                rows={10}
                value={content}
                onChange={(e) => handleContentChange(e.target.value)}
                placeholder={
                  isAr
                    ? 'اكتب البرومبت هنا واستخدم {{اسم_المتغير}} لأي جزء تريد تعبئته لاحقاً…'
                    : 'Write your prompt here. Wrap dynamic parts like {{role}} or {{code_snippet}}…'
                }
                className="font-mono-code w-full resize-y rounded-2xl border px-4 py-3.5 text-start text-[13px] leading-relaxed outline-none transition-colors focus:border-current"
                style={{
                  backgroundColor: 'var(--pv-surface-solid)',
                  borderColor: 'var(--pv-border-strong)',
                  color: 'var(--pv-text)',
                }}
              />
            </div>
          </section>

          {/* End Panel: Live Detected Variables */}
          <section className="pv-glass-card rounded-3xl p-6 lg:sticky lg:top-24 lg:col-span-5">
            <div className="mb-5 flex items-center justify-between gap-2">
              <div className="flex items-baseline gap-2">
                <h2 className="font-editorial text-lg font-semibold">
                  {isAr ? 'المتغيرات المكتشفة' : 'Detected variables'}
                </h2>
                <span
                  dir="ltr"
                  className="font-mono-code tabular-nums rounded-full px-2 py-0.5 text-xs"
                  style={{
                    backgroundColor: 'var(--pv-surface-subtle)',
                    color: 'var(--pv-text-muted)',
                  }}
                >
                  {variables.length}
                </span>
              </div>

              <button
                type="button"
                onClick={() => handleInsertVariable()}
                className="inline-flex items-center gap-1 rounded-full border px-3 py-1 text-xs font-medium transition-colors hover:border-current"
                style={{
                  backgroundColor: 'var(--pv-surface-solid)',
                  borderColor: 'var(--pv-border-strong)',
                  color: 'var(--pv-text)',
                }}
              >
                <Plus size={12} />
                <span>{isAr ? 'إدراج' : 'Insert'}</span>
              </button>
            </div>

            {variables.length === 0 ? (
              <div
                className="rounded-2xl border border-dashed p-6 text-center"
                style={{
                  backgroundColor: 'var(--pv-bg-elevated)',
                  borderColor: 'var(--pv-border-strong)',
                }}
              >
                <div
                  className="mx-auto mb-3 flex h-10 w-10 items-center justify-center rounded-full"
                  style={{
                    backgroundColor: 'var(--pv-surface-solid)',
                    color: 'var(--pv-text-secondary)',
                  }}
                >
                  <Sparkles size={17} />
                </div>
                <p className="font-editorial text-base font-semibold">
                  {isAr ? 'اجعل قالبك ذكياً بالمتغيرات' : 'Make your template reusable'}
                </p>
                <p
                  className="mx-auto mt-1.5 max-w-xs text-xs leading-relaxed"
                  style={{ color: 'var(--pv-text-muted)' }}
                >
                  {isAr
                    ? 'اكتب أي كلمة بين قوسين مزدوجين مثل {{الموضوع}} داخل القالب، وستظهر هنا تلقائياً لتخصيص نوعها وقيمتها الافتراضية.'
                    : 'Wrap any word in double braces like {{topic}} inside your template and its input controls will appear here automatically.'}
                </p>
                <div className="mt-4 flex flex-wrap justify-center gap-2">
                  {(isAr ? ['الدور', 'الموضوع', 'النبرة'] : ['role', 'topic', 'tone']).map(
                    (ex) => (
                      <button
                        key={ex}
                        type="button"
                        onClick={() => handleInsertVariable(ex)}
                        className="font-mono-code rounded-full border px-3 py-1 text-xs transition-colors hover:border-current"
                        style={{
                          backgroundColor: 'var(--pv-surface-solid)',
                          borderColor: 'var(--pv-border-strong)',
                          color: 'var(--pv-text)',
                        }}
                      >
                        + {`{{${ex}}}`}
                      </button>
                    ),
                  )}
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                {variables.map((v) => (
                  <div
                    key={v.name}
                    className="space-y-3 rounded-2xl border p-4"
                    style={{
                      backgroundColor: 'var(--pv-surface-solid)',
                      borderColor: 'var(--pv-border)',
                    }}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        dir="auto"
                        className="font-mono-code rounded-lg px-2 py-0.5 text-xs font-semibold"
                        style={{
                          backgroundColor: 'var(--pv-status-bg)',
                          color: 'var(--pv-status-text)',
                        }}
                      >
                        {`{{${v.name}}}`}
                      </span>
                      <span style={{ color: 'var(--pv-text-muted)' }}>
                        {v.type === 'textarea' ? (
                          <Code2 size={14} />
                        ) : (
                          <SlidersHorizontal size={14} />
                        )}
                      </span>
                    </div>

                    {/* Type selector */}
                    <div className="flex items-center justify-between gap-3">
                      <label
                        htmlFor={`var-type-${v.name}`}
                        className="text-xs"
                        style={{ color: 'var(--pv-text-secondary)' }}
                      >
                        {isAr ? 'نوع الحقل' : 'Field type'}
                      </label>
                      <select
                        id={`var-type-${v.name}`}
                        value={v.type}
                        onChange={(e) =>
                          updateVariable(v.name, {
                            type: e.target.value as VariableType,
                            defaultValue:
                              e.target.value === 'boolean' ? 'true' : v.defaultValue ?? '',
                          })
                        }
                        className="rounded-xl border px-3 py-1.5 text-xs font-medium outline-none"
                        style={{
                          backgroundColor: 'var(--pv-bg-elevated)',
                          borderColor: 'var(--pv-border-strong)',
                          color: 'var(--pv-text)',
                        }}
                      >
                        {VARIABLE_TYPES.map((t) => (
                          <option key={t} value={t}>
                            {variableTypeLabel(t, isAr)}
                          </option>
                        ))}
                      </select>
                    </div>

                    {/* Default Value */}
                    {v.type !== 'boolean' && (
                      <div className="space-y-1.5">
                        <label
                          htmlFor={`var-default-${v.name}`}
                          className="block text-xs"
                          style={{ color: 'var(--pv-text-secondary)' }}
                        >
                          {isAr ? 'القيمة الافتراضية' : 'Default value'}
                        </label>
                        <input
                          id={`var-default-${v.name}`}
                          type={v.type === 'number' ? 'number' : 'text'}
                          dir={(v.defaultValue ?? '').trim() ? 'auto' : isAr ? 'rtl' : 'ltr'}
                          value={v.defaultValue ?? ''}
                          onChange={(e) =>
                            updateVariable(v.name, { defaultValue: e.target.value })
                          }
                          placeholder={isAr ? 'تُترك فارغة لإدخال المستخدم' : 'Empty / User input'}
                          className="w-full rounded-xl border px-3 py-1.5 text-start text-xs outline-none"
                          style={{
                            backgroundColor: 'var(--pv-bg-elevated)',
                            borderColor: 'var(--pv-border)',
                            color: 'var(--pv-text)',
                          }}
                        />
                      </div>
                    )}

                    {/* Options for select */}
                    {v.type === 'select' && (
                      <div className="space-y-1.5">
                        <label
                          htmlFor={`var-options-${v.name}`}
                          className="block text-xs"
                          style={{ color: 'var(--pv-text-secondary)' }}
                        >
                          {isAr ? 'الخيارات (مفصولة بفاصلة)' : 'Choices (comma separated)'}
                        </label>
                        <input
                          id={`var-options-${v.name}`}
                          type="text"
                          dir={(v.options ?? []).length > 0 ? 'auto' : isAr ? 'rtl' : 'ltr'}
                          value={(v.options ?? []).join(', ')}
                          onChange={(e) =>
                            updateVariable(v.name, {
                              options: e.target.value
                                .split(',')
                                .map((s) => s.trim())
                                .filter(Boolean),
                            })
                          }
                          placeholder={isAr ? 'مثال: رسمي، ودّي، مختصر' : 'e.g. TypeScript, Python, Go'}
                          className="w-full rounded-xl border px-3 py-1.5 text-start text-xs outline-none"
                          style={{
                            backgroundColor: 'var(--pv-bg-elevated)',
                            borderColor: 'var(--pv-border)',
                            color: 'var(--pv-text)',
                          }}
                        />
                      </div>
                    )}

                    {/* Required Switch */}
                    <div className="flex items-center justify-between pt-1">
                      <span className="text-xs" style={{ color: 'var(--pv-text-secondary)' }}>
                        {isAr ? 'حقل مطلوب' : 'Required field'}
                      </span>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={v.required}
                        aria-label={
                          isAr ? `حقل مطلوب: ${v.name}` : `Required field: ${v.name}`
                        }
                        onClick={() => updateVariable(v.name, { required: !v.required })}
                        className="relative inline-flex h-5.5 w-10 items-center rounded-full transition-colors"
                        style={{
                          backgroundColor: v.required ? '#168055' : 'var(--pv-border-strong)',
                        }}
                      >
                        <span
                          className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform ${
                            v.required
                              ? isAr
                                ? '-translate-x-5'
                                : 'translate-x-5'
                              : isAr
                                ? '-translate-x-1'
                                : 'translate-x-1'
                          }`}
                        />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </form>

      {editingPrompt && onLoadHistory && (
        <PromptHistoryPanel
          open={historyOpen}
          onOpenChange={setHistoryOpen}
          language={language}
          current={{ title, description, content, variables }}
          loadRevisions={loadRevisions}
          onRestore={handleRestoreRevision}
        />
      )}
    </motion.main>
  );
}
