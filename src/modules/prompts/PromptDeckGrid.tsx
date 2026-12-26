import { useState } from 'react';
import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Check,
  CheckSquare,
  Copy,
  CopyPlus,
  MoreHorizontal,
  Pencil,
  SlidersHorizontal,
  Star,
  Trash2,
} from 'lucide-react';
import type {
  AIModelDefinition,
  Language,
  PromptItem,
  ViewMode,
} from '../../core/storage/types';
import { hasRequiredUnfilledDefaults } from '../variables/variableParser';

interface PromptDeckGridProps {
  prompts: PromptItem[];
  models: AIModelDefinition[];
  viewMode: ViewMode;
  language: Language;
  selectionMode: boolean;
  selectedIds: Set<string>;
  onToggleSelect: (promptId: string, shiftKey: boolean) => void;
  onStartSelectWith: (promptId: string) => void;
  onOpenPrompt: (prompt: PromptItem) => void;
  onQuickCopy: (prompt: PromptItem) => void;
  onToggleFavorite: (promptId: string) => void;
  onEditPrompt: (prompt: PromptItem) => void;
  onDuplicatePrompt: (prompt: PromptItem) => void;
  onDeletePrompt: (prompt: PromptItem) => void;
}

function formatVarCount(count: number, isAr: boolean): string {
  if (isAr) {
    if (count === 0) return 'بدون متغيرات';
    if (count === 1) return 'متغير واحد';
    if (count === 2) return 'متغيران';
    if (count <= 10) return `${count} متغيرات`;
    return `${count} متغيراً`;
  }
  if (count === 0) return 'Static prompt';
  return count === 1 ? '1 variable' : `${count} variables`;
}

const CARD_SPRING = {
  type: 'spring' as const,
  stiffness: 420,
  damping: 32,
  mass: 0.85,
};

