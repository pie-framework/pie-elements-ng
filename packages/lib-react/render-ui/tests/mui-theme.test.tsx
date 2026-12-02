/**
 * The one MUI theme (PIE-1568): its palette reads the --pie-* tokens, MUI declares its own
 * variables outside the --pie-* namespace, and portals render inside the layout root.
 */
import React, { act } from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { createRoot, type Root } from 'react-dom/client';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import Menu from '@mui/material/Menu';
import MenuItem from '@mui/material/MenuItem';
import Tooltip from '@mui/material/Tooltip';

import * as color from '../src/color.js';
import { MUI_ROOT_CLASS, pieMuiTheme } from '../src/mui-theme.js';
import UiLayout from '../src/ui-layout.js';

const Layout = UiLayout as any;
const theme = pieMuiTheme as any;

const roots: Root[] = [];

const render = (element: React.ReactElement) => {
  const host = document.createElement('div');
  document.body.appendChild(host);
  const root = createRoot(host);
  roots.push(root);
  act(() => root.render(element));
};

afterEach(() => {
  for (const root of roots.splice(0)) act(() => root.unmount());
  document.body.innerHTML = '';
});

const layoutRoot = () => document.querySelector(`.${MUI_ROOT_CLASS}`) as HTMLElement;

const emittedCss = () => [...document.querySelectorAll('style')].map((s) => s.textContent).join('\n');

describe('MUI theme palette', () => {
  it('reads every role from the color helpers', () => {
    const { palette } = theme;

    expect(palette.primary).toMatchObject({
      main: color.primary(),
      light: color.primaryLight(),
      dark: color.primaryDark(),
      contrastText: color.white(),
    });
    expect(palette.secondary).toMatchObject({
      main: color.secondary(),
      light: color.secondaryLight(),
      dark: color.secondaryDark(),
    });
    // A role with no registered light or dark token takes its main colour for them.
    expect(palette.error).toMatchObject({
      main: color.incorrectWithIcon(),
      light: color.incorrectWithIcon(),
      dark: color.incorrectWithIcon(),
    });
    expect(palette.warning.main).toBe(color.missing());
    expect(palette.success.main).toBe(color.correct());
    expect(palette.info).toMatchObject({ main: color.tertiary(), light: color.tertiaryLight() });
    expect(palette.text).toMatchObject({ primary: color.text(), disabled: color.disabledText() });
    expect(palette.background).toMatchObject({ default: color.background(), paper: color.paper() });
    expect(palette.divider).toBe(color.borderLight());
    expect(palette.action).toMatchObject({ disabled: color.disabledText(), selected: color.focusChecked() });
  });

  it('keeps the contained button on its colours with no theme', () => {
    const contained = theme.components.MuiButton.styleOverrides.contained;

    expect(contained.backgroundColor).toBe('var(--pie-button-bg, #e0e0e0)');
    expect(contained.color).toBe('var(--pie-button-color, #000000)');
    expect(contained['&:hover'].backgroundColor).toBe('var(--pie-button-hover-bg, #bdbdbd)');
  });

  it('draws keyboard focus on ButtonBase from the keyboard focus chain', () => {
    expect(theme.components.MuiButtonBase.styleOverrides.root['&.Mui-focusVisible']).toEqual({
      outline: `2px solid ${color.keyboardFocusOutline()}`,
      outlineOffset: '2px',
    });
  });

  // Their parents clip overflow, which would cut off a ring drawn outside them.
  it('draws the ring inside switches, tabs, menu items and list items', () => {
    const { MuiSwitch, MuiTab, MuiMenuItem, MuiListItemButton } = theme.components;

    for (const override of [MuiSwitch.styleOverrides.switchBase, MuiTab.styleOverrides.root, MuiMenuItem.styleOverrides.root, MuiListItemButton.styleOverrides.root]) {
      expect(override['&.Mui-focusVisible'].outlineOffset).toBe('-2px');
    }
  });
});

describe('MUI theme variables', () => {
  it('declares its variables on the layout root and :root, outside the --pie-* namespace', () => {
    render(<Layout />);

    const css = emittedCss();
    expect(css).toContain(`.${MUI_ROOT_CLASS}`);
    expect(css).toMatch(/--mui-pie-palette-primary-main:\s*var\(--pie-primary, #3f51b5\)/);
    // pie-players owns --pie-*: the theme reads those tokens and declares none.
    expect(css).not.toMatch(/--pie-[a-z0-9-]+\s*:/);
    // <pie-theme> owns color-scheme.
    expect(css).not.toMatch(/color-scheme\s*:/);
  });
});

describe('MUI theme portals', () => {
  it('opens a menu inside the layout root', () => {
    const MenuInLayout = () => {
      const [anchor, setAnchor] = React.useState<HTMLElement | null>(null);
      return (
        <Layout>
          <button ref={setAnchor}>Open</button>
          {anchor ? (
            <Menu open anchorEl={anchor}>
              <MenuItem>Option</MenuItem>
            </Menu>
          ) : null}
        </Layout>
      );
    };

    render(<MenuInLayout />);

    expect(layoutRoot().querySelector('.MuiMenu-paper')).not.toBeNull();
  });

  // inline-dropdown's menu: it mounts on the layout's first render, before the root's ref is set.
  it('mounts a kept-mounted menu inside the layout root on the first render', () => {
    render(
      <Layout>
        <Menu open={false} keepMounted anchorEl={null}>
          <MenuItem>Option</MenuItem>
        </Menu>
      </Layout>,
    );

    expect(layoutRoot().querySelector('.MuiMenu-root')).not.toBeNull();
  });

  it('opens a dialog open on the first render inside the layout root', () => {
    render(
      <Layout>
        <Dialog open>Dialog body</Dialog>
      </Layout>,
    );

    expect(layoutRoot().querySelector('.MuiDialog-root')).not.toBeNull();
  });

  it('opens a dialog inside the layout root', () => {
    let open: (value: boolean) => void = () => {};
    const DialogInLayout = () => {
      const [isOpen, setOpen] = React.useState(false);
      open = setOpen;
      return (
        <Layout>
          <Dialog open={isOpen}>Dialog body</Dialog>
        </Layout>
      );
    };

    render(<DialogInLayout />);
    act(() => open(true));

    expect(layoutRoot().querySelector('.MuiDialog-root')).not.toBeNull();
  });

  it('opens a tooltip inside the layout root', () => {
    render(
      <Layout>
        <Tooltip title="Hint" open>
          <Button>Target</Button>
        </Tooltip>
      </Layout>,
    );

    expect(layoutRoot().querySelector('.MuiTooltip-popper')).not.toBeNull();
  });

  it('still hands the caller its container ref', () => {
    const containerRef = React.createRef<HTMLDivElement>();

    render(<Layout containerRef={containerRef} />);

    expect(containerRef.current).toBe(layoutRoot());
  });
});
