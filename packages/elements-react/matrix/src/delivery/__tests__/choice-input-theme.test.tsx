import React from 'react';
import type { CSSProperties } from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render } from '@testing-library/react';
import ChoiceInput from '../ChoiceInput.js';

const renderRadio = (vars: CSSProperties) =>
  render(
    <div style={vars}>
      <ChoiceInput disabled matrixKey="0" matrixValue={0} onChange={() => {}} />
    </div>,
  );

const radioColour = (container: HTMLElement) =>
  getComputedStyle(container.querySelector('.MuiRadio-root') as HTMLElement).color;

afterEach(cleanup);

describe('matrix radio, disabled', () => {
  it('takes the theme disabled colour', () => {
    const { container } = renderRadio({ '--pie-disabled': '#757575' } as CSSProperties);

    expect(radioColour(container)).toBe('#757575');
  });

  it('keeps grey with no theme', () => {
    const { container } = renderRadio({});

    expect(radioColour(container)).toBe('grey');
  });
});
