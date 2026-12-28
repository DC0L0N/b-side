import { useState } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import { Command } from 'cmdk';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Clock,
  Disc3,
  FileText,
  Filter,
  Globe,
  MessageCircle,
  Moon,
  Plus,
  Search,
  Settings,
  Sparkles,
  Star,
  Sun,
} from 'lucide-react';
import type {
  AIModelDefinition,
  Category,
  Language,
  NavSection,
  PromptItem,
  ThemeMode,
} from '../../core/storage/types';
import { CompactDisc } from '../../modules/discs/CompactDisc';

interface CommandPaletteProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  prompts: PromptItem[];
  categories: Category[];
  models: AIModelDefinition[];
  language: Language;
  theme: ThemeMode;
  onSelectPrompt: (prompt: PromptItem) => void;
  onSelectCategory: (categoryId: string | 'all') => void;
  onApplyShelfFilter: (query: string) => void;
  onSelectNav: (nav: NavSection) => void;
  onNewPrompt: () => void;
  onNewDisc: () => void;
  onToggleTheme: () => void;
  onToggleLanguage: () => void;
  onOpenUpdates: () => void;
  onOpenWhatsapp: () => void;
}

/**
 * Raycast-inspired Warm Frosted Glass Command Palette
 * Powered by `cmdk` + `@radix-ui/react-dialog` (Focus Trap + Esc) + `framer-motion`.
 */
