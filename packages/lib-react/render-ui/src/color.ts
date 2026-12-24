// @ts-nocheck

// The fallbacks that were MUI palette shades keep their hex values, so nothing changes with no theme.
export const defaults = {
  TEXT: 'black',
  DISABLED: 'grey',
  DISABLED_SECONDARY: '#ABABAB',
  DISABLED_TEXT: '#545454', // for text that is disabled but still has to be read - a non-editable label
  // CORRECT and INCORRECT are the pie-players base light values. They hold 4.70:1 and 4.93:1
  // against white, so the borders, text and white-glyph badges that read them pass with no theme.
  CORRECT: '#208537',
  CORRECT_SECONDARY: '#e8f5e9',
  CORRECT_TERTIARY: '#0EA449',
  CORRECT_WITH_ICON: '#087D38',
  INCORRECT: '#a65f00',
  INCORRECT_SECONDARY: '#ffebee',
  INCORRECT_WITH_ICON: '#BF0D00',
  MISSING: '#d32f2f',
  MISSING_WITH_ICON: '#6A78A1',
  PRIMARY: '#3f51b5',
  PRIMARY_LIGHT: '#9fa8da',
  PRIMARY_DARK: '#283593',
  SECONDARY: '#f50057',
  SECONDARY_LIGHT: '#f48fb1',
  SECONDARY_DARK: '#880e4f',
  TERTIARY: '#146EB3',
  TERTIARY_LIGHT: '#D0E2F0',
  BACKGROUND: 'rgba(255,255,255,0)',
  BACKGROUND_DARK: '#ECEDF1',
  // hover/selected fill - inline-dropdown menu items, its authoring toolbar, graphing's
  // selected tools. Not the dropdown menu's own background: the menu paper reads BACKGROUND.
  DROPDOWN_BACKGROUND: '#E0E1E6',
  // this is only used for multi-trait-rubric, we might want to use BACKGROUND_DARK instead
  SECONDARY_BACKGROUND: 'rgba(241,241,241,1)',
  // raised surface for cards, answer pools, and menus;
  SURFACE: '#EBECF1',
  BORDER: '#9A9A9A',
  BORDER_LIGHT: '#D1D1D1',
  BORDER_DARK: '#66686A',
  BORDER_GRAY: '#7E8494',
  // these are used for authored tables
  TABLE_GRID: 'black',
  TABLE_GRID_LIGHT: '#dfe2e5',
  TABLE_STRIPE: '#f6f8fa',
  BLACK: '#000000',
  WHITE: '#ffffff',
  TRANSPARENT: 'transparent',
  // this is used for multiple-choice accessibility
  FOCUS_CHECKED: '#BBDEFB',
  FOCUS_CHECKED_BORDER: '#1565C0',
  FOCUS_UNCHECKED: '#E0E0E0',
  FOCUS_UNCHECKED_BORDER: '#757575',
  // the keyboard focus ring on a button or toolbar control
  BUTTON_FOCUS_OUTLINE: '#3B82F6',
  // this is used for select text tokens
  HIGHLIGHT: '#fff9c4',
  // elevation shadows, mixed to each reader's strength, and MUI's modal backdrop
  SHADOW: '#000000',
  SCRIM: 'rgba(0, 0, 0, 0.5)',
  BLUE_GREY100: '#F3F5F7',
  BLUE_GREY300: '#81848F',
  BLUE_GREY600: '#7E8494',
  BLUE_GREY900: '#152452',
  // this is used for charting
  FADED_PRIMARY: '#DCDAFB',
  // these are used for the math keypad buttons
  KEYPAD_BUTTON: 'rgb(188, 194, 229)',
  KEYPAD_BUTTON_OPERATOR: 'rgb(255, 159, 192)',
  // rgba(245, 0, 87, 0.4) over white, made opaque so it can be re-expressed over the background
  KEYPAD_EMPTY_PLACEHOLDER: 'rgb(251, 153, 188)',
  KEYPAD_BUTTON_HOVER: 'rgb(214, 218, 239)',
  KEYPAD_BUTTON_OPERATOR_HOVER: 'rgb(255, 197, 217)',
  // the editable-html toolbar, its button ink and pressed fill
  EDITOR_TOOLBAR: '#efefef',
  EDITOR_TOOLBAR_INK: '#495B8F',
  EDITOR_TOOLBAR_PRESSED: '#B3B7C5',
  // these are used for graphing UI elements
  BUTTON_BORDER: 'rgba(0, 0, 0, 0.23)',
  BUTTON_HOVER_BG: 'rgba(0, 0, 0, 0.08)',
  // the MUI theme's contained button
  BUTTON_FILL: '#e0e0e0',
  BUTTON_TEXT: '#000000',
  BUTTON_HOVER_FILL: '#bdbdbd',
};

