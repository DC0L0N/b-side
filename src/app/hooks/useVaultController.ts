import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { toast } from 'sonner';
import type {
  AIModelDefinition,
  Category,
  NavSection,
  PromptHistoryMap,
  PromptItem,
  PromptVariable,
  ThemePreference,
  VaultSnapshot,
  ViewMode,
} from '../../core/storage/types';
import {
  ONBOARDING_DONE_KEY,
  promptHistoryRepository,
  vaultRepository,
} from '../../core/storage/indexedDbAdapter';
import { createCuratedVaultSnapshot, createEmptySnapshot } from '../../core/sampleData';
import { ensurePersistentStorageOnce } from '../../core/storage/persistence';
import {
  createRevisionFromPrompt,
  hasMeaningfulChange,
  mergeHistoryMaps,
  pruneHistoryToPrompts,
  pushRevision,
} from '../../modules/history/historyModel';
import {
  withBackupCompleted,
  withRecordedEdit,
  withReminderSnoozed,
} from '../../modules/backup/backupReminder';
import {
  exportVaultToMarkdown,
  mergeVaultSnapshots,
  serializeVaultToJson,
} from '../../core/export/vaultExporter';
import { validateCustomModelInput } from '../../core/validation/vaultSchema';
import {
  MILESTONE_DEFINITIONS,
  computeMasterySummary,
  evaluateMilestones,
} from '../../modules/gamification/engine';
import type { ShelfCategoryItem } from '../../modules/discs/NewCategoryDiscModal';
import { reorderCategoriesList } from '../../modules/discs/discOrder';
import { markReleaseSeen } from '../../modules/updates/changelogData';
import {
  getInitialVariableValues,
  renderFinalPromptText,
} from '../../modules/variables/variableParser';
import { triggerFileDownload, writeClipboard, type StudioRoute } from '../utils/vaultHelpers';

interface VaultControllerOptions {
  selectedCategoryId: string | 'all';
  setSelectedCategoryId: (id: string | 'all') => void;
  modelFilter: string;
  setModelFilter: (filter: string) => void;
  setActiveNav: (nav: NavSection) => void;
  setRoute: (route: StudioRoute) => void;
  exitSelectionMode: () => void;
}

/**
 * Core domain state & persistence controller for B-Side.
 * Keeps `setSnapshot` 100% pure under React 19 `<StrictMode>` using `snapshotRef`,
 * serializes IndexedDB writes, records prompt revision history, and manages Undo toasts.
 */
