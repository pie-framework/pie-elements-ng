import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

/**
 * The Svelte element and library packages may only read `--pie-*` names that the
 * `pie-players` token registry owns. A name invented here is invisible to that
 * registry's gate, so no color scheme overrides it and no contrast rule covers
 * it — the failure mode PIE-857 closed by retiring the `--pie-correct-answer-*`
 * family onto the canonical tokens below.
 *
 * Element-private sizing and variant hooks use the `--mpb-*` / `--vc-*`
 * prefixes instead and are deliberately outside the host contract.
 *
 * Adding a name here means the token is `canonical-semantic` and `active` in
 * `pie-players` - `packages/theme/src/token-registry.json`. Anything else needs
 * a registry entry over there first, not an entry here.
 */
const REGISTERED_CANONICAL_TOKENS = new Set([
  '--pie-background',
  '--pie-background-dark',
  '--pie-black',
  '--pie-border',
  '--pie-border-dark',
  '--pie-border-light',
  '--pie-button-focus-outline',
  '--pie-choice-hover-bg',
  '--pie-choice-hover-color',
  '--pie-choice-hover-outline',
  '--pie-choice-selected-bg',
  '--pie-choice-selected-color',
  '--pie-choice-selected-outline',
  '--pie-content-emphasis',
  '--pie-correct-icon',
  '--pie-correct-secondary',
  '--pie-correct-tertiary',
  '--pie-disabled',
  '--pie-disabled-text',
  '--pie-faded-primary',
  '--pie-fixed-hue-collapse',
  '--pie-focus-checked',
  '--pie-focus-checked-border',
  '--pie-focus-keyboard-outline',
  '--pie-incorrect-icon',
  '--pie-incorrect-secondary',
  '--pie-primary',
  '--pie-primary-dark',
  '--pie-primary-light',
  '--pie-scrim',
  '--pie-secondary-background',
  // elevation shadow colour, registered in pie-players by PIE-1572 (pie-framework/pie-players#1142).
  '--pie-shadow',
  '--pie-surface',
  '--pie-tertiary',
  '--pie-tertiary-light',
  '--pie-text',
  '--pie-white',
]);

/**
 * `--pie-focus-outline` is `planned` in the registry, not yet defined by the
 * theme. Reading it as the first link of a focus chain is what the PIE-727
 * contract asks for, so it is allowed ahead of its implementation.
 */
const REGISTERED_PLANNED_TOKENS = new Set(['--pie-focus-outline']);

/**
 * `component-public` tokens of `@pie-players/pie-assessment-toolkit`, the colours of its annotation
 * underline and highlighted text. An element names them only to re-point them in a state
 * (`CONTENT_REPOINTS`), so the marks hold on the state's fill.
 */
const REPOINTED_COMPONENT_TOKENS = new Set([
  '--pie-annotation-underline',
  '--pie-annotation-underline-dark',
  '--pie-annotation-highlight-color',
]);

/**
 * The one declaration a Svelte element makes: content in a hovered or selected answer takes the
 * state's colours as its own, so its ink names, emphasis and annotation underline point at the
 * state's text colour, its page names at the element's private state fill or page, and highlighted
 * text at the element's private page ink. pie-players' shade fill re-points the same nine.
 */
const CONTENT_REPOINTS = new Map([
  ['--pie-text', /^currentColor$/],
  ['--pie-black', /^currentColor$/],
  ['--pie-border', /^currentColor$/],
  ['--pie-content-emphasis', /^currentColor$/],
  ['--pie-annotation-underline', /^currentColor$/],
  ['--pie-annotation-underline-dark', /^currentColor$/],
  ['--pie-background', /^var\(--(?!pie-)[a-z0-9-]+\)$/],
  ['--pie-white', /^var\(--(?!pie-)[a-z0-9-]+\)$/],
  ['--pie-annotation-highlight-color', /^var\(--(?!pie-)[a-z0-9-]+\)$/],
]);

const SOURCE_EXTENSIONS = new Set(['.css', '.svelte', '.ts']);
const repoRoot = join(dirname(fileURLToPath(import.meta.url)), '..');

// Paths under `packages/`. Every Svelte library is scanned: an element paints with
// whatever its libraries render.
const SVELTE_SOURCE_PACKAGES = [
  'elements-svelte/mc-populated-blank',
  'elements-svelte/simple-cloze',
  'elements-svelte/video-stimulus',
  'elements-svelte/venn-classification',
  ...readdirSync(join(repoRoot, 'packages/lib-svelte'))
    .filter((entry) => existsSync(join(repoRoot, 'packages/lib-svelte', entry, 'src')))
    .map((entry) => `lib-svelte/${entry}`),
];

