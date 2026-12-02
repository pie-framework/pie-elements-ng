// @ts-nocheck

import React from 'react';
import { createTheme, StyledEngineProvider, ThemeProvider } from '@mui/material/styles';
import * as color from './color.js';

/** The class on a layout root that MUI declares the theme's CSS variables on. */
export const MUI_ROOT_CLASS = 'pie-mui-root';

// Every value from a `color` helper, so MUI derives no uncertified colour. A role with no light or
// dark token reuses its main colour.
const role = (main, light = main, dark = main) => ({ main, light, dark, contrastText: color.white() });

const insetFocusRing = { '&.Mui-focusVisible': { outlineOffset: '-2px' } };

/**
 * The one MUI theme of the React elements (PIE-1568), with a palette of `var(--pie-*)` chains.
 * `nativeColor` derives colours with `color-mix()`, since MUI's `alpha` and siblings throw on
 * `var()`: adjust a palette colour with `theme.alpha`. The `--mui-pie-*` variables sit on each layout
 * root, where a self-scoped `<pie-theme>` reaches them, and on `:root` for portals in `<body>`.
 */
export const pieMuiTheme = createTheme({
  cssVariables: {
    nativeColor: true,
    cssVarPrefix: 'mui-pie',
    rootSelector: `:root, .${MUI_ROOT_CLASS}`,
    disableCssColorScheme: true,
  },
  typography: {
    fontFamily: 'inherit',
  },
  palette: {
    primary: role(color.primary(), color.primaryLight(), color.primaryDark()),
    secondary: role(color.secondary(), color.secondaryLight(), color.secondaryDark()),
    error: role(color.incorrectWithIcon()),
    warning: role(color.missing()),
    success: role(color.correct()),
    info: role(color.tertiary(), color.tertiaryLight()),
    text: {
      primary: color.text(),
      secondary: color.text(),
      disabled: color.disabledText(),
    },
    background: {
      default: color.background(),
      paper: color.paper(),
    },
    divider: color.borderLight(),
    action: {
      active: color.text(),
      hover: color.backgroundDark(),
      selected: color.focusChecked(),
      disabled: color.disabledText(),
      disabledBackground: color.backgroundDark(),
    },
  },
  components: {
    MuiTypography: {
      styleOverrides: {
        root: { fontFamily: 'inherit' },
      },
    },
    MuiButton: {
      styleOverrides: {
        contained: {
          backgroundColor: color.buttonBackground(),
          color: color.buttonText(),
          '&:hover': {
            backgroundColor: color.buttonHoverBackground(),
          },
        },
      },
    },
    // ButtonBase sets `outline: 0`, leaving keyboard focus to the ripple alone.
    MuiButtonBase: {
      styleOverrides: {
        root: {
          '&.Mui-focusVisible': {
            outline: `2px solid ${color.keyboardFocusOutline()}`,
            outlineOffset: '2px',
          },
        },
      },
    },
    // A switch, a tab strip and a menu clip their overflow, so their controls draw the ring inside.
    MuiSwitch: { styleOverrides: { switchBase: insetFocusRing } },
    MuiTab: { styleOverrides: { root: insetFocusRing } },
    MuiMenuItem: { styleOverrides: { root: insetFocusRing } },
    MuiListItemButton: { styleOverrides: { root: insetFocusRing } },
  },
});

/**
 * The theme, with the layout root as every portal's container, so menus, dialogs and tooltips sit
 * inside the theme scope. Popover sets its own `<body>` default, so it needs the container too. A
 * portal mounted on the first render (inline-dropdown's kept-mounted menu) mounts before the ref is
 * set, so the root is found by `containerClass`; outside the document it falls back to `<body>`.
 */
export const PieMuiProvider = ({ containerRef, containerClass, children }) => {
  const scopedTheme = React.useMemo(() => {
    const container = () =>
      containerRef?.current ?? (containerClass && document.querySelector(`.${containerClass}`)) ?? undefined;
    const withContainer = (name, outer) => ({
      ...outer.components?.[name],
      defaultProps: { ...outer.components?.[name]?.defaultProps, container },
    });

    return (outer) => ({
      ...outer,
      components: {
        ...outer.components,
        MuiModal: withContainer('MuiModal', outer),
        MuiPopover: withContainer('MuiPopover', outer),
        MuiPopper: withContainer('MuiPopper', outer),
      },
    });
  }, [containerRef, containerClass]);

  return (
    <StyledEngineProvider injectFirst>
      <ThemeProvider theme={pieMuiTheme}>
        <ThemeProvider theme={scopedTheme}>{children}</ThemeProvider>
      </ThemeProvider>
    </StyledEngineProvider>
  );
};
