import { backupFileSchema } from '../../../src/core/validation/vaultSchema';

/**
 * Local-Only Sync Bridge injected strictly on Prompt Vault origins.
 * Marks `<html data-pv-extension="connected">` so Settings shows live connection status,
 * validates incoming snapshots with Zod, and forwards them to the MV3 service worker.
 */
document.documentElement.setAttribute('data-pv-extension', 'connected');
window.postMessage({ type: 'pv-extension-ready' }, window.location.origin);

window.addEventListener('message', (event) => {
  if (event.source !== window || event.origin !== window.location.origin) return;
  const payload = event.data as { type?: string; snapshot?: unknown } | null;
  if (!payload) return;

  if (payload.type === 'pv-extension-ping') {
    window.postMessage({ type: 'pv-extension-ready' }, window.location.origin);
    return;
  }

  if (payload.type !== 'pv-sync-vault') return;
  const parsed = backupFileSchema.safeParse(payload.snapshot);
  if (!parsed.success) {
    window.postMessage(
      {
        type: 'pv-sync-ack',
        ok: false,
        error: 'Validation failed: invalid Prompt Vault snapshot.',
      },
      window.location.origin,
    );
    return;
  }

  const { history: _ignored, ...cleanSnapshot } = parsed.data;
  chrome.runtime.sendMessage(
    { type: 'SYNC_VAULT', snapshot: cleanSnapshot },
    (resp?: { ok?: boolean; promptCount?: number; categoryCount?: number; syncedAt?: string; error?: string }) => {
      const runtimeErr = chrome.runtime.lastError;
      if (runtimeErr || !resp?.ok) {
        window.postMessage(
          {
            type: 'pv-sync-ack',
            ok: false,
            error: runtimeErr?.message ?? resp?.error ?? 'Sync failed',
          },
          window.location.origin,
        );
        return;
      }
      window.postMessage(
        {
          type: 'pv-sync-ack',
          ok: true,
          promptCount: resp.promptCount,
          categoryCount: resp.categoryCount,
          syncedAt: resp.syncedAt,
        },
        window.location.origin,
      );
    },
  );
});
