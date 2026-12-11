import React from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render } from '@testing-library/react';
import { PieMuiProvider } from '@pie-lib/render-ui';

import TokenSelect from '../token-select';

const GATHER = [
  { text: 'The storm hit.', start: 0, end: 14, selectable: true },
  { text: 'Mara ran.', start: 15, end: 24, selectable: true, selected: true },
];

const EVALUATE = [
  { text: 'The storm hit.', start: 0, end: 14, selected: true, correct: true },
  { text: 'Mara ran.', start: 15, end: 24, selected: true, correct: false },
  { text: 'Rain fell.', start: 25, end: 35, isMissing: true },
];

const PRINT = [{ text: 'The storm hit.', start: 0, end: 14, predefined: true }];

const VARIANTS = {
  'selectable, selected and highlighted': { tokens: GATHER, highlightChoices: true },
  'disabled and selected': { tokens: GATHER, disabled: true },
  'marked correct, incorrect and missing': { tokens: EVALUATE, disabled: true },
  print: { tokens: PRINT, animationsDisabled: true },
};

const emotionClasses = (elements: Iterable<Element>) =>
  new Set([...elements].flatMap((el) => [...el.classList].filter((name) => name.startsWith('css-'))));

afterEach(cleanup);

// The tokens are rendered to a string, so Emotion injects only the rules of the hidden primer
// tokens: each string-rendered token must carry the classes of its primer counterpart.
describe('TokenSelect token styles under the element theme', () => {
  for (const [variant, props] of Object.entries(VARIANTS)) {
    it(`gives a token that is ${variant} the primer's classes`, () => {
      const { container } = render(
        <PieMuiProvider>
          <TokenSelect onChange={() => {}} {...props} />
        </PieMuiProvider>,
      );

      const primer = emotionClasses(container.querySelectorAll('div[aria-hidden="true"] *'));
      const rendered = emotionClasses(container.querySelectorAll('[role="group"] *'));

      expect(rendered.size).toBeGreaterThan(0);
      expect([...rendered].filter((name) => !primer.has(name))).toEqual([]);
    });
  }

  it('emits no line height the theme spacing cannot compute', () => {
    render(
      <PieMuiProvider>
        <TokenSelect tokens={GATHER} onChange={() => {}} />
      </PieMuiProvider>,
    );

    const css = [...document.querySelectorAll('style')].map((s) => s.textContent).join('\n');

    expect(css).toContain('line-height:calc(3.2 * var(--mui-pie-spacing');
    expect(css).not.toContain('NaN');
  });
});
