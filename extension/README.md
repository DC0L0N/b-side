# Prompt Vault — Chrome Extension (MV3)

Open your local Prompt Vault library, fill `{{variables}}`, and insert rendered prompts directly into **ChatGPT**, **Claude**, **Gemini**, **Perplexity**, and **DeepSeek** — without switching tabs, cloud sync, or telemetry.

## Build

From the project root:

```bash
npm run build:extension
```

Output lands in `dist-extension/` as a self-contained unpacked MV3 extension (popup + classic IIFE background/content scripts + icons).

## Load in Chrome / Edge

1. Open `chrome://extensions` (or `edge://extensions`).
2. Enable **Developer mode**.
3. Click **Load unpacked** and select the `dist-extension/` folder.

## Usage

- Press **`Alt+P`** or **`Ctrl+Shift+K`** (`Cmd+Shift+K` on Mac) on any supported AI chat site — or click the floating **Vault** pill (toggleable from the toolbar popup).
- Search prompts, filter by category disc, fill `{{variables}}`, preview the assembled text, and click **Insert into chat** (always writes a backup copy to the clipboard and never auto-submits).
- Sync your prompts locally via either:
  - **One-click sync** inside the Prompt Vault web app (**Settings → Chrome Extension → Sync now**), or
  - **Import JSON** inside the extension popup using any backup exported from Prompt Vault (validated via Zod).
