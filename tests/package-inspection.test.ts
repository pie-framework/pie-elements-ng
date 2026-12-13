import { mkdir, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  collectDeclarationImportViolations,
  collectLicenseViolations,
  collectPublishSurfaceViolations,
  collectSharedRuntimeDependencyViolations,
  collectSvelteLeakViolations,
  readPackageLicense,
} from '../scripts/check-publish-surface.mjs';
import { createPackageSnapshots } from '../scripts/lib/package-inspection.mjs';
import { runElementContractVerification } from '../scripts/verify-element-contracts.mjs';

async function makeWorkspaceFixture(): Promise<string> {
  const root = join(tmpdir(), `pie-package-inspection-${process.pid}-${Date.now()}`);
  await mkdir(join(root, 'packages', 'published', 'dist'), { recursive: true });
  await mkdir(join(root, 'packages', 'private'), { recursive: true });
  await mkdir(join(root, 'apps', 'demo'), { recursive: true });
  await mkdir(join(root, 'tools', 'cli', 'dist'), { recursive: true });
  await mkdir(join(root, 'tools', 'vite'), { recursive: true });

  await writeFile(
    join(root, 'package.json'),
    JSON.stringify(
      {
        workspaces: ['packages/*', 'tools/cli', 'apps/demo'],
      },
      null,
      2
    ),
    'utf8'
  );
  await writeFile(
    join(root, 'tools', 'vite', 'browser-esm-policy.json'),
    JSON.stringify({ allowedBareImports: [], sharedDependencyVersions: {} }, null, 2),
    'utf8'
  );
  await writeFile(
    join(root, 'packages', 'published', 'package.json'),
    JSON.stringify(
      {
        name: '@pie-test/published',
        version: '1.0.0',
        files: ['dist'],
        exports: {
          '.': {
            default: './dist/index.js',
          },
        },
      },
      null,
      2
    ),
    'utf8'
  );
  await writeFile(join(root, 'packages', 'published', 'dist', 'index.js'), 'export {};\n', 'utf8');
  await writeFile(
    join(root, 'packages', 'private', 'package.json'),
    JSON.stringify({ name: '@pie-test/private', private: true }, null, 2),
    'utf8'
  );
  await writeFile(
    join(root, 'apps', 'demo', 'package.json'),
    JSON.stringify({ name: '@pie-test/demo', version: '1.0.0' }, null, 2),
    'utf8'
  );
  await writeFile(
    join(root, 'tools', 'cli', 'package.json'),
    JSON.stringify(
      {
        name: '@pie-test/cli',
        version: '1.0.0',
        files: ['dist'],
        exports: {
          '.': {
            default: './dist/index.js',
          },
        },
      },
      null,
      2
    ),
    'utf8'
  );
  await writeFile(join(root, 'tools', 'cli', 'dist', 'index.js'), 'export {};\n', 'utf8');
  await writeFile(join(root, 'LICENSE'), ROOT_LICENSE, 'utf8');
  await writeFile(join(root, 'NOTICE'), ROOT_NOTICE, 'utf8');
  for (const dir of ['packages/published', 'tools/cli']) {
    await writeFile(join(root, dir, 'LICENSE'), PACKAGE_LICENSE, 'utf8');
  }

  return root;
}

const ROOT_LICENSE = 'MIT License\n\nCopyright (c) 2026 Fixture contributors\n';
const ROOT_NOTICE = 'ISC License\n\nCopyright (c) 2019 Fixture upstream\n';
const PACKAGE_LICENSE = `${ROOT_LICENSE}\n---\n\n${ROOT_NOTICE}`;

