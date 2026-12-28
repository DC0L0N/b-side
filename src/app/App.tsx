import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'framer-motion';
import { Toaster } from 'sonner';
import type { NavSection, ThemeMode } from '../core/storage/types';
import { vaultRepository } from '../core/storage/indexedDbAdapter';
import { getBackupReminderReason } from '../modules/backup/backupReminder';
import { UpdatesFloatingPill } from '../modules/updates/UpdatesWhatsNew';
import {
  getSeenReleaseId,
  hasUnreadRelease,
  markReleaseSeen,
} from '../modules/updates/changelogData';
import type { WhatsappTemplateId } from '../modules/feedback/whatsappTemplates';
import { StudioHeader } from '../components/layout/StudioHeader';
import { VaultSplashScreen } from '../components/layout/VaultSplashScreen';
import { DiscShelf } from '../modules/discs/DiscShelf';
import { getDiscAmbientColors } from '../modules/discs/discCatalog';
import { PromptDeckGrid } from '../modules/prompts/PromptDeckGrid';
import {
  computeTagCounts,
  filterPromptsByTags,
  getSavedShelfSort,
  saveShelfSort,
  sortPrompts,
  type PromptSortOption,
} from '../modules/prompts/shelfFilterSort';
import { BulkActionDock } from './components/BulkActionDock';
import { FloatingShelfPills } from './components/FloatingShelfPills';
import { ShelfToolbar } from './components/ShelfToolbar';
import { VaultConfirmDialogs } from './components/VaultConfirmDialogs';
import { useBulkSelection } from './hooks/useBulkSelection';
import { useVaultController } from './hooks/useVaultController';
import { getSystemTheme, type StudioRoute } from './utils/vaultHelpers';

// Lazy-loaded secondary views & modals (keeps initial JS light while idle prefetching warms them up)
const loadCommandPalette = () =>
  import('../components/layout/CommandPalette').then((m) => ({ default: m.CommandPalette }));
const loadDiscModal = () =>
  import('../modules/discs/NewCategoryDiscModal').then((m) => ({ default: m.NewCategoryDiscModal }));
const loadPromptRunner = () =>
  import('../modules/variables/PromptRunnerView').then((m) => ({ default: m.PromptRunnerView }));
const loadPromptEditor = () =>
  import('../modules/prompts/PromptEditorView').then((m) => ({ default: m.PromptEditorView }));
const loadSettingsView = () =>
  import('../modules/settings/SettingsMasteryView').then((m) => ({ default: m.SettingsMasteryView }));
const loadOnboarding = () =>
  import('../components/onboarding/BsideOnboarding').then((m) => ({ default: m.BsideOnboarding }));
const loadUpdatesDialog = () =>
  import('../modules/updates/UpdatesWhatsNew').then((m) => ({ default: m.UpdatesDialog }));
const loadWhatsappDialog = () =>
  import('../modules/feedback/WhatsappFeedbackDialog').then((m) => ({
    default: m.WhatsappFeedbackDialog,
  }));

const CommandPalette = lazy(loadCommandPalette);
const NewCategoryDiscModal = lazy(loadDiscModal);
const PromptRunnerView = lazy(loadPromptRunner);
const PromptEditorView = lazy(loadPromptEditor);
const SettingsMasteryView = lazy(loadSettingsView);
const BsideOnboarding = lazy(loadOnboarding);
const UpdatesDialog = lazy(loadUpdatesDialog);
const WhatsappFeedbackDialog = lazy(loadWhatsappDialog);

