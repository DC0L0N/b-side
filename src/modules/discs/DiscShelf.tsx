import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ArrowLeft, ArrowRight, GripHorizontal, Pencil, Trash2 } from 'lucide-react';
import { Swiper, SwiperSlide } from 'swiper/react';
import { FreeMode, Keyboard, Mousewheel, Navigation } from 'swiper/modules';
import type { Swiper as SwiperInstance } from 'swiper';
import 'swiper/css';
import 'swiper/css/free-mode';
import type { Language, ThemeMode } from '../../core/storage/types';
import { CompactDisc } from './CompactDisc';
import type { ShelfCategoryItem } from './NewCategoryDiscModal';
import { computeSiblingShiftX, findClosestSlotIndex } from './discOrder';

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
  onReorderCategories?: (fromIndex: number, toIndex: number) => void;
}

interface ActiveDragState {
  cat: ShelfCategoryItem;
  fromIndex: number;
  targetIndex: number;
  slotRelCenters: number[];
  clientX: number;
  clientY: number;
  grabOffsetX: number;
  grabOffsetY: number;
  discSize: number;
  tiltDeg: number;
}

interface PendingDrag {
  cat: ShelfCategoryItem;
  fromIndex: number;
  pointerId: number;
  pointerType: string;
  startX: number;
  startY: number;
  discRect: DOMRect;
  discSize: number;
  activated: boolean;
  lastX: number;
  lastTime: number;
  longPressTimer: number | null;
}

const MOUSE_DRAG_THRESHOLD_PX = 6;
const TOUCH_LONG_PRESS_MS = 360;
const TOUCH_CANCEL_MOVE_PX = 8;
const EDGE_SCROLL_ZONE_PX = 56;
const EDGE_SCROLL_MAX_STEP_PX = 12;

