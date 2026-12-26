import { motion } from 'framer-motion';
import { CheckSquare, LayoutGrid, List, Pencil, Search, Star, Trash2, X } from 'lucide-react';
import type { AIModelDefinition, Category, Language, NavSection, ViewMode } from '../../core/storage/types';
import { SlidingCapsule } from '../../components/ui/SlidingCapsule';

interface ShelfToolbarProps {
  activeNav: NavSection;
  activeCategory: Category | null;
  searchQuery: string;
  modelFilter: string;
  models: AIModelDefinition[];
  viewMode: ViewMode;
  language: Language;
  selectionMode: boolean;
  selectedCount: number;
  onClearCategory: () => void;
  onEditActiveCategory: (category: Category) => void;
  onDeleteActiveCategory: (category: Category) => void;
  onClearSearch: () => void;
  onChangeModelFilter: (filter: string) => void;
  onToggleSelectionMode: () => void;
  onChangeViewMode: (view: ViewMode) => void;
}

export function ShelfToolbar({
  activeNav,
  activeCategory,
  searchQuery,
  modelFilter,
  models,
  viewMode,
  language,
  selectionMode,
  selectedCount,
  onClearCategory,
  onEditActiveCategory,
  onDeleteActiveCategory,
  onClearSearch,
  onChangeModelFilter,
  onToggleSelectionMode,
  onChangeViewMode,
}: ShelfToolbarProps) {
  const isAr = language === 'ar';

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
    <div className="mb-6 flex flex-col gap-4 lg:mb-7 lg:flex-row lg:items-center lg:justify-between">
      <div className="flex min-w-0 flex-wrap items-center gap-2.5 sm:gap-3">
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
      </div>

      {/* Responsive Filter + Select + View Controls */}
      <div className="flex flex-wrap items-center gap-2.5">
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

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onToggleSelectionMode}
            aria-pressed={selectionMode}
            className="inline-flex h-[40px] shrink-0 items-center gap-1.5 rounded-full border px-3.5 text-xs font-medium backdrop-blur-md transition-all"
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
    </div>
  );
}