export function CommandPalette({
  open,
  onOpenChange,
  prompts,
  categories,
  models,
  language,
  theme,
  onSelectPrompt,
  onSelectCategory,
  onApplyShelfFilter,
  onSelectNav,
  onNewPrompt,
  onNewDisc,
  onToggleTheme,
  onToggleLanguage,
  onOpenUpdates,
  onOpenWhatsapp,
}: CommandPaletteProps) {
  const [query, setQuery] = useState('');
  const isAr = language === 'ar';

  const closeAndRun = (fn: () => void) => {
    onOpenChange(false);
    setQuery('');
    fn();
  };

  const handleOpenChange = (next: boolean) => {
    if (!next) setQuery('');
    onOpenChange(next);
  };

  const catMap = new Map(categories.map((c) => [c.id, c]));
  const modelMap = new Map(models.map((m) => [m.id, m]));

  return (
    <Dialog.Root open={open} onOpenChange={handleOpenChange}>
      <AnimatePresence>
        {open && (
          <Dialog.Portal forceMount>
            <Dialog.Overlay asChild>
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.16 }}
                className="fixed inset-0 z-50 backdrop-blur-md"
                style={{
                  backgroundColor:
                    theme === 'dark' ? 'rgba(10, 9, 8, 0.56)' : 'rgba(28, 25, 21, 0.24)',
                }}
              />
            </Dialog.Overlay>

            <div className="fixed inset-0 z-50 flex items-start justify-center px-3 pt-[10vh] sm:px-4 sm:pt-[13vh]">
              <Dialog.Content asChild aria-describedby={undefined}>
                <motion.div
                  dir={isAr ? 'rtl' : 'ltr'}
                  initial={{ opacity: 0, scale: 0.96, y: -10 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.97, y: -6 }}
                  transition={{ type: 'spring', stiffness: 460, damping: 34, mass: 0.85 }}
                  className="w-full max-w-[600px] overflow-hidden rounded-3xl border backdrop-blur-2xl outline-none"
                  style={{
                    backgroundColor: 'var(--pv-glass-strong)',
                    borderColor: 'var(--pv-glass-border)',
                    boxShadow: 'var(--pv-shadow-glass)',
                    color: 'var(--pv-text)',
                  }}
                >
                  <Dialog.Title className="sr-only">
                    {isAr ? 'لوحة الأوامر والبحث السريع' : 'Quick Search & Command Palette'}
                  </Dialog.Title>

                  <Command label={isAr ? 'البحث السريع' : 'Command Palette'} loop>
                    {/* Search Input Bar */}
                    <div
                      className="flex items-center gap-3 border-b px-4 py-3.5"
                      style={{ borderColor: 'var(--pv-border)' }}
                    >
                      <Search
                        size={16}
                        className="shrink-0"
                        style={{ color: 'var(--pv-text-muted)' }}
                      />
                      <Command.Input
                        autoFocus
                        value={query}
                        onValueChange={setQuery}
                        dir={query.trim() ? 'auto' : isAr ? 'rtl' : 'ltr'}
                        placeholder={
                          isAr
                            ? 'ابحث في البرومبتات أو انتقل لأسطوانة أو نفّذ أمراً…'
                            : 'Search prompts, jump to a disc, or run a command…'
                        }
                        className="min-w-0 flex-1 bg-transparent text-start text-sm font-medium outline-none placeholder:opacity-55"
                        style={{ color: 'var(--pv-text)' }}
                      />
                      <kbd
                        dir="ltr"
                        className="font-mono-code hidden shrink-0 rounded-lg border px-2 py-0.5 text-[10.5px] font-medium sm:inline-block"
                        style={{
                          borderColor: 'var(--pv-border-strong)',
                          color: 'var(--pv-text-muted)',
                        }}
                      >
                        ESC
                      </kbd>
                    </div>

                    {/* Results List */}
                    <Command.List className="no-scrollbar max-h-[58vh] overflow-y-auto p-2">
                      <Command.Empty className="py-10 text-center text-xs" style={{ color: 'var(--pv-text-muted)' }}>
                        {isAr ? 'لا توجد نتائج مطابقة.' : 'No matching prompts or commands.'}
                      </Command.Empty>

                      {/* Optional live shelf filter action when user typed text */}
                      {query.trim().length > 0 && (
                        <Command.Group heading={isAr ? 'تصفية المكتبة' : 'Filter library'}>
                          <Command.Item
                            value={`filter-shelf ${query}`}
                            onSelect={() => closeAndRun(() => onApplyShelfFilter(query.trim()))}
                            className="flex cursor-pointer items-center gap-2.5 rounded-2xl px-3 py-2.5 text-xs font-medium transition-colors"
                          >
                            <Filter size={14} style={{ color: 'var(--pv-text-secondary)' }} />
                            <span className="truncate">
                              {isAr
                                ? `تصفية بطاقات المكتبة حسب «${query.trim()}»`
                                : `Filter library cards by "${query.trim()}"`}
                            </span>
                          </Command.Item>
                        </Command.Group>
                      )}

                      {/* Prompts Group */}
                      {prompts.length > 0 && (
                        <Command.Group heading={isAr ? 'البرومبتات' : 'Prompts'}>
                          {prompts.map((p) => {
                            const cat = p.categoryId ? catMap.get(p.categoryId) : undefined;
                            const pref = p.preferredModelId
                              ? modelMap.get(p.preferredModelId)
                              : undefined;
                            return (
                              <Command.Item
                                key={p.id}
                                value={`${p.title} ${p.description ?? ''} ${p.tags.join(' ')} ${cat?.name ?? ''} ${pref?.name ?? ''}`}
                                onSelect={() => closeAndRun(() => onSelectPrompt(p))}
                                className="flex cursor-pointer items-center justify-between gap-3 rounded-2xl px-3 py-2.5 transition-colors"
                              >
                                <div className="flex min-w-0 flex-1 items-center gap-3 text-start">
                                  <CompactDisc
                                    presetId={cat?.discConfig.presetId ?? 'blank'}
                                    customSrc={cat?.bakedDataUrl}
                                    size={24}
                                    alt={cat?.name ?? p.title}
                                  />
                                  <div className="min-w-0 flex-1">
                                    <div className="truncate text-[13.5px] font-medium">
                                      <bdi>{p.title}</bdi>
                                    </div>
                                    {p.description && (
                                      <div
                                        className="truncate text-[11.5px]"
                                        style={{ color: 'var(--pv-text-muted)' }}
                                      >
                                        <bdi>{p.description}</bdi>
                                      </div>
                                    )}
                                  </div>
                                </div>
                                <div className="flex shrink-0 items-center gap-1.5">
                                  {pref && (
                                    <span
                                      dir="ltr"
                                      className="rounded-full px-2 py-0.5 text-[10.5px] font-medium"
                                      style={{
                                        backgroundColor: 'var(--pv-surface-subtle)',
                                        color: 'var(--pv-text-secondary)',
                                      }}
                                    >
                                      {pref.name}
                                    </span>
                                  )}
                                  {p.isFavorite && (
                                    <Star size={11.5} fill="#D99B16" className="text-amber-500" />
                                  )}
                                </div>
                              </Command.Item>
                            );
                          })}
                        </Command.Group>
                      )}

                      {/* Category Discs Group */}
                      <Command.Group heading={isAr ? 'أسطوانات التصنيفات' : 'Category Discs'}>
                        <Command.Item
                          value="all prompts كل البرومبتات vault المكتبة"
                          onSelect={() => closeAndRun(() => onSelectCategory('all'))}
                          className="flex cursor-pointer items-center gap-3 rounded-2xl px-3 py-2 text-xs font-medium transition-colors"
                        >
                          <FileText size={15} style={{ color: 'var(--pv-text-secondary)' }} />
                          <span>{isAr ? 'كل البرومبتات' : 'All Prompts'}</span>
                        </Command.Item>
                        {categories.map((cat) => (
                          <Command.Item
                            key={cat.id}
                            value={`disc category أسطوانة ${cat.name}`}
                            onSelect={() => closeAndRun(() => onSelectCategory(cat.id))}
                            className="flex cursor-pointer items-center justify-between gap-3 rounded-2xl px-3 py-2 text-xs font-medium transition-colors"
                          >
                            <div className="flex items-center gap-3">
                              <CompactDisc
                                presetId={cat.discConfig.presetId}
                                customSrc={cat.bakedDataUrl}
                                size={22}
                                alt={cat.name}
                              />
                              <bdi>{cat.name}</bdi>
                            </div>
                            <span
                              dir="ltr"
                              className="font-mono-code tabular-nums text-[11px]"
                              style={{ color: 'var(--pv-text-muted)' }}
                            >
                              {prompts.filter((p) => p.categoryId === cat.id).length}
                            </span>
                          </Command.Item>
                        ))}
                      </Command.Group>

                      {/* Quick Actions Group */}
                      <Command.Group heading={isAr ? 'إجراءات سريعة' : 'Quick Actions'}>
                        <Command.Item
                          value="new prompt create برومبت جديد إنشاء"
                          onSelect={() => closeAndRun(onNewPrompt)}
                          className="flex cursor-pointer items-center gap-3 rounded-2xl px-3 py-2 text-xs font-medium transition-colors"
                        >
                          <Plus size={15} style={{ color: 'var(--pv-text-secondary)' }} />
                          <span>{isAr ? 'إنشاء برومبت جديد' : 'Create new prompt'}</span>
                        </Command.Item>
                        <Command.Item
                          value="new category disc أسطوانة تصنيف جديدة"
                          onSelect={() => closeAndRun(onNewDisc)}
                          className="flex cursor-pointer items-center gap-3 rounded-2xl px-3 py-2 text-xs font-medium transition-colors"
                        >
                          <Disc3 size={15} style={{ color: 'var(--pv-text-secondary)' }} />
                          <span>{isAr ? 'إضافة أسطوانة تصنيف جديدة' : 'Press new category disc'}</span>
                        </Command.Item>
                        <Command.Item
                          value="favorites starred المفضلة"
                          onSelect={() => closeAndRun(() => onSelectNav('favorites'))}
                          className="flex cursor-pointer items-center gap-3 rounded-2xl px-3 py-2 text-xs font-medium transition-colors"
                        >
                          <Star size={15} style={{ color: 'var(--pv-text-secondary)' }} />
                          <span>{isAr ? 'عرض المفضلة' : 'Go to Favorites'}</span>
                        </Command.Item>
                        <Command.Item
                          value="recent history الأخيرة"
                          onSelect={() => closeAndRun(() => onSelectNav('recent'))}
                          className="flex cursor-pointer items-center gap-3 rounded-2xl px-3 py-2 text-xs font-medium transition-colors"
                        >
                          <Clock size={15} style={{ color: 'var(--pv-text-secondary)' }} />
                          <span>{isAr ? 'المستخدمة مؤخراً' : 'Go to Recently Used'}</span>
                        </Command.Item>
                        <Command.Item
                          value="settings mastery backup الإعدادات نضج"
                          onSelect={() => closeAndRun(() => onSelectNav('settings'))}
                          className="flex cursor-pointer items-center gap-3 rounded-2xl px-3 py-2 text-xs font-medium transition-colors"
                        >
                          <Settings size={15} style={{ color: 'var(--pv-text-secondary)' }} />
                          <span>{isAr ? 'الإعدادات ونضج الخزنة' : 'Settings & Vault Mastery'}</span>
                        </Command.Item>
                        <Command.Item
                          value="theme dark light mode المظهر نهاري داكن"
                          onSelect={() => closeAndRun(onToggleTheme)}
                          className="flex cursor-pointer items-center gap-3 rounded-2xl px-3 py-2 text-xs font-medium transition-colors"
                        >
                          {theme === 'dark' ? (
                            <Sun size={15} style={{ color: 'var(--pv-text-secondary)' }} />
                          ) : (
                            <Moon size={15} style={{ color: 'var(--pv-text-secondary)' }} />
                          )}
                          <span>
                            {theme === 'dark'
                              ? isAr
                                ? 'التبديل إلى الوضع النهاري الدافئ'
                                : 'Switch to Warm Light mode'
                              : isAr
                                ? 'التبديل إلى الوضع الداكن الدافئ'
                                : 'Switch to Warm Dark mode'}
                          </span>
                        </Command.Item>
                        <Command.Item
                          value="updates changelog whats new التحديثات ما الجديد"
                          onSelect={() => closeAndRun(onOpenUpdates)}
                          className="flex cursor-pointer items-center gap-3 rounded-2xl px-3 py-2 text-xs font-medium transition-colors"
                        >
                          <Sparkles size={15} style={{ color: 'var(--pv-text-secondary)' }} />
                          <span>{isAr ? 'سجل التحديثات (ما الجديد)' : "What's New / Updates"}</span>
                        </Command.Item>
                        <Command.Item
                          value="whatsapp feedback support suggest contact واتساب اقتراح دعم تواصل"
                          onSelect={() => closeAndRun(onOpenWhatsapp)}
                          className="flex cursor-pointer items-center gap-3 rounded-2xl px-3 py-2 text-xs font-medium transition-colors"
                        >
                          <MessageCircle size={15} style={{ color: 'var(--pv-text-secondary)' }} />
                          <span>
                            {isAr
                              ? 'اقتراح أو دعم فني عبر واتساب'
                              : 'Feedback or support via WhatsApp'}
                          </span>
                        </Command.Item>
                        <Command.Item
                          value="language arabic english rtl اللغة عربي إنجليزي"
                          onSelect={() => closeAndRun(onToggleLanguage)}
                          className="flex cursor-pointer items-center gap-3 rounded-2xl px-3 py-2 text-xs font-medium transition-colors"
                        >
                          <Globe size={15} style={{ color: 'var(--pv-text-secondary)' }} />
                          <span>
                            {isAr ? 'Switch interface to English (LTR)' : 'التبديل إلى اللغة العربية (RTL)'}
                          </span>
                        </Command.Item>
                      </Command.Group>
                    </Command.List>

                    {/* Subtle Raycast-style Keyboard Hint Footer */}
                    <div
                      className="flex items-center justify-between border-t px-4 py-2 text-[11px]"
                      style={{
                        borderColor: 'var(--pv-border)',
                        color: 'var(--pv-text-muted)',
                      }}
                    >
                      <span>{isAr ? 'استخدم ↑↓ للتنقل و Enter للفتح' : 'Use ↑↓ to navigate · ↵ to open'}</span>
                      <span dir="ltr" className="font-mono-code text-[10.5px]">
                        Ctrl+K
                      </span>
                    </div>
                  </Command>
                </motion.div>
              </Dialog.Content>
            </div>
          </Dialog.Portal>
        )}
      </AnimatePresence>
    </Dialog.Root>
  );
}
