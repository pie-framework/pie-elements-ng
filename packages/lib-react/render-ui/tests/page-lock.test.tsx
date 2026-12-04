/**
 * A modal in a layout's portal host locks the page as MUI locks it under <body> (PIE-1568): the
 * document stops scrolling unless the modal opts out, the page outside the newest modal's host is
 * hidden from assistive technology, through shadow roots and slots, and closing restores both. The
 * layout root itself is never locked.
 */
import React, { act } from 'react';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { createRoot, type Root } from 'react-dom/client';
import Dialog from '@mui/material/Dialog';
import Menu from '@mui/material/Menu';
import MenuItem from '@mui/material/MenuItem';

import { InlineMenu } from '../src/inline-menu.js';
import { MUI_ROOT_CLASS } from '../src/mui-theme.js';
import { watchPortalHost } from '../src/page-lock.js';
import UiLayout from '../src/ui-layout.js';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const Layout = UiLayout as any;

type DocumentLock = { scrollLocks: number; modals: Array<{ root: Element; host: Element }>; hidden: Set<Element> };
const pageLocks = () =>
  (globalThis as Record<symbol, WeakMap<Document, DocumentLock> | undefined>)[Symbol.for('pie.mui.pageLock')];

const roots: Root[] = [];

afterEach(() => {
  for (const root of roots.splice(0)) act(() => root.unmount());
  const lock = pageLocks()?.get(document);
  // A lock a failed test left behind would turn the next test's locks into no-ops.
  pageLocks()?.delete(document);
  document.body.innerHTML = '';
  document.body.removeAttribute('style');

  expect(lock?.scrollLocks ?? 0).toBe(0);
  expect(lock?.modals ?? []).toHaveLength(0);
  expect(lock?.hidden.size ?? 0).toBe(0);
});

// The observer sees MUI's changes a microtask later, and a zero-length transition ends on a timer.
const flush = () => act(() => new Promise((resolve) => setTimeout(resolve, 0)));

const mount = (element: React.ReactElement, container: Element | ShadowRoot = document.body) => {
  const host = document.createElement('main');
  container.appendChild(host);
  const root = createRoot(host);
  roots.push(root);
  act(() => root.render(element));
  return host;
};

let setOpen: (open: boolean) => void = () => {};

/** A layout whose menu opens on `setOpen`. */
const MenuPage = ({ menu: MenuComponent = Menu, transitionDuration = 0 }) => {
  const [open, setIsOpen] = React.useState(false);
  const [anchor, setAnchor] = React.useState<HTMLElement | null>(null);
  setOpen = setIsOpen;
  return (
    <Layout>
      <button ref={setAnchor}>Open</button>
      <p>Item content</p>
      <MenuComponent open={open && Boolean(anchor)} anchorEl={anchor} transitionDuration={transitionDuration}>
        <MenuItem>Option</MenuItem>
      </MenuComponent>
    </Layout>
  );
};

/** Player chrome beside a layout whose menu opens on `setOpen`. */
const renderPage = async (props: { menu?: React.ElementType; transitionDuration?: number } = {}) => {
  const chrome = document.createElement('nav');
  chrome.textContent = 'Player chrome';
  document.body.appendChild(chrome);

  mount(<MenuPage {...props} />);
  await flush();

  return { chrome, layoutRoot: document.querySelector(`.${MUI_ROOT_CLASS}`) as HTMLElement };
};

const open = async (value: boolean) => {
  act(() => setOpen(value));
  await flush();
};

const hiddenAncestor = (element: Element | null | undefined) => {
  if (!element) throw new Error('No such element');
  return element.parentElement?.closest('[aria-hidden="true"]') ?? null;
};

const lockState = () => pageLocks()?.get(document);

