/** The highest page zoom Chrome and Firefox offer, 500%. */
const MAX_BROWSER_ZOOM = 5;

/** What the zoom estimate reads from a window. */
export type ZoomWindow = Pick<
  Window,
  'outerWidth' | 'innerWidth' | 'devicePixelRatio' | 'addEventListener' | 'removeEventListener'
> &
  Partial<Pick<Window, 'matchMedia'>> & {
    /** The window at the top of the frame tree: a frame's is another window. */
    readonly top?: ZoomWindow | null;
  };

const defaultWindow = (): ZoomWindow | undefined =>
  typeof window === 'undefined' ? undefined : window;

/**
 * The window whose width ratio can show the zoom: the top window, which its page fills. A frame's
 * own `outerWidth` is the whole window's, so a frame narrower than the window has a width ratio
 * above 1 at every zoom, and one with a fixed width keeps the same ratio as the zoom changes.
 * Undefined in a frame under a page of another origin, which hides its size.
 */
function sizedWindow(win: ZoomWindow): ZoomWindow | undefined {
  const top = win.top ?? win;

  if (top === win) return win;

  try {
    // Reading a cross-origin window's size throws.
    return typeof top.innerWidth === 'number' ? top : undefined;
  } catch {
    return undefined;
  }
}

/**
 * The browser's page zoom, as a ratio (2 at 200%), or at most that: 1 when nothing shows a zoom.
 *
 * No browser reports its zoom, but two numbers grow with it. `outerWidth / innerWidth` is the
 * window's width over the page's width in CSS pixels; `devicePixelRatio` is screen pixels per CSS
 * pixel. Each is too high on its own in an ordinary case. The width ratio also grows when the page
 * is narrower than the window, in an emulated viewport or with developer tools docked beside it.
 * The pixel ratio also counts the screen's density, 2 on most laptops. Only zoom raises both, so
 * the smaller is the estimate. Where a browser leaves the zoom out of either number, the estimate
 * stays low and nothing that reads it shrinks.
 *
 * In a frame the width ratio is the top window's. A frame's own ratio once read a 320px frame at
 * 100% as 400% zoom, and on a 2x screen, whose pixel ratio is twice the zoom, it read 200% as 400%.
 * Under a page of another origin the top window's size cannot be read, and then nothing tells zoom
 * from screen density: the estimate is 1.
 */
export function browserZoom(win: ZoomWindow | undefined = defaultWindow()): number {
  const sized = win && sizedWindow(win);

  if (!win || !sized) return 1;

  const zoom = Math.min(sized.outerWidth / sized.innerWidth, win.devicePixelRatio);

  return Number.isFinite(zoom) && zoom > 0 ? zoom : 1;
}

/**
 * The CSS `zoom` that keeps an element at the size it has at `maxZoom` browser zoom: 1 up to
 * `maxZoom`, and `maxZoom / zoom` above it, so the element grows with the page until then and holds
 * its on-screen size after. It never goes below the factor at the browser's highest zoom.
 */
export function zoomCap(maxZoom: number, win: ZoomWindow | undefined = defaultWindow()): number {
  return Math.min(1, Math.max(maxZoom / MAX_BROWSER_ZOOM, maxZoom / browserZoom(win)));
}

/**
 * Calls `listener` with `zoomCap(maxZoom)` now and whenever it changes: zooming resizes the page, and
 * changes `devicePixelRatio` as a move to a screen of another density does. In a frame, zooming
 * resizes the top window, and may leave the frame its size. Returns the unsubscribe.
 */
export function watchZoomCap(
  maxZoom: number,
  listener: (factor: number) => void,
  win: ZoomWindow | undefined = defaultWindow()
): () => void {
  if (!win) {
    listener(1);
    return () => {};
  }

  let current = zoomCap(maxZoom, win);
  let density: MediaQueryList | undefined;

  const update = () => {
    const next = zoomCap(maxZoom, win);

    if (next !== current) {
      current = next;
      listener(next);
    }
  };

  // A resolution query matches one density, so it is re-armed for the new one after each change.
  const watchDensity = () => {
    density?.removeEventListener('change', onDensity);
    density = win.matchMedia?.(`(resolution: ${win.devicePixelRatio}dppx)`);
    density?.addEventListener('change', onDensity);
  };

  function onDensity() {
    watchDensity();
    update();
  }

  const sized = sizedWindow(win);
  const top = sized && sized !== win ? sized : undefined;

  listener(current);
  win.addEventListener('resize', update);
  top?.addEventListener('resize', update);
  watchDensity();

  return () => {
    win.removeEventListener('resize', update);
    top?.removeEventListener('resize', update);
    density?.removeEventListener('change', onDensity);
  };
}
