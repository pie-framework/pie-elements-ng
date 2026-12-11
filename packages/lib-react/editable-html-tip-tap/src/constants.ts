// @ts-nocheck

import { color } from '@pie-lib/render-ui';

export const PIE_TOOLBAR__CLASS = 'pie-toolbar';

// The fill of every editing toolbar. --editable-html-toolbar-bg is the host's override.
export const TOOLBAR_BACKGROUND = `var(--editable-html-toolbar-bg, ${color.editorToolbar()})`;

// The elevation every editing toolbar floats on: MUI's first, in the theme's shadow colour.
export const TOOLBAR_SHADOW = [
  `0px 1px 5px 0px ${color.shadowAt(20)}`,
  `0px 2px 2px 0px ${color.shadowAt(14)}`,
  `0px 3px 1px -2px ${color.shadowAt(12)}`,
].join(', ');

export default {
  PIE_TOOLBAR__CLASS,
};
