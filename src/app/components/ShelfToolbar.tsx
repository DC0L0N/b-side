import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import { motion } from 'framer-motion';
import {
  ArrowUpDown,
  Check,
  CheckSquare,
  LayoutGrid,
  List,
  Pencil,
  Search,
  Star,
  Tag,
  Trash2,
  X,
} from 'lucide-react';
import type { AIModelDefinition, Category, Language, NavSection, ViewMode } from '../../core/storage/types';
import { SlidingCapsule } from '../../components/ui/SlidingCapsule';
import {
  PROMPT_SORT_OPTIONS,
  getSortOptionMeta,
  type PromptSortOption,
  type TagCountItem,
} from '../../modules/prompts/shelfFilterSort';

interface ShelfToolbarProps {
  activeNav: NavSection;
  activeCategory: Category | null;
  visibleCount: number;
  searchQuery: string;
  modelFilter: string;
  models: AIModelDefinition[];
  tagCounts: TagCountItem[];
  selectedTags: string[];
  sortOption: PromptSortOption;
  viewMode: ViewMode;
  language: Language;
  selectionMode: boolean;
  selectedCount: number;
  onClearCategory: () => void;
  onEditActiveCategory: (category: Category) => void;
  onDeleteActiveCategory: (category: Category) => void;
  onClearSearch: () => void;
  onChangeModelFilter: (filter: string) => void;
  onToggleTag: (tag: string) => void;
  onClearTags: () => void;
  onChangeSortOption: (sort: PromptSortOption) => void;
  onToggleSelectionMode: () => void;
  onChangeViewMode: (view: ViewMode) => void;
}

function formatPromptCount(count: number, isAr: boolean): string {
  if (isAr) {
    if (count === 0) return '0 برومبت';
    if (count === 1) return 'برومبت واحد';
    if (count === 2) return 'برومبتان';
    if (count <= 10) return `${count} برومبتات`;
    return `${count} برومبتاً`;
  }
  return count === 1 ? '1 prompt' : `${count} prompts`;
}

