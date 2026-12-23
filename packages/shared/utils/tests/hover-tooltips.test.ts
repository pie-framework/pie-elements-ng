import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { hoverTooltips } from '../src/hover-tooltips';

const TIP = '[data-pie-tooltip]';

let root: HTMLElement;
let stop: () => void;

/** The element, which the test needs to be there. */
const present = <T>(el: T | null | undefined): T => {
  if (!el) throw new Error('The element the test needs is missing');
  return el;
};

const button = (label: string) =>
  present(root.querySelector<HTMLButtonElement>(`[data-tooltip="${label}"]`));
const tip = () => document.querySelector<HTMLElement>(TIP);

const pointer = (
  type: 'pointerover' | 'pointerout' | 'pointerdown',
  target: Element,
  { relatedTarget = null as Element | null, pointerType = 'mouse' } = {}
) => target.dispatchEvent(new PointerEvent(type, { bubbles: true, relatedTarget, pointerType }));

/** The pointer moves from `from` (or from outside) onto `to`. */
const move = (from: Element | null, to: Element, pointerType = 'mouse') => {
  if (from) pointer('pointerout', from, { relatedTarget: to, pointerType });
  pointer('pointerover', to, { relatedTarget: from, pointerType });
};

/** The pointer moves from `from` out of the toolbar. */
const leave = (from: Element) => pointer('pointerout', from, { relatedTarget: document.body });

const rect = (left: number, top: number, width: number, height: number) =>
  ({
    left,
    top,
    width,
    height,
    right: left + width,
    bottom: top + height,
    x: left,
    y: top,
  }) as DOMRect;

beforeEach(() => {
  vi.useFakeTimers();
  document.body.innerHTML = `
    <div id="toolbar" role="toolbar">
      <button type="button" aria-label="Bold" data-tooltip="Bold"><svg></svg></button>
      <button type="button" aria-label="Italic" data-tooltip="Italic"></button>
      <button type="button" aria-label="Undo" data-tooltip="Undo" disabled></button>
      <button type="button" aria-label="Align" data-tooltip="Align" aria-expanded="false"></button>
      <button type="button" aria-label="Done"></button>
      <span class="gap"></span>
    </div>`;
  root = present(document.getElementById('toolbar'));
  stop = hoverTooltips(root);
});

afterEach(() => {
  stop();
  vi.restoreAllMocks();
  vi.useRealTimers();
});

