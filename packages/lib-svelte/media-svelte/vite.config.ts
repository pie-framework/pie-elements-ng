import { resolve } from 'node:path';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import { defineConfig } from 'vite';
import { thirdPartyLicenses } from '../../../tools/vite/third-party-licenses.ts';

export default defineConfig({
  plugins: [svelte({ emitCss: false }), thirdPartyLicenses()],
  build: {
    lib: {
      entry: resolve(import.meta.dirname, 'src/index.ts'),
      formats: ['es'],
    },
    emptyOutDir: true,
    minify: false,
    sourcemap: true,
    target: 'es2020',
    rolldownOptions: {
      external: (id) => /^svelte($|\/)/.test(id) || /^@pie-element\//.test(id),
      // One module per source file: the catalogs land at dist/i18n/index.js, the path the IIFE's
      // English-only plugin strips the locale loaders from when an element bundles this package.
      output: {
        preserveModules: true,
        preserveModulesRoot: 'src',
        // A component compiled from Transcript.svelte must not land at Transcript.svelte.js: the
        // Svelte plugin of any package that imports this dist treats `*.svelte.js` as a module
        // still to be compiled and rejects the already-compiled `import * as $` ($ is reserved).
        // Vite 8.4 stopped deduplicating that name away, so it is renamed explicitly.
        entryFileNames: (chunk) => `${chunk.name.replace(/\.svelte$/, '-svelte')}.js`,
        chunkFileNames: 'chunks/[name]-[hash].js',
        assetFileNames: 'assets/[name][extname]',
      },
    },
  },
});
