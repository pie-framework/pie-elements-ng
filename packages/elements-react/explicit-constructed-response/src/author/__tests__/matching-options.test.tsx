import React from 'react';
import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import Main, { type AuthorModel } from '../main.js';
import defaults from '../defaults.js';
import type { ExplicitConstructedResponseConfiguration } from '../../types.js';

vi.mock('@pie-element/shared-math-rendering-mathjax', () => ({ renderMath: () => {} }));

const OPTIONS = [
  ['ignoreCase', 'Ignore Case', 'Capital and small letters match: "paris" is accepted for "Paris".'],
  ['collapseWhitespace', 'Ignore Extra Spaces', 'Repeated spaces count as one space.'],
  [
    'ignoreSlashSpacing',
    'Ignore Spaces Around /',
    'Spaces around a slash are ignored: "3 / 4" is accepted for "3/4".',
  ],
  ['ignoreAccents', 'Ignore Accents', 'Accents are ignored: "cafe" is accepted for "café", and "ano" for "año".'],
] as const;

const mount = (
  model: Partial<AuthorModel> = {},
  configuration: ExplicitConstructedResponseConfiguration = {},
) => {
  const onModelChanged = vi.fn();
  render(
    <Main
      model={{ ...defaults.model, slateMarkup: '', ...model }}
      configuration={{ ...defaults.configuration, ...configuration }}
      onModelChanged={onModelChanged}
      onConfigurationChanged={vi.fn()}
    />,
  );
  // Without a measured width the layout puts the settings on a tab of their own.
  fireEvent.click(screen.getByRole('tab', { name: 'Settings' }));
  return onModelChanged;
};

describe('answer-matching options authoring', () => {
  it('hides every option by default', () => {
    mount();

    expect(screen.getByRole('switch', { name: 'Maximum Length Per Choice' })).toBeInTheDocument();
    for (const [, label] of OPTIONS) {
      expect(screen.queryByRole('switch', { name: label })).toBeNull();
    }
  });

  it.each(OPTIONS)('offers %s, off and described, when the host enables it', (key, label, help) => {
    const onModelChanged = mount({}, { [key]: { settings: true, label } });
    const toggle = screen.getByRole('switch', { name: label });

    expect(toggle).not.toBeChecked();
    expect(toggle).toHaveAccessibleDescription(help);

    fireEvent.click(toggle);

    expect(onModelChanged).toHaveBeenLastCalledWith(expect.objectContaining({ [key]: true }));
  });

  it('keeps the saved values of hidden options through another edit', () => {
    const saved = { ignoreCase: true, collapseWhitespace: true, ignoreSlashSpacing: true, ignoreAccents: true };
    const onModelChanged = mount(saved);

    fireEvent.click(screen.getByRole('switch', { name: 'Maximum Length Per Choice' }));

    expect(onModelChanged).toHaveBeenLastCalledWith(expect.objectContaining(saved));
  });
});
