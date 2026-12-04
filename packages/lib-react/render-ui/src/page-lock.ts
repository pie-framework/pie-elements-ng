/**
 * The page behind a MUI modal portalled into a layout's portal host. MUI applies its scroll lock and
 * `aria-hidden` to the modal's container, which under `<body>` is the whole page and under a portal
 * host is the host alone. `watchPortalHost` carries both out to the page by MUI's rules for
 * `<body>`: the document stops scrolling while MUI locks the host, which it does unless the modal
 * sets `disableScrollLock`, and while a modal is open the page outside the newest modal's host is
 * hidden from assistive technology. Hiding is a snapshot taken as the modal opens, as MUI's is:
 * content added to the page afterwards stays exposed.
 */

/**
 * One document's lock, shared by every copy of this module on the page, since each element bundles
 * its own: the copy that locks first takes the snapshot that the copy unlocking last restores,
 * whatever order they close in. A cross-version contract, so fields are only ever added.
 */
type DocumentLock = {
  scrollLocks: number;
  restoreScroll: (() => void) | null;
  /** The modal roots in portal hosts in the order they opened, until MUI unmounts or closes them. */
  modals: Array<{ root: Element; host: Element }>;
  /** The elements set `aria-hidden` by this lock. */
  hidden: Set<Element>;
};

const STATE_KEY = Symbol.for('pie.mui.pageLock');

const documentLock = (doc: Document): DocumentLock => {
  const scope = globalThis as typeof globalThis & { [STATE_KEY]?: WeakMap<Document, DocumentLock> };
  scope[STATE_KEY] ??= new WeakMap();
  let lock = scope[STATE_KEY].get(doc);
  if (!lock) {
    lock = { scrollLocks: 0, restoreScroll: null, modals: [], hidden: new Set() };
    scope[STATE_KEY].set(doc, lock);
  }
  return lock;
};

// The elements MUI never hides, following the ARIA rule on what may carry `aria-hidden`.
const UNHIDEABLE = new Set([
  'TEMPLATE',
  'SCRIPT',
  'STYLE',
  'LINK',
  'MAP',
  'META',
  'NOSCRIPT',
  'PICTURE',
  'COL',
  'COLGROUP',
  'PARAM',
  'SLOT',
  'SOURCE',
  'TRACK',
]);

const mayHide = (element: Element) =>
  !UNHIDEABLE.has(element.tagName) && !(element.tagName === 'INPUT' && element.getAttribute('type') === 'hidden');

/** MUI's `<body>` lock: the document's scroller, with the scrollbar's width kept as padding. */
const lockScroll = (doc: Document): (() => void) => {
  const view = doc.defaultView;
  const { body, documentElement: html } = doc;
  const saved: Array<[HTMLElement, string, string]> = [];
  const set = (element: HTMLElement, property: string, value: string) => {
    saved.push([element, property, element.style.getPropertyValue(property)]);
    element.style.setProperty(property, value);
  };
  const paddingRight = (element: HTMLElement) =>
    Number.parseFloat(view?.getComputedStyle(element).paddingRight ?? '') || 0;

  const scrollbar = view ? view.innerWidth - html.clientWidth : 0;
  if (scrollbar > 0) {
    set(body, 'padding-right', `${paddingRight(body) + scrollbar}px`);
    // `.mui-fixed` is MUI's marker for fixed elements that would otherwise shift.
    for (const element of doc.querySelectorAll<HTMLElement>('.mui-fixed')) {
      set(element, 'padding-right', `${paddingRight(element) + scrollbar}px`);
    }
  }

  const scroller = view?.getComputedStyle(html).overflowY === 'scroll' ? html : body;
  set(scroller, 'overflow-x', 'hidden');
  set(scroller, 'overflow-y', 'hidden');

  return () => {
    for (const [element, property, value] of saved.reverse()) {
      if (value) element.style.setProperty(property, value);
      else element.style.removeProperty(property);
    }
  };
};

const acquireScrollLock = (doc: Document): (() => void) => {
  const lock = documentLock(doc);
  if (lock.scrollLocks++ === 0) lock.restoreScroll = lockScroll(doc);

  return () => {
    if (--lock.scrollLocks > 0) return;
    lock.restoreScroll?.();
    lock.restoreScroll = null;
  };
};

