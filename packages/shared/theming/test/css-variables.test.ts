import { describe, expect, it } from 'vitest';
import { generateCssVariables } from '../src/css-variables.js';

describe('generateCssVariables', () => {
  it('emits a component colour hook only when the theme sets it', () => {
    expect(generateCssVariables({})).not.toHaveProperty('--feedback-correct-bg-color');
    expect(generateCssVariables({})).not.toHaveProperty('--tick-color');

    expect(generateCssVariables({ 'feedback-correct-bg': '#e8f5e9' })).toMatchObject({
      '--feedback-correct-bg-color': '#e8f5e9',
    });
  });

  it('falls back to the registry value for a required token the theme does not set', () => {
    const vars = generateCssVariables({});

    expect(vars['--pie-button-focus-outline']).toBe('#3b82f6');
    expect(vars['--pie-focus-keyboard-outline']).toBe('#0952c8');
    expect(vars['--pie-fixed-hue-collapse']).toBe('0%');
  });

  it('no longer emits the unregistered --pie-primary-text', () => {
    expect(generateCssVariables({ 'primary-text': '#123456' })).not.toHaveProperty(
      '--pie-primary-text'
    );
  });
});
