import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import { AnimatePresence, motion } from 'framer-motion';
import { Download, FileCode2, FileJson, FolderInput, Star, Trash2, X } from 'lucide-react';
import type { Category, Language } from '../../core/storage/types';
import { CompactDisc } from '../../modules/discs/CompactDisc';
import { DIALOG_SPRING } from '../utils/vaultHelpers';

interface BulkActionDockProps {
  visible: boolean;
  selectedCount: number;
  allVisibleSelected: boolean;
  allSelectedAreFavorites: boolean;
  categories: Category[];
  language: Language;
  onToggleSelectAllVisible: () => void;
  onMoveToDisc: (targetCategoryId: string | null) => void;
  onToggleFavorite: () => void;
  onExport: (format: 'json' | 'markdown') => void;
  onRequestDelete: () => void;
  onExit: () => void;
}

export function BulkActionDock({
  visible,
  selectedCount,
  allVisibleSelected,
  allSelectedAreFavorites,
  categories,
  language,
  onToggleSelectAllVisible,
  onMoveToDisc,
  onToggleFavorite,
  onExport,
  onRequestDelete,
  onExit,
}: BulkActionDockProps) {
  const isAr = language === 'ar';

  return (
    <AnimatePresence>
      {visible && (
        <div className="pointer-events-none fixed inset-x-0 bottom-5 z-40 flex justify-center px-3 sm:px-4">
          <motion.div
            initial={{ opacity: 0, y: 24, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 18, scale: 0.97 }}
            transition={DIALOG_SPRING}
            className="pointer-events-auto relative flex max-w-full flex-wrap items-center justify-center gap-1.5 rounded-3xl border px-3 py-2 backdrop-blur-2xl sm:flex-nowrap sm:gap-2 sm:rounded-full sm:px-4"
            style={{
              backgroundColor: 'var(--pv-glass-strong)',
              borderColor: 'var(--pv-glass-border)',
              boxShadow: 'var(--pv-shadow-glass)',
            }}
          >
            <div className="flex items-center gap-2 pe-1">
              <span
                className="inline-flex h-7 items-center rounded-full px-2.5 text-xs font-semibold tabular-nums"
                style={{
                  backgroundColor: 'var(--pv-ink)',
                  color: 'var(--pv-ink-contrast)',
                }}
              >
                {isAr ? `المحدد: ${selectedCount}` : `${selectedCount} selected`}
              </span>
              <button
                type="button"
                onClick={onToggleSelectAllVisible}
                className="rounded-full px-2.5 py-1 text-xs font-medium transition-colors hover:bg-black/[0.04] dark:hover:bg-white/[0.06]"
                style={{ color: 'var(--pv-text-secondary)' }}
              >
                {allVisibleSelected
                  ? isAr
                    ? 'إلغاء الكل'
                    : 'Clear all'
                  : isAr
                    ? 'تحديد الكل'
                    : 'Select all'}
              </button>
            </div>

            <span
              aria-hidden="true"
              className="hidden h-5 w-px sm:inline-block"
              style={{ backgroundColor: 'var(--pv-border-strong)' }}
            />

            {/* Radix Move-to-Disc Dropdown Menu */}
            <DropdownMenu.Root dir={isAr ? 'rtl' : 'ltr'}>
              <DropdownMenu.Trigger asChild>
                <button
                  type="button"
                  disabled={selectedCount === 0}
                  className="inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-xs font-medium transition-colors hover:border-current disabled:opacity-40"
                  style={{
                    backgroundColor: 'var(--pv-surface-solid)',
                    borderColor: 'var(--pv-border-strong)',
                    color: 'var(--pv-text)',
                  }}
                >
                  <FolderInput size={13} />
                  <span>{isAr ? 'نقل' : 'Move'}</span>
                </button>
              </DropdownMenu.Trigger>

              <DropdownMenu.Portal>
                <DropdownMenu.Content
                  side="top"
                  align="start"
                  sideOffset={10}
                  collisionPadding={12}
                  className="z-50 w-52 rounded-2xl border p-1.5 backdrop-blur-2xl outline-none"
                  style={{
                    backgroundColor: 'var(--pv-glass-strong)',
                    borderColor: 'var(--pv-border-strong)',
                    boxShadow: 'var(--pv-shadow-glass)',
                    color: 'var(--pv-text)',
                  }}
                >
                  <DropdownMenu.Label
                    className="px-2.5 py-1.5 text-[11px] font-medium"
                    style={{ color: 'var(--pv-text-muted)' }}
                  >
                    {isAr ? 'نقل إلى أسطوانة' : 'Move to category disc'}
                  </DropdownMenu.Label>
                  {categories.map((cat) => (
                    <DropdownMenu.Item
                      key={cat.id}
                      onSelect={() => onMoveToDisc(cat.id)}
                      className="pv-menu-item flex cursor-pointer items-center gap-2 rounded-xl px-2.5 py-1.5 text-start text-xs font-medium"
                    >
                      <CompactDisc
                        presetId={cat.discConfig.presetId}
                        customSrc={cat.bakedDataUrl}
                        size={18}
                        alt={cat.name}
                      />
                      <bdi className="truncate">{cat.name}</bdi>
                    </DropdownMenu.Item>
                  ))}
                  <DropdownMenu.Separator
                    className="my-1 h-px"
                    style={{ backgroundColor: 'var(--pv-border)' }}
                  />
                  <DropdownMenu.Item
                    onSelect={() => onMoveToDisc(null)}
                    className="pv-menu-item flex cursor-pointer items-center gap-2 rounded-xl px-2.5 py-1.5 text-start text-xs font-medium"
                    style={{ color: 'var(--pv-text-secondary)' }}
                  >
                    <span>{isAr ? 'غير مصنّف' : 'Uncategorized'}</span>
                  </DropdownMenu.Item>
                </DropdownMenu.Content>
              </DropdownMenu.Portal>
            </DropdownMenu.Root>

            {/* Favorite Toggle */}
            <button
              type="button"
              disabled={selectedCount === 0}
              onClick={onToggleFavorite}
              className="inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-xs font-medium transition-colors hover:border-current disabled:opacity-40"
              style={{
                backgroundColor: 'var(--pv-surface-solid)',
                borderColor: 'var(--pv-border-strong)',
                color: 'var(--pv-text)',
              }}
            >
              <Star
                size={13}
                fill={allSelectedAreFavorites ? '#D99B16' : 'none'}
                className={allSelectedAreFavorites ? 'text-amber-500' : ''}
              />
              <span>
                {allSelectedAreFavorites
                  ? isAr
                    ? 'إزالة تفضيل'
                    : 'Unfavorite'
                  : isAr
                    ? 'تفضيل'
                    : 'Favorite'}
              </span>
            </button>

            {/* Radix Export Selected Dropdown Menu */}
            <DropdownMenu.Root dir={isAr ? 'rtl' : 'ltr'}>
              <DropdownMenu.Trigger asChild>
                <button
                  type="button"
                  disabled={selectedCount === 0}
                  className="inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-xs font-medium transition-colors hover:border-current disabled:opacity-40"
                  style={{
                    backgroundColor: 'var(--pv-surface-solid)',
                    borderColor: 'var(--pv-border-strong)',
                    color: 'var(--pv-text)',
                  }}
                >
                  <Download size={13} />
                  <span>{isAr ? 'تصدير' : 'Export'}</span>
                </button>
              </DropdownMenu.Trigger>

              <DropdownMenu.Portal>
                <DropdownMenu.Content
                  side="top"
                  align="end"
                  sideOffset={10}
                  collisionPadding={12}
                  className="z-50 w-44 rounded-2xl border p-1.5 backdrop-blur-2xl outline-none"
                  style={{
                    backgroundColor: 'var(--pv-glass-strong)',
                    borderColor: 'var(--pv-border-strong)',
                    boxShadow: 'var(--pv-shadow-glass)',
                    color: 'var(--pv-text)',
                  }}
                >
                  <DropdownMenu.Item
                    onSelect={() => onExport('json')}
                    className="pv-menu-item flex cursor-pointer items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium"
                  >
                    <FileJson size={13} />
                    <span>{isAr ? 'تصدير JSON' : 'Export JSON'}</span>
                  </DropdownMenu.Item>
                  <DropdownMenu.Item
                    onSelect={() => onExport('markdown')}
                    className="pv-menu-item flex cursor-pointer items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium"
                  >
                    <FileCode2 size={13} />
                    <span>{isAr ? 'تصدير Markdown' : 'Export Markdown'}</span>
                  </DropdownMenu.Item>
                </DropdownMenu.Content>
              </DropdownMenu.Portal>
            </DropdownMenu.Root>

            {/* Delete Selected */}
            <button
              type="button"
              disabled={selectedCount === 0}
              onClick={onRequestDelete}
              className="inline-flex h-8 items-center gap-1.5 rounded-full border border-rose-500/30 bg-rose-500/10 px-3 text-xs font-medium text-rose-600 transition-colors hover:bg-rose-500/20 disabled:opacity-40 dark:text-rose-400"
            >
              <Trash2 size={13} />
              <span>{isAr ? 'حذف' : 'Delete'}</span>
            </button>

            <button
              type="button"
              onClick={onExit}
              aria-label={isAr ? 'إنهاء التحديد' : 'Exit select mode'}
              className="flex h-8 w-8 items-center justify-center rounded-full opacity-60 transition-opacity hover:opacity-100"
            >
              <X size={14} />
            </button>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
