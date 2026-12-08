import React from 'react';
import type { CSSProperties } from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { Panel, radio, toggle } from '../src/settings/index.js';

// The panel takes the page colour, so its labels and headers have to take the page's ink.
const DARK = { '--pie-text': '#e2e8f0', '--pie-blue-grey-900': '#eceff1' } as CSSProperties;

const renderPanel = (vars: CSSProperties) =>
  render(
    <div style={vars}>
      <Panel
        model={{ mathInput: false, mode: 'a' }}
        groups={{
          Settings: {
            mathInput: { ...toggle('Math input'), helperText: 'Adds a math keypad.' },
            mode: radio('Mode', ['a', 'b']),
          },
        }}
        onChangeModel={() => {}}
      />
    </div>,
  );

const colourOf = (text: string) => getComputedStyle(screen.getByText(text)).color;

afterEach(cleanup);

describe('settings panel text', () => {
  it('draws labels, help text and headers in the theme ink', () => {
    renderPanel(DARK);

    expect(colourOf('Math input')).toBe('#e2e8f0');
    expect(colourOf('Adds a math keypad.')).toBe('#e2e8f0');
    expect(colourOf('Mode')).toBe('#e2e8f0');
    expect(colourOf('Settings')).toBe('#eceff1');
  });

  it('keeps dark labels with no theme', () => {
    renderPanel({});

    expect(colourOf('Math input')).toBe('black');
    expect(colourOf('Settings')).toBe('#152452');
  });
});