describe('page lock', () => {
  it('stops the page scrolling while a menu is open, and restores it on close', async () => {
    document.body.style.overflowY = 'auto';
    const { layoutRoot } = await renderPage();

    await open(true);
    expect(document.body.style.overflowY).toBe('hidden');
    // MUI locks the portal host; the layout root keeps its own overflow.
    expect(layoutRoot.style.overflow).toBe('');

    await open(false);
    expect(document.body.style.overflowY).toBe('auto');
    expect(document.body.style.overflowX).toBe('');
    expect(document.body.style.paddingRight).toBe('');
  });

  it('hides the page outside the portal host while a menu is open', async () => {
    const { chrome, layoutRoot } = await renderPage();
    const content = layoutRoot.querySelector('p') as HTMLElement;

    await open(true);
    expect(chrome.getAttribute('aria-hidden')).toBe('true');
    expect(content.getAttribute('aria-hidden')).toBe('true');
    expect(document.querySelector('.MuiMenu-paper')?.closest('[aria-hidden="true"]')).toBeNull();

    await open(false);
    expect(chrome.hasAttribute('aria-hidden')).toBe(false);
    expect(content.hasAttribute('aria-hidden')).toBe(false);
  });

  // MUI releases a menu's container as the menu starts closing, before its exit transition.
  it('releases the page as a menu starts closing', async () => {
    const { chrome } = await renderPage({ transitionDuration: 10_000 });

    await open(true);
    expect(chrome.getAttribute('aria-hidden')).toBe('true');

    act(() => setOpen(false));
    await act(async () => {});
    expect(document.querySelector('.MuiMenu-root')).not.toBeNull();
    expect(chrome.hasAttribute('aria-hidden')).toBe(false);
    expect(document.body.style.overflowY).toBe('');
  });

  // A dialog closes after its transition, so MUI releases it then, as it does under <body>.
  it('holds the page through a dialog exit transition and releases it after', async () => {
    let setDialogOpen: (open: boolean) => void = () => {};
    const DialogPage = () => {
      const [isOpen, setIsOpen] = React.useState(false);
      setDialogOpen = setIsOpen;
      return (
        <Layout>
          <Dialog open={isOpen} transitionDuration={50}>
            Dialog body
          </Dialog>
        </Layout>
      );
    };
    const chrome = document.body.appendChild(document.createElement('nav'));
    mount(<DialogPage />);
    await flush();

    act(() => setDialogOpen(true));
    await flush();
    act(() => setDialogOpen(false));
    await flush();

    expect(document.querySelector('.MuiDialog-root')).not.toBeNull();
    expect(chrome.getAttribute('aria-hidden')).toBe('true');
    expect(document.body.style.overflowY).toBe('hidden');

    await act(() => new Promise((resolve) => setTimeout(resolve, 100)));
    expect(document.querySelector('.MuiDialog-root')).toBeNull();
    expect(chrome.hasAttribute('aria-hidden')).toBe(false);
    expect(document.body.style.overflowY).toBe('');
  });

  it('leaves an element the page hid hidden after the menu closes', async () => {
    const { chrome, layoutRoot } = await renderPage();
    chrome.setAttribute('aria-hidden', 'true');

    await open(true);
    expect(layoutRoot.querySelector('p')?.getAttribute('aria-hidden')).toBe('true');
    await open(false);

    expect(chrome.getAttribute('aria-hidden')).toBe('true');
  });

  // MUI leaves a kept-mounted menu in a host it shares with a dialog without `aria-hidden` once both
  // close, marked closed by its class alone.
  describe.each([
    ['opens and closes over a dialog', ['dialog', 'menu', 'closeMenu']],
    // multi-trait-rubric's pattern: a menu item opens a dialog and closes the menu.
    ['opens a dialog from an item', ['menu', 'pick']],
  ])('a kept-mounted menu that %s', (_, steps) => {
    it('releases the page once the dialog closes', async () => {
      let actions: Record<string, () => void> = {};
      const DialogAndMenu = () => {
        const [dialog, setDialog] = React.useState(false);
        const [menu, setMenu] = React.useState(false);
        const [anchor, setAnchor] = React.useState<HTMLElement | null>(null);
        actions = {
          dialog: () => setDialog(true),
          menu: () => setMenu(true),
          closeMenu: () => setMenu(false),
          pick: () => {
            setDialog(true);
            setMenu(false);
          },
          closeDialog: () => setDialog(false),
        };
        return (
          <Layout>
            <button ref={setAnchor}>Open</button>
            <Dialog open={dialog} transitionDuration={0}>
              Dialog body
            </Dialog>
            <Menu keepMounted open={menu && Boolean(anchor)} anchorEl={anchor} transitionDuration={0}>
              <MenuItem>Option</MenuItem>
            </Menu>
          </Layout>
        );
      };
      const chrome = document.body.appendChild(document.createElement('nav'));
      mount(<DialogAndMenu />);
      await flush();

      for (const step of steps) {
        act(() => actions[step]());
        await flush();
      }
      expect(hiddenAncestor(document.querySelector('.MuiDialog-root'))).toBeNull();
      expect(chrome.getAttribute('aria-hidden')).toBe('true');

      act(() => actions.closeDialog());
      await flush();
      expect(document.querySelector('.MuiMenu-root')?.classList.contains('MuiModal-hidden')).toBe(true);
      expect(chrome.hasAttribute('aria-hidden')).toBe(false);
      expect(lockState()?.modals).toHaveLength(0);
      expect(lockState()?.hidden.size).toBe(0);
      expect(document.body.style.overflowY).toBe('');
    });
  });

  it('leaves the page scrolling under a menu that sets disableScrollLock', async () => {
    const { chrome } = await renderPage({ menu: InlineMenu });

    await open(true);
    expect(document.body.style.overflowY).toBe('');
    expect(chrome.getAttribute('aria-hidden')).toBe('true');
  });
});

