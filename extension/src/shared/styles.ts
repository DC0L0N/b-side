/**
 * Warm Editorial Frosted Glass styles scoped strictly inside the extension Shadow DOM.
 * Zero Tailwind leakage from ChatGPT / Claude / Gemini; supports Light (#FAF9F7) & Dark (#151412) + RTL/LTR.
 */
export const OVERLAY_CSS = `
  :host {
    all: initial;
    font-family: 'Inter', 'Segoe UI', system-ui, -apple-system, sans-serif;
  }

  .pv-root {
    --pv-bg: #faf9f7;
    --pv-glass: rgba(255, 255, 255, 0.88);
    --pv-glass-solid: #ffffff;
    --pv-subtle: rgba(235, 231, 224, 0.72);
    --pv-border: rgba(28, 25, 21, 0.11);
    --pv-border-strong: rgba(28, 25, 21, 0.18);
    --pv-text: #1c1a17;
    --pv-text-sec: #524d46;
    --pv-text-muted: #6d675f;
    --pv-ink: #1a1917;
    --pv-ink-contrast: #faf9f7;
    --pv-accent: #184234;
    --pv-status-bg: rgba(21, 94, 62, 0.1);
    --pv-status-text: #145338;
    --pv-shadow: 0 32px 72px -18px rgba(34, 28, 20, 0.28), 0 4px 16px -4px rgba(34, 28, 20, 0.1), inset 0 1px 0 rgba(255, 255, 255, 0.92);
    --pv-fab-shadow: 0 12px 30px -10px rgba(34, 28, 20, 0.28), 0 2px 6px rgba(34, 28, 20, 0.08);
    --pv-overlay-bg: rgba(28, 25, 21, 0.24);
    --pv-hover: rgba(28, 25, 21, 0.055);
    --pv-selected: rgba(28, 25, 21, 0.075);
    color: var(--pv-text);
    font-family: 'Inter', 'Segoe UI', system-ui, -apple-system, sans-serif;
    font-size: 13px;
    line-height: 1.5;
  }

  .pv-root[data-theme="dark"] {
    --pv-bg: #151412;
    --pv-glass: rgba(30, 28, 25, 0.92);
    --pv-glass-solid: #1f1d1a;
    --pv-subtle: rgba(46, 43, 38, 0.8);
    --pv-border: rgba(255, 248, 238, 0.1);
    --pv-border-strong: rgba(255, 248, 238, 0.19);
    --pv-text: #f4f1ea;
    --pv-text-sec: #bfb9ac;
    --pv-text-muted: #9e978b;
    --pv-ink: #f4f1ea;
    --pv-ink-contrast: #171513;
    --pv-accent: #3a8c6e;
    --pv-status-bg: rgba(52, 211, 153, 0.13);
    --pv-status-text: #6ee7b7;
    --pv-shadow: 0 36px 80px -18px rgba(0, 0, 0, 0.72), 0 6px 20px rgba(0, 0, 0, 0.35), inset 0 1px 0 rgba(255, 248, 238, 0.11);
    --pv-fab-shadow: 0 16px 34px -10px rgba(0, 0, 0, 0.6), inset 0 1px 0 rgba(255, 248, 238, 0.12);
    --pv-overlay-bg: rgba(10, 9, 8, 0.54);
    --pv-hover: rgba(255, 248, 238, 0.065);
    --pv-selected: rgba(255, 248, 238, 0.1);
  }

  .pv-root[dir="rtl"] {
    font-family: 'Thmanyah Sans', 'Segoe UI', Tahoma, system-ui, sans-serif;
  }

  *, *::before, *::after { box-sizing: border-box; }

  /* Subtle floating mini-pill button in viewport corner */
  .pv-fab {
    position: fixed;
    bottom: 22px;
    inset-inline-end: 22px;
    z-index: 2147483640;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 7px;
    height: 40px;
    padding: 0 13px 0 11px;
    border-radius: 9999px;
    border: 1px solid var(--pv-border-strong);
    background: var(--pv-glass);
    backdrop-filter: blur(18px) saturate(145%);
    -webkit-backdrop-filter: blur(18px) saturate(145%);
    box-shadow: var(--pv-fab-shadow);
    color: var(--pv-text);
    cursor: pointer;
    font: inherit;
    font-size: 12px;
    font-weight: 600;
    transition: transform 160ms cubic-bezier(0.22, 1, 0.36, 1), opacity 160ms ease;
    opacity: 0.92;
  }
  .pv-fab:hover { transform: translateY(-2px); opacity: 1; }
  .pv-fab:active { transform: scale(0.97); }
  .pv-fab-label { letter-spacing: -0.01em; }
  @media (max-width: 640px) {
    .pv-fab { bottom: 76px; inset-inline-end: 14px; padding: 0; width: 40px; }
    .pv-fab-label { display: none; }
  }

  /* Frosted Command Palette Backdrop & Modal */
  .pv-backdrop {
    position: fixed;
    inset: 0;
    z-index: 2147483645;
    display: flex;
    align-items: flex-start;
    justify-content: center;
    padding: 10vh 16px 24px;
    background: var(--pv-overlay-bg);
    backdrop-filter: blur(8px);
    -webkit-backdrop-filter: blur(8px);
    animation: pv-fade-in 150ms ease-out;
  }

  .pv-modal {
    width: 100%;
    max-width: 620px;
    max-height: 78vh;
    display: flex;
    flex-direction: column;
    overflow: hidden;
    border-radius: 24px;
    border: 1px solid var(--pv-border-strong);
    background: var(--pv-glass);
    backdrop-filter: blur(28px) saturate(155%);
    -webkit-backdrop-filter: blur(28px) saturate(155%);
    box-shadow: var(--pv-shadow);
    animation: pv-pop-in 190ms cubic-bezier(0.22, 1, 0.36, 1);
  }

  .pv-search-row {
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 14px 16px;
    border-bottom: 1px solid var(--pv-border);
  }

  .pv-search-input {
    flex: 1;
    min-width: 0;
    background: transparent;
    border: none;
    outline: none;
    color: var(--pv-text);
    font: inherit;
    font-size: 14px;
    font-weight: 500;
  }
  .pv-search-input::placeholder { color: var(--pv-text-muted); }

  .pv-kbd {
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    font-size: 10.5px;
    font-weight: 600;
    color: var(--pv-text-muted);
    border: 1px solid var(--pv-border-strong);
    border-radius: 7px;
    padding: 2px 6px;
    flex-shrink: 0;
  }

  .pv-icon-btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 30px;
    height: 30px;
    border-radius: 9999px;
    border: none;
    background: transparent;
    color: var(--pv-text-muted);
    cursor: pointer;
    flex-shrink: 0;
    font-size: 16px;
  }
  .pv-icon-btn:hover { background: var(--pv-hover); color: var(--pv-text); }

  .pv-cats {
    display: flex;
    align-items: center;
    gap: 6px;
    padding: 10px 14px;
    border-bottom: 1px solid var(--pv-border);
    overflow-x: auto;
    scrollbar-width: none;
  }
  .pv-cats::-webkit-scrollbar { display: none; }

  .pv-chip {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    height: 28px;
    padding: 0 11px;
    border-radius: 9999px;
    border: 1px solid var(--pv-border);
    background: transparent;
    color: var(--pv-text-sec);
    font: inherit;
    font-size: 12px;
    font-weight: 500;
    white-space: nowrap;
    cursor: pointer;
    flex-shrink: 0;
    transition: background 140ms ease, color 140ms ease, border-color 140ms ease;
  }
  .pv-chip:hover { background: var(--pv-hover); }
  .pv-chip[data-active="true"] {
    background: var(--pv-ink);
    border-color: var(--pv-ink);
    color: var(--pv-ink-contrast);
  }
  .pv-dot { width: 8px; height: 8px; border-radius: 9999px; flex-shrink: 0; }

  .pv-list {
    flex: 1;
    overflow-y: auto;
    padding: 8px;
    min-height: 180px;
    max-height: 50vh;
  }

  .pv-item {
    width: 100%;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    padding: 10px 12px;
    border-radius: 14px;
    border: none;
    background: transparent;
    color: var(--pv-text);
    text-align: start;
    cursor: pointer;
    font: inherit;
  }
  .pv-item:hover, .pv-item[data-selected="true"] { background: var(--pv-selected); }

  .pv-item-main { display: flex; align-items: center; gap: 10px; min-width: 0; flex: 1; }
  .pv-item-disc {
    width: 26px;
    height: 26px;
    border-radius: 9999px;
    display: flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
    border: 2px solid rgba(255, 255, 255, 0.5);
    box-shadow: 0 2px 6px rgba(0, 0, 0, 0.14);
  }
  .pv-item-disc::after {
    content: '';
    width: 6px;
    height: 6px;
    border-radius: 9999px;
    background: var(--pv-glass-solid);
  }
  .pv-item-title { font-size: 13.5px; font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .pv-item-desc { font-size: 11.5px; color: var(--pv-text-muted); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; margin-top: 1px; }
  .pv-badge {
    font-size: 10.5px;
    font-weight: 600;
    padding: 2px 8px;
    border-radius: 9999px;
    background: var(--pv-subtle);
    color: var(--pv-text-sec);
    white-space: nowrap;
    flex-shrink: 0;
  }

  .pv-empty {
    text-align: center;
    padding: 40px 20px;
    color: var(--pv-text-muted);
    font-size: 13px;
  }

  /* Inline Variable Runner View */
  .pv-runner {
    flex: 1;
    overflow-y: auto;
    padding: 16px;
    display: flex;
    flex-direction: column;
    gap: 14px;
  }
  .pv-runner-header {
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 12px 16px;
    border-bottom: 1px solid var(--pv-border);
  }
  .pv-back-btn {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    height: 30px;
    padding: 0 10px;
    border-radius: 9999px;
    border: 1px solid var(--pv-border);
    background: var(--pv-glass-solid);
    color: var(--pv-text-sec);
    font: inherit;
    font-size: 12px;
    font-weight: 500;
    cursor: pointer;
    flex-shrink: 0;
  }
  .pv-back-btn:hover { color: var(--pv-text); border-color: var(--pv-border-strong); }
  .pv-runner-title { font-family: 'Source Serif 4', Georgia, serif; font-size: 17px; font-weight: 600; flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }

  .pv-field { display: flex; flex-direction: column; gap: 6px; }
  .pv-label { display: flex; align-items: center; justify-content: space-between; font-size: 12px; font-weight: 600; color: var(--pv-text); }
  .pv-req { color: #e11d48; margin-inline-start: 3px; }
  .pv-input, .pv-textarea, .pv-select {
    width: 100%;
    border-radius: 12px;
    border: 1px solid var(--pv-border-strong);
    background: var(--pv-glass-solid);
    color: var(--pv-text);
    padding: 8px 11px;
    font: inherit;
    font-size: 13px;
    outline: none;
  }
  .pv-textarea { resize: vertical; min-height: 76px; font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 12px; }
  .pv-input:focus, .pv-textarea:focus, .pv-select:focus { border-color: var(--pv-ink); }

  .pv-recent-row { display: flex; flex-wrap: wrap; gap: 5px; }
  .pv-recent-chip {
    font: inherit;
    font-size: 11px;
    padding: 2px 8px;
    border-radius: 9999px;
    border: 1px solid var(--pv-border);
    background: var(--pv-subtle);
    color: var(--pv-text-sec);
    cursor: pointer;
    max-width: 180px;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .pv-recent-chip:hover { border-color: var(--pv-border-strong); color: var(--pv-text); }

  .pv-preview {
    border-radius: 14px;
    border: 1px solid var(--pv-border);
    background: var(--pv-glass-solid);
    padding: 12px;
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    font-size: 12px;
    line-height: 1.65;
    white-space: pre-wrap;
    word-break: break-word;
    max-height: 160px;
    overflow-y: auto;
    color: var(--pv-text-sec);
  }

  .pv-actions {
    display: flex;
    align-items: center;
    justify-content: flex-end;
    gap: 8px;
    padding: 12px 16px;
    border-top: 1px solid var(--pv-border);
  }
  .pv-btn-primary {
    height: 36px;
    padding: 0 18px;
    border-radius: 9999px;
    border: none;
    background: var(--pv-ink);
    color: var(--pv-ink-contrast);
    font: inherit;
    font-size: 12.5px;
    font-weight: 600;
    cursor: pointer;
    transition: transform 140ms ease;
  }
  .pv-btn-primary:active { transform: scale(0.97); }
  .pv-btn-secondary {
    height: 36px;
    padding: 0 14px;
    border-radius: 9999px;
    border: 1px solid var(--pv-border-strong);
    background: var(--pv-glass-solid);
    color: var(--pv-text);
    font: inherit;
    font-size: 12.5px;
    font-weight: 500;
    cursor: pointer;
  }
  .pv-btn-secondary:hover { border-color: var(--pv-ink); }

  .pv-footer {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 8px 16px;
    border-top: 1px solid var(--pv-border);
    font-size: 11px;
    color: var(--pv-text-muted);
  }

  .pv-toast {
    position: fixed;
    bottom: 24px;
    left: 50%;
    transform: translateX(-50%);
    z-index: 2147483647;
    padding: 9px 16px;
    border-radius: 9999px;
    border: 1px solid var(--pv-border-strong);
    background: var(--pv-glass);
    backdrop-filter: blur(20px);
    box-shadow: var(--pv-shadow);
    color: var(--pv-text);
    font-size: 12.5px;
    font-weight: 600;
    animation: pv-pop-in 180ms cubic-bezier(0.22, 1, 0.36, 1);
    white-space: nowrap;
  }

  @keyframes pv-fade-in { from { opacity: 0; } to { opacity: 1; } }
  @keyframes pv-pop-in { from { opacity: 0; transform: translateY(-6px) scale(0.97); } to { opacity: 1; transform: translateY(0) scale(1); } }
`;
