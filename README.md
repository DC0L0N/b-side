<div align="center">
  <img src="./public/logo.svg" alt="B-Side Logo" width="64" height="64" />
  <h1>B-Side</h1>
  <p><strong>Don't rewrite that prompt. Again. — Press it once. Run it anywhere.</strong></p>
  <p>Tactile, local-first, bilingual (<code>EN</code> LTR / <code>AR</code> RTL) AI Prompt Studio &amp; Chrome MV3 Extension</p>
  <p>
    <a href="https://b-side-alpha.vercel.app/"><strong>Live Demo</strong></a> ·
    <a href="https://github.com/DC0L0N/b-side/actions/workflows/ci.yml">CI Status</a>
  </p>
  <p>
    <a href="https://github.com/DC0L0N/b-side/actions/workflows/ci.yml"><img src="https://github.com/DC0L0N/b-side/actions/workflows/ci.yml/badge.svg?branch=main" alt="CI Status" /></a>
    <a href="https://b-side-alpha.vercel.app/"><img src="https://img.shields.io/badge/Live_Demo-Vercel-184234?style=flat-square" alt="Live Demo on Vercel" /></a>
    <img src="https://img.shields.io/badge/React-19-184234?style=flat-square" alt="React 19" />
    <img src="https://img.shields.io/badge/TypeScript-5.8-184234?style=flat-square" alt="TypeScript 5.8" />
    <img src="https://img.shields.io/badge/Chrome_Extension-MV3-184234?style=flat-square" alt="Chrome MV3" />
    <img src="https://img.shields.io/badge/Accessibility-WCAG_2.1_AA_(0_axe_issues)-184234?style=flat-square" alt="WCAG 2.1 AA" />
    <img src="https://img.shields.io/badge/License-MIT-1a1917?style=flat-square" alt="MIT License" />
  </p>
</div>

---

**B-Side** replaces disposable chat notes and generic SaaS dashboards with a calm, personal, **100% local-first** prompt studio built around **Warm Editorial Frosted Glassmorphism** (`#FAF9F7` / `#151412`) and physical **Compact Discs (CDs)** for categories — paired with a **Shadow-DOM Chrome Extension (MV3)** that injects rendered `{{variable}}` prompts straight into **ChatGPT, Claude, Gemini, Perplexity, and DeepSeek**.

Zero accounts. Zero cloud lock-in. Zero telemetry.

---

## نظرة عامة بالعربية

**B-Side** (*لا تكتب نفس البرومبت. مرتين. — احفظه مرة. وأطلقه في أي نموذج.*) هو استوديو شخصي محلي بالكامل (`Local-First`) لإدارة قوالب البرومبتات باللغتين **العربية (`RTL`) والإنجليزية (`LTR`)**، مصمَّم بهوية تحريرية دافئة مستوحاة من الزجاج المصنفر والأسطوانات المدمجة (`Compact Discs`) بعيداً عن قوالب الذكاء الاصطناعي المكررة:

- **ترحيب تفاعلي بحافظة أسطوانات زجاجية (`BsideOnboarding`):** حافظة زجاجية مصنفرة تتفتّح كمروحة ثلاثية الأبعاد لاختيار أسطوانات البداية أو البدء برف فارغ.
- **رف أسطوانات ملموس واستوديو طباعة أغلفة (`HTML5 Canvas 2D`):** تخصيص أغلفة التصنيفات بصور مخصّصة وخدوش مجهرية وحبر مطفأ وتصدير `PNG` شفاف بدقة `2048×2048`.
- **محرّك متغيرات ذكي (`{{variable}}` / `{{المتغير}}`) وسجل إصدارات (`السجل`):** حفظ آخر `10` حالات لكل برومبت في مخزن `IndexedDB` مستقل مع **مقارنة كلمات (`Word-Level Diff`)** واستعادة فورية مع `Undo`.
- **إضافة Chrome (`Manifest V3`) مدمجة:** نافذة أوامر زجاجية معزولة بـ `Shadow DOM` (`41.5 kB` فقط) تفتح بـ `Alt+P` أو `Ctrl+Shift+K` فوق **ChatGPT وClaude وGemini وPerplexity وDeepSeek** لتعبئة المتغيرات وإدراج النص مباشرةً دون مغادرة المحادثة.

---

## Visual Tour

