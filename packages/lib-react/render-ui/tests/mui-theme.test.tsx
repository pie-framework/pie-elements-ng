/**
 * The one MUI theme (PIE-1568): its palette reads the --pie-* tokens, MUI declares its own
 * variables outside the --pie-* namespace, and portals render into a host inside the layout root.
 */
import React, { act } from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { createRoot, type Root } from 'react-dom/client';
import Button from '@mui/material/Button';
import Checkbox from '@mui/material/Checkbox';
import Dialog from '@mui/material/Dialog';
import Menu from '@mui/material/Menu';
import MenuItem from '@mui/material/MenuItem';
import Popover from '@mui/material/Popover';
import Radio from '@mui/material/Radio';
import Select from '@mui/material/Select';
import Switch from '@mui/material/Switch';
import TextField from '@mui/material/TextField';
import Tooltip from '@mui/material/Tooltip';

import * as color from '../src/color.js';
import { MUI_ROOT_CLASS, pieMuiTheme } from '../src/mui-theme.js';
import UiLayout from '../src/ui-layout.js';

const Layout = UiLayout as any;
const theme = pieMuiTheme as any;

const roots: Root[] = [];

const render = (element: React.ReactElement, host = document.createElement('div')) => {
  if (!host.isConnected) document.body.appendChild(host);
  const root = createRoot(host);
  roots.push(root);
  act(() => root.render(element));
  return root;
};

afterEach(() => {
  for (const root of roots.splice(0)) act(() => root.unmount());
  document.body.innerHTML = '';
});

const layoutRoot = () => document.querySelector(`.${MUI_ROOT_CLASS}`) as HTMLElement;

const emittedCss = () => [...document.querySelectorAll('style')].map((s) => s.textContent).join('\n');

/** Sets every --pie-* token the emitted CSS reads to one dark colour on `element`. */
const applyDarkScheme = (element: HTMLElement) => {
  for (const token of new Set(emittedCss().match(/--pie-[a-z0-9-]+/g))) {
    element.style.setProperty(token, 'rgb(18, 18, 18)');
  }
};

const MUI_DEFAULT_COLOURS = ['#1976d2', '#d32f2f', '#9c27b0', 'rgb(25, 118, 210)', 'rgb(211, 47, 47)', 'rgb(156, 39, 176)'];
const WHITE = ['#fff', '#ffffff', 'white', 'rgb(255, 255, 255)'];
const COLOUR_PROPERTIES = ['color', 'background-color', 'border-top-color', 'border-bottom-color', 'outline-color', 'fill'];

/**
 * The elements under `root` drawn in MUI's default primary, secondary or error colour, or in white
 * text or background, each with the property that draws it.
 */
const defaultColoured = (root: Element) =>
  [root, ...root.querySelectorAll('*')].flatMap((element) => {
    const style = getComputedStyle(element);
    const value = (property: string) => style.getPropertyValue(property).trim().toLowerCase();
    const found = COLOUR_PROPERTIES.filter((property) => MUI_DEFAULT_COLOURS.includes(value(property)));
    for (const property of ['color', 'background-color']) {
      if (WHITE.includes(value(property))) found.push(`${property} white`);
    }
    return found.map((property) => `${element.className} ${property}`);
  });

/**
 * A layout with an open menu, popover and tooltip and one of each control MUI colours. The switch is
 * checked: an unchecked switch keeps MUI's white thumb, a gap the theme gap inventory tracks.
 */
