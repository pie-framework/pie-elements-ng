import schemesCss from '@pie-players/pie-theme/color-schemes.css?raw';

/**
 * The pie-players colour schemes, read from the stylesheet the demo loads, so the picker lists exactly
 * the schemes that stylesheet can apply. A scheme applies to the subtree whose root carries
 * `data-color-scheme="<id>"`, as under pie-players' `<pie-theme>`.
 */
export type ColorSchemeOption = { id: string; name: string };

export const DEFAULT_COLOR_SCHEME = 'default';

const SMALL_WORDS = new Set(['on']);

const schemeName = (id: string) =>
  id
    .split('-')
    .map((word) => (SMALL_WORDS.has(word) ? word : word[0].toUpperCase() + word.slice(1)))
    .join(' ');

export const COLOR_SCHEMES: ColorSchemeOption[] = [
  { id: DEFAULT_COLOR_SCHEME, name: 'Default' },
  ...[...schemesCss.matchAll(/^\[data-color-scheme="([^"]+)"\]/gm)].map(([, id]) => ({
    id,
    name: schemeName(id),
  })),
];

export const isColorScheme = (value: unknown): value is string =>
  typeof value === 'string' && COLOR_SCHEMES.some(({ id }) => id === value);

/** The `data-color-scheme` attribute for a scheme: none for the default, which sets no tokens. */
export const colorSchemeAttribute = (scheme: string) =>
  scheme === DEFAULT_COLOR_SCHEME ? undefined : scheme;
