import { expect, test, type Page } from '@playwright/test';

async function waitForSplashClear(page: Page) {
  await expect(page.locator('[data-testid="vault-splash"]')).toHaveCount(0, { timeout: 6000 });
}

async function seedUnbackedEdits(page: Page, count: number, clearSnooze = true) {
  await page.evaluate(
    async ({ count, clearSnooze }) => {
      await new Promise<void>((resolve, reject) => {
        const openReq = indexedDB.open('prompt-vault-db');
        openReq.onerror = () => reject(openReq.error);
        openReq.onsuccess = () => {
          const db = openReq.result;
          const tx = db.transaction('vault_state', 'readwrite');
          const store = tx.objectStore('vault_state');
          const getReq = store.get('primary_snapshot_v3');
          getReq.onsuccess = () => {
            const snap = getReq.result;
            if (!snap) {
              db.close();
              reject(new Error('Missing snapshot'));
              return;
            }
            snap.settings.editsSinceBackup = count;
            if (clearSnooze) delete snap.settings.backupSnoozedUntil;
            store.put(snap, 'primary_snapshot_v3');
          };
          tx.oncomplete = () => {
            db.close();
            resolve();
          };
          tx.onerror = () => {
            db.close();
            reject(tx.error);
          };
        };
      });
    },
    { count, clearSnooze },
  );
}

