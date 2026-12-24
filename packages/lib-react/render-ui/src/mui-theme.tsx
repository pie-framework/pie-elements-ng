// @ts-nocheck

import React from 'react';
import { createTheme, StyledEngineProvider, ThemeProvider } from '@mui/material/styles';
import * as color from './color.js';
import { watchPortalHost } from './page-lock.js';
import { createUniqueId } from './unique-id.js';

/** The class on a layout root that MUI declares the theme's CSS variables on. */
export const MUI_ROOT_CLASS = 'pie-mui-root';

// Every value from a `color` helper, so MUI derives no uncertified colour. A role with no light or
// dark token reuses its main colour.
const role = (main, light = main, dark = main) => ({ main, light, dark, contrastText: color.white() });

// pie-theme draws a page-coloured band around a focused control, outside an inset ring, so it goes.
const insetFocusRing = { '&.Mui-focusVisible': { outlineOffset: '-2px', boxShadow: 'none' } };

const focusRing = { outline: `2px solid ${color.keyboardFocusOutline()}`, outlineOffset: '2px' };

// A text input matches `:focus-visible` on any focus, and a select's combobox on keyboard focus.
const FOCUSED_INPUT = '&:has(> .MuiInputBase-input:focus-visible)';

// MUI's own 25 elevations, with each layer's black re-expressed as the same share of --pie-shadow.
const shadows = createTheme().shadows.map((shadow) =>
  shadow.replace(/rgba\(0,\s*0,\s*0,\s*([\d.]+)\)/g, (_, alpha) => color.shadowAt(Math.round(Number(alpha) * 100))),
);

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
  shadows,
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
        root: { '&.Mui-focusVisible': focusRing },
      },
    },
    // A text field or select marks focus with its underline or border alone.
    MuiInputBase: {
      styleOverrides: {
        root: { [FOCUSED_INPUT]: focusRing },
      },
    },
    // The ring would cross an outlined field's floating label, so its border takes the ring's colour,
    // and an error border keeps its own.
    MuiOutlinedInput: {
      styleOverrides: {
        root: {
          [FOCUSED_INPUT]: {
            outline: 'none',
            '&:not(.Mui-error) .MuiOutlinedInput-notchedOutline': {
              borderColor: color.keyboardFocusOutline(),
              borderWidth: '2px',
            },
          },
        },
      },
    },
    MuiTooltip: {
      styleOverrides: {
        tooltip: { backgroundColor: color.text(), color: color.paper() },
        arrow: { color: color.text() },
      },
    },
    // A dialog's backdrop takes the scrim. The invisible one behind a menu or popover stays clear.
    MuiBackdrop: {
      styleOverrides: {
        root: { '&:not(.MuiBackdrop-invisible)': { backgroundColor: color.scrim() } },
      },
    },
    // A switch, a tab strip and a menu clip their overflow, so their controls draw the ring inside.
    MuiSwitch: { styleOverrides: { switchBase: insetFocusRing } },
    MuiTab: { styleOverrides: { root: insetFocusRing } },
    MuiMenuItem: { styleOverrides: { root: insetFocusRing } },
    MuiListItemButton: { styleOverrides: { root: insetFocusRing } },
  },
});

const PORTAL_HOST_ATTRIBUTE = 'data-pie-mui-portals';

type PortalHost = { id: string; node: HTMLElement | null };

const PortalHostContext = React.createContext<PortalHost | null>(null);

/**
 * The theme, with a `PieMuiPortalHost` as the container of every menu, popover, dialog and tooltip
 * inside it, so they sit inside the theme scope. Popover sets its own `<body>` default, so it needs
 * the container too. A portal mounted on the first render (inline-dropdown's kept-mounted menu)
 * mounts before the host's ref is set, so the host is found by its id, which a shadow root hides:
 * there such a portal stays in `<body>` while it is mounted. With no host, as in `@pie-lib/test-utils`,
 * portals render into `<body>`.
 */
export const PieMuiProvider = ({ children }) => {
  const [host] = React.useState<PortalHost>(() => ({ id: createUniqueId('pie-mui-portals'), node: null }));

  const scopedTheme = React.useMemo(() => {
    const container = () =>
      host.node ?? document.querySelector(`[${PORTAL_HOST_ATTRIBUTE}="${host.id}"]`) ?? undefined;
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
  }, [host]);

  return (
    <StyledEngineProvider injectFirst>
      <ThemeProvider theme={pieMuiTheme}>
        <ThemeProvider theme={scopedTheme}>
          <PortalHostContext.Provider value={host}>{children}</PortalHostContext.Provider>
        </ThemeProvider>
      </ThemeProvider>
    </StyledEngineProvider>
  );
};

/**
 * Where a `PieMuiProvider`'s portals render: the last child of the layout root, so the theme's
 * variables, the `--pie-*` tokens and the authored `extraCSSRules` reach them. Its own box is
 * `display: contents`, so it takes no space and MUI's scroll lock on it changes nothing; the page
 * lock and `aria-hidden` MUI would apply under `<body>` are applied by `watchPortalHost`.
 */
export const PieMuiPortalHost = () => {
  const host = React.useContext(PortalHostContext);

  const setNode = React.useCallback(
    (node: HTMLElement | null) => {
      if (host) host.node = node;
    },
    [host],
  );

  React.useEffect(() => (host?.node ? watchPortalHost(host.node) : undefined), [host]);

  if (!host) return null;

  return <div ref={setNode} {...{ [PORTAL_HOST_ATTRIBUTE]: host.id }} style={{ display: 'contents' }} />;
};
