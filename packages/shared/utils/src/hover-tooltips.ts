/** The attribute naming what an element's hover tooltip says. */
export const TOOLTIP_ATTRIBUTE = 'data-tooltip';

/** Marks the tooltip element itself. */
export const TOOLTIP_ELEMENT_ATTRIBUTE = 'data-pie-tooltip';

/** How long the pointer rests on an element before its tooltip opens. */
const SHOW_DELAY_MS = 300;
/** How long a tooltip stays after the pointer leaves, so the pointer can cross onto it. */
const HIDE_DELAY_MS = 100;
/** For this long after a tooltip closes, the next one opens without the delay. */
const WARM_MS = 300;
/** The space between an element and its tooltip, and between a tooltip and the window's edge. */
const GAP_PX = 6;
const EDGE_PX = 4;

// Inline, so no stylesheet is needed and none of the toolbar's rules reach it. It reads the theme's
// text and background as the themed MUI tooltips do: the PIE text colour behind the background
// colour.
const TOOLTIP_CSS = [
  'position: fixed',
  'inset: auto',
  'left: 0',
  'top: 0',
  'margin: 0',
  'z-index: 2147483647',
  'box-sizing: border-box',
  'width: max-content',
  'max-width: 300px',
  'padding: 4px 8px',
  'border: 0',
  'border-radius: 4px',
  'overflow: visible',
  'background: var(--pie-text, black)',
  'color: var(--pie-background, white)',
  'font-size: 12px',
  'font-style: normal',
  'font-weight: 400',
  'line-height: 1.4',
  'letter-spacing: normal',
  'text-align: center',
  'text-decoration: none',
  'text-indent: 0',
  'text-shadow: none',
  'text-transform: none',
  'white-space: normal',
  'overflow-wrap: break-word',
  'cursor: default',
  'user-select: none',
].join('; ');

type TooltipElement = HTMLElement & {
  showPopover?: () => void;
  hidePopover?: () => void;
  currentCSSZoom?: number;
};

/**
 * Hover tooltips for the elements under `root` with a `data-tooltip` attribute, drawn by the page
 * so they grow with browser zoom, as a `title` tooltip, drawn by the browser at one size, does not.
 *
 * The tooltip is a child of `root`, so it takes the zoom `root` has (the editor toolbars hold theirs
 * at its 200% size) and the theme's colours. It shows in the top layer, where no ancestor clips it
 * and nothing covers it. It repeats the element's name, so it is hidden from assistive technology:
 * the element keeps its own `aria-label`.
 *
 * It opens for the mouse and the pen, not for touch or keyboard focus, as a `title` tooltip does,
 * and, while a menu in `root` is open (a button with `aria-expanded="true"`), only for the options
 * in the element its `aria-controls` names, so no tooltip covers the menu. It stays while the
 * pointer is on the element or on the tooltip, and Escape closes it without moving focus (WCAG
 * 1.4.13). Pressing the element closes it too. Either way it stays closed until the pointer leaves
 * the element. It closes when the element goes away or its toolbar becomes `inert`.
 *
 * Returns the function that removes the tooltip and its listeners.
 */
