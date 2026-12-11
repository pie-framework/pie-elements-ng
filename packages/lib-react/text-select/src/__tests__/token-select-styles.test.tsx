import React from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen, within } from '@testing-library/react';
import { PieMuiProvider } from '@pie-lib/render-ui';

import TextSelect from '../text-select';

const TEXT = 'The storm hit. Mara ran.';
const TOKENS = [
  { text: 'The storm hit.', start: 0, end: 14 },
  { text: 'Mara ran.', start: 15, end: 24 },
];
const SELECTED = [{ start: 15, end: 24 }];

const token = (name: string) => within(screen.getByRole('group')).getByRole('button', { name });

afterEach(cleanup);

// The tokens are rendered to a string, so Emotion injects only the rules of the hidden primer
// tokens. Under the element theme the two must still name the same class.
describe('TokenSelect token styles under the element theme', () => {
  it('draws the selected token', () => {
    render(
      <PieMuiProvider>
        <TextSelect text={TEXT} tokens={TOKENS} selectedTokens={SELECTED} onChange={() => {}} />
      </PieMuiProvider>,
    );

    const style = getComputedStyle(token('Mara ran.'));

    expect(style.borderTopStyle).toBe('solid');
    expect(style.borderTopWidth).toBe('2px');
    expect(style.lineHeight).toBe('calc(3.2 * 8px)');
  });
});
