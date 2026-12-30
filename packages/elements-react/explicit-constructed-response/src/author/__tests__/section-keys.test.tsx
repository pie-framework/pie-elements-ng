import React, { useState } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, render, screen } from '@testing-library/react';
import Main from '../main.js';
import defaults from '../defaults.js';

vi.mock('@pie-element/shared-math-rendering-mathjax', () => ({ renderMath: () => {} }));

const area = (index: number, value: string) =>
  `<span data-type="explicit_constructed_response" data-index="${index}" data-value="${value}"></span>`;

const main = React.createRef<Main>();

// Passes each change back in, as the authoring element does.
const Host = () => {
  const [model, setModel] = useState<any>({
    ...defaults.model,
    maxLengthPerChoiceEnabled: true,
    slateMarkup: `<p>${area(0, 'cow')} over ${area(1, 'moon')}</p>`,
    choices: {
      0: [{ label: 'cow', value: '0' }],
      1: [{ label: 'moon', value: '0' }],
      // Inserted before the others and not renumbered yet.
      2: [{ label: 'new', value: '0' }],
    },
    maxLengthPerChoice: [6, 8, 7],
  });
  return (
    <Main
      ref={main}
      model={model}
      configuration={defaults.configuration as any}
      onModelChanged={(change: any) => setModel((current: any) => ({ ...current, ...change }))}
      onConfigurationChanged={vi.fn()}
    />
  );
};

const lengthFields = () => screen.getAllByRole('spinbutton') as HTMLInputElement[];
const save = (markup: string) => act(() => main.current?.onChange(markup));

describe('Define Alternates sections', () => {
  afterEach(() => vi.restoreAllMocks());

  it('keep the field in use on its area when an area inserted before it renumbers them', () => {
    render(<Host />);
    const cowLength = lengthFields()[0];
    act(() => cowLength.focus());

    save(`<p>${area(2, 'new')} ${area(0, 'cow')} over ${area(1, 'moon')}</p>`);

    expect(lengthFields().map((field) => field.value)).toEqual(['7', '6', '8']);
    expect(lengthFields()[1]).toBe(cowLength);
    expect(document.activeElement).toBe(cowLength);
  });

  it('keep the field in use on its area when an area deleted before it renumbers them', () => {
    render(<Host />);
    const moonLength = lengthFields()[1];
    act(() => moonLength.focus());

    save(`<p>over ${area(1, 'moon')}</p>`);

    expect(lengthFields()).toEqual([moonLength]);
    expect(moonLength.value).toBe('8');
    expect(document.activeElement).toBe(moonLength);
  });

  it('gives a pasted copy of an area a section of its own', () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    render(<Host />);

    save(`<p>${area(0, 'cow')} ${area(0, 'cow')} ${area(1, 'moon')}</p>`);

    expect(lengthFields().map((field) => field.value)).toEqual(['6', '6', '8']);
    expect(error.mock.calls.filter(([message]) => String(message).includes('same key'))).toEqual([]);
  });
});