/**
 * The elements beside the path from `host` up to `<body>` in the flat tree, which assistive
 * technology reads: a slotted element continues from its slot, which a closed shadow root keeps
 * unreadable, and leaving a shadow root takes the shadow host's light children too, since they render
 * through its slots. Text directly inside an
 * element on the path stays exposed, as `aria-hidden` cannot mark a text node.
 */
const outside = (host: Element): Element[] => {
  const doc = host.ownerDocument;
  const path = new Set<Element>();
  const found: Element[] = [];
  const besides = (parent: ParentNode) => {
    for (const child of parent.children) if (!path.has(child) && mayHide(child)) found.push(child);
  };

  let node: Element = host;
  while (node !== doc.body) {
    path.add(node);
    if (node.assignedSlot) {
      node = node.assignedSlot;
      continue;
    }

    const parent = node.parentNode;
    if (parent instanceof ShadowRoot) {
      besides(parent);
      besides(parent.host);
      node = parent.host;
    } else if (parent instanceof Element) {
      besides(parent);
      if (parent === doc.documentElement) break;
      node = parent;
    } else {
      break;
    }
  }

  return found;
};

// MUI marks a modal root `aria-hidden` when it releases its container, which a menu or popover does
// as it starts closing and a dialog after its exit transition, and while a newer modal in the same
// container covers it. A kept-mounted modal is marked `MuiModal-hidden` once closed.
const isOpenModal = (element: Element) =>
  element.classList.contains('MuiModal-root') &&
  !element.classList.contains('MuiModal-hidden') &&
  element.getAttribute('aria-hidden') !== 'true';

/**
 * Hides the page outside the host of the newest open modal and lifts `aria-hidden` from what that
 * leaves out, so the newest modal is exposed whichever layout holds it, as MUI's top modal is under
 * `<body>`. A modal MUI covers or is closing keeps its place in the order. An element something else
 * hid is left as it is.
 */
const applyHidden = (lock: DocumentLock) => {
  const newest = [...lock.modals].reverse().find(({ root }) => isOpenModal(root));
  const wanted = new Set(newest ? outside(newest.host) : []);

  for (const element of lock.hidden) {
    if (wanted.has(element)) continue;
    element.removeAttribute('aria-hidden');
    lock.hidden.delete(element);
  }
  for (const element of wanted) {
    if (lock.hidden.has(element) || element.getAttribute('aria-hidden') === 'true') continue;
    element.setAttribute('aria-hidden', 'true');
    lock.hidden.add(element);
  }
};

/** Applies MUI's page lock while a modal in `host` holds it. Returns the function that stops. */
export const watchPortalHost = (host: HTMLElement): (() => void) => {
  const lock = documentLock(host.ownerDocument);
  let releaseScroll: (() => void) | null = null;

  /** Drops this host's modals that match `gone`, from the shared order kept in place. */
  const drop = (gone: (root: Element) => boolean) => {
    for (let index = lock.modals.length - 1; index >= 0; index--) {
      const { root, host: owner } = lock.modals[index];
      if (owner === host && gone(root)) lock.modals.splice(index, 1);
    }
  };

  const sync = () => {
    const scrollLocked = host.style.overflow === 'hidden';
    if (scrollLocked && !releaseScroll) {
      releaseScroll = acquireScrollLock(host.ownerDocument);
    } else if (!scrollLocked && releaseScroll) {
      releaseScroll();
      releaseScroll = null;
    }

    drop((root) => root.parentElement !== host || root.classList.contains('MuiModal-hidden'));
    for (const child of host.children) {
      if (isOpenModal(child) && !lock.modals.some(({ root }) => root === child)) lock.modals.push({ root: child, host });
    }
    applyHidden(lock);
  };

  const observeModal = (node: Node) => {
    if (node instanceof Element) observer.observe(node, { attributes: true, attributeFilter: ['class', 'aria-hidden'] });
  };

  const observer = new MutationObserver((records) => {
    for (const record of records) record.addedNodes.forEach(observeModal);
    sync();
  });

  observer.observe(host, { childList: true, attributes: true, attributeFilter: ['style'] });
  for (const child of host.children) observeModal(child);
  sync();

  return () => {
    observer.disconnect();
    releaseScroll?.();
    releaseScroll = null;
    drop(() => true);
    applyHidden(lock);
  };
};
