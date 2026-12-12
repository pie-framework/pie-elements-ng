// @ts-nocheck

import { color } from '@pie-lib/render-ui';
import { noSelect } from '@pie-lib/style-utils';

export { noSelect };

// The marks read --pie-* tokens, so the theme argument is unused.
export const strokeColor = (_theme?) => `var(--ruler-stroke, ${color.primary()})`;

export const fillColor = (_theme?) => `var(--ruler-bg, ${color.paper()})`;