### Frosted Disc Sleeve Welcome & Warm Editorial Shelf (`#FAF9F7` / `#151412`)

| Frosted CD Sleeve Onboarding | Warm Editorial Light (`AR` RTL) |
| --- | --- |
| ![B-Side Frosted Sleeve Welcome](./docs/screenshots/bside-onboarding-open.png) | ![B-Side Light Mode](./docs/screenshots/vault-light-ar.png) |

| Warm Charcoal Dark (`AR` RTL) | Chrome Extension (MV3) Overlay |
| --- | --- |
| ![B-Side Dark Mode](./docs/screenshots/vault-dark-ar.png) | ![B-Side Chrome Extension Overlay](./docs/screenshots/chrome-extension-overlay.png) |

---

## Key Capabilities

- **Tactile Frosted CD Sleeve Onboarding (`BsideOnboarding`)**
  - Interactive frosted-glass sleeve with subtle 3D flap tilt (`rotateX`) fanning open 5 starter discs (`Coding`, `Writing`, `Security`, `Learning`, `Design`), responsive narrower arc on `375px` mobile, non-intrusive first-visit detection (`pv_onboarding_done_v1`), and a non-destructive **Replay welcome** trigger in Settings.
- **Photorealistic Category Discs & HTML5 Canvas 2D Cover Studio**
  - Dual-size responsive `WebP` disc presets (`256w` + `512w` `srcSet`, `630 kB` total across 24 assets — `-88%` vs PNG) on a touch/wheel/RTL-native `Swiper` shelf.
  - Interactive **Canvas 2D Composer** (`src/modules/discs/discCanvasEngine.ts`): pan, zoom, rotate custom cover art, dial micro-scratches, silkscreen matte grain, polycarbonate specular sheen, retro audio catalog metadata, and export true-alpha `2048×2048` PNGs with `destination-out` punched spindle holes.
- **Typed `{{variable}}` Runner & Smart Editor**
  - Supports Latin and Arabic tokens (`{{role}}`, `{{المستلم}}`) with `text`, `textarea`, `select`, `number`, and `boolean` controls, one-click **Recent Value** chips, live highlighted output assembly, and a subtle **Craft Ring** completeness indicator.
- **Per-Prompt Revision History (`History` / `السجل`) & Word-Level Diff**
  - Dedicated `prompt_history` `IndexedDB` object store retains up to **10 revisions per prompt** on meaningful content/title/variable changes without bloating the primary snapshot.
  - Slide-over diff sheet highlights word-level additions and deletions (LCS word diff supporting Latin & Arabic) with one-click **Restore + Sonner Undo**.
- **Durable Local Persistence & Zod v4 Portable Backups**
  - Serialized `IndexedDB` write queues (`IndexedDbVaultAdapter` + `PromptHistoryRepository`), automatic `navigator.storage.persist()` protection request, and a calm hybrid backup reminder capsule (after `25` unbacked edits or `7` days).
  - Export/import **JSON backups** (including optional revision history) validated strictly through **Zod v4** (blocking `javascript:` URLs and `data:image/svg+xml` payloads) with an explicit **Merge vs. Replace** conflict resolution modal, plus Obsidian-friendly **Markdown** export.
- **Chrome Extension (`Manifest V3`)**
  - Self-contained classic IIFE scripts built into `dist-extension/` (`content-overlay.js` is `41.5 kB` with zero React runtime overhead and full Shadow DOM CSS isolation).
  - Local 1-click **Sync now** bridge from the web app (`Settings → Chrome Extension`) or standalone JSON import inside the toolbar popup.
- **Performance & Accessibility Crafted**
  - Route & modal code-splitting (`React.lazy` + idle prefetching + Vite `manualChunks`): initial app entry chunk is **`~106 kB`** (`~30 kB` gzip) with zero chunk warnings.
  - Verified with **Vitest** unit tests, **Playwright** E2E tests across `1280×860` desktop and `375×812` mobile (`EN` LTR & `AR` RTL), and **`axe-core` WCAG 2.1 AA** audits (**`0` violations** across Light, Dark, and Onboarding surfaces).

---

## Architecture