const Showcase = () => {
  const [anchor, setAnchor] = React.useState<HTMLElement | null>(null);
  return (
    <Layout>
      <button ref={setAnchor}>Anchor</button>
      <Button variant="contained">Contained</Button>
      <Button variant="outlined">Outlined</Button>
      <Button>Text</Button>
      <Checkbox checked readOnly />
      <Radio checked readOnly />
      <Switch checked readOnly />
      <TextField error helperText="Required" label="Name" />
      <Select value="a">
        <MenuItem value="a">A</MenuItem>
      </Select>
      <Tooltip title="Hint" open>
        <span>Tooltip target</span>
      </Tooltip>
      {anchor ? (
        <>
          <Menu open anchorEl={anchor} transitionDuration={0}>
            <MenuItem selected>Option</MenuItem>
          </Menu>
          <Popover open anchorEl={anchor} transitionDuration={0}>
            Popover body
          </Popover>
        </>
      ) : null}
    </Layout>
  );
};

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

  it('draws tooltips in the page background on the text colour', () => {
    expect(theme.components.MuiTooltip.styleOverrides).toEqual({
      tooltip: { backgroundColor: color.text(), color: color.paper() },
      arrow: { color: color.text() },
    });
  });

  it('keeps the contained button on its colours with no theme', () => {
    const contained = theme.components.MuiButton.styleOverrides.contained;

    expect(contained.backgroundColor).toBe('var(--pie-button-bg, #e0e0e0)');
    expect(contained.color).toBe('var(--pie-button-color, #000000)');
    expect(contained['&:hover'].backgroundColor).toBe('var(--pie-button-hover-bg, #bdbdbd)');
  });

  /** The text input and the select combobox under `root`, each a direct child of its field. */
  const fields = (root: Element) =>
    [root.querySelector('input'), root.querySelector('[role="combobox"]')].map((input) => {
      expect(input?.classList).toContain('MuiInputBase-input');
      const field = input?.parentElement as HTMLElement;
      expect(field.classList).toContain('MuiInputBase-root');
      return field;
    });
  const hasRule = (field: HTMLElement, rule: string) =>
    [...field.classList].some((name) => emittedCss().includes(`.${name}${rule}`));
  const FOCUSED = ':has(> .MuiInputBase-input:focus-visible)';

  it('rings a standard text field and select whose input has keyboard focus', () => {
    render(
      <Layout>
        <TextField variant="standard" label="Name" />
        <Select variant="standard" value="a">
          <MenuItem value="a">A</MenuItem>
        </Select>
      </Layout>,
    );

    for (const field of fields(layoutRoot())) {
      expect(hasRule(field, `${FOCUSED}{outline:2px solid ${color.keyboardFocusOutline()};outline-offset:2px;}`)).toBe(
        true,
      );
    }
  });

  // The ring would cross the floating label, which sits on the outlined border.
  it('marks an outlined text field and select with its border instead of the ring', () => {
    render(
      <Layout>
        <TextField label="Name" />
        <Select value="a">
          <MenuItem value="a">A</MenuItem>
        </Select>
      </Layout>,
    );

    for (const field of fields(layoutRoot())) {
      expect(field.classList).toContain('MuiOutlinedInput-root');
      expect(hasRule(field, `${FOCUSED}{outline:none;}`)).toBe(true);
      expect(
        hasRule(
          field,
          `${FOCUSED}:not(.Mui-error) .MuiOutlinedInput-notchedOutline{border-color:${color.keyboardFocusOutline()};border-width:2px;}`,
        ),
      ).toBe(true);
    }
  });

  it('draws keyboard focus on ButtonBase from the keyboard focus chain', () => {
    expect(theme.components.MuiButtonBase.styleOverrides.root['&.Mui-focusVisible']).toEqual({
      outline: `2px solid ${color.keyboardFocusOutline()}`,
      outlineOffset: '2px',
    });
  });

  // Their parents clip overflow, which would cut off a ring drawn outside them, and a shadow around
  // them would cover their neighbours.
  it('draws the ring inside switches, tabs, menu items and list items', () => {
    const { MuiSwitch, MuiTab, MuiMenuItem, MuiListItemButton } = theme.components;

    for (const override of [MuiSwitch.styleOverrides.switchBase, MuiTab.styleOverrides.root, MuiMenuItem.styleOverrides.root, MuiListItemButton.styleOverrides.root]) {
      expect(override['&.Mui-focusVisible']).toEqual({ outlineOffset: '-2px', boxShadow: 'none' });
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

describe('MUI theme under a scheme', () => {
  // The scan's positive controls: MUI's own theme draws its default blue, and with no scheme the
  // portalled menu is drawn on white.
  it('finds the MUI default colour on a control outside the layout', () => {
    render(<Button variant="contained">Bare</Button>);

    expect(defaultColoured(document.body).join(' ')).toContain('MuiButton-contained');
  });

  it('finds the white menu paper with no scheme', () => {
    render(<Showcase />);

    expect(defaultColoured(layoutRoot()).some((found) => /MuiMenu-paper.* background-color white/.test(found))).toBe(
      true,
    );
  });

  it('draws no MUI default palette colour and no white under a dark scheme, portals included', () => {
    const scheme = document.createElement('div');
    render(<Showcase />, scheme);
    applyDarkScheme(scheme);

    expect(layoutRoot().querySelector('.MuiMenu-paper')).not.toBeNull();
    expect(layoutRoot().querySelector('.MuiTooltip-tooltip')).not.toBeNull();
    expect(defaultColoured(layoutRoot())).toEqual([]);
  });

  // The tooltip's text reads --pie-background, whose transparent default would leave it unreadable.
  it('draws tooltip text in an opaque colour with no scheme', () => {
    render(<Showcase />);

    const tooltip = layoutRoot().querySelector('.MuiTooltip-tooltip') as HTMLElement;
    expect(WHITE).toContain(getComputedStyle(tooltip).color.trim().toLowerCase());
  });

  it('restyles an open menu when the scheme changes, without a remount', () => {
    const scheme = document.createElement('div');
    scheme.style.setProperty('--pie-background', 'rgb(250, 250, 250)');
    render(<Showcase />, scheme);

    const paper = document.querySelector('.MuiMenu-paper') as HTMLElement;
    expect(getComputedStyle(paper).backgroundColor).toBe('rgb(250, 250, 250)');

    scheme.style.setProperty('--pie-background', 'rgb(18, 18, 18)');

    expect(document.querySelector('.MuiMenu-paper')).toBe(paper);
    expect(getComputedStyle(paper).backgroundColor).toBe('rgb(18, 18, 18)');
  });

  // pie-players' reduce-motion rule covers whatever sits under the item's `data-pie-content` host.
  it('puts menus, popovers, dialogs and tooltips under the item content', () => {
    const content = document.createElement('div');
    content.setAttribute('data-pie-content', '');
    render(
      <>
        <Showcase />
        <Layout>
          <Dialog open>Dialog body</Dialog>
        </Layout>
      </>,
      content,
    );

    for (const selector of ['.MuiMenu-root', '.MuiPopover-root:not(.MuiMenu-root)', '.MuiDialog-root', '.MuiTooltip-popper']) {
      expect(document.querySelector(selector)?.closest('[data-pie-content]')).toBe(content);
    }
  });
});

describe('MUI theme portals', () => {
  it('renders portals into the portal host, the last child of the layout root', () => {
    render(<Showcase />);

    const host = layoutRoot().lastElementChild as HTMLElement;
    expect(host.hasAttribute('data-pie-mui-portals')).toBe(true);
    expect(host.style.display).toBe('contents');
    expect(host.querySelector('.MuiMenu-root')).not.toBeNull();
    expect(host.querySelector('.MuiTooltip-popper')).not.toBeNull();
  });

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

  it('hands a container ref passed on a later render the root', () => {
    const first = React.createRef<HTMLDivElement>();
    const second = React.createRef<HTMLDivElement>();

    const root = render(<Layout containerRef={first} />);
    act(() => root.render(<Layout containerRef={second} />));

    expect(first.current).toBeNull();
    expect(second.current).toBe(layoutRoot());
  });
});

describe('elevation shadows and the modal backdrop (PIE-1572)', () => {
  it('mixes the shadow token to a reader’s strength', () => {
    expect(color.shadowAt(20)).toBe('color-mix(in srgb, var(--pie-shadow, #000000) 20%, transparent)');
  });

  it('casts MUI’s 25 elevations in the shadow token, at MUI’s own geometry and shares', () => {
    expect(theme.shadows).toHaveLength(25);
    expect(theme.shadows[0]).toBe('none');
    for (const shadow of theme.shadows.slice(1)) {
      expect(shadow).not.toMatch(/rgba\(0,\s*0,\s*0/);
      expect(shadow).toContain('var(--pie-shadow');
    }
    expect(theme.shadows[1]).toBe(
      `0px 2px 1px -1px ${color.shadowAt(20)},0px 1px 1px 0px ${color.shadowAt(14)},0px 1px 3px 0px ${color.shadowAt(12)}`,
    );
  });

  it('veils the page behind a dialog with the scrim, and leaves a menu’s backdrop clear', () => {
    const anchor = document.createElement('button');
    document.body.appendChild(anchor);
    render(
      <Layout>
        <Dialog open>Dialog</Dialog>
        <Menu open anchorEl={anchor}>
          <MenuItem>Item</MenuItem>
        </Menu>
      </Layout>,
    );

    expect(emittedCss()).toContain(':not(.MuiBackdrop-invisible){background-color:var(--pie-scrim');
    const backdrops = [...document.querySelectorAll('.MuiBackdrop-root')];
    expect(backdrops.filter((b) => b.classList.contains('MuiBackdrop-invisible'))).toHaveLength(1);
    expect(backdrops.filter((b) => !b.classList.contains('MuiBackdrop-invisible'))).toHaveLength(1);
  });
});
