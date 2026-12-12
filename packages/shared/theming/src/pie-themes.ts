/**
 * PIE Default Themes
 *
 * Provides default light and dark themes with PIE branding.
 * PIE brand color: Orange (#FF6F00 / orange[800])
 *
 * These themes provide good defaults while remaining fully customizable.
 */

import type { PieThemeExtended } from './types.js';

/**
 * PIE Orange - Primary brand color
 */
export const PIE_ORANGE = '#FF6F00';

// Each preset's page colour and ink. --pie-white and --pie-black take them, as pie-players' themes
// set them: --pie-white is the page colour and --pie-black the ink, in light and dark alike.
const LIGHT_PAGE = '#ffffff';
const LIGHT_INK = '#1a202c';
const DARK_PAGE = '#1a202c';
const DARK_INK = '#e2e8f0';

// The light theme's primary: a darker orange than the brand's, so the page colour reads on it as ink
// (5.2:1; the brand orange gives 2.8:1) and it stands 3:1 from the page as a selected or plotted mark.
const LIGHT_PRIMARY = '#C2410C';

// The surface, input edge and checked-focus border, which the button tokens reuse.
const LIGHT_SURFACE = '#EBECF1';
const LIGHT_BORDER_DARK = '#66686A';
const LIGHT_FOCUS = '#1976D2';
const DARK_SURFACE = '#2d3748';
const DARK_BORDER_DARK = '#9E9E9E';
const DARK_FOCUS = '#2196F3';

/**
 * PIE Light Theme
 *
 * A clean, professional light theme with PIE orange branding.
 * Designed for optimal readability and accessibility (WCAG AA compliant).
 */
export const PIE_LIGHT_THEME: Partial<PieThemeExtended> = {
  // Core text and backgrounds
  'base-content': LIGHT_INK, // Dark grey for text
  'base-100': LIGHT_PAGE, // White background
  'base-200': '#f7fafc', // Very light grey
  'base-300': '#e2e8f0', // Light grey for borders

  // PIE Brand colors (orange primary)
  primary: LIGHT_PRIMARY,
  'primary-light': '#FFA726',
  'primary-dark': '#9A3412', // 7.3:1 under the page colour, for the hovered state of a primary fill
  'faded-primary': '#FFF3E0',

  // Secondary colors (blue)
  secondary: '#1E88E5',
  'secondary-light': '#64B5F6',
  'secondary-dark': '#1565C0',

  // Tertiary colors (indigo)
  tertiary: '#3949AB',
  'tertiary-light': '#9FA8DA',

  // Status colors - Correct (green)
  success: '#43A047',
  'correct-secondary': '#E8F5E9',
  'correct-tertiary': '#388E3C',
  'correct-icon': '#2E7D32',

  // Status colors - Incorrect (red)
  error: '#E53935',
  'incorrect-secondary': '#FFEBEE',
  'incorrect-icon': '#C62828',

  // Status colors - Missing/Warning (amber)
  warning: '#B45309', // --pie-missing, read as text: 5.0:1 on base-100 and 4.6:1 on background-dark
  'missing-icon': '#757575',

  // Disabled states
  disabled: '#9E9E9E',
  'disabled-secondary': '#E0E0E0',
  'disabled-text': '#545454', // dimmed, but 7.4:1 on base-100 so it stays readable

  // Backgrounds
  'background-dark': '#F5F5F5',
  'secondary-background': '#FAFAFA',
  'dropdown-background': '#ffffff',
  surface: LIGHT_SURFACE,

  // Borders
  border: '#BDBDBD',
  'border-light': '#E0E0E0',
  'border-dark': LIGHT_BORDER_DARK,
  'border-gray': '#9E9E9E',

  // Focus states
  'focus-checked': '#BBDEFB',
  'focus-checked-border': LIGHT_FOCUS,
  'focus-unchecked': '#E0E0E0',
  'focus-unchecked-border': '#757575',

  // Blue-grey palette
  'blue-grey-100': '#F3F5F7',
  'blue-grey-300': '#9094A0',
  'blue-grey-900': '#152452',

  // Page colour and ink, which pie-players inverts with the theme
  black: LIGHT_INK,
  white: LIGHT_PAGE,

  // Buttons: ink on the surface, a step darker on hover and press
  'button-bg': LIGHT_SURFACE, // ink 13.8:1
  'button-color': LIGHT_INK,
  'button-border': LIGHT_BORDER_DARK, // 5.6:1 on the page
  'button-hover-bg': '#DDE1E8', // ink 12.4:1
  'button-hover-color': LIGHT_INK,
  'button-hover-border': LIGHT_INK,
  'button-active-bg': '#CBD5E0', // ink 11.0:1
  'button-focus-outline': LIGHT_FOCUS, // 4.6:1 on the page

  // The registry's other required tokens
  'focus-keyboard-outline': '#0952c8', // 3.9:1 on a keypad key, where the focus ring above is 2.6:1
  highlight: '#fef4ca', // ink 14.8:1
  'content-emphasis': '#b00000', // 7.4:1 on the page
  scrim: 'rgba(0, 0, 0, 0.3)',
  shadow: '#000000',
  'fixed-hue-collapse': '0%',
};