describe('hoverTooltips', () => {
  it('opens a short while after the pointer rests on a button, as a hidden child of the toolbar', () => {
    move(null, button('Bold'));
    expect(tip()).toBeNull();

    vi.advanceTimersByTime(300);

    expect(tip()?.textContent).toBe('Bold');
    expect(tip()?.parentElement).toBe(root);
    expect(tip()?.getAttribute('aria-hidden')).toBe('true');
    expect(tip()?.getAttribute('popover')).toBe('manual');
    expect(button('Bold').getAttribute('aria-label')).toBe('Bold');
  });

  it('does not open when the pointer leaves before the delay', () => {
    move(null, button('Bold'));
    vi.advanceTimersByTime(200);
    leave(button('Bold'));
    vi.advanceTimersByTime(500);

    expect(tip()).toBeNull();
  });

  it('stays open while the pointer moves over the button’s icon', () => {
    move(null, button('Bold'));
    vi.advanceTimersByTime(300);
    move(button('Bold'), present(button('Bold').querySelector('svg')));
    vi.advanceTimersByTime(500);

    expect(tip()?.textContent).toBe('Bold');
  });

  it('moves to the next button at once while one is open', () => {
    move(null, button('Bold'));
    vi.advanceTimersByTime(300);
    move(button('Bold'), button('Italic'));

    expect(tip()?.textContent).toBe('Italic');
    expect(document.querySelectorAll(TIP)).toHaveLength(1);
  });

  it('opens for a disabled button', () => {
    move(null, button('Undo'));
    vi.advanceTimersByTime(300);

    expect(tip()?.textContent).toBe('Undo');
  });

  it('stays open when the pointer moves onto it, and closes when the pointer leaves it', () => {
    move(null, button('Bold'));
    vi.advanceTimersByTime(300);
    move(button('Bold'), present(tip()));
    vi.advanceTimersByTime(500);
    expect(tip()?.textContent).toBe('Bold');

    leave(present(tip()));
    vi.advanceTimersByTime(100);
    expect(tip()).toBeNull();
  });

  it('closes when the pointer leaves the toolbar or rests between buttons', () => {
    move(null, button('Bold'));
    vi.advanceTimersByTime(300);
    leave(button('Bold'));
    vi.advanceTimersByTime(100);
    expect(tip()).toBeNull();

    move(null, button('Italic'));
    vi.advanceTimersByTime(300);
    move(button('Italic'), present(root.querySelector('.gap')));
    vi.advanceTimersByTime(100);
    expect(tip()).toBeNull();
  });

  it('closes on Escape, without stopping the key, and stays closed until the pointer leaves the button', () => {
    move(null, button('Bold'));
    vi.advanceTimersByTime(300);

    const escapeKey = new KeyboardEvent('keydown', {
      key: 'Escape',
      bubbles: true,
      cancelable: true,
    });
    const reachedDocument = vi.fn();
    document.addEventListener('keydown', reachedDocument);
    document.body.dispatchEvent(escapeKey);
    document.removeEventListener('keydown', reachedDocument);

    expect(tip()).toBeNull();
    expect(reachedDocument).toHaveBeenCalled();
    expect(escapeKey.defaultPrevented).toBe(false);

    move(button('Bold'), present(button('Bold').querySelector('svg')));
    vi.advanceTimersByTime(500);
    expect(tip()).toBeNull();

    move(button('Bold'), button('Italic'));
    vi.advanceTimersByTime(300);
    move(button('Italic'), button('Bold'));
    expect(tip()?.textContent).toBe('Bold');
  });

  it('closes when the button is pressed', () => {
    move(null, button('Bold'));
    vi.advanceTimersByTime(300);
    pointer('pointerdown', button('Bold'));

    expect(tip()).toBeNull();
    move(button('Bold'), present(button('Bold').querySelector('svg')));
    vi.advanceTimersByTime(500);
    expect(tip()).toBeNull();
  });

  it('does not open for touch', () => {
    move(null, button('Bold'), 'touch');
    vi.advanceTimersByTime(500);

    expect(tip()).toBeNull();
  });

  it('does not open for a button without a tooltip or a disclosure that is open', () => {
    move(null, present(root.querySelector('[aria-label="Done"]')));
    vi.advanceTimersByTime(500);
    expect(tip()).toBeNull();

    button('Align').setAttribute('aria-expanded', 'true');
    move(null, button('Align'));
    vi.advanceTimersByTime(500);
    expect(tip()).toBeNull();
  });

  it('while a menu is open, opens only for its options, so none covers the menu', async () => {
    root.insertAdjacentHTML(
      'beforeend',
      '<div id="align-options"><button type="button" aria-label="Center" data-tooltip="Center"></button></div>'
    );
    const align = button('Align');
    align.setAttribute('aria-controls', 'align-options');
    move(null, button('Bold'));
    vi.advanceTimersByTime(300);
    expect(tip()?.textContent).toBe('Bold');

    align.setAttribute('aria-expanded', 'true');
    await vi.waitFor(() => expect(tip()).toBeNull());
    move(button('Bold'), button('Italic'));
    vi.advanceTimersByTime(500);
    expect(tip()).toBeNull();
    move(button('Italic'), align);
    vi.advanceTimersByTime(500);
    expect(tip()).toBeNull();
    move(align, button('Center'));
    vi.advanceTimersByTime(300);
    expect(tip()?.textContent).toBe('Center');

    leave(button('Center'));
    vi.advanceTimersByTime(500);
    align.setAttribute('aria-expanded', 'false');
    move(null, button('Bold'));
    vi.advanceTimersByTime(300);
    expect(tip()?.textContent).toBe('Bold');
  });

  it('closes when the toolbar becomes inert or the button goes away', async () => {
    move(null, button('Bold'));
    vi.advanceTimersByTime(300);
    root.setAttribute('inert', '');
    await vi.waitFor(() => expect(tip()).toBeNull());

    root.removeAttribute('inert');
    move(null, button('Italic'));
    vi.advanceTimersByTime(300);
    expect(tip()?.textContent).toBe('Italic');
    button('Italic').remove();
    await vi.waitFor(() => expect(tip()).toBeNull());
  });

  it('follows a change to the button’s tooltip text', async () => {
    move(null, button('Bold'));
    vi.advanceTimersByTime(300);
    button('Bold').setAttribute('data-tooltip', 'Bold (on)');

    await vi.waitFor(() => expect(tip()?.textContent).toBe('Bold (on)'));
  });

  it('sits below the button, centred on it, and above it when there is no room below', () => {
    const bold = button('Bold');
    vi.spyOn(bold, 'getBoundingClientRect').mockReturnValue(rect(100, 50, 40, 30));
    const tipRect = vi
      .spyOn(HTMLElement.prototype, 'getBoundingClientRect')
      .mockReturnValue(rect(0, 0, 60, 20));
    vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockReturnValue(60);

    move(null, bold);
    vi.advanceTimersByTime(300);
    expect(tip()?.style.left).toBe('90px');
    expect(tip()?.style.top).toBe('86px');

    leave(bold);
    vi.advanceTimersByTime(100);
    vi.mocked(bold.getBoundingClientRect).mockReturnValue(rect(2, window.innerHeight - 30, 40, 30));
    move(null, bold);
    vi.advanceTimersByTime(300);
    expect(tip()?.style.left).toBe('4px');
    expect(tip()?.style.top).toBe(`${window.innerHeight - 30 - 6 - 20}px`);

    tipRect.mockRestore();
  });

  it('places itself in the toolbar’s units when the toolbar is zoomed', () => {
    const bold = button('Bold');
    vi.spyOn(bold, 'getBoundingClientRect').mockReturnValue(rect(100, 50, 20, 15));
    // At zoom 0.5 the tooltip measures half its 60 by 20 CSS pixels.
    const tipRect = vi
      .spyOn(HTMLElement.prototype, 'getBoundingClientRect')
      .mockReturnValue(rect(0, 0, 30, 10));
    vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockReturnValue(60);

    move(null, bold);
    vi.advanceTimersByTime(300);

    // 95 by 68 on screen, the gap 3: twice that in the tooltip's own pixels.
    expect(tip()?.style.left).toBe('190px');
    expect(tip()?.style.top).toBe('136px');

    tipRect.mockRestore();
  });

  it('removes the tooltip and stops listening when stopped', () => {
    move(null, button('Bold'));
    vi.advanceTimersByTime(300);
    stop();
    expect(tip()).toBeNull();

    move(null, button('Italic'));
    vi.advanceTimersByTime(500);
    expect(tip()).toBeNull();
  });
});
