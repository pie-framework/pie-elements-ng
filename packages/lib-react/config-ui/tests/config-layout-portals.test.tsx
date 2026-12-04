/**
 * The authoring layout takes the shared MUI theme (PIE-1568): its menus render into a portal host
 * inside the layout root, where the theme's variables and a self-scoped <pie-theme> reach them, and
 * lock the page as they would under <body>.
 */
import React from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { act, cleanup, render } from '@testing-library/react';
import Menu from '@mui/material/Menu';
import MenuItem from '@mui/material/MenuItem';
import { MUI_ROOT_CLASS } from '@pie-lib/render-ui';
import ConfigLayout from '../src/layout/config-layout.js';

const Layout = ConfigLayout as any;

afterEach(cleanup);

describe('config layout MUI theme', () => {
  it('carries the theme root class on its main container', () => {
    render(<Layout />);

    expect(document.querySelector('.main-container')?.classList).toContain(MUI_ROOT_CLASS);
  });

  it('opens a menu inside its main container', () => {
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

    const host = document.querySelector('.main-container')?.lastElementChild;
    expect(host?.hasAttribute('data-pie-mui-portals')).toBe(true);
    expect(host?.querySelector('.MuiMenu-paper')).not.toBeNull();
  });

  it('locks the page while its menu is open', async () => {
    let setOpen: (open: boolean) => void = () => {};
    const MenuInLayout = () => {
      const [open, setIsOpen] = React.useState(false);
      const [anchor, setAnchor] = React.useState<HTMLElement | null>(null);
      setOpen = setIsOpen;
      return (
        <Layout>
          <button ref={setAnchor}>Open</button>
          <Menu open={open && Boolean(anchor)} anchorEl={anchor} transitionDuration={0}>
            <MenuItem>Option</MenuItem>
          </Menu>
        </Layout>
      );
    };
    const flush = () => act(() => new Promise((resolve) => setTimeout(resolve, 0)));

    render(<MenuInLayout />);
    await flush();

    act(() => setOpen(true));
    await flush();
    expect(document.body.style.overflowY).toBe('hidden');
    expect(document.querySelector('button')?.closest('[aria-hidden="true"]')).not.toBeNull();

    act(() => setOpen(false));
    await flush();
    expect(document.body.style.overflowY).toBe('');
    expect(document.querySelector('[aria-hidden="true"]:not(.MuiModal-root)')).toBeNull();
  });
});
