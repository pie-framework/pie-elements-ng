import { afterEach, describe, expect, it, vi } from 'vitest';
import { ModelUpdatedEvent } from '@pie-element/shared-configure-events';

import ComplexRubricConfigureElement from '../index';

// The rubric configure elements, reduced to what complex-rubric reads from them: the event they
// dispatch.
vi.mock('@pie-element/rubric/author', () => ({ default: class extends HTMLElement {} }));
vi.mock('@pie-element/multi-trait-rubric/author', () => ({ default: class extends HTMLElement {} }));

type ConfigureHost = HTMLElement & { model: object };

customElements.define('test-complex-rubric-configure', ComplexRubricConfigureElement as unknown as CustomElementConstructor);

const configure = async () => {
  const el = document.createElement('test-complex-rubric-configure') as ConfigureHost;
  document.body.appendChild(el);
  el.model = { rubricType: 'simpleRubric' };
  await vi.waitFor(() => expect(el.querySelector('[data-rubric-type]')).not.toBeNull());
  return el;
};

const ids = () => [...document.querySelectorAll('[id]')].map((el) => el.id);

afterEach(() => {
  document.body.innerHTML = '';
});

describe('complex-rubric configure', () => {
  it('repeats no id when two items share a page', async () => {
    await configure();
    await configure();

    expect(new Set(ids()).size).toBe(ids().length);
  });

  it('stores an edit under the rubric type of the rubric that made it', async () => {
    await configure();
    const el = await configure();
    const updated = vi.fn();
    el.addEventListener(ModelUpdatedEvent.TYPE, updated);

    el.querySelector('[data-rubric-type="simpleRubric"]')?.dispatchEvent(new ModelUpdatedEvent({ points: ['edited'] }));

    expect(updated).toHaveBeenCalledTimes(1);
    expect(updated.mock.calls[0][0].update.rubrics.simpleRubric).toEqual({ points: ['edited'] });
  });

  // A host that keeps the model it was sent and compares it with the next one (PIEOneer's Edit
  // page) sees no change when an edit is written into the model it already holds (PIE-1659).
  it('sends a new model for each edit and leaves the one it sent before unchanged', async () => {
    const el = await configure();
    const updated = vi.fn();
    el.addEventListener(ModelUpdatedEvent.TYPE, updated);
    const rubric = el.querySelector('[data-rubric-type="simpleRubric"]');

    rubric?.dispatchEvent(new ModelUpdatedEvent({ points: ['first'] }));
    rubric?.dispatchEvent(new ModelUpdatedEvent({ points: ['second'] }));

    const [first, second] = updated.mock.calls.map(([event]) => event.update);
    expect(second).not.toBe(first);
    expect(second.rubrics).not.toBe(first.rubrics);
    expect(first.rubrics.simpleRubric).toEqual({ points: ['first'] });
    expect(second.rubrics.simpleRubric).toEqual({ points: ['second'] });
  });

  // The host sets the model once, as PIEOneer does, so only the edit itself brings it up to date.
  it('keeps a rubric edit when the author then switches rubric type', async () => {
    const el = await configure();
    const updated = vi.fn();
    el.addEventListener(ModelUpdatedEvent.TYPE, updated);

    el.querySelector('[data-rubric-type="simpleRubric"]')?.dispatchEvent(new ModelUpdatedEvent({ points: ['edited'] }));
    el.querySelector<HTMLInputElement>('input[value="multiTraitRubric"]')?.click();

    expect(updated).toHaveBeenCalledTimes(2);
    const sent = updated.mock.calls[1][0].update;
    expect(sent.rubricType).toBe('multiTraitRubric');
    expect(sent.rubrics.simpleRubric.points).toEqual(['edited']);
  });
});