export function useVaultController({
  selectedCategoryId,
  setSelectedCategoryId,
  modelFilter,
  setModelFilter,
  setActiveNav,
  setRoute,
  exitSelectionMode,
}: VaultControllerOptions) {
  const [snapshot, setSnapshot] = useState<VaultSnapshot | null>(null);
  const snapshotRef = useRef<VaultSnapshot | null>(null);
  snapshotRef.current = snapshot;

  const [lastActivePromptId, setLastActivePromptId] = useState<string | null>(null);
  const [discModalOpen, setDiscModalOpen] = useState(false);
  const [editingCat, setEditingCat] = useState<ShelfCategoryItem | null>(null);
  const [deletingCat, setDeletingCat] = useState<Category | null>(null);
  const [reassignTargetId, setReassignTargetId] = useState<string>('uncategorized');
  const [deletingPrompt, setDeletingPrompt] = useState<PromptItem | null>(null);
  const [onboardingOpen, setOnboardingOpen] = useState(false);
  const [onboardingReplay, setOnboardingReplay] = useState(false);

  // Hydrate full vault state from IndexedDB on initial mount
  useEffect(() => {
    let active = true;
    void vaultRepository.load().then((loaded) => {
      if (!active) return;
      setSnapshot(loaded);
      setSelectedCategoryId('all');
      try {
        if (window.localStorage.getItem(ONBOARDING_DONE_KEY) !== '1') {
          setOnboardingReplay(false);
          setOnboardingOpen(true);
        }
      } catch {
        // Ignore storage restrictions
      }
    });
    return () => {
      active = false;
    };
  }, [setSelectedCategoryId]);

  const language = snapshot?.settings.language ?? 'en';
  const isAr = language === 'ar';

  const commitSnapshot = useCallback(
    (
      updater: (prev: VaultSnapshot) => VaultSnapshot,
      opts?: { countEdit?: boolean },
    ) => {
      const prev = snapshotRef.current;
      if (!prev) return;
      let nextRaw = updater(prev);
      const libraryChanged =
        nextRaw.prompts !== prev.prompts ||
        nextRaw.categories !== prev.categories ||
        nextRaw.models !== prev.models;
      if (opts?.countEdit ?? libraryChanged) {
        nextRaw = {
          ...nextRaw,
          settings: withRecordedEdit(nextRaw.settings, new Date().toISOString()),
        };
      }
      const { updatedUnlocked, newlyUnlocked } = evaluateMilestones(nextRaw);
      const finalNext: VaultSnapshot = {
        ...nextRaw,
        unlockedMilestones: updatedUnlocked,
      };
      snapshotRef.current = finalNext;
      setSnapshot(finalNext);
      void vaultRepository.save(finalNext);

      if (newlyUnlocked.length > 0) {
        const langAr = finalNext.settings.language === 'ar';
        for (const mid of newlyUnlocked) {
          const def = MILESTONE_DEFINITIONS.find((m) => m.id === mid);
          if (def) {
            toast.success(
              langAr
                ? `تم فتح إنجاز جديد: ${def.titleAr}`
                : `Milestone unlocked: ${def.titleEn.toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase())}`,
            );
          }
        }
      }
    },
    [],
  );

  const masterySummary = useMemo(
    () => (snapshot ? computeMasterySummary(snapshot) : null),
    [snapshot],
  );

  const loadPromptHistory = useCallback(
    (promptId: string) => promptHistoryRepository.list(promptId),
    [],
  );

  const handleToggleLanguage = () =>
    commitSnapshot((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        language: prev.settings.language === 'ar' ? 'en' : 'ar',
      },
    }));

  const handleSnoozeReminder = () =>
    commitSnapshot(
      (prev) => ({ ...prev, settings: withReminderSnoozed(prev.settings) }),
      { countEdit: false },
    );

  const handleBulkMoveToDisc = (selectedIds: Set<string>, targetCategoryId: string | null) => {
    const count = selectedIds.size;
    if (count === 0) return;
    const now = new Date().toISOString();
    commitSnapshot((prev) => ({
      ...prev,
      prompts: prev.prompts.map((p) =>
        selectedIds.has(p.id) ? { ...p, categoryId: targetCategoryId, updatedAt: now } : p,
      ),
    }));
    const targetName = targetCategoryId
      ? snapshot?.categories.find((c) => c.id === targetCategoryId)?.name ?? ''
      : isAr
        ? 'غير مصنّف'
        : 'Uncategorized';
    toast.success(
      isAr
        ? `تم نقل ${count} برومبت إلى «${targetName}»`
        : `Moved ${count} prompt(s) to "${targetName}"`,
    );
    exitSelectionMode();
  };

  const handleBulkToggleFavorite = (selectedIds: Set<string>, allSelectedAreFavorites: boolean) => {
    const count = selectedIds.size;
    if (count === 0) return;
    const nextFav = !allSelectedAreFavorites;
    commitSnapshot((prev) => ({
      ...prev,
      prompts: prev.prompts.map((p) =>
        selectedIds.has(p.id) ? { ...p, isFavorite: nextFav } : p,
      ),
    }));
    toast(
      nextFav
        ? isAr
          ? `تمت إضافة ${count} إلى المفضلة`
          : `Added ${count} prompt(s) to favorites`
        : isAr
          ? `تمت إزالة ${count} من المفضلة`
          : `Removed ${count} prompt(s) from favorites`,
    );
  };

  const handleBulkExport = (
    selectedIds: Set<string>,
    selectedPromptsList: PromptItem[],
    format: 'json' | 'markdown',
  ) => {
    if (!snapshot || selectedPromptsList.length === 0) return;
    const dateStamp = new Date().toISOString().slice(0, 10);
    const usedCatIds = new Set(
      selectedPromptsList.map((p) => p.categoryId).filter((id): id is string => Boolean(id)),
    );
    const subsetSnapshot: VaultSnapshot = {
      ...snapshot,
      categories: snapshot.categories.filter((c) => usedCatIds.has(c.id)),
      prompts: selectedPromptsList,
      recent: snapshot.recent.filter((r) => selectedIds.has(r.promptId)),
    };
    if (format === 'json') {
      triggerFileDownload(
        serializeVaultToJson(subsetSnapshot),
        `b-side-selected-${dateStamp}.json`,
        'application/json',
      );
    } else {
      triggerFileDownload(
        exportVaultToMarkdown(subsetSnapshot),
        `b-side-selected-${dateStamp}.md`,
        'text/markdown;charset=utf-8',
      );
    }
    commitSnapshot((prev) => ({
      ...prev,
      settings: { ...prev.settings, hasExportedBackup: true },
    }));
    toast.success(
      isAr
        ? `تم تصدير ${selectedPromptsList.length} برومبت محدد`
        : `Exported ${selectedPromptsList.length} selected prompt(s)`,
    );
  };

  const handleConfirmBulkDelete = (
    selectedIds: Set<string>,
    onCloseConfirm: () => void,
  ) => {
    const current = snapshotRef.current;
    if (!current || selectedIds.size === 0) return;
    const idsSnapshot = new Set(selectedIds);
    const removedPrompts = current.prompts.filter((p) => idsSnapshot.has(p.id));
    const removedRecent = current.recent.filter((r) => idsSnapshot.has(r.promptId));
    const count = removedPrompts.length;

    commitSnapshot((prev) => ({
      ...prev,
      prompts: prev.prompts.filter((p) => !idsSnapshot.has(p.id)),
      recent: prev.recent.filter((r) => !idsSnapshot.has(r.promptId)),
    }));
    if (lastActivePromptId && idsSnapshot.has(lastActivePromptId)) {
      setLastActivePromptId(null);
    }
    onCloseConfirm();
    exitSelectionMode();

    toast(isAr ? `تم حذف ${count} برومبت` : `Deleted ${count} prompt(s)`, {
      action: {
        label: isAr ? 'تراجع' : 'Undo',
        onClick: () => {
          commitSnapshot((prev) => {
            const existingIds = new Set(prev.prompts.map((p) => p.id));
            const restored = removedPrompts.filter((p) => !existingIds.has(p.id));
            const existingRecent = new Set(prev.recent.map((r) => r.promptId));
            const restoredRecent = removedRecent.filter((r) => !existingRecent.has(r.promptId));
            return {
              ...prev,
              prompts: [...restored, ...prev.prompts],
              recent: [...restoredRecent, ...prev.recent].slice(0, 25),
            };
          });
          toast.success(isAr ? 'تمت استعادة البرومبتات المحذوفة' : 'Deleted prompts restored');
        },
      },
    });
  };

  const handleConfirmSingleDelete = () => {
    const current = snapshotRef.current;
    if (!deletingPrompt || !current) return;
    const removed = deletingPrompt;
    const removedRecent = current.recent.find((r) => r.promptId === removed.id);
    const originalIdx = current.prompts.findIndex((p) => p.id === removed.id);

    commitSnapshot((prev) => ({
      ...prev,
      prompts: prev.prompts.filter((item) => item.id !== removed.id),
      recent: prev.recent.filter((r) => r.promptId !== removed.id),
    }));
    if (lastActivePromptId === removed.id) setLastActivePromptId(null);
    setDeletingPrompt(null);

    toast(isAr ? `تم حذف «${removed.title}»` : `Removed "${removed.title}"`, {
      action: {
        label: isAr ? 'تراجع' : 'Undo',
        onClick: () => {
          commitSnapshot((prev) => {
            if (prev.prompts.some((p) => p.id === removed.id)) return prev;
            const nextPrompts = [...prev.prompts];
            const insertAt = Math.min(Math.max(originalIdx, 0), nextPrompts.length);
            nextPrompts.splice(insertAt, 0, removed);
            return {
              ...prev,
              prompts: nextPrompts,
              recent:
                removedRecent && !prev.recent.some((r) => r.promptId === removed.id)
                  ? [removedRecent, ...prev.recent].slice(0, 25)
                  : prev.recent,
            };
          });
          toast.success(isAr ? 'تمت استعادة البرومبت' : 'Prompt restored');
        },
      },
    });
  };

  const handleConfirmCategoryDelete = () => {
    const current = snapshotRef.current;
    if (!deletingCat || !current) return;
    const removedCat = deletingCat;
    const affectedPromptIds = new Set(
      current.prompts.filter((p) => p.categoryId === removedCat.id).map((p) => p.id),
    );
    const nextCatId = reassignTargetId === 'uncategorized' ? null : reassignTargetId;

    commitSnapshot((prev) => ({
      ...prev,
      categories: prev.categories.filter((c) => c.id !== removedCat.id),
      prompts: prev.prompts.map((p) =>
        p.categoryId === removedCat.id ? { ...p, categoryId: nextCatId } : p,
      ),
    }));
    if (selectedCategoryId === removedCat.id) {
      setSelectedCategoryId(nextCatId ?? 'all');
    }
    setDeletingCat(null);

    toast(isAr ? `تم حذف أسطوانة «${removedCat.name}»` : `Removed disc "${removedCat.name}"`, {
      action: {
        label: isAr ? 'تراجع' : 'Undo',
        onClick: () => {
          commitSnapshot((prev) => {
            const hasCat = prev.categories.some((c) => c.id === removedCat.id);
            const nextCats = hasCat
              ? prev.categories
              : [...prev.categories, removedCat].sort((a, b) => a.order - b.order);
            return {
              ...prev,
              categories: nextCats,
              prompts: prev.prompts.map((p) =>
                affectedPromptIds.has(p.id) ? { ...p, categoryId: removedCat.id } : p,
              ),
            };
          });
          toast.success(isAr ? 'تمت استعادة الأسطوانة وبرومبتاتها' : 'Category disc restored');
        },
      },
    });
  };

  const handleExecutePrompt = ({
    prompt,
    finalText,
    model,
    usedValues,
    openExternal,
  }: {
    prompt: PromptItem;
    finalText: string;
    model?: AIModelDefinition;
    usedValues: Record<string, string>;
    openExternal: boolean;
  }) => {
    void writeClipboard(finalText);
    if (openExternal && model?.url && /^https?:\/\//i.test(model.url)) {
      window.open(model.url, '_blank', 'noopener,noreferrer');
    }

    const now = new Date().toISOString();
    commitSnapshot(
      (prev) => {
        const nextVarVals = { ...prev.recentVariableValues };
        for (const [k, raw] of Object.entries(usedValues)) {
          const val = raw.trim();
          if (!val || val === 'true' || val === 'false') continue;
          const key = k.toLowerCase();
          nextVarVals[key] = [val, ...(nextVarVals[key] ?? []).filter((x) => x !== val)].slice(
            0,
            3,
          );
        }

        const nextUsedModels =
          model?.id && !prev.settings.usedModelIds.includes(model.id)
            ? [...prev.settings.usedModelIds, model.id]
            : prev.settings.usedModelIds;

        const nextRecent = [
          { promptId: prompt.id, usedAt: now, modelId: model?.id },
          ...prev.recent.filter((r) => r.promptId !== prompt.id),
        ].slice(0, 25);

        return {
          ...prev,
          prompts: prev.prompts.map((p) =>
            p.id === prompt.id
              ? { ...p, useCount: p.useCount + 1, lastUsedAt: now }
              : p,
          ),
          recent: nextRecent,
          recentVariableValues: nextVarVals,
          settings: {
            ...prev.settings,
            usedModelIds: nextUsedModels,
          },
        };
      },
      { countEdit: false },
    );

    setLastActivePromptId(prompt.id);
    toast.success(isAr ? `تم نسخ «${prompt.title}»` : `Copied "${prompt.title}"`);
  };

  const handleQuickCopy = (prompt: PromptItem) => {
    const defaults = getInitialVariableValues(prompt.variables);
    const rendered = renderFinalPromptText(prompt.content, defaults, prompt.variables);
    const pref = snapshot?.models.find((m) => m.id === prompt.preferredModelId);
    handleExecutePrompt({
      prompt,
      finalText: rendered,
      model: pref,
      usedValues: defaults,
      openExternal: false,
    });
  };

  const handleDuplicatePrompt = (prompt: PromptItem) => {
    const now = new Date().toISOString();
    const copy: PromptItem = {
      ...prompt,
      id: `p-${Date.now()}`,
      title: isAr ? `${prompt.title} (نسخة)` : `${prompt.title} (Copy)`,
      isFavorite: false,
      useCount: 0,
      lastUsedAt: undefined,
      createdAt: now,
      updatedAt: now,
    };
    commitSnapshot((prev) => ({
      ...prev,
      prompts: [copy, ...prev.prompts],
    }));
    toast(isAr ? 'تم تكرار البرومبت' : 'Prompt duplicated');
  };

  const handleSavePrompt = (payload: {
    id?: string;
    title: string;
    description: string;
    content: string;
    categoryId: string | null;
    tags: string[];
    models: string[];
    preferredModelId?: string;
    variables: PromptVariable[];
  }) => {
    const now = new Date().toISOString();
    ensurePersistentStorageOnce();
    if (payload.id) {
      const previous = snapshotRef.current?.prompts.find((p) => p.id === payload.id);
      if (
        previous &&
        hasMeaningfulChange(previous, {
          title: payload.title,
          description: payload.description || undefined,
          content: payload.content,
          variables: payload.variables,
        })
      ) {
        const revision = createRevisionFromPrompt(previous);
        void promptHistoryRepository
          .list(previous.id)
          .then((list) => promptHistoryRepository.save(previous.id, pushRevision(list, revision)));
      }
      commitSnapshot((prev) => ({
        ...prev,
        prompts: prev.prompts.map((p) =>
          p.id === payload.id
            ? {
                ...p,
                title: payload.title,
                description: payload.description || undefined,
                content: payload.content,
                categoryId: payload.categoryId,
                tags: payload.tags,
                models: payload.models,
                preferredModelId: payload.preferredModelId,
                variables: payload.variables,
                updatedAt: now,
              }
            : p,
        ),
      }));
      toast.success(isAr ? 'تم حفظ التعديلات' : 'Prompt updated');
    } else {
      const created: PromptItem = {
        id: `p-${Date.now()}`,
        title: payload.title,
        description: payload.description || undefined,
        content: payload.content,
        categoryId: payload.categoryId,
        tags: payload.tags,
        models: payload.models,
        preferredModelId: payload.preferredModelId,
        variables: payload.variables,
        isFavorite: false,
        useCount: 0,
        createdAt: now,
        updatedAt: now,
      };
      commitSnapshot((prev) => ({
        ...prev,
        prompts: [created, ...prev.prompts],
      }));
      if (payload.categoryId) setSelectedCategoryId(payload.categoryId);
      toast.success(isAr ? 'تم حفظ البرومبت الجديد' : 'Prompt saved to vault');
    }
    setActiveNav('vault');
    setRoute({ view: 'shelf' });
  };

  const handleSaveDisc = (payload: {
    id?: string;
    name: string;
    discConfig: ShelfCategoryItem['discConfig'];
    bakedDataUrl: string;
  }) => {
    const now = new Date().toISOString();
    if (payload.id) {
      commitSnapshot((prev) => ({
        ...prev,
        categories: prev.categories.map((item) =>
          item.id === payload.id
            ? {
                ...item,
                name: payload.name,
                discConfig: payload.discConfig,
                bakedDataUrl: payload.bakedDataUrl,
                updatedAt: now,
              }
            : item,
        ),
      }));
      toast.success(isAr ? 'تم تحديث أسطوانة التصنيف' : 'Category disc updated');
    } else {
      const newId = `cat-${Date.now()}`;
      commitSnapshot((prev) => ({
        ...prev,
        categories: [
          ...prev.categories,
          {
            id: newId,
            name: payload.name,
            discConfig: payload.discConfig,
            bakedDataUrl: payload.bakedDataUrl,
            order: prev.categories.length,
            createdAt: now,
            updatedAt: now,
          },
        ],
      }));
      setSelectedCategoryId(newId);
      toast.success(isAr ? 'تمت إضافة أسطوانة جديدة إلى الرف' : 'New disc added to shelf');
    }
    setDiscModalOpen(false);
    setEditingCat(null);
  };

  const handleReorderCategories = useCallback(
    (fromIndex: number, toIndex: number) => {
      const current = snapshotRef.current;
      if (!current) return;
      const previousCategories = current.categories;
      const reordered = reorderCategoriesList(
        previousCategories,
        fromIndex,
        toIndex,
        new Date().toISOString(),
      );
      if (reordered === previousCategories) return;

      commitSnapshot((prev) => ({
        ...prev,
        categories: reorderCategoriesList(
          prev.categories,
          fromIndex,
          toIndex,
          new Date().toISOString(),
        ),
      }));

      const langAr = current.settings.language === 'ar';
      toast(langAr ? 'تم تحديث ترتيب الأسطوانات' : 'Disc order updated', {
        action: {
          label: langAr ? 'تراجع' : 'Undo',
          onClick: () => {
            commitSnapshot(
              (prev) => {
                // Re-apply previous order safely without losing any discs created/edited since
                const rank = new Map(previousCategories.map((c, idx) => [c.id, idx]));
                const restored = [...prev.categories].sort(
                  (a, b) => (rank.get(a.id) ?? 9999) - (rank.get(b.id) ?? 9999),
                );
                return {
                  ...prev,
                  categories: restored.map((c, idx) => ({ ...c, order: idx })),
                };
              },
              { countEdit: false },
            );
            toast.success(langAr ? 'تمت استعادة الترتيب السابق' : 'Previous disc order restored');
          },
        },
      });
    },
    [commitSnapshot],
  );

  const handleToggleFavorite = (promptId: string) => {
    commitSnapshot((prev) => ({
      ...prev,
      prompts: prev.prompts.map((p) =>
        p.id === promptId ? { ...p, isFavorite: !p.isFavorite } : p,
      ),
    }));
  };

  const handleUpdateThemePreference = (pref: ThemePreference) => {
    commitSnapshot((prev) => ({
      ...prev,
      settings: { ...prev.settings, themePreference: pref },
    }));
  };

  const handleUpdateViewMode = (nextView: ViewMode) => {
    commitSnapshot((prev) => ({
      ...prev,
      settings: { ...prev.settings, viewMode: nextView },
    }));
  };

  const handleToggleModelEnabled = (modelId: string) => {
    commitSnapshot((prev) => ({
      ...prev,
      models: prev.models.map((m) =>
        m.id === modelId ? { ...m, enabled: !m.enabled } : m,
      ),
    }));
  };

  const handleAddCustomModel = (
    name: string,
    url: string,
  ): { ok: true } | { ok: false; error: string } => {
    const parsed = validateCustomModelInput(name, url);
    if (!parsed.success) {
      return {
        ok: false,
        error: parsed.error.issues[0]?.message ?? 'Invalid model input',
      };
    }
    const cleanName = parsed.data.name;
    const cleanUrl = parsed.data.url;
    const slug =
      cleanName
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '') || `custom-${Date.now()}`;

    const existingModels = snapshotRef.current?.models ?? [];
    if (
      existingModels.some(
        (m) => m.id === slug || m.name.toLowerCase() === cleanName.toLowerCase(),
      )
    ) {
      return {
        ok: false,
        error: isAr ? 'هذا النموذج موجود بالفعل.' : 'A model with this name already exists.',
      };
    }

    const newModel: AIModelDefinition = {
      id: slug,
      name: cleanName,
      url: cleanUrl,
      shortCode: cleanName.slice(0, 4).toUpperCase(),
      color: '#168055',
      enabled: true,
      isCustom: true,
    };

    commitSnapshot((prev) => ({
      ...prev,
      models: [...prev.models, newModel],
    }));
    toast.success(isAr ? `تمت إضافة نموذج «${cleanName}»` : `Added model "${cleanName}"`);
    return { ok: true };
  };

  const handleDeleteCustomModel = (modelId: string) => {
    commitSnapshot((prev) => ({
      ...prev,
      models: prev.models.filter((m) => m.id !== modelId),
      prompts: prev.prompts.map((p) => ({
        ...p,
        models: p.models.filter((id) => id !== modelId),
        preferredModelId: p.preferredModelId === modelId ? undefined : p.preferredModelId,
      })),
    }));
    if (modelFilter === modelId) setModelFilter('all');
    toast(isAr ? 'تم حذف النموذج المخصّص' : 'Custom model removed');
  };

  const handleExportJson = async () => {
    if (!snapshot) return;
    const nowIso = new Date().toISOString();
    const dateStamp = nowIso.slice(0, 10);
    const updatedForExport: VaultSnapshot = {
      ...snapshot,
      settings: withBackupCompleted(snapshot.settings, nowIso),
    };
    const allHistory = await promptHistoryRepository.listAll();
    const history = pruneHistoryToPrompts(
      allHistory,
      snapshot.prompts.map((p) => p.id),
    );
    const json = serializeVaultToJson(updatedForExport, history);
    triggerFileDownload(json, `b-side-backup-${dateStamp}.json`, 'application/json');
    commitSnapshot((prev) => ({
      ...prev,
      settings: withBackupCompleted(prev.settings, nowIso),
    }));
    toast.success(isAr ? 'تم تصدير النسخة الاحتياطية (JSON)' : 'JSON backup exported');
  };

  const handleExportMarkdown = () => {
    if (!snapshot) return;
    const dateStamp = new Date().toISOString().slice(0, 10);
    const md = exportVaultToMarkdown(snapshot);
    triggerFileDownload(md, `b-side-archive-${dateStamp}.md`, 'text/markdown;charset=utf-8');
    commitSnapshot((prev) => ({
      ...prev,
      settings: { ...prev.settings, hasExportedBackup: true },
    }));
    toast.success(isAr ? 'تم تصدير المكتبة بصيغة Markdown' : 'Markdown archive exported');
  };

  const handleApplyImport = (
    incoming: VaultSnapshot,
    mode: 'merge' | 'replace',
    incomingHistory?: PromptHistoryMap,
  ) => {
    commitSnapshot(
      (prev) => (mode === 'merge' ? mergeVaultSnapshots(prev, incoming) : incoming),
      { countEdit: mode === 'merge' },
    );
    if (mode === 'merge') {
      if (incomingHistory && Object.keys(incomingHistory).length > 0) {
        void promptHistoryRepository
          .listAll()
          .then((current) =>
            promptHistoryRepository.replaceAll(mergeHistoryMaps(current, incomingHistory)),
          );
      }
    } else {
      void promptHistoryRepository.replaceAll(incomingHistory ?? {});
    }
    setSelectedCategoryId('all');
    exitSelectionMode();
    toast.success(
      mode === 'merge'
        ? isAr
          ? 'تم دمج النسخة الاحتياطية بأمان'
          : 'Backup merged safely'
        : isAr
          ? 'تم استبدال الخزنة بالنسخة الاحتياطية'
          : 'Vault replaced from backup',
    );
  };

  const handleResetToSample = () => {
    void promptHistoryRepository.clear();
    void vaultRepository.resetToSample().then((fresh) => {
      setSnapshot(fresh);
      setSelectedCategoryId('all');
      setLastActivePromptId(null);
      exitSelectionMode();
      toast(isAr ? 'تمت استعادة المكتبة النموذجية' : 'Sample vault restored');
    });
  };

  const handleClearAll = () => {
    void promptHistoryRepository.clear();
    void vaultRepository.clearAll().then((empty) => {
      setSnapshot(empty);
      setSelectedCategoryId('all');
      setLastActivePromptId(null);
      exitSelectionMode();
      toast(isAr ? 'تم إفراغ الخزنة بنجاح' : 'Vault cleared — ready for fresh prompts');
    });
  };

  const markOnboardingDone = () => {
    try {
      window.localStorage.setItem(ONBOARDING_DONE_KEY, '1');
    } catch {
      // Ignore storage restrictions
    }
  };

  const handleCompleteOnboarding = (selectedCategoryIds: string[]) => {
    markOnboardingDone();
    const current = snapshotRef.current;
    const lang = current?.settings.language ?? 'en';
    const themePref = current?.settings.themePreference ?? 'light';
    const curated = createCuratedVaultSnapshot(selectedCategoryIds, lang, themePref);

    if (onboardingReplay && current) {
      if (selectedCategoryIds.length > 0) {
        commitSnapshot((prev) => mergeVaultSnapshots(prev, curated), { countEdit: false });
      }
    } else {
      // First-time users shouldn't immediately get a "What's New" alert right after onboarding
      markReleaseSeen();
      snapshotRef.current = curated;
      setSnapshot(curated);
      void vaultRepository.save(curated);
    }
    setOnboardingOpen(false);
    setOnboardingReplay(false);
    setSelectedCategoryId('all');
    exitSelectionMode();
    setActiveNav('vault');
    setRoute({ view: 'shelf' });
  };

  const handleStartEmptyOnboarding = () => {
    markOnboardingDone();
    if (!onboardingReplay) markReleaseSeen();
    const current = snapshotRef.current;
    const empty = createEmptySnapshot(
      current?.settings.language ?? 'en',
      current?.settings.themePreference ?? 'light',
    );
    void promptHistoryRepository.clear();
    snapshotRef.current = empty;
    setSnapshot(empty);
    void vaultRepository.save(empty);
    setOnboardingOpen(false);
    setOnboardingReplay(false);
    setSelectedCategoryId('all');
    setLastActivePromptId(null);
    exitSelectionMode();
    setActiveNav('vault');
    setRoute({ view: 'shelf' });
  };

  const handleReplayWelcome = () => {
    exitSelectionMode();
    setOnboardingReplay(true);
    setOnboardingOpen(true);
  };

  const handleCloseReplayOnboarding = () => {
    markOnboardingDone();
    setOnboardingOpen(false);
    setOnboardingReplay(false);
  };

  return {
    snapshot,
    language,
    isAr,
    masterySummary,
    onboardingOpen,
    onboardingReplay,
    lastActivePromptId,
    setLastActivePromptId,
    discModalOpen,
    setDiscModalOpen,
    editingCat,
    setEditingCat,
    deletingCat,
    setDeletingCat,
    reassignTargetId,
    setReassignTargetId,
    deletingPrompt,
    setDeletingPrompt,
    loadPromptHistory,
    handleToggleLanguage,
    handleSnoozeReminder,
    handleBulkMoveToDisc,
    handleBulkToggleFavorite,
    handleBulkExport,
    handleConfirmBulkDelete,
    handleConfirmSingleDelete,
    handleConfirmCategoryDelete,
    handleExecutePrompt,
    handleQuickCopy,
    handleDuplicatePrompt,
    handleSavePrompt,
    handleSaveDisc,
    handleReorderCategories,
    handleToggleFavorite,
    handleUpdateThemePreference,
    handleUpdateViewMode,
    handleToggleModelEnabled,
    handleAddCustomModel,
    handleDeleteCustomModel,
    handleExportJson,
    handleExportMarkdown,
    handleApplyImport,
    handleResetToSample,
    handleClearAll,
    handleCompleteOnboarding,
    handleStartEmptyOnboarding,
    handleReplayWelcome,
    handleCloseReplayOnboarding,
  };
}
