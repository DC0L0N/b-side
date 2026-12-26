import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Pencil, Trash2 } from 'lucide-react';
import { Swiper, SwiperSlide } from 'swiper/react';
import { FreeMode, Keyboard, Mousewheel, Navigation } from 'swiper/modules';
import type { Swiper as SwiperInstance } from 'swiper';
import 'swiper/css';
import 'swiper/css/free-mode';
import type { Language, ThemeMode } from '../../core/storage/types';
import { CompactDisc } from './CompactDisc';
import type { ShelfCategoryItem } from './NewCategoryDiscModal';

interface DiscShelfProps {
  categories: ShelfCategoryItem[];
  promptCounts: Record<string, number>;
  selectedCategoryId: string | 'all';
  language: Language;
  theme: ThemeMode;
  onSelectCategory: (id: string | 'all') => void;
  onAddCategory: () => void;
  onEditCategory: (item: ShelfCategoryItem) => void;
  onDeleteCategory: (item: ShelfCategoryItem) => void;
}

/**
 * Serene Editorial CD Disc Shelf — powered by Swiper
 * - Native touch/swipe, FreeMode inertia, Mousewheel axis scrolling, Keyboard arrows, and Navigation
 * - Native RTL/LTR orientation via `dir={isAr ? 'rtl' : 'ltr'}` + `key={language}`
 * - Clean single-row responsive discs across 375px mobile, 700px tablet, and 1280px desktop
 */