/**
 * The React packages reach `--pie-*` through the `color.*()` accessors in
 * `@pie-lib/render-ui`, so that module is the chokepoint: a token it can emit is
 * a token any of the twelve element packages can paint with. PIE-856 moved the
 * `theme.palette.grey` reads onto those accessors, which is only an improvement
 * while every accessor resolves to a name the registry owns.
 *
 * These names are not in that registry and no scheme can reach them directly.
 * `--pie-secondary-text` and the three `--pie-table-*` names chain through to a
 * registered token, and the keypad names end in a color-mix over
 * `--pie-background`, so all of them degrade to a themed value. Closing the gap
 * means a registry entry in `pie-players`, so they are recorded here rather than
 * silently tolerated.
 *
 * The `--pie-table-*` trio arrived with the upstream `pie-lib` sync that added
 * `color.tableGrid()` / `tableGridLight()` / `tableStripe()` for authored tables.
 * They chain onto `--pie-text`, `--pie-border-light` and `--pie-background-dark`
 * respectively, which the registry does own.
 */
const KNOWN_UNREGISTERED_TOKENS = new Set([
  '--pie-keypad-button',
  '--pie-keypad-button-hover',
  '--pie-keypad-button-operator',
  '--pie-keypad-empty-placeholder',
  '--pie-prompt-holder-max-width',
  '--pie-secondary-text',
  '--pie-table-grid',
  '--pie-table-grid-light',
  '--pie-table-stripe',
  '--pie-zoom',
]);

/**
 * Every `--pie-*` the React source tree may name, whether through a `color.*()`
 * accessor or a literal `var()` string. `canonical-semantic` unless noted.
 */
const REACT_ALLOWED_TOKENS = new Set([
  ...REPOINTED_COMPONENT_TOKENS,
  '--pie-background',
  '--pie-background-dark',
  '--pie-black',
  '--pie-blue-grey-100',
  '--pie-blue-grey-300',
  '--pie-blue-grey-600',
  '--pie-blue-grey-900',
  '--pie-border',
  '--pie-border-dark',
  '--pie-border-gray',
  '--pie-border-light',
  '--pie-button-bg',
  '--pie-button-border',
  '--pie-button-color',
  '--pie-button-focus-outline',
  '--pie-button-hover-bg',
  '--pie-choice-hover-bg',
  '--pie-choice-hover-color',
  '--pie-choice-hover-outline',
  '--pie-choice-selected-bg',
  '--pie-choice-selected-color',
  '--pie-choice-selected-outline',
  '--pie-content-emphasis',
  '--pie-correct',
  '--pie-correct-icon',
  '--pie-correct-secondary',
  '--pie-correct-tertiary',
  '--pie-disabled',
  '--pie-disabled-secondary',
  '--pie-disabled-text',
  '--pie-dropdown-background',
  '--pie-faded-primary',
  // palette: 0% under a Base Theme, 100% under every colour scheme; folds authored fixed hues.
  '--pie-fixed-hue-collapse',
  '--pie-focus-checked',
  '--pie-focus-checked-border',
  '--pie-focus-keyboard-outline',
  '--pie-focus-unchecked',
  '--pie-focus-unchecked-border',
  '--pie-highlight',
  '--pie-incorrect',
  '--pie-incorrect-icon',
  '--pie-incorrect-secondary',
  '--pie-missing',
  '--pie-missing-icon',
  // component-public: owned by the passage element, registered in pie-players.
  '--pie-passage-header-background',
  '--pie-primary',
  '--pie-primary-dark',
  '--pie-primary-light',
  '--pie-scrim',
  '--pie-secondary',
  '--pie-secondary-background',
  '--pie-secondary-dark',
  '--pie-secondary-light',
  // elevation shadow colour, which shadowAt() mixes to each reader's strength.
  '--pie-shadow',
  '--pie-surface',
  '--pie-tertiary',
  '--pie-tertiary-light',
  '--pie-text',
  '--pie-white',
]);

const REACT_SOURCE_ROOTS = ['packages/elements-react', 'packages/lib-react'];
const REACT_SOURCE_EXTENSIONS = new Set(['.css', '.ts', '.tsx']);