Object.freeze(defaults);

export const v =
  (prefix) =>
  (...args) => {
    const fallback = args.pop();
    return args.reduceRight((acc, v) => {
      return `var(--${prefix}-${v}, ${acc})`;
    }, fallback);
  };

const pv = v('pie');

export const text = () => pv('text', defaults.TEXT);
export const disabled = () => pv('disabled', defaults.DISABLED);
export const disabledSecondary = () => pv('disabled-secondary', defaults.DISABLED_SECONDARY);
export const disabledText = () => pv('disabled-text', 'text', defaults.DISABLED_TEXT);
export const correct = () => pv('correct', defaults.CORRECT);
export const correctSecondary = () => pv('correct-secondary', defaults.CORRECT_SECONDARY);
export const correctTertiary = () => pv('correct-tertiary', defaults.CORRECT_TERTIARY);
export const correctWithIcon = () => pv('correct-icon', defaults.CORRECT_WITH_ICON);
export const incorrect = () => pv('incorrect', defaults.INCORRECT);
export const incorrectWithIcon = () => pv('incorrect-icon', defaults.INCORRECT_WITH_ICON);
export const incorrectSecondary = () => pv('incorrect-secondary', defaults.INCORRECT_SECONDARY);
export const missing = () => pv('missing', defaults.MISSING);
export const missingWithIcon = () => pv('missing-icon', defaults.MISSING_WITH_ICON);

export const primary = () => pv('primary', defaults.PRIMARY);
export const primaryLight = () => pv('primary-light', defaults.PRIMARY_LIGHT);
export const primaryDark = () => pv('primary-dark', defaults.PRIMARY_DARK);
// The registry has no primary-text token, so the primary text is the text.
export const primaryText = () => text();
export const fadedPrimary = () => pv('faded-primary', defaults.FADED_PRIMARY);

export const secondary = () => pv('secondary', defaults.SECONDARY);
export const secondaryLight = () => pv('secondary-light', defaults.SECONDARY_LIGHT);
export const secondaryDark = () => pv('secondary-dark', defaults.SECONDARY_DARK);

export const secondaryText = () => pv('secondary-text', 'text', defaults.TEXT);
export const background = () => pv('background', defaults.BACKGROUND);
// The MUI theme's paper (menus, dialogs): opaque white with no theme, where background() is clear.
export const paper = () => pv('background', defaults.WHITE);
export const backgroundDark = () => pv('background-dark', defaults.BACKGROUND_DARK);
export const secondaryBackground = () => pv('secondary-background', defaults.SECONDARY_BACKGROUND);
export const dropdownBackground = () => pv('dropdown-background', defaults.DROPDOWN_BACKGROUND);
export const surface = () => pv('surface', defaults.SURFACE);

export const tertiary = () => pv('tertiary', defaults.TERTIARY);
export const tertiaryLight = () => pv('tertiary-light', defaults.TERTIARY_LIGHT);

export const border = () => pv('border', defaults.BORDER);
export const borderLight = () => pv('border-light', defaults.BORDER_LIGHT);
export const borderDark = () => pv('border-dark', defaults.BORDER_DARK);
export const borderGray = () => pv('border-gray', defaults.BORDER_GRAY);

export const tableGrid = () => pv('table-grid', 'text', defaults.TABLE_GRID);
export const tableGridLight = () => pv('table-grid-light', 'border-light', defaults.TABLE_GRID_LIGHT);
export const tableStripe = () => pv('table-stripe', 'background-dark', defaults.TABLE_STRIPE);
// The fill, text and outline of an answer choice under the pointer and once selected, set by the theme.
// An element passes the item's authored colour as `fallback`, which applies where no theme sets the
// token. Without either the selected fill mixes the text into the page, a step off it in either polarity.
export const choiceHoverBg = (fallback?: string) =>
  pv('choice-hover-bg', fallback ?? pv('background-dark', defaults.BACKGROUND_DARK));
