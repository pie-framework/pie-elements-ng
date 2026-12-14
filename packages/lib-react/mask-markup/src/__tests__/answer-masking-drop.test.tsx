import React from 'react';
import { describe, expect, it, vi } from 'vitest';
import { act, render } from '@testing-library/react';

// MathJax loads off a CDN and has no bearing on placement.
vi.mock('@pie-element/shared-math-rendering-mathjax', () => ({ renderMath: () => {} }));

const { default: DragInTheBlank } = await import('../drag-in-the-blank');

const props = {
  markup: 'One {{0}} two {{1}}',
  choices: [
    { id: 'a', value: 'alpha' },
    { id: 'b', value: 'beta' },
  ],
  language: 'en-US',
};

// A keyboard drag outlives the block that disables its tile, so its drop is what has to be refused. dnd-kit's
// keyboard sensor needs a layout happy-dom does not have, so these send the drop dnd-kit would.
const mount = (value: Record<string, string>, eliminatedChoices: string[]) => {
  const ref = React.createRef<any>();
  const onChange = vi.fn();
  render(<DragInTheBlank ref={ref} {...props} value={value} onChange={onChange} eliminatedChoices={eliminatedChoices} />);
  return { instance: () => ref.current, onChange };
};

const ontoBlank = (id: string) => ({ id: `mask-blank-drop-${id}`, data: { current: { id, accepts: ['MaskBlank'] } } });

describe('drag-in-the-blank drops the answer eliminator blocks', () => {
  it('refuses a blocked pool choice, and places it once it is restored', () => {
    const blocked = mount({}, ['b']);
    const active = { data: { current: { choice: props.choices[1], fromChoice: true, type: 'MaskBlank' } } };

    act(() => blocked.instance().handleDragEnd({ active, over: ontoBlank('0') }));
    expect(blocked.onChange).not.toHaveBeenCalled();

    const restored = mount({}, []);
    act(() => restored.instance().handleDragEnd({ active, over: ontoBlank('0') }));
    expect(restored.onChange).toHaveBeenCalledWith({ 0: 'b' });
  });

  it('refuses moving a placed answer while the masking mode blocks it', () => {
    const { instance, onChange } = mount({ 0: 'a' }, ['b', 'placed:0']);
    const active = { data: { current: { id: '0', choice: props.choices[0], fromChoice: false, type: 'MaskBlank' } } };

    act(() => instance().handleDragEnd({ active, over: ontoBlank('1') }));
    expect(onChange).not.toHaveBeenCalled();
  });
});