test.describe('B-Side — Desktop E2E (1280×860)', () => {
  test('splash plays once per session, skips on reload, loads WebP discs cleanly', async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem('pv_onboarding_done_v1', '1'));
    const consoleErrors: string[] = [];
    const failedPngOr404: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });
    page.on('pageerror', (err) => consoleErrors.push(String(err)));
    page.on('response', (res) => {
      const url = res.url();
      if (res.status() === 404 || (/\/assets\/discs\/.*\.png/i.test(url) && res.status() < 400)) {
        failedPngOr404.push(`${res.status()} ${url}`);
      }
    });

    await page.goto('/');
    await expect(page.locator('[data-testid="vault-splash"]')).toBeVisible();
    await waitForSplashClear(page);

    expect(await page.evaluate(() => sessionStorage.getItem('pv_splash_seen_v1'))).toBe('1');

    // Verify all visible CD shelf images use dual-size WebP srcSet
    const discCheck = await page.evaluate(() => {
      const imgs = Array.from(document.querySelectorAll('section[aria-label] img'));
      return imgs.map((img) => {
        const el = img as HTMLImageElement;
        return {
          complete: el.complete,
          naturalWidth: el.naturalWidth,
          srcset: el.getAttribute('srcset') ?? '',
          currentSrc: el.currentSrc,
        };
      });
    });
    expect(discCheck.length).toBeGreaterThanOrEqual(6);
    for (const d of discCheck) {
      expect(d.complete).toBe(true);
      expect(d.naturalWidth).toBeGreaterThan(0);
      expect(d.srcset).toContain('-256.webp 256w');
      expect(d.srcset).toContain('.webp 512w');
      expect(d.currentSrc).toMatch(/\.webp$/i);
    }

    // Repeat reload in the same tab skips the 1.3s splash wait
    const t0 = Date.now();
    await page.reload();
    await expect(page.getByRole('heading', { name: 'All Prompts' })).toBeVisible();
    await waitForSplashClear(page);
    expect(Date.now() - t0).toBeLessThan(2000);

    expect(failedPngOr404).toEqual([]);
    expect(consoleErrors).toEqual([]);
  });

  test('SlidingCapsule pills never jump vertically across nav tabs or model filter', async ({ page }) => {
    await page.addInitScript(() => {
      sessionStorage.setItem('pv_splash_seen_v1', '1');
      localStorage.setItem('pv_onboarding_done_v1', '1');
    });
    await page.goto('/');
    await expect(page.getByRole('heading', { name: 'All Prompts' })).toBeVisible();

    const nav = page.locator('header nav');
    const measurePillDelta = async () =>
      page.evaluate(() => {
        const group = document.querySelector('[aria-label="Filter by AI model"]');
        if (!group) return null;
        const gRect = group.getBoundingClientRect();
        const pill = group.querySelector('span[aria-hidden="true"]');
        if (!pill) return null;
        const pRect = pill.getBoundingClientRect();
        return Math.abs(pRect.top - gRect.top - 4);
      });

    for (const tab of ['Favorites', 'Recent', 'Vault']) {
      await nav.getByRole('button', { name: tab }).click();
      await page.waitForTimeout(30);
      const d1 = await measurePillDelta();
      await page.waitForTimeout(120);
      const d2 = await measurePillDelta();
      if (d1 !== null) expect(d1).toBeLessThanOrEqual(1.5);
      if (d2 !== null) expect(d2).toBeLessThanOrEqual(1.5);
    }

    // Switch filter pills while staying on Vault
    const filterGroup = page.locator('[aria-label="Filter by AI model"]');
    for (const model of ['ChatGPT', 'Claude', 'All']) {
      await filterGroup.getByRole('button', { name: model }).click();
      await page.waitForTimeout(40);
      const d = await measurePillDelta();
      expect(d).not.toBeNull();
      expect(d!).toBeLessThanOrEqual(1.5);
    }
  });

  test('Prompt History records edits, diffs words, restores with Undo, and supports AR RTL', async ({
    page,
  }) => {
    await page.addInitScript(() => {
      sessionStorage.setItem('pv_splash_seen_v1', '1');
      localStorage.setItem('pv_onboarding_done_v1', '1');
    });
    await page.goto('/');
    await expect(page.getByRole('heading', { name: 'All Prompts' })).toBeVisible();

    // Open Code Reviewer -> Edit template
    const firstCard = page.locator('article').filter({ hasText: 'Code Reviewer' }).first();
    await firstCard.getByRole('button', { name: 'Prompt actions' }).click();
    await page.getByRole('menuitem', { name: 'Edit template' }).click();
    await expect(page.getByRole('heading', { name: 'Edit Prompt' })).toBeVisible();

    const textarea = page.locator('textarea').last();
    const original = await textarea.inputValue();
    const updated = original.replace('memory leaks,', 'concurrency hazards,') + ' Prioritize critical fixes.';
    await textarea.fill(updated);
    await page.getByRole('button', { name: 'Save prompt' }).click();
    await expect(page.getByRole('heading', { name: 'All Prompts' })).toBeVisible();

    // Re-open editor -> History
    await firstCard.getByRole('button', { name: 'Prompt actions' }).click();
    await page.getByRole('menuitem', { name: 'Edit template' }).click();
    await page.getByRole('button', { name: 'History' }).click();

    const diff = page.locator('[data-testid="history-diff"]');
    await expect(diff).toBeVisible();
    await expect(diff.locator('del')).toHaveCount(2);
    await expect(diff.locator('ins').first()).toContainText('concurrency');

    // Restore -> Undo toast
    await page.getByRole('button', { name: 'Restore' }).click();
    await expect(diff).toHaveCount(0);
    await expect(textarea).toHaveValue(original);

    const undoBtn = page.getByRole('button', { name: 'Undo' });
    await expect(undoBtn).toBeVisible();
    await undoBtn.click();
    await expect(textarea).toHaveValue(updated);

    // Switch to Arabic RTL and confirm History slides in from left edge with LTR diff badges
    await page.getByRole('button', { name: 'Cancel' }).click();
    await page.getByRole('button', { name: 'عربي', exact: true }).click();
    await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');

    await firstCard.getByRole('button', { name: 'خيارات البرومبت' }).click();
    await page.getByRole('menuitem', { name: 'تعديل القالب' }).click();
    await page.getByRole('button', { name: 'السجل' }).click();
    await expect(page.locator('[data-testid="history-diff"]')).toBeVisible();

    const sheetBox = await page.getByRole('dialog').boundingBox();
    expect(sheetBox).not.toBeNull();
    expect(sheetBox!.x).toBeLessThan(40);
  });

  test('Multi-Select, Command Palette, Backup Reminder, and Dark zero-flash hint', async ({ page }) => {
    await page.addInitScript(() => {
      sessionStorage.setItem('pv_splash_seen_v1', '1');
      localStorage.setItem('pv_onboarding_done_v1', '1');
    });
    await page.goto('/');
    await expect(page.getByRole('heading', { name: 'All Prompts' })).toBeVisible();

    // Multi-Select + Escape
    await page.getByRole('button', { name: 'Select' }).click();
    const firstCard = page.locator('article').first();
    await firstCard.click();
    await expect(firstCard).toHaveAttribute('data-selected', 'true');
    await page.keyboard.press('Escape');
    await expect(firstCard).not.toHaveAttribute('data-selected', 'true');

    // Command Palette (Ctrl+K)
    await page.keyboard.press('Control+k');
    await expect(page.getByRole('dialog')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog')).toHaveCount(0);

    // Backup reminder threshold -> snooze
    await seedUnbackedEdits(page, 25);
    await page.reload();
    const reminder = page.locator('[data-testid="backup-reminder"]');
    await expect(reminder).toBeVisible();
    await reminder.getByRole('button', { name: 'Later' }).click();
    await expect(reminder).toHaveCount(0);

    // Settings durable storage status + zero-flash dark mode hint
    await page.locator('header nav').getByRole('button', { name: 'Settings' }).click();
    await expect(page.locator('[data-testid="persist-status"]')).toBeVisible();

    await page.getByRole('button', { name: 'Switch to dark mode' }).click();
    await expect(page.locator('html')).toHaveClass(/dark/);
    expect(await page.evaluate(() => localStorage.getItem('pv_theme_hint'))).toBe('dark');

    await page.reload();
    const hadDarkOnLoad = await page.evaluate(() =>
      document.documentElement.classList.contains('dark'),
    );
    expect(hadDarkOnLoad).toBe(true);
  });

  test('category discs reorder via mouse drag (LTR & RTL), persist on reload, Undo, and support Alt+Arrow', async ({
    page,
  }) => {
    await page.addInitScript(() => {
      sessionStorage.setItem('pv_splash_seen_v1', '1');
      localStorage.setItem('pv_onboarding_done_v1', '1');
    });
    await page.goto('/');
    await expect(page.getByRole('heading', { name: 'All Prompts' })).toBeVisible();

    const getDiscOrder = () =>
      page.evaluate(() =>
        Array.from(document.querySelectorAll('[data-cat-disc-id]')).map((el) =>
          el.getAttribute('data-cat-disc-id'),
        ),
      );

    const initialOrder = await getDiscOrder();
    expect(initialOrder).toEqual([
      'cat-coding',
      'cat-writing',
      'cat-security',
      'cat-learning',
      'cat-design',
    ]);

    // Clean rail: category name only (no dot separator or count attached to the disc)
    expect((await page.getByTestId('disc-slide-cat-coding').innerText()).trim()).toBe('Coding');
    expect((await page.getByTestId('disc-slide-cat-design').innerText()).trim()).toBe('Design');
    await expect(page.getByTestId('shelf-prompt-count')).toHaveText('10 prompts');

    // Selecting Coding updates the muted count beside the section heading
    await page.getByTestId('disc-slide-cat-coding').locator('button').last().click();
    await expect(page.getByRole('heading', { name: 'Coding' })).toBeVisible();
    await expect(page.getByTestId('shelf-prompt-count')).toHaveText('6 prompts');
    await page.getByRole('button', { name: 'Show all' }).click();
    await expect(page.getByRole('heading', { name: 'All Prompts' })).toBeVisible();

    // Drag first disc (Coding) onto third disc (Security) using mouse
    const firstStage = page.getByTestId('disc-slide-cat-coding').locator('[data-disc-stage]');
    const thirdSlide = page.getByTestId('disc-slide-cat-security');
    const fromBox = (await firstStage.boundingBox())!;
    const toBox = (await thirdSlide.boundingBox())!;

    await page.mouse.move(fromBox.x + fromBox.width / 2, fromBox.y + fromBox.height / 2);
    await page.mouse.down();
    await page.mouse.move(toBox.x + toBox.width / 2, fromBox.y + fromBox.height / 2, { steps: 12 });

    // Confirm floating portal ghost renders while dragging and siblings shift cleanly
    await expect(page.getByTestId('disc-drag-ghost')).toBeVisible();
    await page.mouse.up();
    await expect(page.getByTestId('disc-drag-ghost')).toHaveCount(0);

    // Dragging must NOT toggle category filter (still on All Prompts)
    await expect(page.getByRole('heading', { name: 'All Prompts' })).toBeVisible();

    const afterLtrDrag = await getDiscOrder();
    expect(afterLtrDrag).toEqual([
      'cat-writing',
      'cat-security',
      'cat-coding',
      'cat-learning',
      'cat-design',
    ]);

    // Persists across full reload from IndexedDB
    await page.reload();
    await expect(page.getByRole('heading', { name: 'All Prompts' })).toBeVisible();
    expect(await getDiscOrder()).toEqual(afterLtrDrag);

    // Switch to Arabic RTL and drag Learning (index 3) to position 0 (before Writing)
    await page.getByRole('button', { name: 'عربي', exact: true }).click();
    await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
    await page.waitForTimeout(250);
    await expect(page.getByTestId('shelf-prompt-count')).toHaveText('10 برومبتات');

    const learningStage = page.getByTestId('disc-slide-cat-learning').locator('[data-disc-stage]');
    const writingSlide = page.getByTestId('disc-slide-cat-writing');
    const rtlFrom = (await learningStage.boundingBox())!;
    const rtlTo = (await writingSlide.boundingBox())!;

    await page.mouse.move(rtlFrom.x + rtlFrom.width / 2, rtlFrom.y + rtlFrom.height / 2);
    await page.mouse.down();
    await page.mouse.move(rtlTo.x + rtlTo.width / 2, rtlFrom.y + rtlFrom.height / 2, {
      steps: 12,
    });
    await expect(page.getByTestId('disc-drag-ghost')).toBeVisible();
    await page.mouse.up();

    const afterRtlDrag = await getDiscOrder();
    expect(afterRtlDrag).toEqual([
      'cat-learning',
      'cat-writing',
      'cat-security',
      'cat-coding',
      'cat-design',
    ]);

    // Undo toast restores previous order cleanly
    await page.getByRole('button', { name: 'تراجع' }).click();
    expect(await getDiscOrder()).toEqual(afterLtrDrag);

    // Keyboard Alt+ArrowRight in RTL moves visually right (toward index 0)
    const secStage = page.getByTestId('disc-slide-cat-security').locator('[data-disc-stage]');
    await secStage.focus();
    await page.keyboard.press('Alt+ArrowRight');
    expect(await getDiscOrder()).toEqual([
      'cat-security',
      'cat-writing',
      'cat-coding',
      'cat-learning',
      'cat-design',
    ]);
  });

  test('shelf sorting persists across reload and multi-tag dropdown filters with OR semantics', async ({
    page,
  }) => {
    await page.addInitScript(() => {
      sessionStorage.setItem('pv_splash_seen_v1', '1');
      localStorage.setItem('pv_onboarding_done_v1', '1');
      localStorage.setItem('bside_seen_release_id_v1', '2026-12-28-v0.5.0');
    });
    await page.goto('/');
    await expect(page.getByTestId('shelf-prompt-count')).toHaveText('10 prompts');

    // Open sort dropdown and choose Title (A–Z)
    await page.getByTestId('sort-menu-btn').click();
    await page.getByRole('menuitemradio', { name: 'Title (A–Z)' }).click();
    await expect(page.getByTestId('sort-menu-btn')).toContainText('A–Z');
    await expect(page.locator('article').first()).toContainText('API Schema Designer');
    expect(await page.evaluate(() => localStorage.getItem('bside_shelf_sort_v1'))).toBe(
      'title_asc',
    );

    // Reload preserves sort preference
    await page.reload();
    await expect(page.getByTestId('sort-menu-btn')).toContainText('A–Z');
    await expect(page.locator('article').first()).toContainText('API Schema Designer');

    // Open multi-tag dropdown: stays open across multiple selections (OR logic)
    await page.getByTestId('tag-filter-btn').click();
    const tagMenu = page.getByTestId('tag-filter-menu');
    await expect(tagMenu).toBeVisible();
    await tagMenu.getByRole('menuitemcheckbox', { name: /OWASP/ }).click();
    await expect(tagMenu).toBeVisible();
    await expect(page.getByTestId('shelf-prompt-count')).toHaveText('2 prompts');
    await tagMenu.getByRole('menuitemcheckbox', { name: /React/ }).click();
    await expect(page.getByTestId('shelf-prompt-count')).toHaveText('3 prompts');

    // Close menu and verify dismissible active chips + Clear all
    await page.keyboard.press('Escape');
    await expect(page.getByTestId('active-tag-chip-OWASP')).toBeVisible();
    await expect(page.getByTestId('active-tag-chip-React')).toBeVisible();
    await page.getByTestId('active-tag-chip-React').getByRole('button').click();
    await expect(page.getByTestId('shelf-prompt-count')).toHaveText('2 prompts');

    await page.getByTestId('tag-filter-btn').click();
    await page.getByTestId('tag-clear-all').click();
    await expect(page.getByTestId('shelf-prompt-count')).toHaveText('10 prompts');
  });
});
