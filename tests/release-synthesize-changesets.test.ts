import { execFileSync } from 'node:child_process';
import { mkdir, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  collectPublishablePackages,
  collectUnreleasedFiles,
  fetchPublishedGitHeads,
  fetchUnpublishedPackages,
  isOwnSnapshotVersion,
  manifestChangeShips,
  planDependencyPins,
  planSynthesizedChangeset,
  raiseToPendingBumps,
  readPendingBumps,
  renderChangeset,
  resolveSnapshotBumps,
} from '../scripts/release-synthesize-changesets.mjs';

type Manifest = { name: string; version?: string; private?: boolean };

async function makeRepoFixture(manifests: Record<string, Manifest>): Promise<string> {
  const root = join(tmpdir(), `pie-release-synth-${process.pid}-${Date.now()}-${Math.random()}`);
  await mkdir(join(root, '.changeset'), { recursive: true });
  await writeFile(
    join(root, 'package.json'),
    JSON.stringify({ name: 'root', workspaces: ['packages/*/*', 'apps/*'] }),
    'utf8'
  );
  await writeFile(
    join(root, '.changeset', 'config.json'),
    JSON.stringify({ ignore: ['esm-player-test'] }),
    'utf8'
  );

  for (const [dir, manifest] of Object.entries(manifests)) {
    await mkdir(join(root, dir), { recursive: true });
    await writeFile(
      join(root, dir, 'package.json'),
      JSON.stringify({ version: '1.0.0', ...manifest }),
      'utf8'
    );
  }

  return root;
}

const ELEMENTS = {
  'packages/elements-svelte/mc-populated-blank': { name: '@pie-element/mc-populated-blank' },
  'packages/elements-react/multiple-choice': { name: '@pie-element/multiple-choice' },
  'apps/element-demo': { name: '@pie-element/element-demo', private: true },
};

describe('changeset synthesis', () => {
  it('selects the package owning a changed shipping file', async () => {
    const rootDir = await makeRepoFixture(ELEMENTS);

    expect(
      planSynthesizedChangeset({
        rootDir,
        changedFiles: [
          'packages/elements-svelte/mc-populated-blank/src/delivery/ChoiceRow.svelte',
          'packages/elements-svelte/mc-populated-blank/README.md',
        ],
      })
    ).toEqual(['@pie-element/mc-populated-blank']);
  });

  it('ignores private packages and files owned by no package', async () => {
    const rootDir = await makeRepoFixture(ELEMENTS);

    expect(
      planSynthesizedChangeset({
        rootDir,
        changedFiles: [
          'apps/element-demo/src/lib/samples/mc-populated-blank.json',
          'docs/prds/some-prd.md',
          'turbo.json',
        ],
      })
    ).toEqual([]);
  });

  it('ignores changes confined to tests, specs and snapshots', async () => {
    const rootDir = await makeRepoFixture(ELEMENTS);

    expect(
      planSynthesizedChangeset({
        rootDir,
        changedFiles: [
          'packages/elements-svelte/mc-populated-blank/src/delivery/McPopulatedBlank.test.ts',
          'packages/elements-react/multiple-choice/src/__tests__/index.tsx',
          'packages/elements-react/multiple-choice/vitest.setup.ts',
          'packages/elements-svelte/mc-populated-blank/test/e2e/snapshots/a.png',
        ],
      })
    ).toEqual([]);
  });

  it('leaves packages a pending changeset already covers to the author', async () => {
    const rootDir = await makeRepoFixture(ELEMENTS);
    await writeFile(
      join(rootDir, '.changeset', 'authored.md'),
      '---\n  "@pie-element/mc-populated-blank": minor\n---\n\nAuthored summary\n',
      'utf8'
    );

    expect(
      planSynthesizedChangeset({
        rootDir,
        changedFiles: [
          'packages/elements-svelte/mc-populated-blank/src/delivery/ChoiceRow.svelte',
          'packages/elements-react/multiple-choice/src/index.tsx',
        ],
        pendingChangesets: ['authored'],
      })
    ).toEqual(['@pie-element/multiple-choice']);
  });

  it('renders frontmatter changesets can parse', () => {
    expect(renderChangeset(['@pie-element/a', '@pie-element/b'], 'A summary')).toBe(
      '---\n  "@pie-element/a": patch\n  "@pie-element/b": patch\n---\n\nA summary\n'
    );
  });

  it('renders a bump per package', () => {
    const bumps = new Map([['@pie-element/a', 'major']]);
    expect(renderChangeset(['@pie-element/a', '@pie-element/b'], 'A summary', bumps)).toBe(
      '---\n  "@pie-element/a": major\n  "@pie-element/b": patch\n---\n\nA summary\n'
    );
  });
});

