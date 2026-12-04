import { resolve } from 'node:path';
import { defineConfig } from 'vite';
import { thirdPartyLicenses } from '../../../tools/vite/third-party-licenses.ts';

export default defineConfig({
  plugins: [
    thirdPartyLicenses({
      // The LaTeX parser is derived from math-expressions (see LICENSE). Its notice goes into this
      // build's notices file, and from there into the notices of every bundle that includes it.
      copied: [
        {
          sources: resolve(__dirname, 'src/conversion'),
          name: 'math-expressions',
          version: '2.0.0-alpha26',
          license: 'Apache-2.0',
          licenseFile: resolve(__dirname, 'licenses/math-expressions.txt'),
        },
      ],
    }),
  ],
  build: {
    lib: {
      entry: resolve(import.meta.dirname, 'src/index.ts'),
      formats: ['es'],
      fileName: 'index',
    },
    rolldownOptions: {
      external: (id) =>
        id === '@pie-element/shared-vendor' || id === 'mathjs' || id.startsWith('mathjs/'),
    },
  },
  test: {
    globals: true,
  },
});