/**
 * PIE Dark Theme
 *
 * A modern dark theme with PIE orange branding.
 * Designed for reduced eye strain and WCAG AA compliance in dark environments.
 */
export const PIE_DARK_THEME: Partial<PieThemeExtended> = {
  // Core text and backgrounds
  'base-content': DARK_INK, // Light grey for text
  'base-100': DARK_PAGE, // Dark blue-grey background
  'base-200': '#2d3748', // Medium dark grey
  'base-300': '#4a5568', // Medium grey for borders

  // PIE Brand colors (orange primary - brighter for dark mode)
  primary: '#FF9800',
  'primary-light': '#FFB74D',
  'primary-dark': '#F57C00',
  'faded-primary': '#E6510040',

  // Secondary colors (cyan)
  secondary: '#42A5F5',
  'secondary-light': '#90CAF9',
  'secondary-dark': '#1E88E5',

  // Tertiary colors (indigo)
  tertiary: '#9FA8DA', // link text: 7.1:1 on base-100, and distinct from tertiary-light for hover states and two-tone icons
  'tertiary-light': '#7986CB',

  // Status colors - Correct (green)
  success: '#4CAF50',
  'correct-secondary': '#1B5E2040',
  'correct-tertiary': '#43A047',
  'correct-icon': '#66BB6A',

  // Status colors - Incorrect (red)
  error: '#F44336',
  'incorrect-secondary': '#B71C1C40',
  'incorrect-icon': '#EF5350',

  // Status colors - Missing/Warning
  warning: '#FB8C00',
  'missing-icon': '#9E9E9E',

  // Disabled states
  disabled: '#757575',
  'disabled-secondary': '#424242',
  'disabled-text': '#A0AEC0', // dimmed, but 7.2:1 on base-100 so it stays readable

  // Backgrounds
  'background-dark': '#0f1419', // Very dark background
  'secondary-background': '#2d3748', // Medium dark background
  'dropdown-background': '#2d3748',
  surface: DARK_SURFACE,

  // Borders
  border: '#616161',
  'border-light': '#424242',
  'border-dark': DARK_BORDER_DARK,
  'border-gray': '#757575',

  // Focus states
  'focus-checked': '#0D47A1',
  'focus-checked-border': DARK_FOCUS,
  'focus-unchecked': '#424242',
  'focus-unchecked-border': '#9E9E9E',

  // Blue-grey palette
  'blue-grey-100': '#37474F',
  'blue-grey-300': '#526B77', // select-text hover fill: keeps base-content at 4.57:1; 2.90:1 on base-100, as text on it (13.2:1) is under the 13.5:1 both need
  'blue-grey-600': '#78909C',
  'blue-grey-900': '#ECEFF1',

  // Page colour and ink, which pie-players inverts with the theme
  black: DARK_INK,
  white: DARK_PAGE,

  // Buttons: ink on the surface, a step lighter on hover and press
  'button-bg': DARK_SURFACE, // ink 9.7:1
  'button-color': DARK_INK,
  'button-border': DARK_BORDER_DARK, // 6.1:1 on the page
  'button-hover-bg': '#4a5568', // ink 6.1:1
  'button-hover-color': DARK_INK,
  'button-hover-border': DARK_INK,
  'button-active-bg': '#5a6578', // ink 4.8:1
  'button-focus-outline': DARK_FOCUS, // 5.2:1 on the page

  // The registry's other required tokens
  'focus-keyboard-outline': '#93c5fd', // 4.1:1 on a keypad key, where the focus ring above is 2.4:1
  highlight: '#534600', // ink 7.6:1
  'content-emphasis': '#ff6666', // 5.7:1 on the page
  scrim: 'rgba(0, 0, 0, 0.3)',
  shadow: '#000000',
  'fixed-hue-collapse': '0%',
};

/**
 * Get theme by name
 */
export function getPieTheme(theme: 'light' | 'dark'): Partial<PieThemeExtended> {
  return theme === 'dark' ? PIE_DARK_THEME : PIE_LIGHT_THEME;
}

/**
 * PIE theme names
 */
export const PIE_THEME_NAMES = ['light', 'dark'] as const;
export type PieThemeName = (typeof PIE_THEME_NAMES)[number];
