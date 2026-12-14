import { describe, expect, it } from 'vitest';

import { TOOLBAR_SHADOW } from '../src/constants';

// PIE-1572: the toolbars float on MUI's first elevation, in the theme's shadow colour.
describe('editing toolbar shadow', () => {
  it('mixes every layer from --pie-shadow, with no fixed black', () => {
    expect(TOOLBAR_SHADOW).not.toMatch(/rgba\(/);
    expect(TOOLBAR_SHADOW.match(/var\(--pie-shadow/g)).toHaveLength(3);
    expect(TOOLBAR_SHADOW).toContain('0px 1px 5px 0px color-mix(in srgb, var(--pie-shadow, #000000) 20%, transparent)');
  });
});