export function DiscShelf({
  categories,
  promptCounts,
  selectedCategoryId,
  language,
  theme,
  onSelectCategory,
  onAddCategory,
  onEditCategory,
  onDeleteCategory,
}: DiscShelfProps) {
  const swiperRef = useRef<SwiperInstance | null>(null);
  const [prevEl, setPrevEl] = useState<HTMLButtonElement | null>(null);
  const [nextEl, setNextEl] = useState<HTMLButtonElement | null>(null);
  const isAr = language === 'ar';

  // Gently bring newly selected or newly created disc into view
  useEffect(() => {
    const inst = swiperRef.current;
    if (!inst || selectedCategoryId === 'all') return;
    const catIdx = categories.findIndex((c) => c.id === selectedCategoryId);
    if (catIdx >= 0) {
      inst.slideTo(catIdx + 1, 360);
    }
  }, [selectedCategoryId, categories]);

  return (
    <section
      aria-label={isAr ? 'رف أسطوانات التصنيفات' : 'Category disc shelf'}
      className="relative w-full border-b"
      style={{
        borderColor: 'var(--pv-border)',
        background:
          theme === 'dark'
            ? 'linear-gradient(180deg, rgba(255,248,238,0.015) 0%, rgba(255,248,238,0) 76%, rgba(255,248,238,0.02) 100%)'
            : 'linear-gradient(180deg, rgba(255,255,255,0.28) 0%, rgba(255,255,255,0.04) 76%, rgba(28,25,21,0.02) 100%)',
      }}
    >
      <div className="mx-auto flex max-w-[1280px] items-stretch px-3 sm:px-4 md:px-8">
        <div className="min-w-0 flex-1 overflow-hidden">
          <Swiper
            key={language}
            dir={isAr ? 'rtl' : 'ltr'}
            modules={[FreeMode, Mousewheel, Navigation, Keyboard]}
            slidesPerView="auto"
            freeMode={{ enabled: true, momentumRatio: 0.65, momentumBounce: true }}
            mousewheel={{ forceToAxis: true, sensitivity: 1 }}
            keyboard={{ enabled: true, onlyInViewport: true }}
            navigation={{ prevEl, nextEl }}
            observer
            observeParents
            watchOverflow
            onSwiper={(instance) => {
              swiperRef.current = instance;
            }}
            className="!overflow-hidden"
          >
            {/* SLOT 0: Matte Blank Frosted '+' Disc (Add Category) */}
            <SwiperSlide className="!h-auto !w-[132px] sm:!w-[172px] lg:!w-[192px]">
              <div className="flex h-full flex-col">
                <div className="flex flex-1 items-center justify-center pb-4 pt-6 sm:pb-6 sm:pt-8">
                  <button
                    type="button"
                    onClick={onAddCategory}
                    aria-label={isAr ? 'إضافة تصنيف جديد' : 'Add category'}
                    className="group relative rounded-full p-1 transition-transform duration-300 ease-out hover:-translate-y-1.5 hover:scale-[1.03] active:scale-[0.98]"
                  >
                    <span className="hidden sm:inline-flex">
                      <CompactDisc
                        presetId="blank"
                        size={138}
                        isAddTrigger
                        alt={isAr ? 'سيدي فارغ لإضافة تصنيف' : 'Blank add category disc'}
                      />
                    </span>
                    <span className="inline-flex sm:hidden">
                      <CompactDisc
                        presetId="blank"
                        size={104}
                        isAddTrigger
                        alt={isAr ? 'سيدي فارغ لإضافة تصنيف' : 'Blank add category disc'}
                      />
                    </span>
                  </button>
                </div>

                <button
                  type="button"
                  onClick={onAddCategory}
                  className="relative flex h-10 items-center justify-center border-t px-2 text-xs font-medium transition-colors hover:opacity-100 sm:h-11"
                  style={{
                    borderColor: 'var(--pv-border)',
                    color: 'var(--pv-text-muted)',
                  }}
                >
                  <span className="truncate">{isAr ? '+ إضافة تصنيف' : '+ New Category'}</span>
                </button>
              </div>
            </SwiperSlide>

            {/* SLOTS 1..N: Serene Physical Category Discs */}
            {categories.map((cat) => {
              const isSelected = selectedCategoryId === cat.id;
              const count = promptCounts[cat.id] ?? 0;

              return (
                <SwiperSlide
                  key={cat.id}
                  className="!h-auto !w-[132px] sm:!w-[172px] lg:!w-[192px]"
                >
                  <div className="group relative flex h-full flex-col">
                    {/* Hover quick-customize / delete actions */}
                    <div
                      className="absolute end-2 top-2.5 z-20 hidden items-center gap-0.5 rounded-full border p-0.5 opacity-0 shadow-sm backdrop-blur-md transition-opacity duration-150 group-hover:opacity-100 focus-within:opacity-100 sm:flex"
                      style={{
                        backgroundColor: 'var(--pv-glass-strong)',
                        borderColor: 'var(--pv-border-strong)',
                      }}
                    >
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onEditCategory(cat);
                        }}
                        title={isAr ? 'تخصيص الأسطوانة' : 'Customize disc'}
                        aria-label={isAr ? `تخصيص ${cat.name}` : `Customize ${cat.name}`}
                        className="rounded-full p-1.5 transition-colors hover:bg-black/5 dark:hover:bg-white/10"
                        style={{ color: 'var(--pv-text-secondary)' }}
                      >
                        <Pencil size={11} />
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onDeleteCategory(cat);
                        }}
                        title={isAr ? 'حذف التصنيف' : 'Delete category'}
                        aria-label={isAr ? `حذف ${cat.name}` : `Delete ${cat.name}`}
                        className="rounded-full p-1.5 transition-colors hover:bg-rose-500/12 hover:text-rose-600 dark:hover:text-rose-400"
                        style={{ color: 'var(--pv-text-secondary)' }}
                      >
                        <Trash2 size={11} />
                      </button>
                    </div>

                    {/* Disc Stage Area */}
                    <div className="flex flex-1 items-center justify-center pb-4 pt-6 sm:pb-6 sm:pt-8">
                      <button
                        type="button"
                        onClick={() => onSelectCategory(isSelected ? 'all' : cat.id)}
                        aria-pressed={isSelected}
                        className={`relative rounded-full p-1 transition-all duration-300 ease-out active:scale-[0.98] ${
                          isSelected
                            ? '-translate-y-2 scale-[1.04]'
                            : 'opacity-90 hover:-translate-y-1.5 hover:scale-[1.03] hover:opacity-100'
                        }`}
                      >
                        <span className="hidden sm:inline-flex">
                          <CompactDisc
                            presetId={cat.discConfig.presetId}
                            customSrc={cat.bakedDataUrl}
                            size={138}
                            alt={cat.name}
                          />
                        </span>
                        <span className="inline-flex sm:hidden">
                          <CompactDisc
                            presetId={cat.discConfig.presetId}
                            customSrc={cat.bakedDataUrl}
                            size={104}
                            alt={cat.name}
                          />
                        </span>
                      </button>
                    </div>

                    {/* Natural Editorial Index Rail Cell */}
                    <button
                      type="button"
                      onClick={() => onSelectCategory(isSelected ? 'all' : cat.id)}
                      className="relative flex h-10 items-center justify-center border-s border-t px-2 transition-colors sm:h-11 sm:px-2.5"
                      style={{
                        borderColor: 'var(--pv-border)',
                        color: isSelected ? 'var(--pv-text)' : 'var(--pv-text-secondary)',
                      }}
                    >
                      <span
                        className={`flex max-w-full items-center gap-1.5 truncate text-xs sm:text-[13px] ${
                          isSelected ? 'font-semibold' : 'font-normal'
                        }`}
                      >
                        <bdi className="truncate">{cat.name}</bdi>
                        <span className="opacity-35">·</span>
                        <span
                          dir="ltr"
                          className="font-mono-code tabular-nums text-[11px] opacity-65"
                        >
                          {count}
                        </span>
                      </span>

                      {isSelected && (
                        <span
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-x-6 bottom-0 flex items-center justify-center sm:inset-x-8"
                        >
                          <span
                            className="h-[2px] w-full rounded-full"
                            style={{ backgroundColor: 'var(--pv-ink)' }}
                          />
                          <span
                            className="absolute h-1.5 w-1.5 rounded-full"
                            style={{ backgroundColor: 'var(--pv-ink)' }}
                          />
                        </span>
                      )}
                    </button>
                  </div>
                </SwiperSlide>
              );
            })}
          </Swiper>
        </div>

        {/* Dedicated Non-Overlapping Trailing Swiper Navigation Controls */}
        <div className="flex w-10 shrink-0 flex-col justify-end sm:w-11">
          <div
            className="flex h-10 items-center justify-center gap-0.5 border-s border-t sm:h-11"
            style={{ borderColor: 'var(--pv-border)' }}
          >
            <button
              ref={setPrevEl}
              type="button"
              aria-label={isAr ? 'التمرير للخلف' : 'Scroll previous'}
              className="rounded-full p-1 transition-colors hover:bg-black/5 disabled:opacity-30 dark:hover:bg-white/10"
              style={{ color: 'var(--pv-text-muted)' }}
            >
              {isAr ? <ArrowRight size={13} /> : <ArrowLeft size={13} />}
            </button>
            <button
              ref={setNextEl}
              type="button"
              aria-label={isAr ? 'التمرير للأمام' : 'Scroll next'}
              className="rounded-full p-1 transition-colors hover:bg-black/5 disabled:opacity-30 dark:hover:bg-white/10"
              style={{ color: 'var(--pv-text-muted)' }}
            >
              {isAr ? <ArrowLeft size={13} /> : <ArrowRight size={13} />}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
