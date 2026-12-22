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
});
