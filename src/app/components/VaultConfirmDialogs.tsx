import * as Dialog from '@radix-ui/react-dialog';
import { AnimatePresence, motion } from 'framer-motion';
import { AlertTriangle } from 'lucide-react';
import type { Category, Language, PromptItem } from '../../core/storage/types';
import { DIALOG_SPRING } from '../utils/vaultHelpers';

interface VaultConfirmDialogsProps {
  language: Language;
  confirmBulkDelete: boolean;
  selectedCount: number;
  onConfirmBulkDeleteOpenChange: (open: boolean) => void;
  onConfirmBulkDelete: () => void;
  deletingCat: Category | null;
  otherCategoriesForReassign: Category[];
  reassignTargetId: string;
  onChangeReassignTargetId: (id: string) => void;
  onCloseDeleteCategory: () => void;
  onConfirmCategoryDelete: () => void;
  deletingPrompt: PromptItem | null;
  onCloseDeletePrompt: () => void;
  onConfirmSingleDelete: () => void;
}

export function VaultConfirmDialogs({
  language,
  confirmBulkDelete,
  selectedCount,
  onConfirmBulkDeleteOpenChange,
  onConfirmBulkDelete,
  deletingCat,
  otherCategoriesForReassign,
  reassignTargetId,
  onChangeReassignTargetId,
  onCloseDeleteCategory,
  onConfirmCategoryDelete,
  deletingPrompt,
  onCloseDeletePrompt,
  onConfirmSingleDelete,
}: VaultConfirmDialogsProps) {
  const isAr = language === 'ar';

  return (
    <>
      {/* Safe Bulk Delete Dialog */}
      <Dialog.Root open={confirmBulkDelete} onOpenChange={onConfirmBulkDeleteOpenChange}>
        <AnimatePresence>
          {confirmBulkDelete && (
            <Dialog.Portal forceMount>
              <Dialog.Overlay asChild>
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="fixed inset-0 z-50 bg-black/35 backdrop-blur-md"
                />
              </Dialog.Overlay>
              <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                <Dialog.Content asChild>
                  <motion.div
                    dir={isAr ? 'rtl' : 'ltr'}
                    initial={{ opacity: 0, scale: 0.96, y: 8 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.97, y: 4 }}
                    transition={DIALOG_SPRING}
                    className="w-full max-w-sm rounded-3xl border p-6 backdrop-blur-2xl outline-none"
                    style={{
                      backgroundColor: 'var(--pv-glass-strong)',
                      borderColor: 'var(--pv-glass-border)',
                      boxShadow: 'var(--pv-shadow-glass)',
                      color: 'var(--pv-text)',
                    }}
                  >
                    <div className="flex items-start gap-3">
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-rose-500/12 text-rose-600 dark:text-rose-400">
                        <AlertTriangle size={17} />
                      </span>
                      <div>
                        <Dialog.Title className="font-editorial text-base font-semibold">
                          {isAr
                            ? `حذف ${selectedCount} برومبت محدد؟`
                            : `Delete ${selectedCount} selected prompt(s)?`}
                        </Dialog.Title>
                        <Dialog.Description
                          className="mt-1 text-xs leading-relaxed"
                          style={{ color: 'var(--pv-text-secondary)' }}
                        >
                          {isAr
                            ? 'ستُزال القوالب المحددة من التخزين المحلي، ويمكنك التراجع فور الحذف.'
                            : 'These selected prompt templates will be removed, with instant Undo available.'}
                        </Dialog.Description>
                      </div>
                    </div>
                    <div className="mt-5 flex justify-end gap-2">
                      <Dialog.Close asChild>
                        <button
                          type="button"
                          className="rounded-full border px-4 py-1.5 text-xs font-medium"
                          style={{
                            borderColor: 'var(--pv-border-strong)',
                            color: 'var(--pv-text-secondary)',
                          }}
                        >
                          {isAr ? 'إلغاء' : 'Cancel'}
                        </button>
                      </Dialog.Close>
                      <button
                        type="button"
                        onClick={onConfirmBulkDelete}
                        className="rounded-full bg-rose-600 px-4 py-1.5 text-xs font-semibold text-white hover:bg-rose-700"
                      >
                        {isAr ? 'حذف المحدد' : 'Delete selected'}
                      </button>
                    </div>
                  </motion.div>
                </Dialog.Content>
              </div>
            </Dialog.Portal>
          )}
        </AnimatePresence>
      </Dialog.Root>

      {/* Safe Category Delete Dialog */}
      <Dialog.Root
        open={Boolean(deletingCat)}
        onOpenChange={(open) => {
          if (!open) onCloseDeleteCategory();
        }}
      >
        <AnimatePresence>
          {deletingCat && (
            <Dialog.Portal forceMount>
              <Dialog.Overlay asChild>
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="fixed inset-0 z-50 bg-black/35 backdrop-blur-md"
                />
              </Dialog.Overlay>
              <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                <Dialog.Content asChild>
                  <motion.div
                    dir={isAr ? 'rtl' : 'ltr'}
                    initial={{ opacity: 0, scale: 0.96, y: 8 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.97, y: 4 }}
                    transition={DIALOG_SPRING}
                    className="w-full max-w-sm rounded-3xl border p-6 backdrop-blur-2xl outline-none"
                    style={{
                      backgroundColor: 'var(--pv-glass-strong)',
                      borderColor: 'var(--pv-glass-border)',
                      boxShadow: 'var(--pv-shadow-glass)',
                      color: 'var(--pv-text)',
                    }}
                  >
                    <div className="flex items-start gap-3">
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-rose-500/12 text-rose-600 dark:text-rose-400">
                        <AlertTriangle size={17} />
                      </span>
                      <div>
                        <Dialog.Title className="font-editorial text-base font-semibold">
                          {isAr
                            ? `حذف أسطوانة «${deletingCat.name}»؟`
                            : `Delete "${deletingCat.name}"?`}
                        </Dialog.Title>
                        <Dialog.Description
                          className="mt-1 text-xs leading-relaxed"
                          style={{ color: 'var(--pv-text-secondary)' }}
                        >
                          {isAr
                            ? 'لن تُحذف البرومبتات التابعة لها — اختر وجهتها الآمنة:'
                            : 'Linked prompts stay completely safe. Choose where to move them:'}
                        </Dialog.Description>
                      </div>
                    </div>

                    <div className="mt-4">
                      <select
                        aria-label={isAr ? 'نقل البرومبتات إلى' : 'Reassign prompts to'}
                        value={reassignTargetId}
                        onChange={(e) => onChangeReassignTargetId(e.target.value)}
                        className="w-full rounded-2xl border px-3.5 py-2 text-xs font-medium outline-none"
                        style={{
                          backgroundColor: 'var(--pv-surface-solid)',
                          borderColor: 'var(--pv-border-strong)',
                          color: 'var(--pv-text)',
                        }}
                      >
                        <option value="uncategorized">
                          {isAr ? 'نقل إلى غير مصنّف' : 'Move to Uncategorized'}
                        </option>
                        {otherCategoriesForReassign.map((cat) => (
                          <option key={cat.id} value={cat.id}>
                            {isAr
                              ? `نقل إلى أسطوانة: ${cat.name}`
                              : `Reassign to disc: ${cat.name}`}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="mt-5 flex justify-end gap-2">
                      <Dialog.Close asChild>
                        <button
                          type="button"
                          className="rounded-full border px-4 py-1.5 text-xs font-medium"
                          style={{
                            borderColor: 'var(--pv-border-strong)',
                            color: 'var(--pv-text-secondary)',
                          }}
                        >
                          {isAr ? 'إلغاء' : 'Cancel'}
                        </button>
                      </Dialog.Close>
                      <button
                        type="button"
                        onClick={onConfirmCategoryDelete}
                        className="rounded-full bg-rose-600 px-4 py-1.5 text-xs font-semibold text-white hover:bg-rose-700"
                      >
                        {isAr ? 'حذف' : 'Delete'}
                      </button>
                    </div>
                  </motion.div>
                </Dialog.Content>
              </div>
            </Dialog.Portal>
          )}
        </AnimatePresence>
      </Dialog.Root>

      {/* Safe Single Prompt Delete Dialog */}
      <Dialog.Root
        open={Boolean(deletingPrompt)}
        onOpenChange={(open) => {
          if (!open) onCloseDeletePrompt();
        }}
      >
        <AnimatePresence>
          {deletingPrompt && (
            <Dialog.Portal forceMount>
              <Dialog.Overlay asChild>
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="fixed inset-0 z-50 bg-black/35 backdrop-blur-md"
                />
              </Dialog.Overlay>
              <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                <Dialog.Content asChild>
                  <motion.div
                    dir={isAr ? 'rtl' : 'ltr'}
                    initial={{ opacity: 0, scale: 0.96, y: 8 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.97, y: 4 }}
                    transition={DIALOG_SPRING}
                    className="w-full max-w-sm rounded-3xl border p-6 backdrop-blur-2xl outline-none"
                    style={{
                      backgroundColor: 'var(--pv-glass-strong)',
                      borderColor: 'var(--pv-glass-border)',
                      boxShadow: 'var(--pv-shadow-glass)',
                      color: 'var(--pv-text)',
                    }}
                  >
                    <div className="flex items-start gap-3">
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-rose-500/12 text-rose-600 dark:text-rose-400">
                        <AlertTriangle size={17} />
                      </span>
                      <div>
                        <Dialog.Title className="font-editorial text-base font-semibold">
                          {isAr
                            ? `حذف «${deletingPrompt.title}»؟`
                            : `Delete "${deletingPrompt.title}"?`}
                        </Dialog.Title>
                        <Dialog.Description
                          className="mt-1 text-xs leading-relaxed"
                          style={{ color: 'var(--pv-text-secondary)' }}
                        >
                          {isAr
                            ? 'سيُزال هذا القالب من التخزين المحلي، مع خيار التراجع الفوري.'
                            : 'This prompt template will be removed, with instant Undo available.'}
                        </Dialog.Description>
                      </div>
                    </div>
                    <div className="mt-5 flex justify-end gap-2">
                      <Dialog.Close asChild>
                        <button
                          type="button"
                          className="rounded-full border px-4 py-1.5 text-xs font-medium"
                          style={{
                            borderColor: 'var(--pv-border-strong)',
                            color: 'var(--pv-text-secondary)',
                          }}
                        >
                          {isAr ? 'إلغاء' : 'Cancel'}
                        </button>
                      </Dialog.Close>
                      <button
                        type="button"
                        onClick={onConfirmSingleDelete}
                        className="rounded-full bg-rose-600 px-4 py-1.5 text-xs font-semibold text-white hover:bg-rose-700"
                      >
                        {isAr ? 'حذف' : 'Delete'}
                      </button>
                    </div>
                  </motion.div>
                </Dialog.Content>
              </div>
            </Dialog.Portal>
          )}
        </AnimatePresence>
      </Dialog.Root>
    </>
  );
}
