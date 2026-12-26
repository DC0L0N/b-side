export interface InsertResult {
  inserted: boolean;
  copied: boolean;
  target: string | null;
}

/**
 * Host-specific ordered selectors for AI chat composers.
 * Every site evolves over time, so each entry lists resilient fallbacks.
 */
function findComposerForHost(host: string): { el: HTMLElement; label: string } | null {
  const candidates: Array<{ selector: string; label: string }> = [];

  if (host.includes('chatgpt.com') || host.includes('chat.openai.com')) {
    candidates.push(
      { selector: '#prompt-textarea[contenteditable="true"]', label: 'ChatGPT' },
      { selector: '#prompt-textarea', label: 'ChatGPT' },
      { selector: 'div.ProseMirror[contenteditable="true"]', label: 'ChatGPT' },
      { selector: 'textarea[placeholder]', label: 'ChatGPT' },
    );
  } else if (host.includes('claude.ai')) {
    candidates.push(
      { selector: 'div.ProseMirror[contenteditable="true"]', label: 'Claude' },
      { selector: 'fieldset [contenteditable="true"]', label: 'Claude' },
      { selector: '[contenteditable="true"][role="textbox"]', label: 'Claude' },
    );
  } else if (host.includes('gemini.google.com')) {
    candidates.push(
      { selector: 'rich-textarea .ql-editor[contenteditable="true"]', label: 'Gemini' },
      { selector: '.ql-editor[contenteditable="true"]', label: 'Gemini' },
      { selector: 'div[contenteditable="true"][role="textbox"]', label: 'Gemini' },
    );
  } else if (host.includes('perplexity.ai')) {
    candidates.push(
      { selector: '#ask-input[contenteditable="true"]', label: 'Perplexity' },
      { selector: 'textarea[placeholder*="Ask"]', label: 'Perplexity' },
      { selector: 'textarea', label: 'Perplexity' },
      { selector: '[contenteditable="true"]', label: 'Perplexity' },
    );
  } else if (host.includes('deepseek.com')) {
    candidates.push(
      { selector: '#chat-input', label: 'DeepSeek' },
      { selector: 'textarea', label: 'DeepSeek' },
    );
  }

  // Generic fallbacks (also works if a host tweaks IDs/classes)
  candidates.push(
    { selector: '[contenteditable="true"][role="textbox"]', label: 'Composer' },
    { selector: 'div.ProseMirror[contenteditable="true"]', label: 'Composer' },
    { selector: 'textarea:not([disabled]):not([readonly])', label: 'Composer' },
  );

  for (const { selector, label } of candidates) {
    const nodes = document.querySelectorAll<HTMLElement>(selector);
    for (const node of nodes) {
      const rect = node.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0 && !node.hasAttribute('aria-hidden')) {
        return { el: node, label };
      }
    }
  }
  return null;
}

function setNativeTextareaValue(el: HTMLTextAreaElement | HTMLInputElement, value: string) {
  const proto =
    el instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
  const descriptor = Object.getOwnPropertyDescriptor(proto, 'value');
  if (descriptor?.set) {
    descriptor.set.call(el, value);
  } else {
    el.value = value;
  }
  el.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'insertText', data: value }));
  el.dispatchEvent(new Event('change', { bubbles: true }));
}

function insertIntoContentEditable(el: HTMLElement, text: string): boolean {
  el.focus();
  const sel = window.getSelection();
  if (sel) {
    const range = document.createRange();
    range.selectNodeContents(el);
    range.collapse(false);
    sel.removeAllRanges();
    sel.addRange(range);
  }

  // Preferred path for ProseMirror (ChatGPT/Claude) and Quill (Gemini): preserves editor state.
  let ok = false;
  try {
    ok = document.execCommand('insertText', false, text);
  } catch {
    ok = false;
  }

  if (!ok) {
    try {
      const dt = new DataTransfer();
      dt.setData('text/plain', text);
      el.dispatchEvent(new ClipboardEvent('paste', { clipboardData: dt, bubbles: true, cancelable: true }));
      ok = (el.textContent ?? '').includes(text.slice(0, Math.min(16, text.length)));
    } catch {
      ok = false;
    }
  }

  if (!ok) {
    const existing = el.textContent?.trim() ? `${el.textContent}\n\n` : '';
    el.textContent = `${existing}${text}`;
    el.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'insertText', data: text }));
    ok = true;
  }
  return ok;
}

export async function copyToClipboardSafe(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', 'true');
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand('copy');
      ta.remove();
      return ok;
    } catch {
      return false;
    }
  }
}

/**
 * Inserts rendered prompt text into the active AI chat composer WITHOUT auto-submitting.
 * Always writes a backup copy to the clipboard so no prompt is ever lost.
 */
export async function insertPromptIntoActiveComposer(text: string): Promise<InsertResult> {
  const copied = await copyToClipboardSafe(text);
  const found = findComposerForHost(window.location.hostname);
  if (!found) {
    return { inserted: false, copied, target: null };
  }

  const { el, label } = found;
  if (el instanceof HTMLTextAreaElement || el instanceof HTMLInputElement) {
    el.focus();
    const existing = el.value.trim();
    const next = existing ? `${el.value.replace(/\s+$/, '')}\n\n${text}` : text;
    setNativeTextareaValue(el, next);
    el.setSelectionRange(next.length, next.length);
    return { inserted: true, copied, target: label };
  }

  if (el.isContentEditable) {
    const inserted = insertIntoContentEditable(el, text);
    return { inserted, copied, target: label };
  }

  return { inserted: false, copied, target: null };
}