function PromptActionsMenu({
  prompt,
  isAr,
  onStartSelectWith,
  onEditPrompt,
  onDuplicatePrompt,
  onDeletePrompt,
}: {
  prompt: PromptItem;
  isAr: boolean;
  onStartSelectWith: (id: string) => void;
  onEditPrompt: (prompt: PromptItem) => void;
  onDuplicatePrompt: (prompt: PromptItem) => void;
  onDeletePrompt: (prompt: PromptItem) => void;
}) {
  return (
    <DropdownMenu.Root dir={isAr ? 'rtl' : 'ltr'}>
      <DropdownMenu.Trigger asChild>
        <button
          type="button"
          onClick={(e) => e.stopPropagation()}
          aria-label={isAr ? 'خيارات البرومبت' : 'Prompt actions'}
          className="flex h-8 w-8 items-center justify-center rounded-full transition-colors hover:bg-black/[0.04] dark:hover:bg-white/[0.06]"
          style={{ color: 'var(--pv-text-muted)' }}
        >
          <MoreHorizontal size={15} />
        </button>
      </DropdownMenu.Trigger>

      <DropdownMenu.Portal>
        <DropdownMenu.Content
          align="end"
          sideOffset={6}
          collisionPadding={12}
          onClick={(e) => e.stopPropagation()}
          className="z-50 min-w-[172px] rounded-2xl border p-1.5 backdrop-blur-2xl outline-none"
          style={{
            backgroundColor: 'var(--pv-glass-strong)',
            borderColor: 'var(--pv-border-strong)',
            boxShadow: 'var(--pv-shadow-glass)',
            color: 'var(--pv-text)',
          }}
        >
          <DropdownMenu.Item
            onSelect={() => onStartSelectWith(prompt.id)}
            className="pv-menu-item flex cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium"
          >
            <CheckSquare size={13.5} />
            <span>{isAr ? 'تحديد' : 'Select'}</span>
          </DropdownMenu.Item>
          <DropdownMenu.Item
            onSelect={() => onEditPrompt(prompt)}
            className="pv-menu-item flex cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium"
          >
            <Pencil size={13.5} />
            <span>{isAr ? 'تعديل القالب' : 'Edit template'}</span>
          </DropdownMenu.Item>
          <DropdownMenu.Item
            onSelect={() => onDuplicatePrompt(prompt)}
            className="pv-menu-item flex cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium"
          >
            <CopyPlus size={13.5} />
            <span>{isAr ? 'تكرار' : 'Duplicate'}</span>
          </DropdownMenu.Item>
          <DropdownMenu.Separator
            className="my-1 h-px"
            style={{ backgroundColor: 'var(--pv-border)' }}
          />
          <DropdownMenu.Item
            onSelect={() => onDeletePrompt(prompt)}
            className="pv-menu-item flex cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-rose-600 dark:text-rose-400"
          >
            <Trash2 size={13.5} />
            <span>{isAr ? 'حذف' : 'Delete'}</span>
          </DropdownMenu.Item>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}

/**
 * Warm Frosted Editorial Prompt Cards & List View
 * - Powered by Framer Motion `layout` + `AnimatePresence` for fluid filtering transitions
 * - Powered by `@radix-ui/react-dropdown-menu` for edge-safe RTL/mobile action menus
 * - Unified start alignment in Arabic RTL via `<bdi>` isolation + Multi-Select support
 */
export function PromptDeckGrid({
  prompts,
  models,
  viewMode,
  language,
  selectionMode,
  selectedIds,
  onToggleSelect,
  onStartSelectWith,
  onOpenPrompt,
  onQuickCopy,
  onToggleFavorite,
  onEditPrompt,
  onDuplicatePrompt,
  onDeletePrompt,
}: PromptDeckGridProps) {
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const isAr = language === 'ar';

  const triggerCopy = (e: React.MouseEvent, prompt: PromptItem) => {
    e.stopPropagation();
    const needsVars = hasRequiredUnfilledDefaults(prompt.variables);
    if (needsVars) {
      onOpenPrompt(prompt);
      return;
    }
    onQuickCopy(prompt);
    setCopiedId(prompt.id);
    window.setTimeout(() => setCopiedId((c) => (c === prompt.id ? null : c)), 1600);
  };

  const handleCardActivation = (e: React.MouseEvent, prompt: PromptItem) => {
    if (selectionMode || e.shiftKey) {
      e.preventDefault();
      onToggleSelect(prompt.id, e.shiftKey);
      return;
    }
    onOpenPrompt(prompt);
  };

  if (prompts.length === 0) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        className="pv-glass-card rounded-3xl px-6 py-16 text-center sm:px-8 sm:py-20"
      >
        <p className="font-editorial text-xl font-semibold">
          {isAr ? 'لا توجد برومبتات هنا بعد' : 'No prompts match this view yet'}
        </p>
        <p className="mx-auto mt-2 max-w-md text-sm" style={{ color: 'var(--pv-text-muted)' }}>
          {isAr
            ? 'جرّب اختيار أسطوانة أخرى أو اضغط «برومبت جديد» لإضافة أول قالب إلى هذا التصنيف.'
            : 'Try switching filters or click New Prompt to save a template into this collection.'}
        </p>
      </motion.div>
    );
  }

  /* ARCHIVAL EDITORIAL LIST VIEW */
  if (viewMode === 'list') {
    return (
      <div className="pv-glass-card overflow-hidden rounded-3xl">
        <div>
          <AnimatePresence initial={false} mode="popLayout">
            {prompts.map((prompt) => {
              const preferred = models.find((m) => m.id === prompt.preferredModelId);
              const isCopied = copiedId === prompt.id;
              const isSelected = selectedIds.has(prompt.id);

              return (
                <motion.div
                  key={prompt.id}
                  layout="position"
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={CARD_SPRING}
                  onClick={(e) => handleCardActivation(e, prompt)}
                  data-selected={selectionMode && isSelected ? 'true' : undefined}
                  className="group relative flex flex-wrap items-center justify-between gap-3 border-b px-4 py-4 transition-colors last:border-b-0 hover:bg-black/[0.02] sm:flex-nowrap sm:gap-4 sm:px-6 dark:hover:bg-white/[0.025]"
                  style={{
                    borderColor: 'var(--pv-border)',
                    backgroundColor: isSelected ? 'var(--pv-surface-subtle)' : undefined,
                  }}
                >
                  <div className="flex min-w-0 flex-1 items-start gap-3 text-start sm:items-center">
                    {selectionMode && (
                      <span
                        aria-hidden="true"
                        className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-colors sm:mt-0"
                        style={{
                          backgroundColor: isSelected ? 'var(--pv-ink)' : 'var(--pv-surface-solid)',
                          borderColor: isSelected ? 'var(--pv-ink)' : 'var(--pv-border-strong)',
                          color: 'var(--pv-ink-contrast)',
                        }}
                      >
                        {isSelected && <Check size={12.5} strokeWidth={2.8} />}
                      </span>
                    )}

                    <div className="min-w-0 flex-1 text-start">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-editorial max-w-full truncate text-start text-[16.5px] font-semibold sm:text-[17px]">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleCardActivation(e, prompt);
                            }}
                            aria-pressed={selectionMode ? isSelected : undefined}
                            className="max-w-full truncate text-start outline-none hover:underline focus-visible:underline"
                          >
                            <bdi>{prompt.title}</bdi>
                          </button>
                        </h3>
                        {preferred && (
                          <span
                            dir="ltr"
                            className="inline-flex shrink-0 items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-medium [unicode-bidi:isolate]"
                            style={{
                              borderColor: 'var(--pv-border)',
                              backgroundColor: 'var(--pv-surface-subtle)',
                              color: 'var(--pv-text-secondary)',
                            }}
                          >
                            <span>{preferred.name}</span>
                            <Star size={9.5} fill="#D99B16" className="text-amber-500" />
                          </span>
                        )}
                        <span className="shrink-0 text-xs" style={{ color: 'var(--pv-text-muted)' }}>
                          {formatVarCount(prompt.variables.length, isAr)}
                        </span>
                      </div>
                      {prompt.description && (
                        <p
                          className="mt-1 truncate text-start text-xs"
                          style={{ color: 'var(--pv-text-secondary)' }}
                        >
                          <bdi>{prompt.description}</bdi>
                        </p>
                      )}
                    </div>
                  </div>

                  {!selectionMode && (
                    <div className="flex shrink-0 items-center gap-1.5">
                      <button
                        type="button"
                        onClick={(e) => triggerCopy(e, prompt)}
                        className="inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-xs font-medium transition-colors hover:bg-black/[0.03] sm:px-3.5 dark:hover:bg-white/[0.06]"
                        style={{
                          borderColor: isCopied ? 'var(--pv-status-border)' : 'var(--pv-border)',
                          backgroundColor: isCopied
                            ? 'var(--pv-status-bg)'
                            : 'var(--pv-surface-solid)',
                          color: isCopied ? 'var(--pv-status-text)' : 'var(--pv-text-secondary)',
                        }}
                      >
                        {isCopied ? <Check size={12} /> : <Copy size={12} />}
                        <span>
                          {isCopied
                            ? isAr
                              ? 'تم النسخ'
                              : 'Copied'
                            : isAr
                              ? 'نسخ'
                              : 'Copy'}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onToggleFavorite(prompt.id);
                        }}
                        aria-label={prompt.isFavorite ? 'Remove favorite' : 'Add favorite'}
                        className="flex h-8 w-8 items-center justify-center rounded-full transition-colors hover:bg-black/[0.04] dark:hover:bg-white/[0.06]"
                        style={{ color: prompt.isFavorite ? '#D99B16' : 'var(--pv-text-muted)' }}
                      >
                        <Star size={14.5} fill={prompt.isFavorite ? '#D99B16' : 'none'} />
                      </button>

                      <PromptActionsMenu
                        prompt={prompt}
                        isAr={isAr}
                        onStartSelectWith={onStartSelectWith}
                        onEditPrompt={onEditPrompt}
                        onDuplicatePrompt={onDuplicatePrompt}
                        onDeletePrompt={onDeletePrompt}
                      />
                    </div>
                  )}
                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>
      </div>
    );
  }

  /* WARM FROSTED EDITORIAL CARDS VIEW */
  return (
    <motion.div
      layout
      className="grid grid-cols-1 gap-4 sm:gap-5 md:grid-cols-2 lg:grid-cols-3"
    >
      <AnimatePresence initial={false} mode="popLayout">
        {prompts.map((prompt) => {
          const preferred = models.find((m) => m.id === prompt.preferredModelId);
          const isCopied = copiedId === prompt.id;
          const isSelected = selectedIds.has(prompt.id);

          return (
            <motion.article
              key={prompt.id}
              layout="position"
              initial={{ opacity: 0, scale: 0.97, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96 }}
              transition={CARD_SPRING}
              onClick={(e) => handleCardActivation(e, prompt)}
              data-selected={selectionMode && isSelected ? 'true' : undefined}
              className={`pv-glass-card-interactive group relative flex cursor-pointer flex-col justify-between rounded-3xl p-5 text-start sm:p-6 ${
                selectionMode && isSelected
                  ? 'border-[var(--pv-ink)] ring-1 ring-[var(--pv-ink)]'
                  : ''
              }`}
            >
              <div className="text-start">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex min-w-0 flex-1 items-start gap-2.5">
                    {selectionMode && (
                      <span
                        aria-hidden="true"
                        className="mt-1 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-colors"
                        style={{
                          backgroundColor: isSelected ? 'var(--pv-ink)' : 'var(--pv-surface-solid)',
                          borderColor: isSelected ? 'var(--pv-ink)' : 'var(--pv-border-strong)',
                          color: 'var(--pv-ink-contrast)',
                        }}
                      >
                        {isSelected && <Check size={12.5} strokeWidth={2.8} />}
                      </span>
                    )}

                    <h3
                      className="font-editorial line-clamp-2 min-w-0 flex-1 text-start text-[18px] font-semibold leading-snug tracking-tight sm:text-[19px]"
                      style={{ color: 'var(--pv-text)' }}
                    >
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleCardActivation(e, prompt);
                        }}
                        aria-pressed={selectionMode ? isSelected : undefined}
                        className="line-clamp-2 w-full text-start outline-none focus-visible:underline"
                      >
                        <bdi>{prompt.title}</bdi>
                      </button>
                    </h3>
                  </div>

                  {!selectionMode && (
                    <div className="flex shrink-0 items-center gap-0.5">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onToggleFavorite(prompt.id);
                        }}
                        aria-label={prompt.isFavorite ? 'Remove favorite' : 'Add favorite'}
                        className="flex h-8 w-8 items-center justify-center rounded-full transition-colors hover:bg-black/[0.04] dark:hover:bg-white/[0.06]"
                        style={{ color: prompt.isFavorite ? '#D99B16' : 'var(--pv-text-muted)' }}
                      >
                        <Star size={15} fill={prompt.isFavorite ? '#D99B16' : 'none'} />
                      </button>

                      <PromptActionsMenu
                        prompt={prompt}
                        isAr={isAr}
                        onStartSelectWith={onStartSelectWith}
                        onEditPrompt={onEditPrompt}
                        onDuplicatePrompt={onDuplicatePrompt}
                        onDeletePrompt={onDeletePrompt}
                      />
                    </div>
                  )}
                </div>

                <p
                  className="mt-2.5 line-clamp-2 text-start text-[13.5px] leading-relaxed"
                  style={{ color: 'var(--pv-text-secondary)' }}
                >
                  <bdi>{prompt.description || prompt.content}</bdi>
                </p>
              </div>

              <div
                className="mt-5 flex items-center justify-between gap-2 border-t pt-4 sm:mt-6"
                style={{ borderColor: 'var(--pv-border)' }}
              >
                <div className="flex min-w-0 flex-wrap items-center gap-2">
                  {preferred && (
                    <span
                      dir="ltr"
                      className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11.5px] font-medium [unicode-bidi:isolate]"
                      style={{
                        backgroundColor: 'var(--pv-surface-subtle)',
                        color: 'var(--pv-text-secondary)',
                      }}
                    >
                      <span>{preferred.name}</span>
                    </span>
                  )}
                  <span
                    className="inline-flex items-center gap-1 text-[11.5px]"
                    style={{ color: 'var(--pv-text-muted)' }}
                  >
                    <SlidersHorizontal size={11} className="opacity-75" />
                    <span>{formatVarCount(prompt.variables.length, isAr)}</span>
                  </span>
                </div>

                {!selectionMode && (
                  <button
                    type="button"
                    onClick={(e) => triggerCopy(e, prompt)}
                    className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full border px-3.5 text-xs font-medium transition-colors hover:border-current"
                    style={{
                      borderColor: isCopied
                        ? 'var(--pv-status-border)'
                        : 'var(--pv-border-strong)',
                      backgroundColor: isCopied
                        ? 'var(--pv-status-bg)'
                        : 'var(--pv-surface-solid)',
                      color: isCopied ? 'var(--pv-status-text)' : 'var(--pv-text)',
                    }}
                  >
                    {isCopied ? <Check size={12} /> : <Copy size={12} />}
                    <span>
                      {isCopied
                        ? isAr
                          ? 'تم النسخ'
                          : 'Copied'
                        : isAr
                          ? 'نسخ'
                          : 'Copy'}
                    </span>
                  </button>
                )}
              </div>
            </motion.article>
          );
        })}
      </AnimatePresence>
    </motion.div>
  );
}