export function ShelfToolbar({
  activeNav,
  activeCategory,
  visibleCount,
  searchQuery,
  modelFilter,
  models,
  tagCounts,
  selectedTags,
  sortOption,
  viewMode,
  language,
  selectionMode,
  selectedCount,
  onClearCategory,
  onEditActiveCategory,
  onDeleteActiveCategory,
  onClearSearch,
  onChangeModelFilter,
  onToggleTag,
  onClearTags,
  onChangeSortOption,
  onToggleSelectionMode,
  onChangeViewMode,
}: ShelfToolbarProps) {
  const isAr = language === 'ar';
  const activeSortMeta = getSortOptionMeta(sortOption);
  const selectedTagSet = new Set(selectedTags.map((t) => t.toLowerCase()));

  const enabledFilterModels = models.filter((m) => m.enabled).slice(0, 4);
  const filterOptions = [
    { id: 'all', label: isAr ? 'الكل' : 'All' },
    ...enabledFilterModels.map((m) => ({ id: m.id, label: m.name })),
    {
      id: 'favorites',
      label: (
        <>
          <span>{isAr ? 'المفضلة' : 'Favorites'}</span>
          <Star size={11} fill="#D99B16" className="text-amber-500" />
        </>
      ),
    },
  ];

  const viewOptions: Array<{ id: ViewMode; label: React.ReactNode }> = [
    {
      id: 'cards',
      label: (
        <>
          <LayoutGrid size={13} />
          <span>{isAr ? 'بطاقات' : 'Cards'}</span>
        </>
      ),
    },
    {
      id: 'list',
      label: (
        <>
          <List size={13} />
          <span>{isAr ? 'قائمة' : 'List'}</span>
        </>
      ),
    },
  ];

  return (
    <div className="mb-6 flex flex-col gap-3.5 lg:mb-7">
      {/* Row 1: Editorial Heading + Count + Active Chips (start) | Select + View Mode (end) */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 flex-wrap items-center gap-2.5 sm:gap-3">
          <div className="flex min-w-0 items-baseline gap-2.5">
            <h1 className="font-editorial text-2xl font-semibold tracking-tight sm:text-[28px]">
              {activeNav === 'favorites' ? (
                isAr ? 'المفضلة' : 'Favorites'
              ) : activeNav === 'recent' ? (
                isAr ? 'المستخدمة مؤخراً' : 'Recently Used'
              ) : activeCategory ? (
                <bdi>{activeCategory.name}</bdi>
              ) : isAr ? (
                'كل البرومبتات'
              ) : (
                'All Prompts'
              )}
            </h1>
            <span
              data-testid="shelf-prompt-count"
              className="shrink-0 text-xs font-normal tabular-nums sm:text-[13px]"
              style={{ color: 'var(--pv-text-muted)' }}
            >
              {formatPromptCount(visibleCount, isAr)}
            </span>
          </div>

          {activeNav === 'vault' && activeCategory && (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={onClearCategory}
                className="rounded-full border px-3 py-1 text-xs font-medium transition-colors hover:border-current"
                style={{
                  backgroundColor: 'var(--pv-glass)',
                  borderColor: 'var(--pv-border-strong)',
                  color: 'var(--pv-text-secondary)',
                }}
              >
                {isAr ? 'عرض الكل' : 'Show all'}
              </button>
              <button
                type="button"
                onClick={() => onEditActiveCategory(activeCategory)}
                title={isAr ? 'تخصيص هذه الأسطوانة' : 'Customize this disc'}
                className="flex h-7 w-7 items-center justify-center rounded-full border transition-colors hover:border-current"
                style={{
                  backgroundColor: 'var(--pv-glass)',
                  borderColor: 'var(--pv-border)',
                  color: 'var(--pv-text-secondary)',
                }}
              >
                <Pencil size={12} />
              </button>
              <button
                type="button"
                onClick={() => onDeleteActiveCategory(activeCategory)}
                title={isAr ? 'حذف هذه الأسطوانة' : 'Delete this disc'}
                className="flex h-7 w-7 items-center justify-center rounded-full border transition-colors hover:border-rose-500/40 hover:text-rose-600 dark:hover:text-rose-400"
                style={{
                  backgroundColor: 'var(--pv-glass)',
                  borderColor: 'var(--pv-border)',
                  color: 'var(--pv-text-secondary)',
                }}
              >
                <Trash2 size={12} />
              </button>
            </div>
          )}

          {searchQuery.trim() && (
            <span
              className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium"
              style={{
                backgroundColor: 'var(--pv-status-bg)',
                borderColor: 'var(--pv-status-border)',
                color: 'var(--pv-status-text)',
              }}
            >
              <Search size={11.5} />
              <bdi className="max-w-[160px] truncate">{searchQuery}</bdi>
              <button
                type="button"
                onClick={onClearSearch}
                aria-label={isAr ? 'مسح البحث' : 'Clear filter'}
                className="rounded-full p-0.5 hover:opacity-75"
              >
                <X size={11.5} />
              </button>
            </span>
          )}

          {selectedTags.map((tag) => (
            <span
              key={tag}
              data-testid={`active-tag-chip-${tag}`}
              className="inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-medium"
              style={{
                backgroundColor: 'var(--pv-status-bg)',
                borderColor: 'var(--pv-status-border)',
                color: 'var(--pv-status-text)',
              }}
            >
              <Tag size={11} aria-hidden="true" />
              <bdi className="max-w-[120px] truncate">{tag}</bdi>
              <button
                type="button"
                onClick={() => onToggleTag(tag)}
                aria-label={isAr ? `إزالة وسم ${tag}` : `Remove tag ${tag}`}
                className="rounded-full p-0.5 hover:opacity-75"
              >
                <X size={11} />
              </button>
            </span>
          ))}
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={onToggleSelectionMode}
            aria-pressed={selectionMode}
            className="inline-flex h-[40px] shrink-0 items-center gap-1.5 rounded-full border px-3 text-xs font-medium backdrop-blur-md transition-all"
            style={{
              backgroundColor: selectionMode ? 'var(--pv-ink)' : 'var(--pv-glass)',
              borderColor: selectionMode ? 'var(--pv-ink)' : 'var(--pv-border-strong)',
              color: selectionMode
                ? 'var(--pv-ink-contrast)'
                : 'var(--pv-text-secondary)',
            }}
          >
            <CheckSquare size={13.5} />
            <span>
              {selectionMode
                ? isAr
                  ? `تم (${selectedCount})`
                  : `Done (${selectedCount})`
                : isAr
                  ? 'تحديد'
                  : 'Select'}
            </span>
          </button>

          <SlidingCapsule
            key={`view-${activeNav}`}
            layoutId={`pv-shelf-view-${activeNav}`}
            surface="subtrack"
            indicatorTone="light"
            size="sm"
            value={viewMode}
            onChange={onChangeViewMode}
            options={viewOptions}
            ariaLabel={isAr ? 'طريقة العرض' : 'Library view'}
          />
        </div>
      </div>

      {/* Row 2: Model Filter Capsule (start) | Tags + Sort Controls (end), flush with card grid */}
      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
        <motion.div
          layoutScroll
          className="no-scrollbar max-w-full overflow-x-auto p-[1px]"
        >
          <SlidingCapsule
            key={`filter-${activeNav}`}
            layoutId={`pv-shelf-filter-${activeNav}`}
            surface="subtrack"
            indicatorTone="light"
            size="sm"
            value={modelFilter}
            onChange={onChangeModelFilter}
            options={filterOptions}
            ariaLabel={isAr ? 'تصفية حسب النموذج' : 'Filter by AI model'}
          />
        </motion.div>

        <div className="flex shrink-0 items-center gap-2">
          {/* Multi-Tag Filter Dropdown (OR semantics, stays open while selecting multiple) */}
          <DropdownMenu.Root dir={isAr ? 'rtl' : 'ltr'}>
            <DropdownMenu.Trigger asChild>
              <button
                type="button"
                data-testid="tag-filter-btn"
                className="inline-flex h-[40px] shrink-0 items-center gap-1.5 rounded-full border px-3 text-xs font-medium backdrop-blur-md transition-all hover:border-current"
                style={{
                  backgroundColor:
                    selectedTags.length > 0 ? 'var(--pv-status-bg)' : 'var(--pv-glass)',
                  borderColor:
                    selectedTags.length > 0
                      ? 'var(--pv-status-border)'
                      : 'var(--pv-border-strong)',
                  color:
                    selectedTags.length > 0
                      ? 'var(--pv-status-text)'
                      : 'var(--pv-text-secondary)',
                }}
              >
                <Tag size={13} aria-hidden="true" />
                <span>{isAr ? 'الوسوم' : 'Tags'}</span>
                {selectedTags.length > 0 && (
                  <span
                    dir="ltr"
                    className="font-mono-code tabular-nums rounded-full px-1.5 py-0.5 text-[10px] font-semibold leading-none"
                    style={{
                      backgroundColor: 'var(--pv-status-text)',
                      color: 'var(--pv-bg)',
                    }}
                  >
                    {selectedTags.length}
                  </span>
                )}
              </button>
            </DropdownMenu.Trigger>

            <DropdownMenu.Portal>
              <DropdownMenu.Content
                align="end"
                sideOffset={8}
                collisionPadding={12}
                data-testid="tag-filter-menu"
                className="z-50 min-w-[220px] max-w-[280px] rounded-2xl border p-1.5 backdrop-blur-2xl outline-none"
                style={{
                  backgroundColor: 'var(--pv-glass-strong)',
                  borderColor: 'var(--pv-border-strong)',
                  boxShadow: 'var(--pv-shadow-glass)',
                  color: 'var(--pv-text)',
                }}
              >
                <div className="flex items-center justify-between gap-2 px-2.5 py-1.5">
                  <DropdownMenu.Label
                    className="text-[11px] font-medium"
                    style={{ color: 'var(--pv-text-muted)' }}
                  >
                    {isAr ? 'تصفية بالوسوم' : 'Filter by tags'}
                  </DropdownMenu.Label>
                  {selectedTags.length > 0 && (
                    <button
                      type="button"
                      data-testid="tag-clear-all"
                      onClick={onClearTags}
                      className="text-[11px] font-medium hover:underline"
                      style={{ color: 'var(--pv-status-text)' }}
                    >
                      {isAr ? 'مسح الكل' : 'Clear all'}
                    </button>
                  )}
                </div>

                {tagCounts.length === 0 ? (
                  <div
                    className="px-2.5 py-4 text-center text-xs"
                    style={{ color: 'var(--pv-text-muted)' }}
                  >
                    {isAr ? 'لا توجد وسوم في هذا القسم بعد' : 'No tags in this view yet'}
                  </div>
                ) : (
                  <div className="no-scrollbar max-h-[260px] overflow-y-auto">
                    {tagCounts.map(({ tag, count }) => {
                      const checked = selectedTagSet.has(tag.toLowerCase());
                      return (
                        <DropdownMenu.CheckboxItem
                          key={tag}
                          checked={checked}
                          onSelect={(e) => {
                            e.preventDefault();
                            onToggleTag(tag);
                          }}
                          className="pv-menu-item flex cursor-pointer items-center justify-between gap-3 rounded-xl px-2.5 py-2 text-xs font-medium"
                        >
                          <span className="flex min-w-0 items-center gap-2">
                            <span
                              aria-hidden="true"
                              className="flex h-4 w-4 shrink-0 items-center justify-center rounded border transition-colors"
                              style={{
                                backgroundColor: checked
                                  ? 'var(--pv-ink)'
                                  : 'var(--pv-surface-solid)',
                                borderColor: checked
                                  ? 'var(--pv-ink)'
                                  : 'var(--pv-border-strong)',
                                color: 'var(--pv-ink-contrast)',
                              }}
                            >
                              {checked && <Check size={11} strokeWidth={2.8} />}
                            </span>
                            <bdi className="truncate">{tag}</bdi>
                          </span>
                          <span
                            dir="ltr"
                            className="font-mono-code tabular-nums shrink-0 text-[11px]"
                            style={{ color: 'var(--pv-text-muted)' }}
                          >
                            {count}
                          </span>
                        </DropdownMenu.CheckboxItem>
                      );
                    })}
                  </div>
                )}
              </DropdownMenu.Content>
            </DropdownMenu.Portal>
          </DropdownMenu.Root>

          {/* Sort Order Dropdown */}
          <DropdownMenu.Root dir={isAr ? 'rtl' : 'ltr'}>
            <DropdownMenu.Trigger asChild>
              <button
                type="button"
                data-testid="sort-menu-btn"
                className="inline-flex h-[40px] shrink-0 items-center gap-1.5 rounded-full border px-3 text-xs font-medium backdrop-blur-md transition-all hover:border-current"
                style={{
                  backgroundColor: 'var(--pv-glass)',
                  borderColor: 'var(--pv-border-strong)',
                  color: 'var(--pv-text-secondary)',
                }}
              >
                <ArrowUpDown size={13} aria-hidden="true" />
                <span>{isAr ? activeSortMeta.shortLabelAr : activeSortMeta.shortLabelEn}</span>
              </button>
            </DropdownMenu.Trigger>

            <DropdownMenu.Portal>
              <DropdownMenu.Content
                align="end"
                sideOffset={8}
                collisionPadding={12}
                data-testid="sort-menu"
                className="z-50 min-w-[188px] rounded-2xl border p-1.5 backdrop-blur-2xl outline-none"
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
                  {isAr ? 'ترتيب البطاقات حسب' : 'Sort prompts by'}
                </DropdownMenu.Label>
                <DropdownMenu.RadioGroup
                  value={sortOption}
                  onValueChange={(val) => onChangeSortOption(val as PromptSortOption)}
                >
                  {PROMPT_SORT_OPTIONS.map((opt) => {
                    const active = opt.id === sortOption;
                    return (
                      <DropdownMenu.RadioItem
                        key={opt.id}
                        value={opt.id}
                        className="pv-menu-item flex cursor-pointer items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-xs font-medium"
                      >
                        <span>{isAr ? opt.labelAr : opt.labelEn}</span>
                        {active && (
                          <Check
                            size={13}
                            strokeWidth={2.4}
                            aria-hidden="true"
                            style={{ color: 'var(--pv-status-text)' }}
                          />
                        )}
                      </DropdownMenu.RadioItem>
                    );
                  })}
                </DropdownMenu.RadioGroup>
              </DropdownMenu.Content>
            </DropdownMenu.Portal>
          </DropdownMenu.Root>
        </div>
      </div>
    </div>
  );
}