export const choiceHoverColor = (fallback?: string) => pv('choice-hover-color', fallback ?? text());
export const choiceHoverOutline = (fallback?: string) => pv('choice-hover-outline', fallback ?? defaults.TRANSPARENT);
export const choiceSelectedBg = (fallback?: string) =>
  pv(
    'choice-selected-bg',
    fallback ?? `color-mix(in srgb, ${text()} 12%, var(--pie-background, ${defaults.WHITE}))`,
  );
export const choiceSelectedColor = (fallback?: string) => pv('choice-selected-color', fallback ?? text());
export const choiceSelectedOutline = (fallback?: string) =>
  pv('choice-selected-outline', fallback ?? defaults.TRANSPARENT);

export const black = () => pv('black', defaults.BLACK);
export const white = () => pv('white', defaults.WHITE);
export const transparent = () => defaults.TRANSPARENT;

export const focusChecked = () => pv('focus-checked', defaults.FOCUS_CHECKED);
export const focusCheckedBorder = () => pv('focus-checked-border', defaults.FOCUS_CHECKED_BORDER);
export const focusUnchecked = () => pv('focus-unchecked', defaults.FOCUS_UNCHECKED);
export const focusUncheckedBorder = () => pv('focus-unchecked-border', defaults.FOCUS_UNCHECKED_BORDER);
export const buttonFocusOutline = () => pv('button-focus-outline', defaults.BUTTON_FOCUS_OUTLINE);
// The focus ring chain from THEMING.md. Its first link, focus-outline, is planned and no scheme
// defines it yet, so it falls through to the registered button and checked-border focus tokens. One
// line, so tests/pie-token-contract.test.ts sees the tokens it reads.
export const focusOutline = () => pv('focus-outline', 'button-focus-outline', 'focus-checked-border', defaults.FOCUS_CHECKED_BORDER);
// The keyboard focus ring for a control drawn on its own fill rather than the page, such as a
// keypad key, where the focus chain can fall under 3:1. It falls back through that chain.
export const keyboardFocusOutline = () => pv('focus-keyboard-outline', 'focus-outline', 'button-focus-outline', 'focus-checked-border', defaults.FOCUS_CHECKED_BORDER);
/** @deprecated The keyboard focus ring is {@link focusOutline}. */
export const keyBoardFocusIndicator = focusOutline;

export const blueGrey100 = () => pv('blue-grey-100', defaults.BLUE_GREY100);
export const blueGrey300 = () => pv('blue-grey-300', defaults.BLUE_GREY300);
export const blueGrey600 = () => pv('blue-grey-600', defaults.BLUE_GREY600);
export const blueGrey900 = () => pv('blue-grey-900', defaults.BLUE_GREY900);
// The fill behind marked text, such as select-text's predefined tokens; --pie-text holds 4.5:1 on it.
export const highlight = () => pv('highlight', defaults.HIGHLIGHT);
// The colour of an elevation shadow: menus, dialogs, toolbars, a lifted tile. Readers take it through
// shadowAt, at the strength their fixed black had.
export const shadow = () => pv('shadow', defaults.SHADOW);
export const shadowAt = (share: number) => `color-mix(in srgb, ${shadow()} ${share}%, transparent)`;
// The veil a modal dialog lays over the page.
export const scrim = () => pv('scrim', defaults.SCRIM);

const channels = (literal) => {
  const hex = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(literal);
  return hex ? hex.slice(1).map((h) => parseInt(h, 16)) : literal.match(/\d+/g).slice(0, 3).map(Number);
};

/**
 * A fill authored for a white page, re-expressed as `share` of a hue mixed into --pie-background.
 * The hue is solved so that the mix over white is `literal` exactly: a white or absent background
 * renders `literal`, and a dark scheme darkens the fill along with its background, so the scheme's
 * light ink stays legible on it. `share` is a power of two so the solved hue is whole.
 */