describe('package inspection quality-gate helpers', () => {
  it('discovers publishable package and tool workspaces and packs each once', async () => {
    const root = await makeWorkspaceFixture();
    const packedPackages: string[] = [];

    const snapshots = createPackageSnapshots({
      root,
      includePackedFiles: true,
      packRunner: ({ pkg }) => {
        packedPackages.push(pkg.name);
        return JSON.stringify([{ files: [{ path: 'package.json' }, { path: 'dist/index.js' }] }]);
      },
    });

    expect(snapshots.map((snapshot) => snapshot.pkg.name)).toEqual([
      '@pie-test/published',
      '@pie-test/cli',
    ]);
    expect(packedPackages).toEqual(['@pie-test/published', '@pie-test/cli']);
    expect([...snapshots[0].packedFiles]).toEqual(['package.json', 'dist/index.js']);
  });

  it('reuses one package snapshot pass across aggregate package contract checks', async () => {
    const root = await makeWorkspaceFixture();
    let packCalls = 0;

    const result = runElementContractVerification({
      root,
      packRunner: () => {
        packCalls += 1;
        return JSON.stringify([
          { files: [{ path: 'package.json' }, { path: 'LICENSE' }, { path: 'dist/index.js' }] },
        ]);
      },
      runChildProcess: () => ({ status: 0 }),
      log: () => {},
      error: () => {},
    });

    expect(result.ok).toBe(true);
    expect(packCalls).toBe(2);
    expect(result.steps.map((step) => step.name)).toEqual([
      'NPM packaging surface',
      'Controller package contract',
      'Runtime support export contract',
      'Sourcemap source contract',
      'Third-party license notices',
    ]);
  });

  it('keeps runtime-support metadata checks out of publish-surface validation', () => {
    const violations = collectPublishSurfaceViolations({
      dir: join(process.cwd(), 'packages', 'elements-react', 'example'),
      relativeDir: 'packages/elements-react/example',
      pkg: {
        name: '@pie-element/example',
        version: '1.0.0',
        files: ['dist'],
        exports: {
          '.': {
            default: './dist/index.js',
          },
        },
      },
      packedFiles: new Set(['package.json', 'dist/index.js']),
    });

    expect(violations).not.toContain(
      'non-browser-ESM element packages must expose exports["./runtime-support"] marking esm unsupported'
    );
  });

  it('flags declaration imports a client install cannot resolve', async () => {
    const dir = join(tmpdir(), `pie-declaration-imports-${process.pid}-${Date.now()}`);
    await mkdir(join(dir, 'dist'), { recursive: true });
    await writeFile(
      join(dir, 'dist', 'index.d.ts'),
      [
        "import './styles.css';",
        "import type { Shell } from '@pie-lib/dev-only';",
        "import type { Model } from '@pie-lib/declared/types';",
        "export { helper } from './helper';",
        "export { other } from './other.js';",
        "export type { Readable } from 'node:stream';",
        "/** Comments are not imports: from '@pie-lib/in-a-comment' */",
        "export declare const Element: typeof import('@pie-element/example').default;",
        'export type { Shell, Model };',
      ].join('\n'),
      'utf8'
    );

    const violations = collectDeclarationImportViolations({
      dir,
      pkg: {
        name: '@pie-element/example',
        dependencies: { '@pie-lib/declared': '1.0.0' },
        devDependencies: { '@pie-lib/dev-only': '1.0.0' },
      },
      files: ['dist/index.d.ts'],
    });

    expect(violations).toEqual([
      'dist/index.d.ts imports "./helper", which does not resolve under moduleResolution node16 (add the .js extension)',
      'dist/index.d.ts imports "@pie-lib/dev-only", which is not a dependency, peer or optional dependency',
    ]);
  });

  it('flags entry point targets that are not in the tarball', () => {
    const violations = collectPublishSurfaceViolations({
      dir: join(process.cwd(), 'packages', 'example-theme'),
      relativeDir: 'packages/example-theme',
      pkg: {
        name: '@pie-element/example-theme',
        version: '1.0.0',
        files: ['dist'],
        types: './dist/index.d.ts',
        exports: {
          '.': { types: './dist/index.d.ts', default: './dist/index.js' },
          './parts/*': './dist/parts/*.js',
        },
      },
      packedFiles: new Set(['package.json', 'dist/index.js', 'dist/src/index.d.ts']),
    });

    expect(violations).toEqual(['entry point target is not packed: ./dist/index.d.ts']);
  });

  it('requires element packages to export their package.json', () => {
    const violationsFor = (pkg: Record<string, unknown>) =>
      collectPublishSurfaceViolations({
        dir: join(process.cwd(), 'packages', 'elements-react', 'example'),
        relativeDir: 'packages/elements-react/example',
        pkg: { version: '1.0.0', files: ['dist'], ...pkg },
        packedFiles: new Set(['package.json', 'dist/index.js']),
      });
    const exports = { '.': { default: './dist/index.js' } };
    const missing = 'exports["./package.json"] must be "./package.json" for element packages';

    expect(violationsFor({ name: '@pie-element/example', pie: {}, exports })).toContain(missing);
    expect(
      violationsFor({
        name: '@pie-element/example',
        pie: {},
        exports: { ...exports, './package.json': './package.json' },
      })
    ).not.toContain(missing);
    expect(violationsFor({ name: '@pie-lib/example', exports })).not.toContain(missing);
  });

  it('requires browser shared dependency metadata only for browser outputs that import it', async () => {
    const root = await makeWorkspaceFixture();
    const svelteDir = join(root, 'packages', 'elements-svelte', 'simple-cloze');
    const reactDir = join(root, 'packages', 'elements-react', 'react-element');
    await mkdir(join(svelteDir, 'dist', 'browser', 'delivery'), { recursive: true });
    await mkdir(join(reactDir, 'dist', 'browser', 'delivery'), { recursive: true });
    await writeFile(
      join(svelteDir, 'dist', 'browser', 'delivery', 'index.js'),
      'export default class SimpleClozeElement extends HTMLElement {}\n',
      'utf8'
    );
    await writeFile(
      join(reactDir, 'dist', 'browser', 'delivery', 'index.js'),
      'import React from "react"; export default class ReactElement extends HTMLElement {}\n',
      'utf8'
    );

    const basePackage = {
      version: '1.0.0',
      files: ['dist'],
      exports: {
        './browser/delivery': {
          default: './dist/browser/delivery/index.js',
        },
      },
    };

    const svelteViolations = collectPublishSurfaceViolations({
      dir: svelteDir,
      relativeDir: 'packages/elements-svelte/simple-cloze',
      pkg: {
        ...basePackage,
        name: '@pie-element/simple-cloze',
      },
      packedFiles: new Set(['package.json', 'dist/browser/delivery/index.js']),
    });
    const reactViolations = collectPublishSurfaceViolations({
      dir: reactDir,
      relativeDir: 'packages/elements-react/react-element',
      pkg: {
        ...basePackage,
        name: '@pie-element/react-element',
      },
      packedFiles: new Set(['package.json', 'dist/browser/delivery/index.js']),
    });

    expect(svelteViolations).not.toContain(
      'pie.browserSharedDependencies.react must be "18.2.0" for browser ESM packages'
    );
    expect(reactViolations).toContain(
      'pie.browserSharedDependencies.react must be "18.2.0" for browser ESM packages'
    );
  });

  it('allows browser ESM packages to register private child custom elements only', async () => {
    const root = await makeWorkspaceFixture();
    const packageDir = join(root, 'packages', 'elements-react', 'composite');
    await mkdir(join(packageDir, 'dist', 'browser', 'delivery'), { recursive: true });
    await writeFile(
      join(packageDir, 'dist', 'browser', 'delivery', 'index.js'),
      'customElements.define("composite-private-child--version-1-0-0", class extends HTMLElement {});\n',
      'utf8'
    );

    const violations = collectPublishSurfaceViolations({
      dir: packageDir,
      relativeDir: 'packages/elements-react/composite',
      pkg: {
        name: '@pie-element/composite',
        version: '1.0.0',
        files: ['dist'],
        exports: {
          './browser/delivery': {
            default: './dist/browser/delivery/index.js',
          },
        },
      },
      packedFiles: new Set(['package.json', 'dist/browser/delivery/index.js']),
    });

    expect(violations).not.toContain(
      'dist/browser/delivery/index.js must not auto-register the public element tag'
    );
  });

  it('requires each ./browser/* export to declare the types of its standard view', async () => {
    const root = await makeWorkspaceFixture();
    const packageDir = join(root, 'packages', 'elements-react', 'typed');
    await mkdir(join(packageDir, 'dist', 'browser', 'delivery'), { recursive: true });
    await writeFile(
      join(packageDir, 'dist', 'browser', 'delivery', 'index.js'),
      'export default class TypedElement extends HTMLElement {}\n',
      'utf8'
    );
    const violationsFor = (browserDelivery: Record<string, string>) =>
      collectPublishSurfaceViolations({
        dir: packageDir,
        relativeDir: 'packages/elements-react/typed',
        pkg: {
          name: '@pie-element/typed',
          version: '1.0.0',
          files: ['dist'],
          exports: {
            './delivery': {
              types: './dist/delivery/index.d.ts',
              default: './dist/delivery/index.js',
            },
            './browser/delivery': browserDelivery,
          },
        },
        packedFiles: new Set(['package.json', 'dist/browser/delivery/index.js']),
      });
    const mismatch = 'exports["./browser/delivery"].types must match exports["./delivery"].types';

    expect(violationsFor({ default: './dist/browser/delivery/index.js' })).toContain(mismatch);
    expect(
      violationsFor({
        types: './dist/delivery/index.d.ts',
        default: './dist/browser/delivery/index.js',
      })
    ).not.toContain(mismatch);
  });

  it('measures the browser size budget over the reachable graph, not stale chunks', async () => {
    const root = await makeWorkspaceFixture();
    const packageDir = join(root, 'packages', 'elements-react', 'stale-chunks');
    await mkdir(join(packageDir, 'dist', 'browser', 'delivery'), { recursive: true });

    // Reachable payload: entry -> shared chunk, both tiny.
    await writeFile(
      join(packageDir, 'dist', 'browser', 'delivery', 'index.js'),
      'import "../shared-AAAAAAAA.js";\nexport default class extends HTMLElement {}\n',
      'utf8'
    );
    await writeFile(
      join(packageDir, 'dist', 'browser', 'shared-AAAAAAAA.js'),
      'export const shared = 1;\n',
      'utf8'
    );
    // Orphan left behind by an earlier build, larger than the whole budget.
    await writeFile(
      join(packageDir, 'dist', 'browser', 'shared-BBBBBBBB.js'),
      `export const stale = "${'x'.repeat(7 * 1024 * 1024)}";\n`,
      'utf8'
    );

    const violations = collectPublishSurfaceViolations({
      dir: packageDir,
      relativeDir: 'packages/elements-react/stale-chunks',
      pkg: {
        name: '@pie-element/stale-chunks',
        version: '1.0.0',
        files: ['dist'],
        exports: {
          './browser/delivery': {
            default: './dist/browser/delivery/index.js',
          },
        },
      },
      packedFiles: new Set(['package.json', 'dist/browser/delivery/index.js']),
    });

    // The 7 MiB stale chunk must not be charged against the 6 MiB budget: the
    // tripwire exists to catch dependency drift in the real payload, and a
    // leftover chunk from an earlier build is not drift.
    expect(violations.some((violation) => violation.includes('exceeds policy budget'))).toBe(false);
  });

  it('still trips the browser size budget when the reachable payload itself is oversized', async () => {
    const root = await makeWorkspaceFixture();
    const packageDir = join(root, 'packages', 'elements-react', 'oversized');
    await mkdir(join(packageDir, 'dist', 'browser', 'delivery'), { recursive: true });

    // Entry pulls the oversized chunk in, so it counts as real payload drift.
    await writeFile(
      join(packageDir, 'dist', 'browser', 'delivery', 'index.js'),
      'import "../vendor-AAAAAAAA.js";\nexport default class extends HTMLElement {}\n',
      'utf8'
    );
    await writeFile(
      join(packageDir, 'dist', 'browser', 'vendor-AAAAAAAA.js'),
      `export const vendor = "${'x'.repeat(7 * 1024 * 1024)}";\n`,
      'utf8'
    );

    const violations = collectPublishSurfaceViolations({
      dir: packageDir,
      relativeDir: 'packages/elements-react/oversized',
      pkg: {
        name: '@pie-element/oversized',
        version: '1.0.0',
        files: ['dist'],
        exports: {
          './browser/delivery': {
            default: './dist/browser/delivery/index.js',
          },
        },
      },
      packedFiles: new Set(['package.json', 'dist/browser/delivery/index.js']),
    });

    expect(violations.some((violation) => violation.includes('exceeds policy budget'))).toBe(true);
  });

  it('rejects browser stylesheets that no reachable module loads', async () => {
    const root = await makeWorkspaceFixture();
    const packageDir = join(root, 'packages', 'elements-react', 'styled');
    await mkdir(join(packageDir, 'dist', 'browser', 'delivery'), { recursive: true });
    await writeFile(
      join(packageDir, 'dist', 'browser', 'delivery', 'index.js'),
      'import "../shared-AAAAAAAA.js";\nexport default class extends HTMLElement {}\n',
      'utf8'
    );
    await writeFile(
      join(packageDir, 'dist', 'browser', 'shared-AAAAAAAA.js'),
      'export const shared = new URL("./shared.css", import.meta.url);\n',
      'utf8'
    );
    await writeFile(join(packageDir, 'dist', 'browser', 'shared.css'), '.a{}\n', 'utf8');
    await writeFile(join(packageDir, 'dist', 'browser', 'extracted.css'), '.b{}\n', 'utf8');

    const violations = collectPublishSurfaceViolations({
      dir: packageDir,
      relativeDir: 'packages/elements-react/styled',
      pkg: {
        name: '@pie-element/styled',
        version: '1.0.0',
        files: ['dist'],
        exports: {
          './browser/delivery': {
            default: './dist/browser/delivery/index.js',
          },
        },
      },
      packedFiles: new Set(['package.json', 'dist/browser/delivery/index.js']),
    });

    const stylesheetViolations = violations.filter((violation) => violation.includes('.css'));
    expect(stylesheetViolations).toEqual([
      'dist/browser/extracted.css is not loaded by any module reachable from the ./browser/* exports, and hosts load no element CSS',
    ]);
  });

  it('rejects legacy print stylesheets that module/print.js does not load', async () => {
    const root = await makeWorkspaceFixture();
    const packageDir = join(root, 'packages', 'elements-react', 'printable');
    await mkdir(join(packageDir, 'module'), { recursive: true });
    await writeFile(
      join(packageDir, 'module', 'print.js'),
      'const href = new URL("./index.css", import.meta.url);\nexport default class extends HTMLElement {}\n',
      'utf8'
    );
    await writeFile(join(packageDir, 'module', 'index.css'), '.a{}\n', 'utf8');
    await writeFile(join(packageDir, 'module', 'print.css'), '.b{}\n', 'utf8');

    const violations = collectPublishSurfaceViolations({
      dir: packageDir,
      relativeDir: 'packages/elements-react/printable',
      pkg: {
        name: '@pie-element/printable',
        version: '1.0.0',
        files: ['dist', 'module', 'print.js'],
        exports: {
          './print': { default: './dist/print/index.js' },
          './print.js': { default: './dist/print/index.js' },
        },
      },
      packedFiles: new Set([
        'package.json',
        'module/print.js',
        'module/index.css',
        'module/print.css',
      ]),
    });

    const stylesheetViolations = violations.filter((violation) => violation.includes('.css'));
    expect(stylesheetViolations).toEqual([
      'module/print.css is not loaded by module/print.js, and hosts load no element CSS',
    ]);
  });

  it('rejects top-level await in shipped browser modules', async () => {
    const root = await makeWorkspaceFixture();
    const packageDir = join(root, 'packages', 'elements-react', 'awaiting');
    await mkdir(join(packageDir, 'dist', 'browser', 'delivery'), { recursive: true });
    await mkdir(join(packageDir, 'module'), { recursive: true });
    await writeFile(
      join(packageDir, 'dist', 'browser', 'delivery', 'index.js'),
      'import "../held-AAAAAAAA.js";\nimport "../async-AAAAAAAA.js";\nexport default class extends HTMLElement {}\n',
      'utf8'
    );
    await writeFile(
      join(packageDir, 'dist', 'browser', 'held-AAAAAAAA.js'),
      'await Promise.resolve();\nexport const held = 1;\n',
      'utf8'
    );
    await writeFile(
      join(packageDir, 'dist', 'browser', 'async-AAAAAAAA.js'),
      'export const load = async () => { await Promise.resolve(); };\nexport async function* each(items) { for await (const item of items) yield item; }\n',
      'utf8'
    );
    await writeFile(
      join(packageDir, 'module', 'print.js'),
      'for await (const part of []) {}\nexport default class extends HTMLElement {}\n',
      'utf8'
    );

    const violations = collectPublishSurfaceViolations({
      dir: packageDir,
      relativeDir: 'packages/elements-react/awaiting',
      pkg: {
        name: '@pie-element/awaiting',
        version: '1.0.0',
        files: ['dist', 'module'],
        exports: {
          './browser/delivery': { default: './dist/browser/delivery/index.js' },
          './print': { default: './dist/print/index.js' },
        },
      },
      packedFiles: new Set(['package.json', 'dist/browser/delivery/index.js', 'module/print.js']),
    });

    expect(violations.filter((violation) => violation.includes('top-level await'))).toEqual([
      'dist/browser/held-AAAAAAAA.js uses top-level await, which default Vite 6 builds reject',
      'module/print.js uses top-level await, which default Vite 6 builds reject',
    ]);
  });

  it('rejects browser ESM packages that register their public element tag', async () => {
    const root = await makeWorkspaceFixture();
    const packageDir = join(root, 'packages', 'elements-react', 'public-registering');
    await mkdir(join(packageDir, 'dist', 'browser', 'delivery'), { recursive: true });
    await writeFile(
      join(packageDir, 'dist', 'browser', 'delivery', 'index.js'),
      'customElements.define("public-registering-element", class extends HTMLElement {});\n',
      'utf8'
    );

    const violations = collectPublishSurfaceViolations({
      dir: packageDir,
      relativeDir: 'packages/elements-react/public-registering',
      pkg: {
        name: '@pie-element/public-registering',
        version: '1.0.0',
        files: ['dist'],
        exports: {
          './browser/delivery': {
            default: './dist/browser/delivery/index.js',
          },
        },
      },
      packedFiles: new Set(['package.json', 'dist/browser/delivery/index.js']),
    });

    expect(violations).toContain(
      'dist/browser/delivery/index.js must not auto-register the public element tag'
    );
  });

  it('rejects packed files that load svelte at runtime, not the comments of an inlined Svelte', async () => {
    const root = await makeWorkspaceFixture();
    const packageDir = join(root, 'packages', 'elements-svelte', 'leaky');
    await mkdir(join(packageDir, 'dist', 'delivery'), { recursive: true });
    // An element build that inlines Svelte also inlines Svelte's JSDoc.
    await writeFile(
      join(packageDir, 'dist', 'index.js'),
      [
        '//#region node_modules/svelte/src/internal/client/reactivity/batch.js',
        "/** @import { Fork } from 'svelte' */",
        "/**\n * import { createSubscriber } from 'svelte/reactivity';\n */",
        "export const framework = 'svelte';",
        '',
      ].join('\n'),
      'utf8'
    );
    await writeFile(
      join(packageDir, 'dist', 'delivery', 'index.js'),
      "import { mount } from 'svelte';\nexport * from 'svelte/store';\nexport default mount;\n",
      'utf8'
    );
    await writeFile(
      join(packageDir, 'dist', 'lazy.js'),
      "export const load = () => import('svelte/reactivity');\n",
      'utf8'
    );
    await writeFile(
      join(packageDir, 'dist', 'legacy.cjs'),
      "module.exports = require('svelte/internal');\n",
      'utf8'
    );

    const violations = collectPublishSurfaceViolations({
      dir: packageDir,
      relativeDir: 'packages/elements-svelte/leaky',
      pkg: {
        name: '@pie-element/leaky',
        version: '1.0.0',
        files: ['dist'],
        exports: { '.': { default: './dist/index.js' } },
      },
      packedFiles: new Set([
        'package.json',
        'dist/index.js',
        'dist/delivery/index.js',
        'dist/lazy.js',
        'dist/legacy.cjs',
      ]),
    });

    expect(violations).toEqual([
      'dist/delivery/index.js imports "svelte" at runtime; the build must inline Svelte',
      'dist/delivery/index.js imports "svelte/store" at runtime; the build must inline Svelte',
      'dist/lazy.js imports "svelte/reactivity" at runtime; the build must inline Svelte',
      'dist/legacy.cjs imports "svelte/internal" at runtime; the build must inline Svelte',
    ]);
  });

  it('rejects svelte in every dependency bucket except element-bundler dependencies', async () => {
    const root = await makeWorkspaceFixture();
    const bundlerDir = join(root, 'packages', 'bundler');
    await mkdir(join(bundlerDir, 'dist'), { recursive: true });
    await writeFile(
      join(bundlerDir, 'dist', 'index.js'),
      "import { compile } from 'svelte/compiler';\nexport { compile };\n",
      'utf8'
    );
    const svelte = '^5.57.0';

    expect(
      collectSvelteLeakViolations({
        dir: root,
        pkg: {
          name: '@pie-element/leaky',
          dependencies: { svelte },
          optionalDependencies: { svelte },
          peerDependencies: { svelte },
          peerDependenciesMeta: { svelte: { optional: true } },
        },
      })
    ).toEqual([
      'dependencies.svelte is not allowed',
      'optionalDependencies.svelte is not allowed',
      'peerDependencies.svelte is not allowed',
      'peerDependenciesMeta.svelte is not allowed',
    ]);
    expect(
      collectSvelteLeakViolations({
        dir: bundlerDir,
        pkg: { name: '@pie-element/element-bundler', dependencies: { svelte } },
        files: ['dist/index.js'],
      })
    ).toEqual([]);
    expect(
      collectSvelteLeakViolations({
        dir: bundlerDir,
        pkg: { name: '@pie-element/element-bundler', peerDependencies: { svelte } },
      })
    ).toEqual(['peerDependencies.svelte is not allowed']);
  });

  it('requires element React in dependencies and rejects React peers', () => {
    const pie = {
      controller: '@pie-element/sample/controller',
      browserSharedDependencies: { react: '18.2.0', 'react-dom': '18.2.0' },
    };
    const react = { react: '^18.2.0', 'react-dom': '^18.2.0' };

    expect(collectSharedRuntimeDependencyViolations({ pie, dependencies: react })).toEqual([]);
    expect(
      collectSharedRuntimeDependencyViolations({
        pie,
        dependencies: react,
        peerDependencies: { react: '^18.2.0 || ^19.0.0' },
      })
    ).toEqual([
      "peerDependencies.react is not allowed: a peer binds the element to the host's react; declare it in dependencies only",
    ]);
    expect(
      collectSharedRuntimeDependencyViolations({ pie, dependencies: { react: '18.2.0' } })
    ).toEqual([
      'dependencies.react must be "^18.2.0" (matching pie.browserSharedDependencies 18.2.0), got "18.2.0"; an exact pin duplicates React and breaks hooks',
      'dependencies.react-dom is missing: elements install their own react-dom, and webpack bundlers install no peers; use "^18.2.0"',
    ]);
    // Svelte elements declare no React.
    expect(
      collectSharedRuntimeDependencyViolations({
        pie: { controller: '@pie-element/svelte/controller' },
      })
    ).toEqual([]);
  });

  it('keeps library React peer-only', () => {
    const peerDependencies = { react: '^18.0.0 || ^19.0.0', 'react-dom': '^18.0.0 || ^19.0.0' };

    expect(
      collectSharedRuntimeDependencyViolations({ name: '@pie-lib/render-ui', peerDependencies })
    ).toEqual([]);
    expect(
      collectSharedRuntimeDependencyViolations({
        name: '@pie-lib/render-ui',
        dependencies: { react: '^18.2.0' },
        peerDependencies,
      })
    ).toEqual([
      'dependencies.react is not allowed in a library: the consuming element owns the installable react; declare it in peerDependencies only',
    ]);
    expect(
      collectSharedRuntimeDependencyViolations({
        name: '@pie-element/shared-utils',
        optionalDependencies: { 'react-dom': '^18.2.0' },
      })
    ).toEqual([
      'optionalDependencies.react-dom is not allowed in a library: the consuming element owns the installable react-dom; declare it in peerDependencies only',
    ]);
    // Build tooling outside the library scopes may install React.
    expect(
      collectSharedRuntimeDependencyViolations({
        name: '@pie-element/element-bundler',
        dependencies: { react: '^18.2.0' },
      })
    ).toEqual([]);
  });

  describe('package license file', () => {
    const licensed = async (files: Record<string, string>) => {
      const root = await makeWorkspaceFixture();
      const dir = join(root, 'packages', 'published');
      for (const [name, text] of Object.entries(files))
        await writeFile(join(dir, name), text, 'utf8');
      return {
        dir,
        packedFiles: new Set(['package.json', 'dist/index.js', ...Object.keys(files)]),
      };
    };

    it('accepts the root LICENSE, also with CRLF line ends or further terms appended', async () => {
      expect(
        collectLicenseViolations(await licensed({ LICENSE: ROOT_LICENSE }), ROOT_LICENSE)
      ).toEqual([]);
      const crlf = await licensed({ 'LICENSE.md': ROOT_LICENSE.replaceAll('\n', '\r\n') });
      expect(collectLicenseViolations(crlf, ROOT_LICENSE)).toEqual([]);
      const appended = await licensed({ LICENSE: `${ROOT_LICENSE}\n---\n\nApache License\n` });
      expect(collectLicenseViolations(appended, ROOT_LICENSE)).toEqual([]);
    });

    it('joins the root LICENSE and NOTICE into the package license text', async () => {
      const root = await makeWorkspaceFixture();
      expect(readPackageLicense(root)).toBe(PACKAGE_LICENSE);
      await writeFile(join(root, 'NOTICE'), ROOT_NOTICE.replaceAll('\n', '\r\n'), 'utf8');
      expect(readPackageLicense(root)).toBe(PACKAGE_LICENSE);
    });

    it('reports a package that packs no license file, or one that drifted from the root LICENSE', async () => {
      const root = await makeWorkspaceFixture();
      const unlicensed = { dir: root, packedFiles: new Set(['package.json', 'dist/index.js']) };

      expect(collectLicenseViolations(unlicensed, ROOT_LICENSE)).toEqual([
        'packs no LICENSE file: write the root LICENSE, `---` and NOTICE into one',
      ]);
      const stale = await licensed({ LICENSE: 'MIT License\n\nCopyright (c) 2025 Someone else\n' });
      expect(collectLicenseViolations(stale, ROOT_LICENSE)).toEqual([
        'LICENSE does not begin with the root LICENSE and NOTICE: write them into it again',
      ]);
    });
  });
});
