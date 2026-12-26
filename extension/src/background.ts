import { createSampleVaultSnapshot } from '../../src/core/sampleData';
import { vaultSnapshotSchema } from '../../src/core/validation/vaultSchema';
import { VAULT_STORAGE_KEY, saveExtensionSnapshot } from './shared/storage';

chrome.runtime.onInstalled.addListener(() => {
  void chrome.storage.local.get(VAULT_STORAGE_KEY).then((data) => {
    if (!data[VAULT_STORAGE_KEY]) {
      const sample = createSampleVaultSnapshot('en', 'light');
      void saveExtensionSnapshot(sample);
    }
  });
});

chrome.commands.onCommand.addListener((command) => {
  if (command !== 'toggle-palette') return;
  void chrome.tabs.query({ active: true, currentWindow: true }).then((tabs) => {
    const tabId = tabs[0]?.id;
    if (tabId !== undefined) {
      chrome.tabs.sendMessage(tabId, { type: 'TOGGLE_OVERLAY' }, () => {
        // Ignore unsupported pages where content script isn't injected
        void chrome.runtime.lastError;
      });
    }
  });
});

chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
  if (!msg || typeof msg !== 'object') return;
  if (msg.type === 'SYNC_VAULT') {
    const parsed = vaultSnapshotSchema.safeParse(msg.snapshot);
    if (!parsed.success) {
      sendResponse({ ok: false, error: 'Invalid vault snapshot' });
      return;
    }
    const syncedAt = new Date().toISOString();
    void saveExtensionSnapshot(parsed.data as typeof parsed.data & { version: 2 }, syncedAt)
      .then((saved) => {
        void chrome.action.setBadgeText({ text: '✓' });
        void chrome.action.setBadgeBackgroundColor({ color: '#184234' });
        setTimeout(() => void chrome.action.setBadgeText({ text: '' }), 1800);
        sendResponse({
          ok: true,
          promptCount: saved.prompts.length,
          categoryCount: saved.categories.length,
          syncedAt,
        });
      })
      .catch((err) => sendResponse({ ok: false, error: String(err) }));
    return true;
  }
});
