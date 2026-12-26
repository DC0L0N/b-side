import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'vite';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const extRoot = path.join(rootDir, 'extension');
const outDir = path.join(rootDir, 'dist-extension');

async function buildExtension() {
  fs.rmSync(outDir, { recursive: true, force: true });
  fs.mkdirSync(outDir, { recursive: true });

  // 1. Copy manifest.json and icons into dist-extension/
  fs.cpSync(path.join(extRoot, 'public'), outDir, { recursive: true });

  // 2. Build Toolbar Popup HTML entry
  await build({
    configFile: false,
    root: path.join(extRoot, 'src/popup'),
    base: './',
    build: {
      outDir,
      emptyOutDir: false,
      minify: true,
      rollupOptions: {
        input: path.join(extRoot, 'src/popup/popup.html'),
      },
    },
    logLevel: 'warn',
  });

  // 3. Build self-contained classic IIFE scripts required by Chrome MV3
  const iifeEntries = [
    { name: 'background', entry: path.join(extRoot, 'src/background.ts'), fileName: 'background.js' },
    { name: 'contentOverlay', entry: path.join(extRoot, 'src/content/overlay.ts'), fileName: 'content-overlay.js' },
    { name: 'vaultBridge', entry: path.join(extRoot, 'src/content/vaultBridge.ts'), fileName: 'vault-bridge.js' },
  ];

  for (const item of iifeEntries) {
    await build({
      configFile: false,
      root: extRoot,
      build: {
        outDir,
        emptyOutDir: false,
        minify: true,
        lib: {
          entry: item.entry,
          name: item.name,
          formats: ['iife'],
          fileName: () => item.fileName,
        },
        rollupOptions: {
          output: {
            inlineDynamicImports: true,
          },
        },
      },
      logLevel: 'warn',
    });
  }

  // Print final bundle summary
  const summary = [];
  const walk = (dir) => {
    for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, ent.name);
      if (ent.isDirectory()) walk(full);
      else summary.push({ file: path.relative(outDir, full), kb: (fs.statSync(full).size / 1024).toFixed(1) });
    }
  };
  walk(outDir);
  console.log('✓ Built MV3 extension -> dist-extension/');
  for (const row of summary.sort((a, b) => a.file.localeCompare(b.file))) {
    console.log(`  ${row.file.padEnd(28)} ${row.kb.padStart(6)} kB`);
  }
}

buildExtension().catch((err) => {
  console.error(err);
  process.exit(1);
});
