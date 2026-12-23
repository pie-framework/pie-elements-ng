import { describe, expect, it, vi } from 'vitest';
import { browserZoom, watchZoomCap, type ZoomWindow, zoomCap } from '../src/browser-zoom';

type FakeWindow = ZoomWindow & {
  set(next: Partial<Pick<ZoomWindow, 'outerWidth' | 'innerWidth' | 'devicePixelRatio'>>): void;
  resize(): void;
  densityChange(): void;
  listeners(): number;
};

/** A window of `outerWidth` screen pixels showing `innerWidth` CSS pixels. */
const fakeWindow = (
  outerWidth: number,
  innerWidth: number,
  devicePixelRatio: number
): FakeWindow => {
  const resize = new Set<() => void>();
  const density = new Set<() => void>();
  const win = {
    outerWidth,
    innerWidth,
    devicePixelRatio,
    addEventListener: (_type: string, fn: () => void) => resize.add(fn),
    removeEventListener: (_type: string, fn: () => void) => resize.delete(fn),
    matchMedia: () => ({
      addEventListener: (_type: string, fn: () => void) => density.add(fn),
      removeEventListener: (_type: string, fn: () => void) => density.delete(fn),
    }),
    set(next: Partial<FakeWindow>) {
      Object.assign(win, next);
    },
    resize: () => {
      for (const fn of [...resize]) fn();
    },
    densityChange: () => {
      for (const fn of [...density]) fn();
    },
    listeners: () => resize.size + density.size,
  };
  return win as unknown as FakeWindow;
};

/**
 * A frame `innerWidth` CSS pixels wide in `top`. Its `outerWidth` is the window's, and it shares the
 * window's pixel ratio.
 */
const fakeFrame = (top: ZoomWindow, innerWidth: number): FakeWindow => {
  const frame = fakeWindow(top.outerWidth, innerWidth, top.devicePixelRatio);
  frame.set({ top } as Partial<ZoomWindow>);
  return frame;
};

/** A window of another origin, whose size throws when read. */
const crossOriginWindow = (): ZoomWindow =>
  new Proxy({} as ZoomWindow, {
    get() {
      throw new DOMException(
        'Blocked a frame from accessing a cross-origin frame.',
        'SecurityError'
      );
    },
  });

describe('browserZoom', () => {
  it.each([
    ['100% on a standard screen', 1280, 1280, 1, 1],
    ['200% on a standard screen', 1280, 640, 2, 2],
    ['400% on a standard screen', 1280, 320, 4, 4],
    ['400% on a 2x screen', 1280, 320, 8, 4],
    ['400% with a side panel open', 1280, 240, 4, 4],
    ['300% with window borders', 1296, 427, 3, 3],
  ])('reads %s', (_case, outer, inner, ratio, zoom) => {
    expect(browserZoom(fakeWindow(outer, inner, ratio))).toBeCloseTo(zoom, 1);
  });

  // Each of these once read as browser zoom from the width ratio alone.
  it.each([
    ['a 320px frame in a 1280px window', 1280, 320, 1],
    ['a 320px frame on a 2x screen', 1280, 320, 2],
    ['an emulated 375px viewport', 1920, 375, 1],
    ['developer tools docked beside the page', 1280, 500, 1],
  ])('reads %s at 100% as no more than the screen density', (_case, outer, inner, ratio) => {
    expect(browserZoom(fakeWindow(outer, inner, ratio))).toBe(ratio);
  });

  it('reads 1 from a window that reports no size', () => {
    expect(browserZoom(fakeWindow(0, 0, 1))).toBe(1);
    expect(browserZoom(fakeWindow(0, 1280, 1))).toBe(1);
    expect(browserZoom(fakeWindow(1280, 1280, Number.NaN))).toBe(1);
  });

  it('reads 1 without a window', () => {
    expect(browserZoom(undefined)).toBe(1);
  });
});

// A 320px frame's own width ratio is 4 at every zoom, and a 2x screen's pixel ratio is twice the
// zoom, so the frame's numbers alone read 200% as 400%.
describe('browserZoom in a frame', () => {
  it.each([
    ['100% on a 2x screen', 1280, 2, 1],
    ['150% on a 2x screen', 853, 3, 1.5],
    ['200% on a 2x screen', 640, 4, 2],
    ['400% on a 2x screen', 320, 8, 4],
    ['100% on a standard screen', 1280, 1, 1],
    ['400% on a standard screen', 320, 4, 4],
  ])('reads %s from the top window', (_case, topInner, ratio, zoom) => {
    const frame = fakeFrame(fakeWindow(1280, topInner, ratio), 320);

    expect(browserZoom(frame)).toBeCloseTo(zoom, 1);
  });

  it('reads 1 under a page of another origin, which hides its size', () => {
    const frame = fakeWindow(1280, 320, 8);
    frame.set({ top: crossOriginWindow() } as Partial<ZoomWindow>);

    expect(browserZoom(frame)).toBe(1);
  });
});