describe('page lock across layouts', () => {
  const openers: Record<string, (open: boolean) => void> = {};
  const NamedDialog = ({ name }: { name: string }) => {
    const [isOpen, setIsOpen] = React.useState(false);
    openers[name] = setIsOpen;
    return (
      <Dialog open={isOpen} transitionDuration={0}>
        Dialog {name}
      </Dialog>
    );
  };
  const DialogLayout = ({ names }: { names: string[] }) => (
    <Layout>
      {names.map((name) => (
        <NamedDialog key={name} name={name} />
      ))}
    </Layout>
  );
  const dialogRoot = (name: string) =>
    [...document.querySelectorAll('.MuiDialog-root')].find((root) => root.textContent === `Dialog ${name}`);
  const setDialog = async (name: string, value: boolean) => {
    act(() => openers[name](value));
    await flush();
  };

  /** Sibling layouts with the named dialogs, under chrome all of them hide. */
  const renderLayouts = async (...layouts: string[][]) => {
    const chrome = document.body.appendChild(document.createElement('nav'));
    for (const names of layouts) mount(<DialogLayout names={names} />);
    await flush();
    return chrome;
  };

  /** Two sibling layouts with a dialog each, opened in order. */
  const openBoth = async () => {
    const chrome = await renderLayouts(['A'], ['B']);
    await setDialog('A', true);
    await setDialog('B', true);
    return chrome;
  };

  it('exposes the newest dialog, and the older one once the newest closes', async () => {
    const chrome = await openBoth();

    expect(hiddenAncestor(dialogRoot('B'))).toBeNull();
    expect(hiddenAncestor(dialogRoot('A'))).not.toBeNull();
    expect(chrome.getAttribute('aria-hidden')).toBe('true');

    await setDialog('B', false);
    expect(hiddenAncestor(dialogRoot('A'))).toBeNull();
    expect(chrome.getAttribute('aria-hidden')).toBe('true');
    expect(document.body.style.overflowY).toBe('hidden');

    await setDialog('A', false);
    expect(chrome.hasAttribute('aria-hidden')).toBe(false);
    expect(document.body.style.overflowY).toBe('');
  });

  // The order is by modal, so a layout that already holds an open dialog can open the newest one.
  it('exposes the newest dialog in a layout whose older dialog is covered', async () => {
    const chrome = await renderLayouts(['A1', 'A2'], ['B1']);
    await setDialog('A1', true);
    await setDialog('B1', true);
    await setDialog('A2', true);

    expect(hiddenAncestor(dialogRoot('A2'))).toBeNull();
    expect(dialogRoot('A2')?.getAttribute('aria-hidden')).not.toBe('true');
    expect(hiddenAncestor(dialogRoot('B1'))).not.toBeNull();

    await setDialog('A2', false);
    expect(hiddenAncestor(dialogRoot('B1'))).toBeNull();
    expect(hiddenAncestor(dialogRoot('A1'))).not.toBeNull();
    expect(chrome.getAttribute('aria-hidden')).toBe('true');

    await setDialog('B1', false);
    expect(hiddenAncestor(dialogRoot('A1'))).toBeNull();

    await setDialog('A1', false);
    expect(chrome.hasAttribute('aria-hidden')).toBe(false);
    expect(document.body.style.overflowY).toBe('');
  });

  it('restores the page when the dialogs close out of order', async () => {
    const chrome = await openBoth();

    await setDialog('A', false);
    expect(hiddenAncestor(dialogRoot('B'))).toBeNull();
    expect(chrome.getAttribute('aria-hidden')).toBe('true');
    expect(document.body.style.overflowY).toBe('hidden');

    await setDialog('B', false);
    expect(document.body.style.overflowY).toBe('');
    expect(document.querySelectorAll('[aria-hidden="true"]:not(.MuiModal-root)')).toHaveLength(0);
  });

  // Each element bundles its own copy of page-lock, so the copies share one lock per document.
  it('shares one lock between two copies of the module', async () => {
    vi.resetModules();
    const copy = await import('../src/page-lock.js');
    expect(copy.watchPortalHost).not.toBe(watchPortalHost);

    const chrome = document.body.appendChild(document.createElement('nav'));
    const host = (watch: typeof watchPortalHost) => {
      const element = document.body.appendChild(document.createElement('div'));
      const modal = document.createElement('div');
      modal.className = 'MuiModal-root';
      return {
        element,
        modal,
        stop: watch(element),
        open: () => {
          element.style.overflow = 'hidden';
          element.appendChild(modal);
        },
        close: () => {
          element.style.removeProperty('overflow');
          modal.remove();
        },
      };
    };
    const first = host(watchPortalHost);
    const second = host(copy.watchPortalHost);

    first.open();
    await flush();
    second.open();
    await flush();
    expect(first.element.getAttribute('aria-hidden')).toBe('true');
    expect(second.element.hasAttribute('aria-hidden')).toBe(false);

    first.close();
    await flush();
    expect(document.body.style.overflowY).toBe('hidden');
    expect(chrome.getAttribute('aria-hidden')).toBe('true');

    second.close();
    await flush();
    expect(document.body.style.overflowY).toBe('');
    expect(chrome.hasAttribute('aria-hidden')).toBe(false);
    expect(first.element.hasAttribute('aria-hidden')).toBe(false);

    first.stop();
    second.stop();
  });
});