```text
b-side/
├── src/
│   ├── app/
│   │   ├── App.tsx                        # Slim composition root, routing & lazy boundaries
│   │   ├── hooks/
│   │   │   ├── useVaultController.ts      # Pure StrictMode state commits, CRUD, onboarding & Undo
│   │   │   └── useBulkSelection.ts        # Multi-select & Shift+Click range selection
│   │   ├── components/
│   │   │   ├── ShelfToolbar.tsx           # Section heading, disc actions, model/view capsules
│   │   │   ├── BulkActionDock.tsx         # Viewport-fixed frosted multi-select action dock
│   │   │   ├── FloatingShelfPills.tsx     # Hybrid backup reminder & quick-resume capsules
│   │   │   └── VaultConfirmDialogs.tsx    # Radix Dialog confirmations with reassignment
│   │   └── utils/vaultHelpers.ts          # Clipboard, file download & theme helpers
│   ├── components/
│   │   ├── onboarding/BsideOnboarding.tsx # Frosted 3D-flap fan-out CD sleeve welcome screen
│   │   ├── layout/                        # StudioHeader, CommandPalette (cmdk), VaultSplashScreen
│   │   └── ui/                            # SlidingCapsule (Framer Motion LayoutGroup), CraftRing
│   ├── core/
│   │   ├── storage/                       # types.ts, indexedDbAdapter.ts, persistence.ts
│   │   ├── validation/vaultSchema.ts      # Strict Zod v4 schemas & URL/image guards
│   │   ├── export/vaultExporter.ts        # JSON conflict stats, safe Merge & Markdown archive
│   │   └── sampleData.ts                  # Curated bilingual sample vault & starter pressings
│   └── modules/
│       ├── backup/backupReminder.ts       # 25-edit / 7-day hybrid reminder & 3-day snooze
│       ├── discs/                         # CompactDisc (WebP srcSet), Swiper DiscShelf, Canvas 2D studio
│       ├── history/                       # historyModel, wordDiff (AR/EN LCS), PromptHistoryPanel
│       ├── prompts/                       # PromptDeckGrid (Cards + List), PromptEditorView
│       ├── variables/                     # variableParser (AR/EN {{tokens}}), PromptRunnerView
│       ├── gamification/engine.ts         # Craft score & 6 quiet Vault Mastery milestones
│       └── settings/SettingsMasteryView.tsx
├── extension/                             # Chrome Extension (Manifest V3) sharing core parsers & Zod
│   ├── public/                            # manifest.json & icons (16/32/48/128)
│   └── src/                               # Shadow DOM overlay, composer inserter, bridge, worker, popup
├── e2e/                                   # Playwright desktop (1280px), mobile (375px), onboarding & axe specs
└── scripts/build-extension.mjs            # Programmatic Vite IIFE + popup MV3 builder
```

---

## Getting Started

### 1. Web Studio

```bash
npm install
npm run dev
```

### 2. Chrome / Edge Extension (MV3)

```bash
npm run build:extension
```

1. Open `chrome://extensions` (or `edge://extensions`) and enable **Developer mode**.
2. Click **Load unpacked** and select the generated `dist-extension/` folder.
3. Press **`Alt+P`** or **`Ctrl+Shift+K`** on ChatGPT, Claude, Gemini, Perplexity, or DeepSeek — or sync directly from **Settings → Chrome Extension → Sync now** in the web app.

### Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start Vite development server (`http://127.0.0.1:5173`) |
| `npm test` | Run Vitest unit test suite (`src/`) |
| `npm run build` | Typecheck (`tsc -b`) and build split production web bundle (`dist/`) |
| `npm run build:extension` | Typecheck and build unpacked Chrome MV3 extension (`dist-extension/`) |
| `npm run test:e2e` | Run Playwright E2E + `axe-core` WCAG 2.1 AA suite against `dist/` |

---

## Typography & Attribution

- English typography pairs **Source Serif 4**, **Inter**, and **JetBrains Mono** (open-source via Google Fonts).
- Arabic typography loads the **Thmanyah** webfont family via jsDelivr (`@dawod/thmanyah-font-web`) with **IBM Plex Sans Arabic** as an open-source fallback. No proprietary `.woff2` font binaries are stored or redistributed in this repository; please review [font.thmanyah.com/licenses](https://font.thmanyah.com/licenses) regarding Thmanyah font usage terms.

---

## License

Released under the [MIT License](./LICENSE).  
Created by **Ali Tagelsir**.
