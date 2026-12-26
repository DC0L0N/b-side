import type { PromptItem } from '../../../src/core/storage/types';
import {
  getInitialVariableValues,
  renderFinalPromptText,
} from '../../../src/modules/variables/variableParser';
import {
  PREFS_STORAGE_KEY,
  VAULT_STORAGE_KEY,
  getDiscAccentHex,
  loadExtensionState,
  resolveExtensionLanguage,
  resolveExtensionTheme,
  type ExtensionVaultState,
} from '../shared/storage';
import { copyToClipboardSafe, insertPromptIntoActiveComposer } from '../shared/composer';
import { escapeHtml, logoSvg } from '../shared/logo';
import { OVERLAY_CSS } from '../shared/styles';

const HOST_ID = 'prompt-vault-ext-root';

// Guard against duplicate injection
if (!document.getElementById(HOST_ID)) {
  const host = document.createElement('div');
  host.id = HOST_ID;
  document.documentElement.appendChild(host);

  const shadow = host.attachShadow({ mode: 'open' });
  const styleEl = document.createElement('style');
  styleEl.textContent = OVERLAY_CSS;
  shadow.appendChild(styleEl);

  const root = document.createElement('div');
  root.className = 'pv-root';
  shadow.appendChild(root);

  let state: ExtensionVaultState | null = null;
  let open = false;
  let query = '';
  let activeCategoryId = 'all';
  let selectedIndex = 0;
  let activePrompt: PromptItem | null = null;
  let varValues: Record<string, string> = {};
  let toastTimer: number | null = null;

  const isAr = () => (state ? resolveExtensionLanguage(state) === 'ar' : false);
  const theme = () => (state ? resolveExtensionTheme(state) : 'light');

  const syncHostAttrs = () => {
    root.dir = isAr() ? 'rtl' : 'ltr';
    root.setAttribute('data-theme', theme());
  };

  const getFilteredPrompts = (): PromptItem[] => {
    if (!state) return [];
    const q = query.trim().toLowerCase();
    const catMap = new Map(state.snapshot.categories.map((c) => [c.id, c.name]));
    return state.snapshot.prompts.filter((p) => {
      if (activeCategoryId !== 'all' && p.categoryId !== activeCategoryId) return false;
      if (!q) return true;
      const catName = p.categoryId ? catMap.get(p.categoryId) ?? '' : '';
      return (
        p.title.toLowerCase().includes(q) ||
        (p.description ?? '').toLowerCase().includes(q) ||
        p.tags.some((t) => t.toLowerCase().includes(q)) ||
        catName.toLowerCase().includes(q)
      );
    });
  };

  const showToast = (msg: string) => {
    const prev = root.querySelector('.pv-toast');
    if (prev) prev.remove();
    if (toastTimer) window.clearTimeout(toastTimer);
    const el = document.createElement('div');
    el.className = 'pv-toast';
    el.setAttribute('role', 'status');
    el.textContent = msg;
    root.appendChild(el);
    toastTimer = window.setTimeout(() => el.remove(), 2600);
  };

  const executeInsert = async (text: string, mode: 'insert' | 'copy', title: string) => {
    const ar = isAr();
    if (mode === 'copy') {
      const ok = await copyToClipboardSafe(text);
      closeOverlay();
      showToast(ok ? (ar ? `تم نسخ «${title}»` : `Copied "${title}"`) : ar ? 'تعذّر النسخ' : 'Copy failed');
      return;
    }
    const res = await insertPromptIntoActiveComposer(text);
    closeOverlay();
    if (res.inserted) {
      showToast(
        ar
          ? `تم الإدراج في ${res.target ?? 'المحادثة'} (ونُسخ للحافظة)`
          : `Inserted into ${res.target ?? 'composer'} (backup copied)`,
      );
    } else if (res.copied) {
      showToast(
        ar
          ? 'تم النسخ للحافظة — الصق بـ Ctrl+V'
          : 'Copied to clipboard — paste with Ctrl+V',
      );
    } else {
      showToast(ar ? 'تعذّر العثور على صندوق المحادثة' : 'Could not find chat composer');
    }
  };

  const openPrompt = (prompt: PromptItem) => {
    if (prompt.variables.length === 0) {
      void executeInsert(prompt.content, 'insert', prompt.title);
      return;
    }
    activePrompt = prompt;
    varValues = getInitialVariableValues(prompt.variables);
    render();
  };

  const openOverlay = () => {
    open = true;
    activePrompt = null;
    query = '';
    selectedIndex = 0;
    render();
    window.requestAnimationFrame(() => {
      const input = root.querySelector<HTMLInputElement>('.pv-search-input');
      input?.focus();
    });
  };

  const closeOverlay = () => {
    open = false;
    activePrompt = null;
    render();
  };

  const toggleOverlay = () => {
    if (open) closeOverlay();
    else openOverlay();
  };

  const renderFabHtml = (): string => {
    if (!state || !state.prefs.showFloatingButton || open) return '';
    const fill = theme() === 'dark' ? '#3a8c6e' : '#184234';
    return `<button type="button" class="pv-fab" data-action="open" title="Prompt Vault (Alt+P / Ctrl+Shift+K)" aria-label="Open Prompt Vault">
      ${logoSvg(18, fill)}
      <span class="pv-fab-label" dir="ltr">Vault</span>
    </button>`;
  };

  const renderListHtml = (): string => {
    if (!state) return '';
    const ar = isAr();
    const cats = state.snapshot.categories;
    const catMap = new Map(cats.map((c) => [c.id, c]));
    const items = getFilteredPrompts();
    if (selectedIndex >= items.length) selectedIndex = Math.max(0, items.length - 1);

    const fill = theme() === 'dark' ? '#3a8c6e' : '#184234';

    const catChips = [
      `<button type="button" class="pv-chip" data-cat="all" data-active="${activeCategoryId === 'all'}">${ar ? 'الكل' : 'All'}</button>`,
      ...cats.map((c) => {
        const dot = getDiscAccentHex(c.discConfig.presetId);
        return `<button type="button" class="pv-chip" data-cat="${escapeHtml(c.id)}" data-active="${activeCategoryId === c.id}">
          <span class="pv-dot" style="background:${dot}"></span>
          <bdi>${escapeHtml(c.name)}</bdi>
        </button>`;
      }),
    ].join('');

    const rows =
      items.length === 0
        ? `<div class="pv-empty">${ar ? 'لا توجد برومبتات مطابقة.' : 'No matching prompts found.'}</div>`
        : items
            .map((p, idx) => {
              const cat = p.categoryId ? catMap.get(p.categoryId) : undefined;
              const accent = getDiscAccentHex(cat?.discConfig.presetId);
              const badge =
                p.variables.length === 0
                  ? ar
                    ? 'إدراج فوري'
                    : 'Instant'
                  : ar
                    ? `${p.variables.length} متغيرات`
                    : `${p.variables.length} var${p.variables.length === 1 ? '' : 's'}`;
              return `<button type="button" class="pv-item" data-index="${idx}" data-prompt-id="${escapeHtml(p.id)}" data-selected="${idx === selectedIndex}">
                <span class="pv-item-main">
                  <span class="pv-item-disc" style="background:${accent}"></span>
                  <span style="min-width:0;flex:1">
                    <span class="pv-item-title" style="display:block"><bdi>${escapeHtml(p.title)}</bdi></span>
                    ${p.description ? `<span class="pv-item-desc" style="display:block"><bdi>${escapeHtml(p.description)}</bdi></span>` : ''}
                  </span>
                </span>
                <span class="pv-badge">${badge}</span>
              </button>`;
            })
            .join('');

    return `<div class="pv-backdrop" data-action="backdrop">
      <div class="pv-modal" role="dialog" aria-modal="true" aria-label="Prompt Vault">
        <div class="pv-search-row">
          ${logoSvg(20, fill)}
          <input
            type="text"
            class="pv-search-input"
            value="${escapeHtml(query)}"
            dir="${query.trim() ? 'auto' : ar ? 'rtl' : 'ltr'}"
            placeholder="${ar ? 'ابحث في برومبتاتك لإدراجها مباشرةً…' : 'Search your prompts to insert directly…'}"
          />
          <kbd class="pv-kbd" dir="ltr">ESC</kbd>
          <button type="button" class="pv-icon-btn" data-action="close" aria-label="${ar ? 'إغلاق' : 'Close'}">&times;</button>
        </div>
        <div class="pv-cats">${catChips}</div>
        <div class="pv-list">${rows}</div>
        <div class="pv-footer">
          <span>${ar ? '↑↓ للتنقل · Enter للإدراج' : '↑↓ navigate · ↵ insert'}</span>
          <span dir="ltr">Alt+P · Ctrl+Shift+K</span>
        </div>
      </div>
    </div>`;
  };

  const renderRunnerHtml = (prompt: PromptItem): string => {
    const ar = isAr();
    const recentMap = state?.snapshot.recentVariableValues ?? {};
    const previewText = renderFinalPromptText(prompt.content, varValues, prompt.variables);

    const fields = prompt.variables
      .map((v) => {
        const val = varValues[v.name] ?? '';
        const recents = (recentMap[v.name.toLowerCase()] ?? []).slice(0, 3);
        const label = escapeHtml(v.label || v.name.replace(/_/g, ' '));
        const recentHtml =
          recents.length > 0 && v.type !== 'boolean'
            ? `<div class="pv-recent-row">${recents
                .map(
                  (r) =>
                    `<button type="button" class="pv-recent-chip" data-var-chip="${escapeHtml(v.name)}" data-val="${escapeHtml(r)}"><bdi>${escapeHtml(r)}</bdi></button>`,
                )
                .join('')}</div>`
            : '';

        let control = '';
        if (v.type === 'textarea') {
          control = `<textarea class="pv-textarea" dir="${val.trim() ? 'auto' : ar ? 'rtl' : 'ltr'}" data-var="${escapeHtml(v.name)}" placeholder="${escapeHtml(v.description ?? '')}">${escapeHtml(val)}</textarea>`;
        } else if (v.type === 'select' && v.options && v.options.length > 0) {
          control = `<select class="pv-select" data-var="${escapeHtml(v.name)}">${v.options
            .map(
              (o) =>
                `<option value="${escapeHtml(o)}"${o === val ? ' selected' : ''}>${escapeHtml(o)}</option>`,
            )
            .join('')}</select>`;
        } else if (v.type === 'boolean') {
          control = `<select class="pv-select" data-var="${escapeHtml(v.name)}">
            <option value="true"${val === 'true' ? ' selected' : ''}>${ar ? 'نعم' : 'Yes'}</option>
            <option value="false"${val === 'false' ? ' selected' : ''}>${ar ? 'لا' : 'No'}</option>
          </select>`;
        } else {
          control = `<input class="pv-input" type="${v.type === 'number' ? 'number' : 'text'}" dir="${val.trim() ? 'auto' : ar ? 'rtl' : 'ltr'}" data-var="${escapeHtml(v.name)}" value="${escapeHtml(val)}" placeholder="${escapeHtml(v.description ?? '')}" />`;
        }

        return `<div class="pv-field">
          <div class="pv-label"><span><bdi>${label}</bdi>${v.required ? '<span class="pv-req">*</span>' : ''}</span></div>
          ${recentHtml}
          ${control}
        </div>`;
      })
      .join('');

    return `<div class="pv-backdrop" data-action="backdrop">
      <div class="pv-modal" role="dialog" aria-modal="true" aria-label="${escapeHtml(prompt.title)}">
        <div class="pv-runner-header">
          <button type="button" class="pv-back-btn" data-action="back">${ar ? '→ رجوع' : '← Back'}</button>
          <span class="pv-runner-title"><bdi>${escapeHtml(prompt.title)}</bdi></span>
          <button type="button" class="pv-icon-btn" data-action="close" aria-label="${ar ? 'إغلاق' : 'Close'}">&times;</button>
        </div>
        <div class="pv-runner">
          ${fields}
          <div class="pv-field">
            <div class="pv-label"><span>${ar ? 'معاينة النص النهائي' : 'Final preview'}</span></div>
            <div class="pv-preview" dir="auto">${escapeHtml(previewText)}</div>
          </div>
        </div>
        <div class="pv-actions">
          <button type="button" class="pv-btn-secondary" data-action="copy-only">${ar ? 'نسخ فقط' : 'Copy only'}</button>
          <button type="button" class="pv-btn-primary" data-action="insert-now">${ar ? 'إدراج في المحادثة' : 'Insert into chat'}</button>
        </div>
      </div>
    </div>`;
  };

  const render = () => {
    syncHostAttrs();
    const existingToast = root.querySelector('.pv-toast');
    if (!open) {
      root.innerHTML = renderFabHtml();
    } else if (activePrompt) {
      root.innerHTML = renderRunnerHtml(activePrompt);
    } else {
      root.innerHTML = renderListHtml();
    }
    if (existingToast) root.appendChild(existingToast);
    bindEvents();
  };

  const updateListOnly = () => {
    const listEl = root.querySelector('.pv-list');
    if (!listEl || !state) return;
    const ar = isAr();
    const catMap = new Map(state.snapshot.categories.map((c) => [c.id, c]));
    const items = getFilteredPrompts();
    if (selectedIndex >= items.length) selectedIndex = Math.max(0, items.length - 1);
    listEl.innerHTML =
      items.length === 0
        ? `<div class="pv-empty">${ar ? 'لا توجد برومبتات مطابقة.' : 'No matching prompts found.'}</div>`
        : items
            .map((p, idx) => {
              const cat = p.categoryId ? catMap.get(p.categoryId) : undefined;
              const accent = getDiscAccentHex(cat?.discConfig.presetId);
              const badge =
                p.variables.length === 0
                  ? ar
                    ? 'إدراج فوري'
                    : 'Instant'
                  : ar
                    ? `${p.variables.length} متغيرات`
                    : `${p.variables.length} var${p.variables.length === 1 ? '' : 's'}`;
              return `<button type="button" class="pv-item" data-index="${idx}" data-prompt-id="${escapeHtml(p.id)}" data-selected="${idx === selectedIndex}">
                <span class="pv-item-main">
                  <span class="pv-item-disc" style="background:${accent}"></span>
                  <span style="min-width:0;flex:1">
                    <span class="pv-item-title" style="display:block"><bdi>${escapeHtml(p.title)}</bdi></span>
                    ${p.description ? `<span class="pv-item-desc" style="display:block"><bdi>${escapeHtml(p.description)}</bdi></span>` : ''}
                  </span>
                </span>
                <span class="pv-badge">${badge}</span>
              </button>`;
            })
            .join('');
    bindItemClicks();
  };

  const bindItemClicks = () => {
    root.querySelectorAll<HTMLButtonElement>('.pv-item').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.promptId;
        const prompt = state?.snapshot.prompts.find((p) => p.id === id);
        if (prompt) openPrompt(prompt);
      });
    });
  };

  const bindEvents = () => {
    root.querySelector('[data-action="open"]')?.addEventListener('click', openOverlay);
    root.querySelector('[data-action="close"]')?.addEventListener('click', closeOverlay);
    root.querySelector('[data-action="back"]')?.addEventListener('click', () => {
      activePrompt = null;
      render();
      root.querySelector<HTMLInputElement>('.pv-search-input')?.focus();
    });
    root.querySelector('[data-action="backdrop"]')?.addEventListener('click', (e) => {
      if ((e.target as HTMLElement).dataset.action === 'backdrop') closeOverlay();
    });

    const searchInput = root.querySelector<HTMLInputElement>('.pv-search-input');
    if (searchInput) {
      searchInput.addEventListener('input', () => {
        query = searchInput.value;
        searchInput.dir = query.trim() ? 'auto' : isAr() ? 'rtl' : 'ltr';
        selectedIndex = 0;
        updateListOnly();
      });
      searchInput.addEventListener('keydown', (e) => {
        const items = getFilteredPrompts();
        if (e.key === 'ArrowDown') {
          e.preventDefault();
          selectedIndex = items.length ? (selectedIndex + 1) % items.length : 0;
          updateListOnly();
        } else if (e.key === 'ArrowUp') {
          e.preventDefault();
          selectedIndex = items.length ? (selectedIndex - 1 + items.length) % items.length : 0;
          updateListOnly();
        } else if (e.key === 'Enter' && items[selectedIndex]) {
          e.preventDefault();
          openPrompt(items[selectedIndex]);
        }
      });
    }

    root.querySelectorAll<HTMLButtonElement>('[data-cat]').forEach((chip) => {
      chip.addEventListener('click', () => {
        activeCategoryId = chip.dataset.cat ?? 'all';
        selectedIndex = 0;
        render();
        root.querySelector<HTMLInputElement>('.pv-search-input')?.focus();
      });
    });

    bindItemClicks();

    // Runner live bindings
    if (activePrompt) {
      const prompt = activePrompt;
      const updatePreview = () => {
        const pre = root.querySelector('.pv-preview');
        if (pre) pre.textContent = renderFinalPromptText(prompt.content, varValues, prompt.variables);
      };
      root.querySelectorAll<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>('[data-var]').forEach((el) => {
        const handler = () => {
          const name = el.dataset.var;
          if (!name) return;
          varValues[name] = el.value;
          updatePreview();
        };
        el.addEventListener('input', handler);
        el.addEventListener('change', handler);
      });
      root.querySelectorAll<HTMLButtonElement>('[data-var-chip]').forEach((chip) => {
        chip.addEventListener('click', () => {
          const name = chip.dataset.varChip;
          const val = chip.dataset.val ?? '';
          if (!name) return;
          varValues[name] = val;
          const field = root.querySelector<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>(`[data-var="${CSS.escape(name)}"]`);
          if (field) field.value = val;
          updatePreview();
        });
      });
      root.querySelector('[data-action="insert-now"]')?.addEventListener('click', () => {
        const finalText = renderFinalPromptText(prompt.content, varValues, prompt.variables);
        void executeInsert(finalText, 'insert', prompt.title);
      });
      root.querySelector('[data-action="copy-only"]')?.addEventListener('click', () => {
        const finalText = renderFinalPromptText(prompt.content, varValues, prompt.variables);
        void executeInsert(finalText, 'copy', prompt.title);
      });
    }
  };

  // Global keyboard shortcuts (Ctrl+Shift+K / Cmd+Shift+K / Alt+P) + Escape close
  window.addEventListener(
    'keydown',
    (e) => {
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        toggleOverlay();
        return;
      }
      if (e.altKey && !e.ctrlKey && !e.metaKey && e.key.toLowerCase() === 'p') {
        e.preventDefault();
        toggleOverlay();
        return;
      }
      if (e.key === 'Escape' && open) {
        e.preventDefault();
        e.stopPropagation();
        closeOverlay();
      }
    },
    true,
  );

  // Messages from background worker or toolbar popup
  if (typeof chrome !== 'undefined' && chrome.runtime?.onMessage) {
    chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
      if (!msg || typeof msg !== 'object') return;
      if (msg.type === 'TOGGLE_OVERLAY') {
        toggleOverlay();
        sendResponse({ ok: true, open });
      } else if (msg.type === 'OPEN_OVERLAY') {
        openOverlay();
        sendResponse({ ok: true });
      } else if (msg.type === 'INSERT_PROMPT_TEXT' && typeof msg.text === 'string') {
        void insertPromptIntoActiveComposer(msg.text).then((res) => {
          showToast(
            res.inserted
              ? isAr()
                ? `تم الإدراج في ${res.target ?? 'المحادثة'}`
                : `Inserted into ${res.target ?? 'composer'}`
              : isAr()
                ? 'تم النسخ للحافظة'
                : 'Copied to clipboard',
          );
          sendResponse(res);
        });
        return true;
      }
    });
  }

  // Live sync whenever Popup or Web App updates vault/preferences
  if (typeof chrome !== 'undefined' && chrome.storage?.onChanged) {
    chrome.storage.onChanged.addListener((changes, areaName) => {
      if (areaName !== 'local') return;
      if (changes[VAULT_STORAGE_KEY] || changes[PREFS_STORAGE_KEY]) {
        void loadExtensionState().then((next) => {
          state = next;
          render();
        });
      }
    });
  }

  // Initial load
  void loadExtensionState().then((loaded) => {
    state = loaded;
    render();
  });
}