describe('manifest changes', () => {
  const MANIFEST = {
    name: '@pie-element/shared-lodash',
    version: '0.1.2',
    exports: { '.': { types: './dist/index.d.ts', default: './dist/index.js' } },
    dependencies: { '@pie-lib/render-ui': '^6.0.1' },
    devDependencies: { '@types/bun': '1.3.0', 'lodash-es': '4.17.21' },
  };
  const withDev = (devDependencies?: Record<string, string>) => ({ ...MANIFEST, devDependencies });

  it('does not ship an edit confined to @types devDependencies', () => {
    expect(
      manifestChangeShips(
        MANIFEST,
        withDev({ '@types/bun': '1.3.1', 'lodash-es': '4.17.21', '@types/node': '^24' })
      )
    ).toBe(false);
    expect(manifestChangeShips(withDev({ 'lodash-es': '4.17.21' }), MANIFEST)).toBe(false);
    expect(manifestChangeShips(withDev(undefined), withDev({ '@types/bun': '1.3.0' }))).toBe(false);
  });

  // `shared-lodash` vendors `lodash-es`, and `vite` builds every package.
  it('ships an edit to any other devDependency, which a build can bundle or run', () => {
    expect(
      manifestChangeShips(MANIFEST, withDev({ '@types/bun': '1.3.0', 'lodash-es': '4.17.23' }))
    ).toBe(true);
    expect(
      manifestChangeShips(MANIFEST, withDev({ ...MANIFEST.devDependencies, vite: '^8.1.5' }))
    ).toBe(true);
  });

  const withScripts = (scripts?: Record<string, string>) => ({ ...MANIFEST, scripts });

  it('does not ship an edit confined to test, dev, demo and clean scripts', () => {
    const before = withScripts({ build: 'vite build', test: 'vitest', 'test:watch': 'vitest' });
    expect(
      manifestChangeShips(
        before,
        withScripts({
          build: 'vite build',
          test: 'bun x vitest run --root ../../.. ./',
          dev: 'vite',
          'demo:serve': 'vite demo',
          clean: 'rm -rf dist',
        })
      )
    ).toBe(false);
    expect(manifestChangeShips(withScripts({ test: 'vitest' }), withScripts(undefined))).toBe(
      false
    );
  });

  it('ships an edit to build, a lifecycle hook or an unlisted script', () => {
    const before = withScripts({ build: 'vite build', test: 'vitest' });
    expect(
      manifestChangeShips(before, withScripts({ build: 'tsc && vite build', test: 'vitest' }))
    ).toBe(true);
    expect(
      manifestChangeShips(before, withScripts({ ...before.scripts, postinstall: 'node x.js' }))
    ).toBe(true);
    expect(
      manifestChangeShips(before, withScripts({ ...before.scripts, pretest: 'bun run build' }))
    ).toBe(true);
    expect(
      manifestChangeShips(before, withScripts({ ...before.scripts, 'build:types': 'tsc' }))
    ).toBe(true);
  });

  it('ships an edit to any other field', () => {
    expect(
      manifestChangeShips(MANIFEST, {
        ...MANIFEST,
        dependencies: { '@pie-lib/render-ui': '^6.0.2' },
      })
    ).toBe(true);
    expect(manifestChangeShips(MANIFEST, { ...MANIFEST, peerDependencies: { react: '^18' } })).toBe(
      true
    );
  });

  it('ships reordered export conditions, which resolve in order', () => {
    expect(
      manifestChangeShips(MANIFEST, {
        ...MANIFEST,
        exports: { '.': { default: './dist/index.js', types: './dist/index.d.ts' } },
      })
    ).toBe(true);
  });

  it('ships when either side has no readable manifest', () => {
    expect(manifestChangeShips(null, MANIFEST)).toBe(true);
    expect(manifestChangeShips(MANIFEST, null)).toBe(true);
  });
});

