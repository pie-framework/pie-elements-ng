import { useEffect, useState } from 'react';
import { watchZoomCap, zoomCap } from '@pie-element/shared-utils';

/**
 * The browser zoom past which the editing toolbars stop growing. Held at their 200% size, they leave
 * the text the room it needs at 400% zoom (PIE-1866).
 */
export const TOOLBAR_MAX_ZOOM = 2;

/**
 * The style that holds a toolbar at its size at `TOOLBAR_MAX_ZOOM`: no style up to that zoom, and a
 * CSS `zoom` past it. `zoom` scales the toolbar's layout as well as its paint, so the box it takes is
 * the box it shows.
 */
export function useToolbarZoom(): { zoom?: number } {
  const [factor, setFactor] = useState(() => zoomCap(TOOLBAR_MAX_ZOOM));

  useEffect(() => watchZoomCap(TOOLBAR_MAX_ZOOM, setFactor), []);

  return factor < 1 ? { zoom: factor } : {};
}
