import { describe, expect, it, vi } from 'vitest';

import MultiTraitRubricElement from '../index.js';
import { Main } from '../main.js';
import { Scale } from '../scale.js';
import { TraitsHeaderTile } from '../traitsHeader.js';

vi.mock('@pie-element/shared-math-rendering-mathjax', () => ({ renderMath: () => {} }));

// A host such as PIEOneer keeps the model it was sent and compares the next one with it. An edit
// written into that model makes the next one look unchanged, so the edit is never saved
// (PIE-1659). Every model these tests hand over is frozen: a write into it throws.
const deepFreeze = <T,>(value: T): T => {
  if (value && typeof value === 'object') {
    Object.values(value).forEach(deepFreeze);
    Object.freeze(value);
  }
  return value;
};

const trait = (name: string, scorePointsDescriptors = ['', '']) => ({
  name,
  description: '',
  standards: [],
  scorePointsDescriptors,
});

const scale = (maxPoints = 1) => ({
  maxPoints,
  traitLabel: 'Trait',
  scorePointsLabels: Array.from({ length: maxPoints + 1 }, () => ''),
  traits: [trait('A', Array.from({ length: maxPoints + 1 }, () => ''))],
});

customElements.define('test-multi-trait-rubric-configure', MultiTraitRubricElement);

describe('multi-trait rubric author, edits after the model was sent', () => {
  it('changes a trait without writing into the scale it was given', () => {
    const onScaleChanged = vi.fn();
    const given = deepFreeze(scale());

    new Scale({ scale: given, scaleIndex: 0, onScaleChanged } as never).onTraitChanged(0, trait('AB'));

    expect(onScaleChanged).toHaveBeenCalledWith(0, { traits: [trait('AB')] });
  });

  it('adds a trait without writing into the scale it was given', () => {
    const onScaleChanged = vi.fn();
    const given = deepFreeze(scale());

    new Scale({ scale: given, scaleIndex: 0, onScaleChanged } as never).onTraitAdded();

    expect(onScaleChanged).toHaveBeenCalledWith(0, { traits: [given.traits[0], trait('')] });
  });

  it('changes a score point label without writing into the labels it was given', () => {
    const onScaleChange = vi.fn();

    new TraitsHeaderTile({ scorePointsLabels: deepFreeze(['', '']), onScaleChange } as never).onScorePointLabelChange({
      scorePointLabel: 'Meets',
      value: 1,
    });

    expect(onScaleChange).toHaveBeenCalledWith({ scorePointsLabels: ['', 'Meets'] });
  });

  it('adds a scale without writing into the model it was given', () => {
    const onModelChanged = vi.fn();
    const given = deepFreeze({ scales: [scale()] });

    new Main({ model: given, configuration: {}, onModelChanged } as never).onScaleAdded();

    expect(onModelChanged.mock.calls[0][0].scales).toEqual([
      given.scales[0],
      { maxPoints: 1, scorePointsLabels: ['', ''], traitLabel: 'Trait', traits: [] },
    ]);
  });

  it('turns excludeZero off for a 1-point scale without writing into the model it was given', () => {
    const onModelChanged = vi.fn();
    const given = deepFreeze({ excludeZero: true, scales: [{ ...scale(2), scorePointsLabels: ['', ''] }] });

    new Main({ model: given, configuration: {}, onModelChanged } as never).onScaleChanged(0, { maxPoints: 1 });

    const sent = onModelChanged.mock.calls[0][0];
    expect(sent.excludeZero).toBe(false);
    expect(sent.scales[0].scorePointsLabels).toEqual(['', '', '']);
  });

  it('fits labels and descriptors to the max points without writing into the model it was given', () => {
    const el = document.createElement('test-multi-trait-rubric-configure') as MultiTraitRubricElement;
    const given = deepFreeze({ scales: [{ ...scale(1), maxPoints: 2 }] });

    const fitted = el.updateModelAccordingToReceivedProps(given);

    expect(fitted.scales[0].scorePointsLabels).toEqual(['', '', '']);
    expect(fitted.scales[0].traits[0].scorePointsDescriptors).toEqual(['', '', '']);
    expect(given.scales[0].scorePointsLabels).toEqual(['', '']);
  });
});
