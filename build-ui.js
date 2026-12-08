import { build } from 'vite';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';
import { createRequire } from 'module';

const require = createRequire(import.meta.url);
const postcss = require('postcss');
const tailwindcss = require('tailwindcss');

const __dirname = dirname(fileURLToPath(import.meta.url));

async function compileTailwind() {
  const configPath = resolve(__dirname, 'tailwind.config.cjs');
  const inputCss = '@tailwind base;\n@tailwind components;\n@tailwind utilities;\n';
  const outPath = resolve(__dirname, 'app/assets/css/tailwind.css');

  const result = await postcss([tailwindcss(configPath)]).process(inputCss, {
    from: resolve(__dirname, 'src/ui/index.js'),
    to: outPath,
  });

  fs.mkdirSync(dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, result.css, 'utf8');
  console.log(`[DocMitra] Compiled offline Tailwind CSS -> app/assets/css/tailwind.css (${Math.round(result.css.length / 1024)} KB)`);
}

async function run() {
  await build({
    configFile: false,
    build: {
      target: 'esnext',
      lib: {
        entry: resolve(__dirname, 'src/ui/index.js'),
        name: 'DocMitraApp',
        formats: ['es'],
        fileName: () => 'app.js',
      },
      outDir: resolve(__dirname, 'app/assets/js'),
      emptyOutDir: false,
    },
  });

  // Build lightweight standalone Always-on-Top Copy-Paste Floating Dock bundle
  await build({
    configFile: false,
    build: {
      target: 'esnext',
      lib: {
        entry: resolve(__dirname, 'tools/extra_tools/copy_paste_float_ui.js'),
        name: 'DocMitraCopyPasteFloat',
        formats: ['es'],
        fileName: () => 'copy_paste_float.js',
      },
      outDir: resolve(__dirname, 'app/assets/js'),
      emptyOutDir: false,
    },
  });

  // Mirror scoped tool stylesheets into app/assets/css for desktop release bundling
  const cssMirrors = [
    ['tools/rename_tool/rename_tool.css', 'app/assets/css/rename_tool.css'],
    ['tools/pdf_studio/pdf_studio.css', 'app/assets/css/pdf_studio.css'],
    ['tools/print_studio/print_studio.css', 'app/assets/css/print_studio.css'],
    ['tools/document_register/document_register.css', 'app/assets/css/document_register.css'],
    ['tools/extra_tools/extra_tools.css', 'app/assets/css/extra_tools.css'],
    ['shared/dm_dropdown.css', 'app/assets/css/dm_dropdown.css'],
  ];

  for (const [srcRel, dstRel] of cssMirrors) {
    const srcAbs = resolve(__dirname, srcRel);
    const dstAbs = resolve(__dirname, dstRel);
    if (fs.existsSync(srcAbs)) {
      fs.copyFileSync(srcAbs, dstAbs);
    }
  }

  await compileTailwind();

  console.log('[DocMitra] UI bundle built successfully -> app/assets/js/app.js');
}

run().catch((err) => {
  console.error('[DocMitra] UI build failed:', err);
  process.exit(1);
});