function sourceFiles(dir: string): string[] {
  const found: string[] = [];
  for (const entry of readdirSync(dir)) {
    if (entry === 'node_modules' || entry === 'dist') continue;
    const path = join(dir, entry);
    if (statSync(path).isDirectory()) {
      found.push(...sourceFiles(path));
    } else if (SOURCE_EXTENSIONS.has(extname(path))) {
      found.push(path);
    }
  }
  return found;
}

function pieTokensIn(pkg: string): Map<string, string[]> {
  const byToken = new Map<string, string[]>();
  for (const file of sourceFiles(join(repoRoot, 'packages', pkg, 'src'))) {
    const contents = readFileSync(file, 'utf8');
    for (const [name] of contents.matchAll(/--pie-[a-z0-9-]+/g)) {
      const seenIn = byToken.get(name) ?? [];
      seenIn.push(file.slice(repoRoot.length + 1));
      byToken.set(name, seenIn);
    }
  }
  return byToken;
}

describe.each(SVELTE_SOURCE_PACKAGES)('%s --pie-* token contract', (pkg) => {
  const tokens = pieTokensIn(pkg);

  it('reads only registered --pie-* tokens', () => {
    const unregistered = [...tokens]
      .filter(
        ([name]) =>
          !REGISTERED_CANONICAL_TOKENS.has(name) &&
          !REGISTERED_PLANNED_TOKENS.has(name) &&
          !REPOINTED_COMPONENT_TOKENS.has(name)
      )
      .map(([name, files]) => `${name} (${[...new Set(files)].join(', ')})`);

    expect(unregistered).toEqual([]);
  });

  it('declares no --pie-* token of its own', () => {
    const declared: string[] = [];
    for (const file of sourceFiles(join(repoRoot, 'packages', pkg, 'src'))) {
      const contents = readFileSync(file, 'utf8');
      // A declaration assigns the name; a read wraps it in var().
      for (const [, name, value] of contents.matchAll(
        /(?<!var\()(--pie-[a-z0-9-]+)\s*:\s*([^;}]*)/g
      )) {
        if (CONTENT_REPOINTS.get(name)?.test(value.trim())) continue;
        declared.push(`${name} (${file.slice(repoRoot.length + 1)})`);
      }
    }

    expect(declared).toEqual([]);
  });
});

function reactSourceFiles(): string[] {
  const found: string[] = [];
  const walk = (dir: string) => {
    for (const entry of readdirSync(dir)) {
      if (entry === 'node_modules' || entry === 'dist') continue;
      const path = join(dir, entry);
      if (statSync(path).isDirectory()) {
        walk(path);
      } else if (REACT_SOURCE_EXTENSIONS.has(extname(path))) {
        found.push(path);
      }
    }
  };
  for (const root of REACT_SOURCE_ROOTS) walk(join(repoRoot, root));
  return found;
}

/*
 * These assertions read every React source file from disk on each run. 5s is
 * comfortable in isolation and not under a loaded suite, and the failure mode
 * is a timeout that reads as a token regression.
 */