const overBackground = (literal, share) => {
  const hue = channels(literal).map((c) => (c - 255 * (1 - share)) / share);
  return `color-mix(in srgb, rgb(${hue.join(' ')}) ${share * 100}%, ${pv('background', defaults.WHITE)})`;
};

// Hover keeps half the rest share, so it moves towards the background under every scheme.
export const keypadButton = () => pv('keypad-button', overBackground(defaults.KEYPAD_BUTTON, 0.5));
export const keypadButtonOperator = () =>
  pv('keypad-button-operator', overBackground(defaults.KEYPAD_BUTTON_OPERATOR, 0.5));
export const keypadEmptyPlaceholder = () => pv('keypad-empty-placeholder', overBackground(defaults.KEYPAD_EMPTY_PLACEHOLDER, 0.5));
export const keypadButtonHover = () => pv('keypad-button-hover', overBackground(defaults.KEYPAD_BUTTON_HOVER, 0.25));
export const keypadButtonOperatorHover = () =>
  pv('keypad-button-operator-hover', overBackground(defaults.KEYPAD_BUTTON_OPERATOR_HOVER, 0.25));
// Key label ink. Under a light scheme the key fills sit darker than the background, so an ink whose
// channels sum under 450 scales towards black, by up to 40%: that holds grey-on-light-grey and
// purple-on-light-green labels at 4.5:1. Every dark scheme's ink sums higher and passes unchanged.
const inkShade = 'clamp(0.6, (r + g + b) / 450, 1)';
export const keypadInk = () =>
  `rgb(from ${text()} calc(r * ${inkShade}) calc(g * ${inkShade}) calc(b * ${inkShade}))`;
// 12.5% keeps the toolbar's icons above 3:1 under a dark background.
export const editorToolbar = () => overBackground(defaults.EDITOR_TOOLBAR, 0.125);

/**
 * `literal` on a light page with no colour scheme, otherwise `origin`. Schemes set the collapse to
 * 100%; a dark Base Theme does not, so `originOnLight` says how `origin` reads on a light page.
 */
const onLightPage = (origin, literal, originOnLight: 'dark' | 'light') => {
  const lightness = '(r + g + b) / 765';
  const away = originOnLight === 'dark' ? `0.5 - ${lightness}` : `${lightness} - 0.5`;
  const share = `clamp(0, (${away}) * 100, 1)`;
  const fixed = channels(literal).map((c, i) => `calc(${'rgb'[i]} + (${c} - ${'rgb'[i]}) * ${share})`);
  return `color-mix(in srgb, ${origin} ${pv('fixed-hue-collapse', '0%')}, rgb(from ${origin} ${fixed.join(' ')}))`;
};

// The editor toolbar's button ink.
export const editorToolbarInk = () => onLightPage(text(), defaults.EDITOR_TOOLBAR_INK, 'dark');
// A pressed toolbar button's fill: under a theme, 25% of the text into the toolbar fill.
export const editorToolbarPressed = (toolbarFill = editorToolbar()) =>
  onLightPage(`color-mix(in srgb, ${text()} 25%, ${toolbarFill})`, defaults.EDITOR_TOOLBAR_PRESSED, 'light');
export const buttonBorder = () => pv('button-border', defaults.BUTTON_BORDER);
export const buttonHoverBg = () => pv('button-hover-bg', defaults.BUTTON_HOVER_BG);
// The MUI theme's contained button, keeping its former greys with no theme. Its hover reads the same
// token as buttonHoverBg, the registry's opaque button hover fill. Only the fallbacks differ: graphing's
// outlined buttons tint their transparent fill, while a contained button replaces its grey one.
export const buttonBackground = () => pv('button-bg', defaults.BUTTON_FILL);
export const buttonText = () => pv('button-color', defaults.BUTTON_TEXT);
export const buttonHoverBackground = () => pv('button-hover-bg', defaults.BUTTON_HOVER_FILL);

export const visualElementsColors = {
  AXIS_LINE_COLOR: '#5A53C9',
  ROLLOVER_FILL_BAR_COLOR: '#050F2D',
  GRIDLINES_COLOR: '#8E88EA',
  PLOT_FILL_COLOR: '#1463B3',
  SHAPES_FILL_COLOR: '#7986cb',
};