export function hoverTooltips(root: HTMLElement): () => void {
  const doc = root.ownerDocument;
  const view = doc.defaultView;
  if (!view) return () => {};
  const win = view as Window & typeof globalThis;

  const tip: TooltipElement = doc.createElement('div');
  tip.setAttribute(TOOLTIP_ELEMENT_ATTRIBUTE, '');
  tip.setAttribute('aria-hidden', 'true');
  tip.setAttribute('popover', 'manual');
  tip.style.cssText = TOOLTIP_CSS;

  /** The element whose tooltip is open. */
  let current: Element | null = null;
  /** The element waiting out the delay. */
  let pending: Element | null = null;
  /** The element whose tooltip was closed by Escape or a press: it stays closed until the pointer leaves. */
  let dismissed: Element | null = null;
  let showTimer: number | undefined;
  let hideTimer: number | undefined;
  let closedAt = Number.NEGATIVE_INFINITY;

  const textOf = (el: Element) => el.getAttribute(TOOLTIP_ATTRIBUTE)?.trim() ?? '';

  const triggerOf = (target: EventTarget | null): Element | null => {
    const node = target as Node | null;
    if (node?.nodeType !== 1 || tip.contains(node)) return null;
    const trigger = (node as Element).closest(`[${TOOLTIP_ATTRIBUTE}]`);
    return trigger && root.contains(trigger) ? trigger : null;
  };

  const outsideOpenMenu = (el: Element) => {
    const opener = root.querySelector('[aria-expanded="true"]');
    if (!opener) return false;
    const id = opener.getAttribute('aria-controls');
    const menu = id ? (root.getRootNode() as Document | ShadowRoot).getElementById(id) : null;
    return !menu?.contains(el);
  };

  const canShow = (el: Element) =>
    el.isConnected && !el.closest('[inert]') && !outsideOpenMenu(el) && !!textOf(el);

  const clearTimers = () => {
    win.clearTimeout(showTimer);
    win.clearTimeout(hideTimer);
    pending = null;
  };

  // The tooltip's own zoom: what it inherits from `root`.
  const scaleOf = (rect: DOMRect) => {
    const scale = tip.currentCSSZoom ?? (tip.offsetWidth ? rect.width / tip.offsetWidth : 1);
    return Number.isFinite(scale) && scale > 0 ? scale : 1;
  };

  // Below the element and centred on it, above it where there is no room below, and inside the
  // window. Measured from where `left: 0; top: 0` puts it, which is the window's corner in the top
  // layer and wherever a transformed ancestor puts it without one.
  const place = () => {
    if (!current) return;
    if (!canShow(current)) {
      hide();
      return;
    }
    const text = textOf(current);
    if (tip.textContent !== text) tip.textContent = text;

    tip.style.left = '0px';
    tip.style.top = '0px';
    const anchor = current.getBoundingClientRect();
    const origin = tip.getBoundingClientRect();
    const scale = scaleOf(origin);
    const gap = GAP_PX * scale;
    const edge = EDGE_PX * scale;
    const viewWidth = doc.documentElement.clientWidth || win.innerWidth;
    const viewHeight = doc.documentElement.clientHeight || win.innerHeight;

    let top = anchor.bottom + gap;
    const above = anchor.top - gap - origin.height;
    if (top + origin.height > viewHeight - edge && above >= edge) top = above;
    const centred = anchor.left + anchor.width / 2 - origin.width / 2;
    const left = Math.max(edge, Math.min(centred, viewWidth - edge - origin.width));

    tip.style.left = `${(left - origin.left) / scale}px`;
    tip.style.top = `${(top - origin.top) / scale}px`;
  };

  // A change in the toolbar can move, rename, hide or remove the element. The tooltip's own changes
  // are left out, or placing it would call itself.
  const observer = new win.MutationObserver((records) => {
    if (records.some((record) => !tip.contains(record.target))) place();
  });

  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key !== 'Escape' || !current) return;
    dismissed = current;
    hide();
  };

  const show = (trigger: Element) => {
    clearTimers();
    if (!canShow(trigger)) {
      hide();
      return;
    }
    if (!current) {
      root.append(tip);
      if (typeof tip.showPopover === 'function') {
        try {
          tip.showPopover();
        } catch {
          // Shown in place, above the page by its z-index, where the top layer is not available.
          tip.removeAttribute('popover');
        }
      }
      // Captured, so a handler that stops Escape on its way up still closes the tooltip.
      doc.addEventListener('keydown', onKeyDown, true);
      win.addEventListener('scroll', place, { capture: true, passive: true });
      win.addEventListener('resize', place);
      observer.observe(root, {
        attributes: true,
        childList: true,
        characterData: true,
        subtree: true,
      });
    }
    current = trigger;
    place();
  };

  function hide() {
    clearTimers();
    if (!current) return;
    current = null;
    closedAt = Date.now();
    observer.disconnect();
    doc.removeEventListener('keydown', onKeyDown, true);
    win.removeEventListener('scroll', place, true);
    win.removeEventListener('resize', place);
    if (typeof tip.hidePopover === 'function' && tip.hasAttribute('popover')) {
      try {
        tip.hidePopover();
      } catch {
        // Already closed.
      }
    }
    tip.remove();
  }

  const hideSoon = () => {
    win.clearTimeout(showTimer);
    pending = null;
    if (!current) return;
    win.clearTimeout(hideTimer);
    hideTimer = win.setTimeout(hide, HIDE_DELAY_MS);
  };

  const onPointerOver = (event: PointerEvent) => {
    if (event.pointerType === 'touch') return;
    if (tip.contains(event.target as Node)) {
      win.clearTimeout(hideTimer);
      return;
    }
    const trigger = triggerOf(event.target);
    if (trigger !== dismissed) dismissed = null;
    if (!trigger) {
      hideSoon();
      return;
    }
    if (trigger === dismissed || trigger === pending) return;
    if (trigger === current) {
      win.clearTimeout(hideTimer);
      return;
    }
    clearTimers();
    if (current || Date.now() - closedAt < WARM_MS) {
      show(trigger);
    } else {
      pending = trigger;
      showTimer = win.setTimeout(() => show(trigger), SHOW_DELAY_MS);
    }
  };

  const onPointerOut = (event: PointerEvent) => {
    if (event.pointerType === 'touch') return;
    const to = event.relatedTarget as Node | null;
    // Inside `root`, the pointerover that follows decides.
    if (to && root.contains(to)) return;
    dismissed = null;
    hideSoon();
  };

  const onPointerDown = (event: PointerEvent) => {
    dismissed = triggerOf(event.target);
    hide();
  };

  root.addEventListener('pointerover', onPointerOver);
  root.addEventListener('pointerout', onPointerOut);
  root.addEventListener('pointerdown', onPointerDown, true);

  return () => {
    hide();
    root.removeEventListener('pointerover', onPointerOver);
    root.removeEventListener('pointerout', onPointerOut);
    root.removeEventListener('pointerdown', onPointerDown, true);
  };
}