describe('page lock in shadow DOM', () => {
  // happy-dom 21 leaves `assignedSlot` undefined; a browser returns the slot an element renders in.
  const native = document.createElement('div').assignedSlot !== undefined;
  beforeAll(() => {
    if (native) return;
    Object.defineProperty(Element.prototype, 'assignedSlot', {
      configurable: true,
      get(this: Element) {
        const slots = this.parentElement?.shadowRoot?.querySelectorAll('slot') ?? [];
        return [...slots].find((slot) => slot.assignedElements().includes(this)) ?? null;
      },
    });
  });
  afterAll(() => {
    if (!native) delete (Element.prototype as { assignedSlot?: unknown }).assignedSlot;
  });

  // As a section shell does: chrome in its shadow root, the item slotted in as a light child.
  it('hides the shadow chrome of a shell the layout is slotted into', async () => {
    const shell = document.body.appendChild(document.createElement('div'));
    const shadow = shell.attachShadow({ mode: 'open' });
    shadow.innerHTML = '<aside>Section tools</aside><slot></slot>';
    const sibling = shell.appendChild(document.createElement('p'));

    mount(<MenuPage />, shell);
    await flush();
    await open(true);

    const tools = shadow.querySelector('aside') as HTMLElement;
    expect(tools.getAttribute('aria-hidden')).toBe('true');
    expect(sibling.getAttribute('aria-hidden')).toBe('true');
    expect(shell.hasAttribute('aria-hidden')).toBe(false);
    expect(hiddenAncestor(document.querySelector('.MuiMenu-root'))).toBeNull();

    await open(false);
    expect(tools.hasAttribute('aria-hidden')).toBe(false);
    expect(sibling.hasAttribute('aria-hidden')).toBe(false);
  });

  it('hides the light content slotted beside a layout inside a shadow root', async () => {
    const shell = document.body.appendChild(document.createElement('div'));
    const shadow = shell.attachShadow({ mode: 'open' });
    shadow.innerHTML = '<nav>Shadow chrome</nav><slot></slot>';
    const slotted = shell.appendChild(document.createElement('footer'));

    mount(<MenuPage />, shadow);
    await flush();
    await open(true);

    expect(shadow.querySelector('nav')?.getAttribute('aria-hidden')).toBe('true');
    expect(slotted.getAttribute('aria-hidden')).toBe('true');
    expect(shadow.querySelector('.MuiMenu-paper')?.closest('[aria-hidden="true"]')).toBeNull();

    await open(false);
    expect(slotted.hasAttribute('aria-hidden')).toBe(false);
  });
});