/**
 * Serene Editorial CD Disc Shelf — powered by Swiper
 * - Native touch/swipe, FreeMode inertia, Mousewheel axis scrolling, Keyboard arrows, and Navigation
 * - Native RTL/LTR orientation via `dir={isAr ? 'rtl' : 'ltr'}` + `key={language}`
 * - Conflict-free drag-and-drop disc reordering:
 *   • Desktop mouse: drag any disc directly (or its hover grip handle) past 6px to lift & reorder
 *   • Mobile touch: normal swipe scrolls Swiper; long-press (360ms) lifts & reorders
 *   • Keyboard: Alt + ArrowLeft / ArrowRight on a focused disc shifts position visually
 *   • Floating unclipped portal ghost, dashed empty tray slot, live sibling slide preview, edge auto-scroll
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
  onReorderCategories,
}: DiscShelfProps) {
  const swiperRef = useRef<SwiperInstance | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const slideRefs = useRef<Map<string, HTMLDivElement>>(new Map());
  const pendingDragRef = useRef<PendingDrag | null>(null);
  const activeDragRef = useRef<ActiveDragState | null>(null);
  const didDragRef = useRef(false);
  const autoScrollRafRef = useRef<number | null>(null);
  const pointerPosRef = useRef({ x: 0, y: 0 });
  const prevSelectedRef = useRef(selectedCategoryId);
  const prevCountRef = useRef(categories.length);
  const categoriesRef = useRef(categories);
  categoriesRef.current = categories;
  const onReorderRef = useRef(onReorderCategories);
  onReorderRef.current = onReorderCategories;

  const [prevEl, setPrevEl] = useState<HTMLButtonElement | null>(null);
  const [nextEl, setNextEl] = useState<HTMLButtonElement | null>(null);
  const [dragState, setDragState] = useState<ActiveDragState | null>(null);
  const [liveAnnouncement, setLiveAnnouncement] = useState('');
  const isAr = language === 'ar';
  const canReorder = Boolean(onReorderCategories) && categories.length > 1;

  const setSwiperTouchAllowed = useCallback((allowed: boolean) => {
    const inst = swiperRef.current;
    if (!inst || inst.destroyed) return;
    inst.allowTouchMove = allowed;
  }, []);

  const stopAutoScroll = useCallback(() => {
    if (autoScrollRafRef.current !== null) {
      window.cancelAnimationFrame(autoScrollRafRef.current);
      autoScrollRafRef.current = null;
    }
  }, []);

  const updateTargetFromPointer = useCallback((clientX: number, clientY: number, tiltDeg: number) => {
    const current = activeDragRef.current;
    const wrapperEl = swiperRef.current?.wrapperEl;
    if (!current || !wrapperEl) return;

    const wrapperRect = wrapperEl.getBoundingClientRect();
    const pointerRelX = clientX - wrapperRect.left;
    const nextTarget = findClosestSlotIndex(pointerRelX, current.slotRelCenters);
    const updated: ActiveDragState = {
      ...current,
      targetIndex: nextTarget >= 0 ? nextTarget : current.targetIndex,
      clientX,
      clientY,
      tiltDeg,
    };
    activeDragRef.current = updated;
    setDragState(updated);
  }, []);

  const ensureAutoScroll = useCallback(() => {
    if (autoScrollRafRef.current !== null) return;
    const step = () => {
      const inst = swiperRef.current;
      const container = containerRef.current;
      const drag = activeDragRef.current;
      if (!inst || inst.destroyed || !container || !drag) {
        autoScrollRafRef.current = null;
        return;
      }

      const rect = container.getBoundingClientRect();
      const px = pointerPosRef.current.x;
      let delta = 0;
      if (px < rect.left + EDGE_SCROLL_ZONE_PX) {
        const ratio = Math.min(1, (rect.left + EDGE_SCROLL_ZONE_PX - px) / EDGE_SCROLL_ZONE_PX);
        delta = EDGE_SCROLL_MAX_STEP_PX * ratio;
      } else if (px > rect.right - EDGE_SCROLL_ZONE_PX) {
        const ratio = Math.min(1, (px - (rect.right - EDGE_SCROLL_ZONE_PX)) / EDGE_SCROLL_ZONE_PX);
        delta = -EDGE_SCROLL_MAX_STEP_PX * ratio;
      }

      if (delta !== 0) {
        const lo = Math.min(inst.minTranslate(), inst.maxTranslate());
        const hi = Math.max(inst.minTranslate(), inst.maxTranslate());
        if (hi - lo > 1) {
          const currentT = inst.getTranslate();
          const nextT = Math.max(lo, Math.min(hi, currentT + delta));
          if (Math.abs(nextT - currentT) > 0.25) {
            inst.setTranslate(nextT);
            inst.updateProgress();
            updateTargetFromPointer(pointerPosRef.current.x, pointerPosRef.current.y, drag.tiltDeg);
          }
        }
      }

      autoScrollRafRef.current = window.requestAnimationFrame(step);
    };
    autoScrollRafRef.current = window.requestAnimationFrame(step);
  }, [updateTargetFromPointer]);

  const cleanupDrag = useCallback(
    (commit: boolean) => {
      const pending = pendingDragRef.current;
      if (pending?.longPressTimer !== null && pending?.longPressTimer !== undefined) {
        window.clearTimeout(pending.longPressTimer);
      }

      const finished = activeDragRef.current;
      pendingDragRef.current = null;
      activeDragRef.current = null;
      stopAutoScroll();
      setDragState(null);
      setSwiperTouchAllowed(true);
      document.body.style.cursor = '';
      document.body.style.userSelect = '';

      if (finished) {
        didDragRef.current = true;
        window.setTimeout(() => {
          didDragRef.current = false;
        }, 120);

        if (commit && finished.fromIndex !== finished.targetIndex) {
          onReorderRef.current?.(finished.fromIndex, finished.targetIndex);
          const pos = finished.targetIndex + 1;
          const total = categoriesRef.current.length;
          setLiveAnnouncement(
            isAr
              ? `تم نقل ${finished.cat.name} إلى الموضع ${pos} من ${total}`
              : `Moved ${finished.cat.name} to position ${pos} of ${total}`,
          );
        }
      }
    },
    [isAr, setSwiperTouchAllowed, stopAutoScroll],
  );

  const activateDrag = useCallback(
    (pending: PendingDrag, clientX: number, clientY: number) => {
      const wrapperEl = swiperRef.current?.wrapperEl;
      if (!wrapperEl) return;

      const wrapperRect = wrapperEl.getBoundingClientRect();
      const slotRelCenters = categoriesRef.current.map((cat) => {
        const el = slideRefs.current.get(cat.id);
        if (!el) return 0;
        const r = el.getBoundingClientRect();
        return r.left + r.width / 2 - wrapperRect.left;
      });

      pending.activated = true;
      setSwiperTouchAllowed(false);
      document.body.style.cursor = 'grabbing';
      document.body.style.userSelect = 'none';

      const initial: ActiveDragState = {
        cat: pending.cat,
        fromIndex: pending.fromIndex,
        targetIndex: pending.fromIndex,
        slotRelCenters,
        clientX,
        clientY,
        grabOffsetX: pending.startX - (pending.discRect.left + pending.discRect.width / 2),
        grabOffsetY: pending.startY - (pending.discRect.top + pending.discRect.height / 2),
        discSize: pending.discSize,
        tiltDeg: 0,
      };
      activeDragRef.current = initial;
      pointerPosRef.current = { x: clientX, y: clientY };
      setDragState(initial);
      ensureAutoScroll();
    },
    [ensureAutoScroll, setSwiperTouchAllowed],
  );

  // Global window pointer + Escape listeners while a pending or active drag exists
  useEffect(() => {
    const onPointerMove = (e: PointerEvent) => {
      const pending = pendingDragRef.current;
      if (!pending || e.pointerId !== pending.pointerId) return;

      const dist = Math.hypot(e.clientX - pending.startX, e.clientY - pending.startY);
      if (!pending.activated) {
        if (pending.pointerType === 'mouse' && dist > MOUSE_DRAG_THRESHOLD_PX) {
          activateDrag(pending, e.clientX, e.clientY);
        } else if (pending.pointerType !== 'mouse' && dist > TOUCH_CANCEL_MOVE_PX) {
          // User is finger-swiping Swiper — cancel long-press reorder immediately
          cleanupDrag(false);
        }
        return;
      }

      e.preventDefault();
      const now = performance.now();
      const dt = Math.max(8, now - pending.lastTime);
      const vx = ((e.clientX - pending.lastX) / dt) * 16; // px per ~frame
      const tiltDeg = Math.max(-9, Math.min(9, vx * 0.42));
      pending.lastX = e.clientX;
      pending.lastTime = now;
      pointerPosRef.current = { x: e.clientX, y: e.clientY };
      updateTargetFromPointer(e.clientX, e.clientY, tiltDeg);
    };

    const onPointerUp = (e: PointerEvent) => {
      const pending = pendingDragRef.current;
      if (!pending || e.pointerId !== pending.pointerId) return;
      cleanupDrag(true);
    };

    const onPointerCancel = (e: PointerEvent) => {
      const pending = pendingDragRef.current;
      if (!pending || e.pointerId !== pending.pointerId) return;
      cleanupDrag(false);
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && activeDragRef.current) {
        e.preventDefault();
        e.stopPropagation();
        cleanupDrag(false);
      }
    };

    window.addEventListener('pointermove', onPointerMove, { passive: false });
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerCancel);
    window.addEventListener('keydown', onKeyDown, true);
    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerCancel);
      window.removeEventListener('keydown', onKeyDown, true);
      cleanupDrag(false);
    };
  }, [activateDrag, cleanupDrag, updateTargetFromPointer]);

  const beginPointerCandidate = (
    e: React.PointerEvent<HTMLElement>,
    cat: ShelfCategoryItem,
    fromIndex: number,
  ) => {
    if (!canReorder || e.button !== 0) return;

    // Clean any stale timer before starting a new candidate
    if (pendingDragRef.current?.longPressTimer != null) {
      window.clearTimeout(pendingDragRef.current.longPressTimer);
    }

    const slideEl = slideRefs.current.get(cat.id);
    const stageBtn = slideEl?.querySelector<HTMLElement>('[data-disc-stage]');
    const discRect = (stageBtn ?? e.currentTarget).getBoundingClientRect();
    const isCompact = typeof window !== 'undefined' && window.innerWidth < 640;
    const discSize = isCompact ? 104 : 138;

    const pending: PendingDrag = {
      cat,
      fromIndex,
      pointerId: e.pointerId,
      pointerType: e.pointerType,
      startX: e.clientX,
      startY: e.clientY,
      discRect,
      discSize,
      activated: false,
      lastX: e.clientX,
      lastTime: performance.now(),
      longPressTimer: null,
    };

    if (e.pointerType === 'mouse') {
      // Prevent Swiper from capturing mouse drag on the disc itself while still
      // letting users scroll via mousewheel, arrows, or dragging the empty rail.
      setSwiperTouchAllowed(false);
    } else {
      // Touch: keep Swiper swipe enabled; long-press lifts the disc into reorder mode
      pending.longPressTimer = window.setTimeout(() => {
        if (pendingDragRef.current !== pending || pending.activated) return;
        try {
          navigator.vibrate?.(12);
        } catch {
          // Ignore unsupported vibrate
        }
        activateDrag(pending, pending.startX, pending.startY);
      }, TOUCH_LONG_PRESS_MS);
    }

    pendingDragRef.current = pending;
  };

  const handleKeyboardReorder = (
    e: React.KeyboardEvent<HTMLElement>,
    cat: ShelfCategoryItem,
    index: number,
  ) => {
    if (!canReorder || !e.altKey) return;
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;

    e.preventDefault();
    e.stopPropagation();
    const visualDir = e.key === 'ArrowRight' ? 1 : -1;
    const step = isAr ? -visualDir : visualDir;
    const nextIndex = index + step;
    if (nextIndex < 0 || nextIndex >= categories.length) return;

    onReorderCategories?.(index, nextIndex);
    setLiveAnnouncement(
      isAr
        ? `تم نقل ${cat.name} إلى الموضع ${nextIndex + 1} من ${categories.length}`
        : `Moved ${cat.name} to position ${nextIndex + 1} of ${categories.length}`,
    );
    window.requestAnimationFrame(() => {
      const targetBtn = slideRefs.current
        .get(cat.id)
        ?.querySelector<HTMLElement>('[data-disc-stage]');
      targetBtn?.focus();
    });
  };

  // Gently bring newly selected or newly created disc into view — never jump on reorder
  useEffect(() => {
    const inst = swiperRef.current;
    const selectionChanged = prevSelectedRef.current !== selectedCategoryId;
    const addedDisc = categories.length > prevCountRef.current;
    prevSelectedRef.current = selectedCategoryId;
    prevCountRef.current = categories.length;

    if (!inst || inst.destroyed) return;
    window.requestAnimationFrame(() => {
      if (!inst.destroyed) inst.update();
    });

    if ((selectionChanged || addedDisc) && selectedCategoryId !== 'all') {
      const catIdx = categories.findIndex((c) => c.id === selectedCategoryId);
      if (catIdx >= 0) {
        inst.slideTo(catIdx + 1, 360);
      }
    }
  }, [selectedCategoryId, categories]);

  const ghostNode =
    dragState && typeof document !== 'undefined'
      ? createPortal(
          <div
            data-testid="disc-drag-ghost"
            aria-hidden="true"
            className="pointer-events-none fixed left-0 top-0 z-[120]"
            style={{
              width: dragState.discSize,
              height: dragState.discSize,
              transform: `translate3d(${
                dragState.clientX - dragState.grabOffsetX - dragState.discSize / 2
              }px, ${
                dragState.clientY - dragState.grabOffsetY - dragState.discSize / 2 - 10
              }px, 0) scale(1.07) rotate(${dragState.tiltDeg}deg)`,
              willChange: 'transform',
              filter:
                theme === 'dark'
                  ? 'drop-shadow(0 22px 28px rgba(0,0,0,0.58))'
                  : 'drop-shadow(0 20px 26px rgba(28,24,18,0.28))',
            }}
          >
            <CompactDisc
              presetId={dragState.cat.discConfig.presetId}
              customSrc={dragState.cat.bakedDataUrl}
              size={dragState.discSize}
              alt=""
            />
          </div>,
          document.body,
        )
      : null;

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
      <div className="sr-only" aria-live="polite" aria-atomic="true">
        {liveAnnouncement}
      </div>

      <div
        ref={containerRef}
        className="mx-auto flex max-w-[1280px] items-stretch px-3 sm:px-4 md:px-8"
      >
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
            {/* SLOT 0: Matte Blank Frosted '+' Disc (Pinned Add Category) */}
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

            {/* SLOTS 1..N: Serene Physical Draggable Category Discs */}
            {categories.map((cat, idx) => {
              const isSelected = selectedCategoryId === cat.id;
              const isDraggingThis = dragState?.cat.id === cat.id;
              const count = promptCounts[cat.id] ?? 0;
              const shiftX = dragState
                ? isDraggingThis
                  ? (dragState.slotRelCenters[dragState.targetIndex] ?? 0) -
                    (dragState.slotRelCenters[dragState.fromIndex] ?? 0)
                  : computeSiblingShiftX(
                      idx,
                      dragState.fromIndex,
                      dragState.targetIndex,
                      dragState.slotRelCenters,
                    )
                : 0;

              return (
                <SwiperSlide
                  key={cat.id}
                  data-cat-disc-id={cat.id}
                  className="!h-auto !w-[132px] sm:!w-[172px] lg:!w-[192px]"
                >
                  <div
                    ref={(el) => {
                      if (el) slideRefs.current.set(cat.id, el);
                      else slideRefs.current.delete(cat.id);
                    }}
                    data-testid={`disc-slide-${cat.id}`}
                    style={{
                      transform: shiftX !== 0 ? `translate3d(${shiftX}px, 0, 0)` : undefined,
                      transition: dragState
                        ? 'transform 220ms cubic-bezier(0.22, 1, 0.36, 1)'
                        : undefined,
                    }}
                    className={`group relative flex h-full flex-col ${
                      dragState && !isDraggingThis ? 'pointer-events-none' : ''
                    }`}
                  >
                    {/* Hover quick-reorder / customize / delete actions */}
                    {!dragState && (
                      <div
                        className="absolute end-2 top-2.5 z-20 hidden items-center gap-0.5 rounded-full border p-0.5 opacity-0 shadow-sm backdrop-blur-md transition-opacity duration-150 group-hover:opacity-100 focus-within:opacity-100 sm:flex"
                        style={{
                          backgroundColor: 'var(--pv-glass-strong)',
                          borderColor: 'var(--pv-border-strong)',
                        }}
                      >
                        {canReorder && (
                          <button
                            type="button"
                            onPointerDown={(e) => {
                              e.stopPropagation();
                              beginPointerCandidate(e, cat, idx);
                            }}
                            onKeyDown={(e) => handleKeyboardReorder(e, cat, idx)}
                            onClick={(e) => e.stopPropagation()}
                            title={
                              isAr
                                ? 'اسحب لإعادة الترتيب (أو Alt + الأسهم)'
                                : 'Drag to reorder (or Alt + Arrows)'
                            }
                            aria-label={
                              isAr
                                ? `سحب لإعادة ترتيب ${cat.name}`
                                : `Drag to reorder ${cat.name}`
                            }
                            className="swiper-no-swiping cursor-grab rounded-full p-1.5 transition-colors hover:bg-black/5 active:cursor-grabbing dark:hover:bg-white/10"
                            style={{ color: 'var(--pv-text-secondary)' }}
                          >
                            <GripHorizontal size={11} />
                          </button>
                        )}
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
                    )}

                    {/* Disc Stage Area */}
                    <div className="flex flex-1 items-center justify-center pb-4 pt-6 sm:pb-6 sm:pt-8">
                      <button
                        type="button"
                        data-disc-stage=""
                        aria-label={isDraggingThis ? cat.name : undefined}
                        onPointerDown={(e) => beginPointerCandidate(e, cat, idx)}
                        onKeyDown={(e) => handleKeyboardReorder(e, cat, idx)}
                        onDragStart={(e) => e.preventDefault()}
                        onClick={() => {
                          if (didDragRef.current) {
                            didDragRef.current = false;
                            return;
                          }
                          onSelectCategory(isSelected ? 'all' : cat.id);
                        }}
                        aria-pressed={isSelected}
                        className={`relative rounded-full p-1 transition-all duration-300 ease-out active:scale-[0.98] ${
                          canReorder ? 'sm:cursor-grab sm:active:cursor-grabbing' : ''
                        } ${
                          isSelected
                            ? '-translate-y-2 scale-[1.04]'
                            : 'opacity-90 hover:-translate-y-1.5 hover:scale-[1.03] hover:opacity-100'
                        }`}
                      >
                        {isDraggingThis ? (
                          <>
                            <span
                              aria-hidden="true"
                              className="hidden h-[138px] w-[138px] items-center justify-center rounded-full border border-dashed sm:inline-flex"
                              style={{
                                borderColor: 'var(--pv-border-strong)',
                                backgroundColor:
                                  theme === 'dark'
                                    ? 'rgba(255,248,238,0.03)'
                                    : 'rgba(28,25,21,0.03)',
                              }}
                            />
                            <span
                              aria-hidden="true"
                              className="inline-flex h-[104px] w-[104px] items-center justify-center rounded-full border border-dashed sm:hidden"
                              style={{
                                borderColor: 'var(--pv-border-strong)',
                                backgroundColor:
                                  theme === 'dark'
                                    ? 'rgba(255,248,238,0.03)'
                                    : 'rgba(28,25,21,0.03)',
                              }}
                            />
                          </>
                        ) : (
                          <>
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
                          </>
                        )}
                      </button>
                    </div>

                    {/* Natural Editorial Index Rail Cell */}
                    <button
                      type="button"
                      onClick={() => onSelectCategory(isSelected ? 'all' : cat.id)}
                      className={`relative flex h-10 items-center justify-center border-s border-t px-2 transition-all sm:h-11 sm:px-2.5 ${
                        isDraggingThis ? 'opacity-60' : ''
                      }`}
                      style={{
                        borderColor: 'var(--pv-border)',
                        color: isSelected || isDraggingThis ? 'var(--pv-text)' : 'var(--pv-text-secondary)',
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

                      {(isSelected || isDraggingThis) && (
                        <span
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-x-6 bottom-0 flex items-center justify-center sm:inset-x-8"
                        >
                          <span
                            className="h-[2px] w-full rounded-full"
                            style={{
                              backgroundColor: 'var(--pv-ink)',
                              opacity: isDraggingThis ? 0.5 : 1,
                            }}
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

      {ghostNode}
    </section>
  );
}