export function App() {
  const [systemTheme, setSystemTheme] = useState<ThemeMode>(getSystemTheme);
  const [activeNav, setActiveNav] = useState<NavSection>('vault');
  const [route, setRoute] = useState<StudioRoute>({ view: 'shelf' });
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategoryId, setSelectedCategoryId] = useState<string | 'all'>('all');
  const [modelFilter, setModelFilter] = useState<string>('all');
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [sortOption, setSortOption] = useState<PromptSortOption>(() => getSavedShelfSort());
  const [commandOpen, setCommandOpen] = useState(false);
  const [commandMounted, setCommandMounted] = useState(false);
  const [discModalMounted, setDiscModalMounted] = useState(false);
  const [onboardingMounted, setOnboardingMounted] = useState(false);
  const [seenReleaseId, setSeenReleaseId] = useState<string | null>(() => getSeenReleaseId());
  const [updatesOpen, setUpdatesOpen] = useState(false);
  const [updatesMounted, setUpdatesMounted] = useState(false);
  const [whatsappOpen, setWhatsappOpen] = useState(false);
  const [whatsappMounted, setWhatsappMounted] = useState(false);
  const [whatsappInitialTemplate, setWhatsappInitialTemplate] =
    useState<WhatsappTemplateId>('suggestion');

  const hasUnreadUpdates = hasUnreadRelease(seenReleaseId);

  const handleMarkUpdatesSeen = useCallback(() => {
    markReleaseSeen();
    setSeenReleaseId(getSeenReleaseId());
  }, []);

  const handleOpenWhatsapp = useCallback((template: WhatsappTemplateId = 'suggestion') => {
    setWhatsappInitialTemplate(template);
    setWhatsappMounted(true);
    setWhatsappOpen(true);
  }, []);

  // Stable bridge ref so controller actions can exit Multi-Select cleanly
  const exitSelectionRef = useRef<() => void>(() => {});
  const exitSelectionStable = useCallback(() => exitSelectionRef.current(), []);

  const controller = useVaultController({
    selectedCategoryId,
    setSelectedCategoryId,
    modelFilter,
    setModelFilter,
    setActiveNav,
    setRoute,
    exitSelectionMode: exitSelectionStable,
  });

  const { snapshot, language, isAr, masterySummary } = controller;
  const categories = snapshot?.categories ?? [];
  const prompts = snapshot?.prompts ?? [];
  const models = snapshot?.models ?? [];
  const viewMode = snapshot?.settings.viewMode ?? 'cards';

  const allExistingTags = useMemo(() => {
    const set = new Set<string>();
    for (const p of prompts) {
      for (const t of p.tags) set.add(t);
    }
    return Array.from(set).sort();
  }, [prompts]);

  const recentOrderMap = useMemo(() => {
    const map = new Map<string, number>();
    (snapshot?.recent ?? []).forEach((entry, idx) => map.set(entry.promptId, idx));
    return map;
  }, [snapshot?.recent]);

  const handleToggleTag = useCallback((tag: string) => {
    const key = tag.trim().toLowerCase();
    setSelectedTags((prev) =>
      prev.some((t) => t.toLowerCase() === key)
        ? prev.filter((t) => t.toLowerCase() !== key)
        : [...prev, tag],
    );
  }, []);

  const handleChangeSortOption = useCallback((next: PromptSortOption) => {
    setSortOption(next);
    saveShelfSort(next);
  }, []);

  const baseVisiblePrompts = useMemo(() => {
    let list = [...prompts];
    if (activeNav === 'favorites') {
      list = list.filter((p) => p.isFavorite);
    } else if (activeNav === 'recent') {
      list = list
        .filter((p) => recentOrderMap.has(p.id) || Boolean(p.lastUsedAt))
        .sort((a, b) => {
          const ia = recentOrderMap.get(a.id) ?? 9999;
          const ib = recentOrderMap.get(b.id) ?? 9999;
          if (ia !== ib) return ia - ib;
          return (b.lastUsedAt ?? '').localeCompare(a.lastUsedAt ?? '');
        });
    } else if (selectedCategoryId !== 'all') {
      list = list.filter((p) => p.categoryId === selectedCategoryId);
    }

    if (modelFilter === 'favorites') {
      list = list.filter((p) => p.isFavorite);
    } else if (modelFilter !== 'all') {
      list = list.filter((p) => p.models.includes(modelFilter));
    }

    const q = searchQuery.trim().toLowerCase();
    if (q) {
      list = list.filter(
        (p) =>
          p.title.toLowerCase().includes(q) ||
          (p.description ?? '').toLowerCase().includes(q) ||
          p.content.toLowerCase().includes(q) ||
          p.tags.some((t) => t.toLowerCase().includes(q)),
      );
    }
    return list;
  }, [prompts, activeNav, selectedCategoryId, modelFilter, searchQuery, recentOrderMap]);

  const tagCounts = useMemo(
    () => computeTagCounts(baseVisiblePrompts, selectedTags),
    [baseVisiblePrompts, selectedTags],
  );

  const visiblePrompts = useMemo(() => {
    const tagged = filterPromptsByTags(baseVisiblePrompts, selectedTags);
    return sortPrompts(tagged, sortOption, language);
  }, [baseVisiblePrompts, selectedTags, sortOption, language]);

  const selection = useBulkSelection(visiblePrompts);
  exitSelectionRef.current = selection.exitSelectionMode;

  const selectedPromptsList = useMemo(
    () => prompts.filter((p) => selection.selectedIds.has(p.id)),
    [prompts, selection.selectedIds],
  );
  const allSelectedAreFavorites =
    selectedPromptsList.length > 0 && selectedPromptsList.every((p) => p.isFavorite);

  useEffect(() => {
    if (commandOpen) setCommandMounted(true);
  }, [commandOpen]);

  useEffect(() => {
    if (controller.discModalOpen) setDiscModalMounted(true);
  }, [controller.discModalOpen]);

  useEffect(() => {
    if (controller.onboardingOpen) setOnboardingMounted(true);
    else setSeenReleaseId(getSeenReleaseId());
  }, [controller.onboardingOpen]);

  useEffect(() => {
    if (updatesOpen) setUpdatesMounted(true);
  }, [updatesOpen]);

  useEffect(() => {
    if (whatsappOpen) setWhatsappMounted(true);
  }, [whatsappOpen]);

  // Quietly prefetch lazy view/modal chunks during browser idle time after initial hydration
  const hasSnapshot = Boolean(snapshot);
  useEffect(() => {
    if (!hasSnapshot) return;
    const warm = () => {
      void loadPromptRunner();
      void loadCommandPalette();
      void loadPromptEditor();
      void loadSettingsView();
      void loadDiscModal();
    };
    if (typeof window.requestIdleCallback === 'function') {
      const id = window.requestIdleCallback(warm, { timeout: 3000 });
      return () => window.cancelIdleCallback(id);
    }
    const timer = window.setTimeout(warm, 1800);
    return () => window.clearTimeout(timer);
  }, [hasSnapshot]);

  useEffect(() => {
    if (!window.matchMedia) return;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = (e: MediaQueryListEvent) => setSystemTheme(e.matches ? 'dark' : 'light');
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  // Global Ctrl+K / Cmd+K shortcut + Escape exit for Multi-Select
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandOpen((open) => !open);
      } else if (e.key === 'Escape' && selection.selectionMode && !selection.confirmBulkDelete) {
        selection.exitSelectionMode();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selection]);

  const themePreference = snapshot?.settings.themePreference ?? 'light';
  const resolvedTheme: ThemeMode =
    themePreference === 'system' ? systemTheme : themePreference;

  useEffect(() => {
    if (!snapshot) return;
    document.documentElement.classList.toggle('dark', resolvedTheme === 'dark');
    document.documentElement.dir = isAr ? 'rtl' : 'ltr';
    document.documentElement.lang = language;
    try {
      window.localStorage.setItem('pv_theme_hint', resolvedTheme);
    } catch {
      // Ignore storage restriction
    }
  }, [snapshot, resolvedTheme, language, isAr]);

  if (!snapshot) {
    return (
      <MotionConfig reducedMotion="user">
        <VaultSplashScreen ready={false} />
      </MotionConfig>
    );
  }

  const activeCategory = categories.find((c) => c.id === selectedCategoryId) ?? null;
  const runnerPrompt =
    route.view === 'runner'
      ? prompts.find((p) => p.id === route.promptId) ?? null
      : null;
  const runnerCategory = runnerPrompt?.categoryId
    ? categories.find((c) => c.id === runnerPrompt.categoryId)
    : undefined;
  const editorTarget =
    route.view === 'editor' && route.promptId
      ? prompts.find((p) => p.id === route.promptId) ?? null
      : null;

  const ambientDiscPresetId =
    route.view === 'runner'
      ? runnerCategory?.discConfig.presetId
      : activeCategory?.discConfig.presetId;
  const ambientColors = getDiscAmbientColors(ambientDiscPresetId);

  const otherCategoriesForReassign = controller.deletingCat
    ? categories.filter((c) => c.id !== controller.deletingCat!.id)
    : [];

  const lastActivePrompt = controller.lastActivePromptId
    ? prompts.find((p) => p.id === controller.lastActivePromptId) ?? null
    : null;
  const lastActiveCategory = lastActivePrompt?.categoryId
    ? categories.find((c) => c.id === lastActivePrompt.categoryId)
    : undefined;

  const onMainShelf = route.view === 'shelf' && !selection.selectionMode;
  const backupReminderReason = onMainShelf
    ? getBackupReminderReason(snapshot.settings, prompts.length)
    : null;
  const unbackedEdits = snapshot.settings.editsSinceBackup ?? 0;
  const showUpdatesPill =
    hasUnreadUpdates &&
    onMainShelf &&
    !controller.onboardingOpen &&
    !updatesOpen &&
    !whatsappOpen &&
    !backupReminderReason &&
    !lastActivePrompt;

  return (
    <MotionConfig reducedMotion="user">
      <VaultSplashScreen ready={true} />
      <div
        className="relative min-h-dvh w-full overflow-x-clip transition-colors duration-300"
        style={{ backgroundColor: 'var(--pv-bg)', color: 'var(--pv-text)' }}
      >
        {/* Whisper-Soft Active-CD Ambient Light Bleed behind Frosted Glass Surfaces */}
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
        >
          <div
            className="absolute -top-28 start-[8%] h-[420px] w-[520px] rounded-full transition-colors duration-700"
            style={{
              backgroundColor: ambientColors.primary,
              opacity: resolvedTheme === 'dark' ? 0.14 : 0.28,
              filter: 'blur(120px)',
            }}
          />
          <div
            className="absolute end-[6%] top-[30%] h-[380px] w-[480px] rounded-full transition-colors duration-700"
            style={{
              backgroundColor: ambientColors.secondary,
              opacity: resolvedTheme === 'dark' ? 0.12 : 0.26,
              filter: 'blur(130px)',
            }}
          />
        </div>

        {/* Main Content Layer */}
        <div className="relative z-10">
          <StudioHeader
            activeNav={activeNav}
            onSelectNav={(nav) => {
              selection.exitSelectionMode();
              setActiveNav(nav);
              setRoute(nav === 'settings' ? { view: 'settings' } : { view: 'shelf' });
            }}
            onOpenCommandPalette={() => setCommandOpen(true)}
            onOpenUpdates={() => setUpdatesOpen(true)}
            hasUnreadUpdates={hasUnreadUpdates}
            theme={resolvedTheme}
            onToggleTheme={() =>
              controller.handleUpdateThemePreference(resolvedTheme === 'dark' ? 'light' : 'dark')
            }
            language={language}
            onToggleLanguage={controller.handleToggleLanguage}
            masteryPercent={masterySummary?.masteryPercent ?? 0}
            onNewPrompt={() => {
              selection.exitSelectionMode();
              setRoute({ view: 'editor', promptId: null });
            }}
            onLogoClick={() => {
              selection.exitSelectionMode();
              setActiveNav('vault');
              setSelectedCategoryId('all');
              setSelectedTags([]);
              setSearchQuery('');
              setRoute({ view: 'shelf' });
            }}
          />

          <AnimatePresence mode="wait">
            {/* ROUTE 1: SETTINGS & VAULT MASTERY */}
            {route.view === 'settings' && (
              <Suspense
                key="route-settings"
                fallback={
                  <div className="mx-auto max-w-[1280px] px-4 py-16 md:px-8">
                    <div className="pv-glass-card h-56 animate-pulse rounded-3xl" />
                  </div>
                }
              >
                <SettingsMasteryView
                  snapshot={snapshot}
                  adapterName={vaultRepository.adapterName}
                  resolvedTheme={resolvedTheme}
                  onUpdateThemePreference={controller.handleUpdateThemePreference}
                  onUpdateViewMode={controller.handleUpdateViewMode}
                  onToggleModelEnabled={controller.handleToggleModelEnabled}
                  onAddCustomModel={controller.handleAddCustomModel}
                  onDeleteCustomModel={controller.handleDeleteCustomModel}
                  onExportJson={controller.handleExportJson}
                  onExportMarkdown={controller.handleExportMarkdown}
                  onApplyImport={controller.handleApplyImport}
                  onResetToSample={controller.handleResetToSample}
                  onClearAll={controller.handleClearAll}
                  onReplayWelcome={controller.handleReplayWelcome}
                  onOpenUpdates={() => setUpdatesOpen(true)}
                  onOpenWhatsapp={() => handleOpenWhatsapp('suggestion')}
                  hasUnreadUpdates={hasUnreadUpdates}
                />
              </Suspense>
            )}

            {/* ROUTE 2: WARM FROSTED PROMPT RUNNER */}
            {route.view === 'runner' && runnerPrompt && (
              <Suspense
                key={`route-runner-${runnerPrompt.id}`}
                fallback={
                  <div className="mx-auto max-w-[1280px] px-4 py-16 md:px-8">
                    <div className="pv-glass-card h-64 animate-pulse rounded-3xl" />
                  </div>
                }
              >
                <PromptRunnerView
                  prompt={runnerPrompt}
                  category={runnerCategory}
                  models={models}
                  recentVariableValues={snapshot.recentVariableValues}
                  language={language}
                  onBack={() => setRoute({ view: 'shelf' })}
                  onEditTemplate={(p) => setRoute({ view: 'editor', promptId: p.id })}
                  onToggleFavorite={controller.handleToggleFavorite}
                  onExecute={controller.handleExecutePrompt}
                />
              </Suspense>
            )}

            {/* ROUTE 3: WARM FROSTED PROMPT EDITOR */}
            {route.view === 'editor' && (
              <Suspense
                key={`route-editor-${editorTarget?.id ?? 'new'}`}
                fallback={
                  <div className="mx-auto max-w-[1280px] px-4 py-16 md:px-8">
                    <div className="pv-glass-card h-64 animate-pulse rounded-3xl" />
                  </div>
                }
              >
                <PromptEditorView
                  editingPrompt={editorTarget}
                  defaultCategoryId={
                    selectedCategoryId !== 'all' ? selectedCategoryId : categories[0]?.id ?? null
                  }
                  categories={categories}
                  models={models}
                  allExistingTags={allExistingTags}
                  language={language}
                  onCancel={() => setRoute({ view: 'shelf' })}
                  onLoadHistory={controller.loadPromptHistory}
                  onSave={controller.handleSavePrompt}
                />
              </Suspense>
            )}

            {/* ROUTE 4: SERENE SWIPER CD SHELF + FROSTED EDITORIAL CARDS */}
            {route.view === 'shelf' && (
              <motion.div
                key={`route-shelf-${activeNav}`}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
              >
                {activeNav === 'vault' && (
                  <DiscShelf
                    categories={categories}
                    selectedCategoryId={selectedCategoryId}
                    language={language}
                    theme={resolvedTheme}
                    onSelectCategory={(id) => {
                      setSelectedCategoryId(id);
                      if (selection.selectionMode) selection.clearSelectedIds();
                    }}
                    onAddCategory={() => {
                      controller.setEditingCat(null);
                      controller.setDiscModalOpen(true);
                    }}
                    onEditCategory={(item) => {
                      controller.setEditingCat(item);
                      controller.setDiscModalOpen(true);
                    }}
                    onDeleteCategory={(item) => {
                      const fullCat = categories.find((c) => c.id === item.id);
                      if (fullCat) {
                        controller.setReassignTargetId('uncategorized');
                        controller.setDeletingCat(fullCat);
                      }
                    }}
                    onReorderCategories={controller.handleReorderCategories}
                  />
                )}

                <main className="mx-auto max-w-[1280px] px-4 pb-28 pt-7 md:px-8 md:pt-8">
                  <ShelfToolbar
                    activeNav={activeNav}
                    activeCategory={activeCategory}
                    visibleCount={visiblePrompts.length}
                    searchQuery={searchQuery}
                    modelFilter={modelFilter}
                    models={models}
                    tagCounts={tagCounts}
                    selectedTags={selectedTags}
                    sortOption={sortOption}
                    viewMode={viewMode}
                    language={language}
                    selectionMode={selection.selectionMode}
                    selectedCount={selection.selectedIds.size}
                    onClearCategory={() => setSelectedCategoryId('all')}
                    onEditActiveCategory={(cat) => {
                      controller.setEditingCat(cat);
                      controller.setDiscModalOpen(true);
                    }}
                    onDeleteActiveCategory={(cat) => {
                      controller.setReassignTargetId('uncategorized');
                      controller.setDeletingCat(cat);
                    }}
                    onClearSearch={() => setSearchQuery('')}
                    onChangeModelFilter={setModelFilter}
                    onToggleTag={handleToggleTag}
                    onClearTags={() => setSelectedTags([])}
                    onChangeSortOption={handleChangeSortOption}
                    onToggleSelectionMode={() => {
                      if (selection.selectionMode) selection.exitSelectionMode();
                      else selection.setSelectionMode(true);
                    }}
                    onChangeViewMode={controller.handleUpdateViewMode}
                  />

                  <PromptDeckGrid
                    prompts={visiblePrompts}
                    models={models}
                    viewMode={viewMode}
                    language={language}
                    selectionMode={selection.selectionMode}
                    selectedIds={selection.selectedIds}
                    onToggleSelect={selection.handleToggleSelect}
                    onStartSelectWith={selection.handleStartSelectWith}
                    onOpenPrompt={(p) => {
                      controller.setLastActivePromptId(p.id);
                      setRoute({ view: 'runner', promptId: p.id });
                    }}
                    onQuickCopy={controller.handleQuickCopy}
                    onToggleFavorite={controller.handleToggleFavorite}
                    onEditPrompt={(p) => setRoute({ view: 'editor', promptId: p.id })}
                    onDuplicatePrompt={controller.handleDuplicatePrompt}
                    onDeletePrompt={(p) => controller.setDeletingPrompt(p)}
                  />
                </main>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Viewport-fixed Multi-Select Bulk Action Dock */}
        <BulkActionDock
          visible={route.view === 'shelf' && selection.selectionMode}
          selectedCount={selection.selectedIds.size}
          allVisibleSelected={selection.allVisibleSelected}
          allSelectedAreFavorites={allSelectedAreFavorites}
          categories={categories}
          language={language}
          onToggleSelectAllVisible={selection.handleToggleSelectAllVisible}
          onMoveToDisc={(catId) => controller.handleBulkMoveToDisc(selection.selectedIds, catId)}
          onToggleFavorite={() =>
            controller.handleBulkToggleFavorite(selection.selectedIds, allSelectedAreFavorites)
          }
          onExport={(format) =>
            controller.handleBulkExport(selection.selectedIds, selectedPromptsList, format)
          }
          onRequestDelete={() => selection.setConfirmBulkDelete(true)}
          onExit={selection.exitSelectionMode}
        />

        {/* Viewport-fixed Hybrid Backup Reminder & Quick-Resume Pills */}
        <FloatingShelfPills
          backupReminderReason={backupReminderReason}
          unbackedEdits={unbackedEdits}
          quickResumePrompt={onMainShelf ? lastActivePrompt : null}
          quickResumeCategory={lastActiveCategory}
          language={language}
          onSnoozeReminder={controller.handleSnoozeReminder}
          onExportNow={() => void controller.handleExportJson()}
          onOpenQuickResume={(p) => setRoute({ view: 'runner', promptId: p.id })}
          onCopyQuickResume={controller.handleQuickCopy}
          onDismissQuickResume={() => controller.setLastActivePromptId(null)}
        />

        {/* Calm Bottom-Start Floating Release Update Alert (opposite Sonner Toaster) */}
        <UpdatesFloatingPill
          visible={showUpdatesPill}
          language={language}
          onOpenChangelog={() => setUpdatesOpen(true)}
          onDismiss={handleMarkUpdatesSeen}
        />

        {/* Raycast-style Frosted Command Palette (lazy-loaded on first open) */}
        {commandMounted && (
          <Suspense fallback={null}>
            <CommandPalette
              open={commandOpen}
              onOpenChange={setCommandOpen}
              prompts={prompts}
              categories={categories}
              models={models}
              language={language}
              theme={resolvedTheme}
              onSelectPrompt={(p) => {
                selection.exitSelectionMode();
                controller.setLastActivePromptId(p.id);
                setRoute({ view: 'runner', promptId: p.id });
              }}
              onSelectCategory={(catId) => {
                selection.exitSelectionMode();
                setActiveNav('vault');
                setSelectedCategoryId(catId);
                setSearchQuery('');
                setRoute({ view: 'shelf' });
              }}
              onApplyShelfFilter={(q) => {
                setActiveNav('vault');
                setSearchQuery(q);
                setRoute({ view: 'shelf' });
              }}
              onSelectNav={(nav) => {
                selection.exitSelectionMode();
                setActiveNav(nav);
                setRoute(nav === 'settings' ? { view: 'settings' } : { view: 'shelf' });
              }}
              onNewPrompt={() => {
                selection.exitSelectionMode();
                setRoute({ view: 'editor', promptId: null });
              }}
              onNewDisc={() => {
                controller.setEditingCat(null);
                controller.setDiscModalOpen(true);
              }}
              onToggleTheme={() =>
                controller.handleUpdateThemePreference(resolvedTheme === 'dark' ? 'light' : 'dark')
              }
              onToggleLanguage={controller.handleToggleLanguage}
              onOpenUpdates={() => setUpdatesOpen(true)}
              onOpenWhatsapp={() => handleOpenWhatsapp('suggestion')}
            />
          </Suspense>
        )}

        {/* Frosted Category Disc Studio Modal (lazy-loaded on first open) */}
        {discModalMounted && (
          <Suspense fallback={null}>
            <NewCategoryDiscModal
              open={controller.discModalOpen}
              editingItem={controller.editingCat}
              language={language}
              theme={resolvedTheme}
              nextIndexNumber={categories.length + 1}
              onClose={() => {
                controller.setDiscModalOpen(false);
                controller.setEditingCat(null);
              }}
              onSave={controller.handleSaveDisc}
            />
          </Suspense>
        )}

        {/* Safe Delete Confirmation Dialogs (Bulk, Category Disc, Single Prompt) */}
        <VaultConfirmDialogs
          language={language}
          confirmBulkDelete={selection.confirmBulkDelete}
          selectedCount={selection.selectedIds.size}
          onConfirmBulkDeleteOpenChange={selection.setConfirmBulkDelete}
          onConfirmBulkDelete={() =>
            controller.handleConfirmBulkDelete(selection.selectedIds, () =>
              selection.setConfirmBulkDelete(false),
            )
          }
          deletingCat={controller.deletingCat}
          otherCategoriesForReassign={otherCategoriesForReassign}
          reassignTargetId={controller.reassignTargetId}
          onChangeReassignTargetId={controller.setReassignTargetId}
          onCloseDeleteCategory={() => controller.setDeletingCat(null)}
          onConfirmCategoryDelete={controller.handleConfirmCategoryDelete}
          deletingPrompt={controller.deletingPrompt}
          onCloseDeletePrompt={() => controller.setDeletingPrompt(null)}
          onConfirmSingleDelete={controller.handleConfirmSingleDelete}
        />

        {/* First-time & Replay Frosted CD Sleeve Welcome Experience */}
        {onboardingMounted && (
          <Suspense fallback={null}>
            <BsideOnboarding
              open={controller.onboardingOpen}
              isReplay={controller.onboardingReplay}
              language={language}
              theme={resolvedTheme}
              onToggleLanguage={controller.handleToggleLanguage}
              onToggleTheme={() =>
                controller.handleUpdateThemePreference(resolvedTheme === 'dark' ? 'light' : 'dark')
              }
              onConfirmShelf={controller.handleCompleteOnboarding}
              onStartEmpty={controller.handleStartEmptyOnboarding}
              onCloseReplay={controller.handleCloseReplayOnboarding}
            />
          </Suspense>
        )}

        {/* Lazy-loaded What's New Changelog Dialog */}
        {updatesMounted && (
          <Suspense fallback={null}>
            <UpdatesDialog
              open={updatesOpen}
              onOpenChange={setUpdatesOpen}
              language={language}
              theme={resolvedTheme}
              onMarkSeen={handleMarkUpdatesSeen}
              onSuggestViaWhatsapp={() => handleOpenWhatsapp('edit')}
            />
          </Suspense>
        )}

        {/* Lazy-loaded WhatsApp Pre-Filled Message Templates Dialog */}
        {whatsappMounted && (
          <Suspense fallback={null}>
            <WhatsappFeedbackDialog
              open={whatsappOpen}
              onOpenChange={setWhatsappOpen}
              initialTemplateId={whatsappInitialTemplate}
              language={language}
              theme={resolvedTheme}
              currentScreen={route.view}
            />
          </Suspense>
        )}

        {/* Warm Frosted Editorial Sonner Toaster (RTL/LTR aware + Undo buttons) */}
        <Toaster
          dir={isAr ? 'rtl' : 'ltr'}
          position={isAr ? 'bottom-left' : 'bottom-right'}
          theme={resolvedTheme}
          toastOptions={{
            className: 'pv-sonner-toast',
          }}
        />
      </div>
    </MotionConfig>
  );
}