describe('snapshot bumps', () => {
  it('takes the largest pending bump for each selected package, and patch otherwise', async () => {
    const rootDir = await makeRepoFixture(ELEMENTS);
    await mkdir(join(rootDir, '.changeset', 'pre'), { recursive: true });
    await writeFile(
      join(rootDir, '.changeset', 'major.md'),
      '---\n"@pie-element/multiple-choice": major\n"@pie-element/unselected": major\n---\n\nv14\n',
      'utf8'
    );
    await writeFile(
      join(rootDir, '.changeset', 'pre', 'minor.md'),
      '---\n"@pie-element/multiple-choice": minor\n---\n\nFeature\n',
      'utf8'
    );

    const bumps = resolveSnapshotBumps({
      rootDir,
      pendingChangesets: ['major', 'pre/minor'],
      selected: ['@pie-element/mc-populated-blank', '@pie-element/multiple-choice'],
    });

    expect([...bumps]).toEqual([
      ['@pie-element/mc-populated-blank', 'patch'],
      ['@pie-element/multiple-choice', 'major'],
    ]);
  });

  it('reads the largest pending bump for every package named', async () => {
    const rootDir = await makeRepoFixture(ELEMENTS);
    await writeFile(
      join(rootDir, '.changeset', 'a.md'),
      '---\n"@pie-element/x": patch\n"@pie-element/y": minor\n---\n\nA\n',
      'utf8'
    );
    await writeFile(
      join(rootDir, '.changeset', 'b.md'),
      '---\n"@pie-element/x": major\n---\n\nB\n'
    );

    expect(Object.fromEntries(readPendingBumps(rootDir, ['a', 'b']))).toEqual({
      '@pie-element/x': 'major',
      '@pie-element/y': 'minor',
    });
  });

  // render-ui changes, so multiple-choice is released as its dependent at changesets' `patch`.
  // Its pending major makes the stable release 14.0.0, and that is what `next` should preview.
  it('raises a dependent changesets releases to its pending bump', () => {
    const raised = raiseToPendingBumps({
      releases: [
        { name: '@pie-lib/render-ui', type: 'major' },
        { name: '@pie-element/multiple-choice', type: 'patch' },
        { name: '@pie-element/mc-populated-blank', type: 'patch' },
      ],
      pendingBumps: new Map([
        ['@pie-lib/render-ui', 'major'],
        ['@pie-element/multiple-choice', 'major'],
      ]),
      bumps: new Map([['@pie-lib/render-ui', 'major']]),
    });

    expect(Object.fromEntries(raised ?? [])).toEqual({
      '@pie-lib/render-ui': 'major',
      '@pie-element/multiple-choice': 'major',
    });
  });

  it('reports nothing to raise once the plan matches the pending bumps', () => {
    expect(
      raiseToPendingBumps({
        releases: [
          { name: '@pie-lib/render-ui', type: 'major' },
          { name: '@pie-element/multiple-choice', type: 'major' },
          { name: '@pie-element/mc-populated-blank', type: 'patch' },
        ],
        pendingBumps: new Map([['@pie-element/multiple-choice', 'major']]),
        bumps: new Map([
          ['@pie-lib/render-ui', 'major'],
          ['@pie-element/multiple-choice', 'major'],
        ]),
      })
    ).toBeNull();
  });
});

// The publish script turns `workspace:*` into the working-tree version. Develop's committed
// versions no longer move, so without pins a snapshot would depend on frozen or never-published
// versions of the packages it does not version.
describe('dependency pins', () => {
  const PACKAGES = [
    { name: '@pie-lib/render-ui', version: '8.0.0-next.0' },
    { name: '@pie-lib/config-ui', version: '14.0.0-next.50' },
    { name: '@pie-element/multiple-choice', version: '14.0.0-next.20261002085341' },
    { name: '@pie-element/brand-new', version: '0.1.0' },
    { name: '@pie-element/hotspot', version: '11.2.0-next.34' },
  ];

  it('pins each package outside the snapshot to its own latest next release', () => {
    const pins = planDependencyPins({
      packages: PACKAGES,
      bumped: new Set(['@pie-element/multiple-choice']),
      releases: new Map([
        ['@pie-lib/render-ui', { version: '8.0.0-next.20261002090000', gitHead: 'a', own: true }],
        ['@pie-lib/config-ui', { version: '14.0.0-next.20261002090000', gitHead: 'b', own: true }],
        ['@pie-element/multiple-choice', { version: '13.4.0-next.30', gitHead: 'c', own: true }],
        ['@pie-element/brand-new', null],
        // The tag points at a legacy build and this repo has no snapshot of hotspot yet.
        ['@pie-element/hotspot', { version: '11.3.5-next.0', gitHead: 'legacy', own: false }],
      ]),
    });

    expect(Object.fromEntries(pins)).toEqual({
      '@pie-lib/render-ui': '8.0.0-next.20261002090000',
      '@pie-lib/config-ui': '14.0.0-next.20261002090000',
    });
  });

  it('leaves a package alone when its committed version is what next holds', () => {
    const pins = planDependencyPins({
      packages: [{ name: '@pie-lib/config-ui', version: '14.0.0-next.50' }],
      bumped: new Set(),
      releases: new Map([
        ['@pie-lib/config-ui', { version: '14.0.0-next.50', gitHead: 'b', own: true }],
      ]),
    });

    expect(pins.size).toBe(0);
  });
});

