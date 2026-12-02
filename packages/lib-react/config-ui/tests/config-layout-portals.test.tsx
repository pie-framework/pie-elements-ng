/**
 * The authoring layout takes the shared MUI theme (PIE-1568): its menus render inside the layout
 * root, where the theme's variables and a self-scoped <pie-theme> reach them.
 */
import React from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render } from '@testing-library/react';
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

    expect(document.querySelector('.main-container .MuiMenu-paper')).not.toBeNull();
  });
});