describe('React --pie-* token contract', { timeout: 60_000 }, () => {
  it('every color.*() accessor resolves to a registered token', () => {
    const colorModule = readFileSync(
      join(repoRoot, 'packages/lib-react/render-ui/src/color.ts'),
      'utf8'
    );

    // pv('a', 'b', fallback) reads --pie-a, falling back through --pie-b.
    const emitted: string[] = [];
    for (const [, accessor, args] of colorModule.matchAll(
      /export const (\w+) = \(\) => pv\(([^)]*)\)/g
    )) {
      for (const [, token] of args.matchAll(/'([a-z0-9-]+)'/g)) {
        const name = `--pie-${token}`;
        if (
          !REACT_ALLOWED_TOKENS.has(name) &&
          !REGISTERED_PLANNED_TOKENS.has(name) &&
          !KNOWN_UNREGISTERED_TOKENS.has(name)
        ) {
          emitted.push(`${name} (color.${accessor}())`);
        }
      }
    }

    expect(emitted).toEqual([]);
  });

  it('names no --pie-* token outside the registered set', () => {
    const unregistered: string[] = [];
    for (const file of reactSourceFiles()) {
      for (const [name] of readFileSync(file, 'utf8').matchAll(/--pie-[a-z0-9-]+/g)) {
        if (
          REACT_ALLOWED_TOKENS.has(name) ||
          REGISTERED_PLANNED_TOKENS.has(name) ||
          KNOWN_UNREGISTERED_TOKENS.has(name)
        ) {
          continue;
        }
        unregistered.push(`${name} (${file.slice(repoRoot.length + 1)})`);
      }
    }

    expect([...new Set(unregistered)]).toEqual([]);
  });

  it('reads no fixed MUI colour', () => {
    /*
     * The regressions PIE-856 and PIE-1569 closed. The shared MUI theme serves the palette
     * roles from `--pie-*`, but not `grey`, `common`, a numbered shade of a role or the
     * `@mui/material/colors` hues: each holds one hex under every colour scheme, and a
     * numbered shade of a role is undefined. Read the `color.*()` accessor instead.
     */
    const FIXED_READS = [
      /palette\??\.grey/,
      /palette\??\.common/,
      /palette\??\.(primary|secondary|error|warning|info|success)\??\.?\[/,
      /from ['"]@mui\/material\/colors['"]/,
    ];
    const offenders: string[] = [];
    for (const file of reactSourceFiles()) {
      const contents = readFileSync(file, 'utf8');
      for (const pattern of FIXED_READS) {
        if (pattern.test(contents))
          offenders.push(`${file.slice(repoRoot.length + 1)} (${pattern.source})`);
      }
    }

    expect(offenders).toEqual([]);
  });
});

/*
 * PIE-1572: an elevation shadow takes its colour from --pie-shadow, so a scheme or host reaches every
 * one. A literal left in a box-shadow, React or Svelte, stays black under every theme. A literal that
 * is only a var() fallback is the token chain's last link and passes.
 */
const VAR_FALLBACK = /var\(--[a-z0-9-]+,\s*(#[0-9a-f]{3,8}|rgba?\([^)]*\)|black|white)\s*\)/gi;
const LITERAL_COLOUR = /rgba?\(|#[0-9a-f]{3,8}\b|\b(black|white|gr[ae]y)\b/i;
// A CSS declaration up to its end, or a JS style value in one string or template literal.
const SHADOW_VALUES = [/box-shadow\s*:\s*([^;{}`'"]*)/g, /boxShadow\s*:\s*([`'"])([\s\S]*?)\1/g];

// A template literal's ${…} is code that builds the colour, such as a color.*() call, not a colour.
const TEMPLATE_EXPRESSION = /\$\{[^{}]*\}/g;

function literalShadows(source: string): string[] {
  const values = SHADOW_VALUES.flatMap((pattern) =>
    [...source.matchAll(pattern)].map((match) => match[match.length - 1])
  );
  return values.filter((value) =>
    LITERAL_COLOUR.test(value.replace(TEMPLATE_EXPRESSION, '').replace(VAR_FALLBACK, 'var()'))
  );
}

const isTestFile = (path: string) => /(__tests__|\/tests?\/)|\.(test|spec)\./.test(path);

describe('shadow colour contract', { timeout: 60_000 }, () => {
  it('a literal colour is caught, a token or a var() fallback is not', () => {
    expect(literalShadows("a { boxShadow: '0 8px 16px rgba(0,0,0,0.2)' }")).toHaveLength(1);
    expect(
      literalShadows('a {\n  box-shadow:\n    0 1px 2px #000,\n    0 2px 4px red;\n}')
    ).toHaveLength(1);
    // biome-ignore lint/suspicious/noTemplateCurlyInString: a fixture of source code, not a template
    expect(literalShadows('a { boxShadow: `0 8px 16px ${color.shadowAt(20)}` }')).toEqual([]);
    expect(
      literalShadows(
        'a { box-shadow: 0 1px color-mix(in srgb, var(--pie-shadow, #000) 6%, transparent); }'
      )
    ).toEqual([]);
  });

  it('no React or Svelte box-shadow draws a literal colour', () => {
    const files = [
      ...reactSourceFiles(),
      ...SVELTE_SOURCE_PACKAGES.flatMap((pkg) =>
        sourceFiles(join(repoRoot, 'packages', pkg, 'src'))
      ),
    ].filter((file) => !isTestFile(file));
    const offenders = files.flatMap((file) =>
      literalShadows(readFileSync(file, 'utf8')).map(
        (value) => `${file.slice(repoRoot.length + 1)}: ${value.trim()}`
      )
    );

    expect(offenders).toEqual([]);
  });
});
