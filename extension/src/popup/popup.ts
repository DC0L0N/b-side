import { backupFileSchema } from '../../../src/core/validation/vaultSchema';
import {
  isSupportedAiUrl,
  loadExtensionState,
  resolveExtensionLanguage,
  resolveExtensionTheme,
  saveExtensionPrefs,
  saveExtensionSnapshot,
  type ExtensionVaultState,
} from '../shared/storage';
import { copyToClipboardSafe } from '../shared/composer';
import { escapeHtml, logoSvg } from '../shared/logo';

const appEl = document.getElementById('app')!;
let state: ExtensionVaultState;
let query = '';
let statusMsg = '';
let statusErr = false;

function formatSyncTime(iso: string | undefined, ar: boolean): string {
  if (!iso) return ar ? 'بيانات نموذجية' : 'Sample vault';
  const t = Date.parse(iso);
  if (!Number.isFinite(t)) return '';
  return new Intl.DateTimeFormat(ar ? 'ar' : 'en', {
    dateStyle: 'short',
    timeStyle: 'short',
  }).format(t);
}

function render() {
  const ar = resolveExtensionLanguage(state) === 'ar';
  const theme = resolveExtensionTheme(state);
  document.documentElement.dir = ar ? 'rtl' : 'ltr';
  document.documentElement.lang = ar ? 'ar' : 'en';
  document.body.setAttribute('data-theme', theme);

  const q = query.trim().toLowerCase();
  const prompts = state.snapshot.prompts
    .filter((p) =>
      q
        ? p.title.toLowerCase().includes(q) ||
          (p.description ?? '').toLowerCase().includes(q) ||
          p.tags.some((t) => t.toLowerCase().includes(q))
        : true,
    )
    .slice(0, 12);

  const fill = theme === 'dark' ? '#3a8c6e' : '#184234';

  appEl.innerHTML = `
    <div class="header">
      <div class="brand">${logoSvg(20, fill)}<span>Prompt Vault</span></div>
      <div class="utils">
        <button type="button" class="pill-sm" id="btn-theme">${theme === 'dark' ? '☀' : '☾'}</button>
        <button type="button" class="pill-sm" id="btn-lang">${ar ? 'EN' : 'عربي'}</button>
      </div>
    </div>

    <div class="status">
      <span>${state.snapshot.prompts.length} ${ar ? 'برومبت' : 'prompts'} · ${state.snapshot.categories.length} ${ar ? 'أسطوانات' : 'discs'}</span>
      <span dir="ltr">${escapeHtml(formatSyncTime(state.prefs.lastSyncedAt, ar))}</span>
    </div>

    <button type="button" class="open-btn" id="btn-open">${ar ? 'فتح النافذة داخل الصفحة (Alt+P)' : 'Open Overlay in Active Tab (Alt+P)'}</button>

    <input type="text" class="search" id="inp-search" value="${escapeHtml(query)}" dir="${query.trim() ? 'auto' : ar ? 'rtl' : 'ltr'}" placeholder="${ar ? 'ابحث للإدراج أو النسخ السريع…' : 'Search to insert or copy…'}" />

    <div class="list" id="prompt-list">
      ${
        prompts.length === 0
          ? `<div class="hint" style="padding:18px 0">${ar ? 'لا توجد نتائج.' : 'No matching prompts.'}</div>`
          : prompts
              .map(
                (p) => `<button type="button" class="item" data-pid="${escapeHtml(p.id)}">
                  <span class="item-t"><bdi>${escapeHtml(p.title)}</bdi></span>
                  <span class="item-m">${p.variables.length === 0 ? (ar ? 'نسخ/إدراج' : 'Insert') : `${p.variables.length} var`}</span>
                </button>`,
              )
              .join('')
      }
    </div>

    <label class="toggle-row">
      <span>${ar ? 'إظهار الزر العائم في مواقع الذكاء' : 'Show floating button on AI sites'}</span>
      <input type="checkbox" id="chk-fab" ${state.prefs.showFloatingButton ? 'checked' : ''} />
    </label>

    <div class="row2">
      <button type="button" class="btn-out" id="btn-import">${ar ? 'استيراد JSON' : 'Import JSON'}</button>
      <button type="button" class="btn-out" id="btn-export">${ar ? 'تصدير JSON' : 'Export JSON'}</button>
      <input type="file" id="inp-file" accept=".json,application/json" style="display:none" />
    </div>

    ${statusMsg ? `<div class="msg ${statusErr ? 'err' : ''}">${escapeHtml(statusMsg)}</div>` : ''}
    <div class="hint">${ar ? 'يعمل على ChatGPT وClaude وGemini وPerplexity وDeepSeek' : 'Works on ChatGPT, Claude, Gemini, Perplexity & DeepSeek'}</div>
  `;

  document.getElementById('btn-theme')?.addEventListener('click', () => {
    void saveExtensionPrefs({ themeOverride: theme === 'dark' ? 'light' : 'dark' }).then((p) => {
      state.prefs = p;
      render();
    });
  });

  document.getElementById('btn-lang')?.addEventListener('click', () => {
    void saveExtensionPrefs({ languageOverride: ar ? 'en' : 'ar' }).then((p) => {
      state.prefs = p;
      render();
    });
  });

  document.getElementById('chk-fab')?.addEventListener('change', (e) => {
    const checked = (e.target as HTMLInputElement).checked;
    void saveExtensionPrefs({ showFloatingButton: checked }).then((p) => {
      state.prefs = p;
    });
  });

  document.getElementById('btn-open')?.addEventListener('click', () => {
    void chrome.tabs.query({ active: true, currentWindow: true }).then((tabs) => {
      const tab = tabs[0];
      if (!tab?.id || !isSupportedAiUrl(tab.url)) {
        statusErr = true;
        statusMsg = ar
          ? 'افتح ChatGPT أو Claude أو Gemini أولاً'
          : 'Open ChatGPT, Claude, Gemini, Perplexity or DeepSeek first';
        render();
        return;
      }
      chrome.tabs.sendMessage(tab.id, { type: 'OPEN_OVERLAY' }, () => {
        void chrome.runtime.lastError;
        window.close();
      });
    });
  });

  const searchInp = document.getElementById('inp-search') as HTMLInputElement | null;
  searchInp?.addEventListener('input', () => {
    query = searchInp.value;
    const pos = searchInp.selectionStart ?? query.length;
    render();
    const next = document.getElementById('inp-search') as HTMLInputElement | null;
    next?.focus();
    next?.setSelectionRange(pos, pos);
  });

  document.querySelectorAll<HTMLButtonElement>('[data-pid]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const p = state.snapshot.prompts.find((x) => x.id === btn.dataset.pid);
      if (!p) return;
      void chrome.tabs.query({ active: true, currentWindow: true }).then(async (tabs) => {
        const tab = tabs[0];
        if (tab?.id && isSupportedAiUrl(tab.url) && p.variables.length === 0) {
          chrome.tabs.sendMessage(tab.id, { type: 'INSERT_PROMPT_TEXT', text: p.content }, () => {
            void chrome.runtime.lastError;
            window.close();
          });
        } else if (tab?.id && isSupportedAiUrl(tab.url) && p.variables.length > 0) {
          chrome.tabs.sendMessage(tab.id, { type: 'OPEN_OVERLAY' }, () => {
            void chrome.runtime.lastError;
            window.close();
          });
        } else {
          await copyToClipboardSafe(p.content);
          statusErr = false;
          statusMsg = ar ? `تم نسخ «${p.title}»` : `Copied "${p.title}"`;
          render();
        }
      });
    });
  });

  const fileInp = document.getElementById('inp-file') as HTMLInputElement | null;
  document.getElementById('btn-import')?.addEventListener('click', () => fileInp?.click());
  fileInp?.addEventListener('change', async () => {
    const file = fileInp.files?.[0];
    if (!file) return;
    try {
      const raw = JSON.parse(await file.text());
      const parsed = backupFileSchema.safeParse(raw);
      if (!parsed.success) {
        statusErr = true;
        statusMsg = ar ? 'ملف JSON غير صالح' : 'Invalid Prompt Vault JSON backup';
        render();
        return;
      }
      const { history: _ignored, ...clean } = parsed.data;
      const saved = await saveExtensionSnapshot(clean as typeof state.snapshot);
      state = await loadExtensionState();
      state.snapshot = saved;
      statusErr = false;
      statusMsg = ar
        ? `تم استيراد ${saved.prompts.length} برومبت`
        : `Imported ${saved.prompts.length} prompts`;
      render();
    } catch {
      statusErr = true;
      statusMsg = ar ? 'تعذّر قراءة الملف' : 'Could not parse JSON file';
      render();
    }
  });

  document.getElementById('btn-export')?.addEventListener('click', () => {
    const json = JSON.stringify(state.snapshot, null, 2);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `prompt-vault-ext-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  });
}

void loadExtensionState().then((loaded) => {
  state = loaded;
  render();
});