describe('published gitHead lookup', () => {
  const PACKAGES = [
    { name: '@pie-element/a', dir: 'packages/a' },
    { name: '@pie-element/b', dir: 'packages/b' },
    { name: '@pie-element/c', dir: 'packages/c' },
  ];

  const OWN = '14.0.0-next.20261001070500';
  const OWN_OLDER = '13.4.0-next.20260930120000';

  // A fake registry: `tags` answers `<pkg>/next`, `versions` the abbreviated packument and
  // `<pkg>/<version>`.
  const registry = (
    tags: Record<string, { version: string; gitHead?: string } | number>,
    versions: Record<string, Record<string, string>> = {}
  ) => {
    const requested: string[] = [];
    const fetchImpl = async (url: string) => {
      requested.push(url);
      const [, encoded, rest] = /registry\.npmjs\.org\/([^/]+)(?:\/(.+))?$/.exec(url) ?? [];
      const name = decodeURIComponent(encoded ?? '');
      if (rest === 'next') {
        const tag = tags[name];
        if (typeof tag === 'number') return new Response('error', { status: tag });
        return tag ? new Response(JSON.stringify(tag)) : new Response('', { status: 404 });
      }
      const known = versions[name] ?? {};
      if (!rest) {
        return new Response(
          JSON.stringify({ versions: Object.fromEntries(Object.keys(known).map((v) => [v, {}])) })
        );
      }
      const version = decodeURIComponent(rest);
      return version in known
        ? new Response(JSON.stringify({ version, gitHead: known[version] }))
        : new Response('', { status: 404 });
    };
    return { fetchImpl, requested };
  };

  it('recognises only this repo’s datetime snapshots as its own', () => {
    expect(isOwnSnapshotVersion(OWN, 'next')).toBe(true);
    expect(isOwnSnapshotVersion('13.4.0-next.28', 'next')).toBe(false);
    expect(isOwnSnapshotVersion('13.4.5-next.0', 'next')).toBe(false);
  });

  it('reads the dist tag as plain text, not as a pattern', () => {
    expect(isOwnSnapshotVersion(OWN, 'n.xt')).toBe(false);
    expect(isOwnSnapshotVersion(OWN, '(')).toBe(false);
    expect(isOwnSnapshotVersion('14.0.0-n.xt.20261001070500', 'n.xt')).toBe(true);
    expect(isOwnSnapshotVersion('14.0.0-next.120261001070500', 'next')).toBe(false);
  });

  it('takes the tag when it points at this repo’s snapshot, in one request', async () => {
    const { fetchImpl, requested } = registry({
      '@pie-element/a': { version: OWN, gitHead: 'own123' },
    });

    const gitHeads = await fetchPublishedGitHeads([PACKAGES[0]], 'next', { fetchImpl });

    expect(gitHeads.get('@pie-element/a')).toBe('own123');
    expect(requested).toEqual(['https://registry.npmjs.org/@pie-element%2Fa/next']);
  });

  // Legacy pie-elements publishes the same names and can move `next`. Its gitHead is a commit
  // this repo does not have, which would republish the package on every merge.
  it('finds this repo’s newest snapshot when someone else moved the tag', async () => {
    const { fetchImpl } = registry(
      { '@pie-element/a': { version: '13.4.5-next.0', gitHead: 'legacy999' } },
      {
        '@pie-element/a': {
          [OWN_OLDER]: 'older111',
          [OWN]: 'own123',
          '13.4.5-next.0': 'legacy999',
        },
      }
    );

    const gitHeads = await fetchPublishedGitHeads([PACKAGES[0]], 'next', { fetchImpl });

    expect(gitHeads.get('@pie-element/a')).toBe('own123');
  });

  // Before the first snapshot, `next` is this repo's last `-next.N`, whose gitHead is on develop.
  it('falls back to the tag’s gitHead when no snapshot has been published yet', async () => {
    const { fetchImpl } = registry(
      { '@pie-element/a': { version: '13.4.0-next.28', gitHead: '4fb24d97' } },
      { '@pie-element/a': { '13.4.0-next.28': '4fb24d97' } }
    );

    const gitHeads = await fetchPublishedGitHeads([PACKAGES[0]], 'next', { fetchImpl });

    expect(gitHeads.get('@pie-element/a')).toBe('4fb24d97');
  });

  // The packument runs to megabytes; a tag on this repo's own history needs no search.
  it('skips the search when the tag’s gitHead is a commit this repo has', async () => {
    const { fetchImpl, requested } = registry({
      '@pie-element/a': { version: '13.4.0-next.28', gitHead: '4fb24d97' },
    });

    const gitHeads = await fetchPublishedGitHeads([PACKAGES[0]], 'next', {
      fetchImpl,
      isKnownCommit: (sha: string) => sha === '4fb24d97',
    });

    expect(gitHeads.get('@pie-element/a')).toBe('4fb24d97');
    expect(requested).toEqual(['https://registry.npmjs.org/@pie-element%2Fa/next']);
  });

  it('names the packages whose committed version npm does not hold', async () => {
    const { fetchImpl } = registry({}, { '@pie-element/a': { '1.0.0': 'a'.repeat(40) } });
    const failingC = async (url: string) =>
      url.includes('%2Fc/') ? new Response('error', { status: 502 }) : fetchImpl(url);

    const unpublished = await fetchUnpublishedPackages(
      PACKAGES.map((pkg) => ({ ...pkg, version: '1.0.0' })),
      { fetchImpl: failingC }
    );

    // c's registry error measures it from its version bump, as before.
    expect([...unpublished]).toEqual(['@pie-element/b']);
  });

  it('reads a missing tag or a registry error as no gitHead', async () => {
    const { fetchImpl } = registry({ '@pie-element/c': 502 });

    const gitHeads = await fetchPublishedGitHeads(PACKAGES.slice(1), 'next', { fetchImpl });

    expect(Object.fromEntries(gitHeads)).toEqual({
      '@pie-element/b': null,
      '@pie-element/c': null,
    });
  });
});