describe('zoomCap', () => {
  it.each([
    [1280, 1, 1],
    [640, 2, 1],
    [427, 3, 2 / 3],
    [320, 4, 1 / 2],
    [256, 5, 2 / 5],
  ])('holds an element at its 200% size when the page is %ipx wide', (inner, ratio, factor) => {
    expect(zoomCap(2, fakeWindow(1280, inner, ratio))).toBeCloseTo(factor, 2);
  });

  it('keeps the full size in a narrow frame at 100%', () => {
    expect(zoomCap(2, fakeWindow(1280, 320, 1))).toBe(1);
    expect(zoomCap(2, fakeWindow(1280, 320, 2))).toBe(1);
  });

  it('grows with the page up to 200% in a 320px frame on a 2x screen, and holds it past', () => {
    expect(zoomCap(2, fakeFrame(fakeWindow(1280, 853, 3), 320))).toBe(1);
    expect(zoomCap(2, fakeFrame(fakeWindow(1280, 640, 4), 320))).toBe(1);
    expect(zoomCap(2, fakeFrame(fakeWindow(1280, 320, 8), 320))).toBe(0.5);
  });

  it('never goes below the factor at the browser maximum of 500%', () => {
    expect(zoomCap(2, fakeWindow(1280, 128, 10))).toBe(0.4);
  });

  it('is 1 below the cap, including zoomed out', () => {
    expect(zoomCap(2, fakeWindow(1280, 2560, 0.5))).toBe(1);
  });
});

describe('watchZoomCap', () => {
  it('reports the current factor, then each change of zoom', () => {
    const win = fakeWindow(1280, 1280, 1);
    const listener = vi.fn();

    watchZoomCap(2, listener, win);
    expect(listener).toHaveBeenLastCalledWith(1);

    win.set({ innerWidth: 320, devicePixelRatio: 4 });
    win.resize();
    expect(listener).toHaveBeenLastCalledWith(0.5);

    win.set({ innerWidth: 640, devicePixelRatio: 2 });
    win.resize();
    expect(listener).toHaveBeenLastCalledWith(1);
    expect(listener).toHaveBeenCalledTimes(3);
  });

  it('reports nothing when a resize leaves the factor as it was', () => {
    const win = fakeWindow(1280, 1280, 1);
    const listener = vi.fn();

    watchZoomCap(2, listener, win);
    win.set({ outerWidth: 1000, innerWidth: 1000 });
    win.resize();

    expect(listener).toHaveBeenCalledTimes(1);
  });

  it('follows a change of screen density, which resizes nothing', () => {
    // 400% zoom on a 2x screen, read from the pixel ratio; the window keeps its width ratio.
    const win = fakeWindow(1280, 320, 2);
    const listener = vi.fn();

    watchZoomCap(2, listener, win);
    expect(listener).toHaveBeenLastCalledWith(1);

    win.set({ devicePixelRatio: 4 });
    win.densityChange();
    expect(listener).toHaveBeenLastCalledWith(0.5);
  });

  it('stops listening when unsubscribed', () => {
    const win = fakeWindow(1280, 1280, 1);
    const listener = vi.fn();

    const stop = watchZoomCap(2, listener, win);
    expect(win.listeners()).toBe(2);

    stop();
    expect(win.listeners()).toBe(0);
    win.set({ innerWidth: 320, devicePixelRatio: 4 });
    win.resize();
    expect(listener).toHaveBeenCalledTimes(1);
  });

  it('reports 1 without a window', () => {
    const listener = vi.fn();

    watchZoomCap(2, listener, undefined);
    expect(listener).toHaveBeenCalledWith(1);
  });

  // Zooming a page leaves a frame of a fixed CSS width its size: the top window is what resizes.
  it('follows the top window’s resizes in a frame, and stops when unsubscribed', () => {
    const top = fakeWindow(1280, 1280, 2);
    const frame = fakeFrame(top, 320);
    const listener = vi.fn();

    const stop = watchZoomCap(2, listener, frame);
    expect(listener).toHaveBeenLastCalledWith(1);
    expect(top.listeners()).toBe(1);

    top.set({ innerWidth: 320, devicePixelRatio: 8 });
    frame.set({ devicePixelRatio: 8 });
    top.resize();
    expect(listener).toHaveBeenLastCalledWith(0.5);

    stop();
    expect(top.listeners()).toBe(0);
  });

  it('reports 1 under a page of another origin, without listening to it', () => {
    const frame = fakeWindow(1280, 320, 8);
    frame.set({ top: crossOriginWindow() } as Partial<ZoomWindow>);
    const listener = vi.fn();

    const stop = watchZoomCap(2, listener, frame);
    expect(listener).toHaveBeenCalledWith(1);
    stop();
  });
});
