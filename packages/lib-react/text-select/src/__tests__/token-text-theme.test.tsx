import React from 'react';
import type { CSSProperties } from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';

import { Text } from '../tokenizer/token-text';

const fill = (vars: CSSProperties, correct = false) => {
  render(
    <div style={vars}>
      <Text text="Mara ran." predefined onClick={() => {}} correct={correct} />
    </div>,
  );
  return getComputedStyle(screen.getByText('Mara ran.')).backgroundColor;
};

afterEach(cleanup);

describe('tokenizer token fill', () => {
  it('marks a predefined token with the scheme highlight', () => {
    expect(fill({ '--pie-highlight': '#534600' } as CSSProperties)).toBe('#534600');
  });

  it('keeps the former yellow with no scheme', () => {
    expect(fill({})).toBe('#fff9c4');
  });
});