// `collectUnreleasedFiles` is the part PIE-1073 replaced: release intent used to be the range of
// one push, which a cancelled or failed run took to the grave. These exercise real git history,
// because the whole question is what git reports about commits that have been rebased,
// reordered, or never released. Each runs git dozens of times, which takes seconds on a busy
// machine.
describe('unreleased-file collection', { timeout: 30_000 }, () => {
  const MC = 'packages/elements-svelte/mc-populated-blank';
  const CHOICE = 'packages/elements-react/multiple-choice';

  const run = (rootDir: string, args: string[]) =>
    execFileSync('git', args, {
      cwd: rootDir,
      encoding: 'utf8',
      env: {
        ...process.env,
        GIT_AUTHOR_NAME: 'test',
        GIT_AUTHOR_EMAIL: 'test@example.com',
        GIT_COMMITTER_NAME: 'test',
        GIT_COMMITTER_EMAIL: 'test@example.com',
        GIT_CONFIG_GLOBAL: '/dev/null',
        GIT_CONFIG_SYSTEM: '/dev/null',
      },
    }).trim();

  async function makeGitFixture() {
    const rootDir = await makeRepoFixture(ELEMENTS);
    run(rootDir, ['init', '-q', '-b', 'develop']);
    return rootDir;
  }

  const write = async (rootDir: string, path: string, content: string) => {
    const target = join(rootDir, path);
    await mkdir(dirname(target), { recursive: true });
    await writeFile(target, content, 'utf8');
  };

  const commit = (rootDir: string, message: string, extra: string[] = []) => {
    run(rootDir, ['add', '-A']);
    run(rootDir, ['commit', '-q', '-m', message, ...extra]);
    return run(rootDir, ['rev-parse', 'HEAD']);
  };

  const bumpVersion = async (rootDir: string, dir: string, name: string, version: string) => {
    await write(rootDir, `${dir}/package.json`, JSON.stringify({ name, version }));
  };

  const unreleased = (rootDir: string, head = 'HEAD', unpublished?: Set<string>) =>
    planSynthesizedChangeset({
      rootDir,
      changedFiles: collectUnreleasedFiles({
        rootDir,
        head,
        packages: collectPublishablePackages(rootDir),
        unpublished,
      }),
    });

  it('treats a package whose code postdates its own version bump as unreleased', async () => {
    const rootDir = await makeGitFixture();
    commit(rootDir, 'initial');

    // Released: the version moved after the code landed.
    await write(rootDir, `${MC}/src/index.ts`, 'export const a = 1;\n');
    commit(rootDir, 'feat(mc): a');
    await bumpVersion(rootDir, MC, '@pie-element/mc-populated-blank', '1.0.1');
    commit(rootDir, 'chore(release): version packages (next)');

    expect(unreleased(rootDir)).toEqual([]);

    // Unreleased: code after the bump.
    await write(rootDir, `${MC}/src/index.ts`, 'export const a = 2;\n');
    commit(rootDir, 'fix(mc): b');

    expect(unreleased(rootDir)).toEqual(['@pie-element/mc-populated-blank']);
  });

  // The regression the push-range baseline caused and a repo-wide "last release commit" baseline
  // would keep causing. The auto-release push rebases onto the branch tip when a merge lands
  // mid-run, so the bump commit ends up on top of code it never released. Measuring per package
  // is what keeps that code visible.
  it('still reports work the version bump was rebased on top of', async () => {
    const rootDir = await makeGitFixture();
    const base = commit(rootDir, 'initial');

    // Merge A, then the release run for A starts from A.
    await write(rootDir, `${MC}/src/index.ts`, 'export const a = 1;\n');
    const mergeA = commit(rootDir, 'feat(mc): a');

    // Merge B lands while that run is still building.
    await write(rootDir, `${CHOICE}/src/index.ts`, 'export const b = 1;\n');
    commit(rootDir, 'feat(choice): b');

    // The run's push is rejected, so it rebases its bump for A onto B and pushes that.
    run(rootDir, ['checkout', '-q', '-b', 'bump', mergeA]);
    await bumpVersion(rootDir, MC, '@pie-element/mc-populated-blank', '1.0.1');
    commit(rootDir, 'chore(release): version packages (next)');
    run(rootDir, ['rebase', '-q', 'develop']);
    run(rootDir, ['branch', '-qf', 'develop', 'HEAD']);
    run(rootDir, ['checkout', '-q', 'develop']);

    // The bump is now the tip, above B. A is released, B is not.
    expect(unreleased(rootDir)).toEqual(['@pie-element/multiple-choice']);
    expect(base).not.toEqual(mergeA);
  });

  // A run that dies takes its synthesized changeset with it. The next run has to pick the
  // packages up on its own, which is what makes the pipeline self-healing.
  it('reports packages from a release that never happened, however many merges ago', async () => {
    const rootDir = await makeGitFixture();
    commit(rootDir, 'initial');

    await write(rootDir, `${MC}/src/index.ts`, 'export const a = 1;\n');
    commit(rootDir, 'feat(mc): a');
    // Six more merges land; every release run for them is cancelled or fails.
    for (let i = 0; i < 6; i += 1) {
      await write(rootDir, 'docs.md', `docs ${i}\n`);
      commit(rootDir, `docs: ${i}`);
    }
    await write(rootDir, `${CHOICE}/src/index.ts`, 'export const b = 1;\n');
    commit(rootDir, 'feat(choice): b');

    expect(unreleased(rootDir)).toEqual([
      '@pie-element/mc-populated-blank',
      '@pie-element/multiple-choice',
    ]);
  });

  it('reports a package that has never been released from this repo', async () => {
    const rootDir = await makeRepoFixture({
      ...ELEMENTS,
      'packages/elements-svelte/brand-new': { name: '@pie-element/brand-new' },
    });
    run(rootDir, ['init', '-q', '-b', 'develop']);
    commit(rootDir, 'initial');

    // Its manifest arrived with a version npm holds, as a package moved here from another repo
    // does, so the add commit is its release point, and only code added after it counts.
    expect(unreleased(rootDir)).toEqual([]);

    await write(
      rootDir,
      'packages/elements-svelte/brand-new/src/index.ts',
      'export const a = 1;\n'
    );
    commit(rootDir, 'feat(brand-new): first code');

    expect(unreleased(rootDir)).toEqual(['@pie-element/brand-new']);
  });

  it('reports a new package, whose version npm does not hold, from the commit that adds it', async () => {
    const rootDir = await makeRepoFixture({
      ...ELEMENTS,
      'packages/shared/brand-new': { name: '@pie-element/brand-new' },
    });
    run(rootDir, ['init', '-q', '-b', 'develop']);
    await write(rootDir, 'packages/shared/brand-new/src/index.ts', 'export const a = 1;\n');
    commit(rootDir, 'feat(brand-new): add the package');

    expect(unreleased(rootDir, 'HEAD', new Set(['@pie-element/brand-new']))).toEqual([
      '@pie-element/brand-new',
    ]);
  });

  it('does not treat a dependency-only manifest edit as a release point', async () => {
    const rootDir = await makeGitFixture();
    commit(rootDir, 'initial');

    await write(rootDir, `${MC}/src/index.ts`, 'export const a = 1;\n');
    commit(rootDir, 'feat(mc): a');
    await write(
      rootDir,
      `${MC}/package.json`,
      JSON.stringify({
        name: '@pie-element/mc-populated-blank',
        version: '1.0.0',
        dependencies: { '@pie-lib/render-ui': '^6.0.1' },
      })
    );
    commit(rootDir, 'build(deps): bump render-ui');

    expect(unreleased(rootDir)).toEqual(['@pie-element/mc-populated-blank']);
  });

  it('ignores unreleased changes confined to non-shipping paths', async () => {
    const rootDir = await makeGitFixture();
    commit(rootDir, 'initial');

    await write(rootDir, `${MC}/src/index.test.ts`, 'it("x", () => {});\n');
    await write(rootDir, `${CHOICE}/src/__tests__/index.tsx`, 'export {};\n');
    commit(rootDir, 'test: add coverage');

    expect(unreleased(rootDir)).toEqual([]);
  });

  // An `@types/bun` pin across the shared packages (#436) recorded every one of them.
  it('ignores an unreleased manifest edit confined to @types devDependencies', async () => {
    const rootDir = await makeGitFixture();
    commit(rootDir, 'initial');

    await write(
      rootDir,
      `${MC}/package.json`,
      JSON.stringify({
        version: '1.0.0',
        name: '@pie-element/mc-populated-blank',
        devDependencies: { '@types/bun': '1.3.0' },
      })
    );
    await write(
      rootDir,
      `${CHOICE}/package.json`,
      JSON.stringify({
        version: '1.0.0',
        name: '@pie-element/multiple-choice',
        devDependencies: { 'lodash-es': '4.17.21' },
      })
    );
    commit(rootDir, 'build(deps): pin @types/bun, vendor lodash-es');

    expect(unreleased(rootDir)).toEqual(['@pie-element/multiple-choice']);
  });

  it('ignores an unreleased manifest edit confined to test scripts', async () => {
    const rootDir = await makeGitFixture();
    commit(rootDir, 'initial');

    await write(
      rootDir,
      `${MC}/package.json`,
      JSON.stringify({
        version: '1.0.0',
        name: '@pie-element/mc-populated-blank',
        scripts: { test: 'bun x vitest run --root ../../.. ./' },
      })
    );
    await write(
      rootDir,
      `${CHOICE}/package.json`,
      JSON.stringify({
        version: '1.0.0',
        name: '@pie-element/multiple-choice',
        scripts: { build: 'vite build' },
      })
    );
    commit(rootDir, 'fix(test): run package tests through the root config, add a build');

    expect(unreleased(rootDir)).toEqual(['@pie-element/multiple-choice']);
  });

  // Snapshots commit no version, so the last bump in git is the last stable release. Measured
  // from there, every package touched since would republish on every merge.
  describe('measured from the published snapshot', () => {
    const unreleasedSince = (
      rootDir: string,
      gitHeads: Record<string, string | null>,
      unpublished?: Set<string>
    ) =>
      planSynthesizedChangeset({
        rootDir,
        changedFiles: collectUnreleasedFiles({
          rootDir,
          head: 'HEAD',
          packages: collectPublishablePackages(rootDir),
          publishedGitHeads: new Map(Object.entries(gitHeads)),
          unpublished,
        }),
      });

    it('selects only what changed after the commit the snapshot was built from', async () => {
      const rootDir = await makeGitFixture();
      commit(rootDir, 'initial');

      await write(rootDir, `${MC}/src/index.ts`, 'export const a = 1;\n');
      await write(rootDir, `${CHOICE}/src/index.ts`, 'export const b = 1;\n');
      const snapshotted = commit(rootDir, 'feat: a and b');

      await write(rootDir, `${CHOICE}/src/index.ts`, 'export const b = 2;\n');
      commit(rootDir, 'fix(choice): b');

      expect(
        unreleasedSince(rootDir, {
          '@pie-element/mc-populated-blank': snapshotted,
          '@pie-element/multiple-choice': snapshotted,
        })
      ).toEqual(['@pie-element/multiple-choice']);
    });

    it('falls back to the last version bump without a snapshot, or with one git does not know', async () => {
      const rootDir = await makeGitFixture();
      commit(rootDir, 'initial');

      await write(rootDir, `${MC}/src/index.ts`, 'export const a = 1;\n');
      await write(rootDir, `${CHOICE}/src/index.ts`, 'export const b = 1;\n');
      commit(rootDir, 'feat: a and b');

      expect(
        unreleasedSince(rootDir, {
          '@pie-element/mc-populated-blank': null,
          '@pie-element/multiple-choice': 'f'.repeat(40),
        })
      ).toEqual(['@pie-element/mc-populated-blank', '@pie-element/multiple-choice']);
    });

    // render-ui's hand-set `8.0.0-next.0` was never published, but its snapshots were.
    it('measures from the snapshot even when npm does not hold the committed version', async () => {
      const rootDir = await makeGitFixture();
      commit(rootDir, 'initial');

      await write(rootDir, `${MC}/src/index.ts`, 'export const a = 1;\n');
      const snapshotted = commit(rootDir, 'feat(mc): a');

      expect(
        unreleasedSince(
          rootDir,
          { '@pie-element/mc-populated-blank': snapshotted },
          new Set(['@pie-element/mc-populated-blank'])
        )
      ).toEqual([]);
    });

    // A version edited by hand, such as render-ui's base raised past legacy's 7.x, is a bump in
    // git but not a release. Reading it as one would skip the package, and its unreleased code.
    it('does not read a version edited after the snapshot as a release', async () => {
      const rootDir = await makeGitFixture();
      commit(rootDir, 'initial');
      const snapshotted = commit(rootDir, 'snapshot published from here', ['--allow-empty']);

      await write(rootDir, `${MC}/src/index.ts`, 'export const a = 1;\n');
      commit(rootDir, 'fix(mc): unreleased');
      await bumpVersion(rootDir, MC, '@pie-element/mc-populated-blank', '8.0.0-next.0');
      commit(rootDir, 'chore(release): raise the base past a taken major');

      expect(unreleasedSince(rootDir, { '@pie-element/mc-populated-blank': snapshotted })).toEqual([
        '@pie-element/mc-populated-blank',
      ]);
    });

    // After a stable release the back-merged bump is newer than the snapshot. The package is
    // selected once more, which moves `next` back above `latest`.
    it('selects a package again after a stable release lands above its snapshot', async () => {
      const rootDir = await makeGitFixture();
      commit(rootDir, 'initial');

      await write(rootDir, `${MC}/src/index.ts`, 'export const a = 1;\n');
      const snapshotted = commit(rootDir, 'feat(mc): a');
      await bumpVersion(rootDir, MC, '@pie-element/mc-populated-blank', '14.0.0');
      commit(rootDir, 'chore(release): version packages');

      expect(unreleasedSince(rootDir, { '@pie-element/mc-populated-blank': snapshotted })).toEqual([
        '@pie-element/mc-populated-blank',
      ]);
    });

    // The develop tip a snapshot was built from need not be on the history being measured, for
    // example after a force-push. Selecting from the bump republishes rather than skips.
    it('ignores a snapshot built from a commit off this history', async () => {
      const rootDir = await makeGitFixture();
      commit(rootDir, 'initial');

      run(rootDir, ['checkout', '-q', '-b', 'elsewhere']);
      await write(rootDir, `${MC}/src/index.ts`, 'export const a = 1;\n');
      const offHistory = commit(rootDir, 'feat(mc): somewhere else');
      run(rootDir, ['checkout', '-q', 'develop']);

      await write(rootDir, `${MC}/src/index.ts`, 'export const a = 2;\n');
      commit(rootDir, 'feat(mc): on develop');

      expect(unreleasedSince(rootDir, { '@pie-element/mc-populated-blank': offHistory })).toEqual([
        '@pie-element/mc-populated-blank',
      ]);
    });
  });
});
