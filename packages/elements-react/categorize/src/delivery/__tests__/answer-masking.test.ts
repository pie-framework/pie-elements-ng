import { afterEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, screen, waitFor } from '@testing-library/react';

import { model as buildModel } from '../../controller/index';
import type { PieEnvironment } from '@pie-element/shared-types';
import type { CategorizeModel } from '../../types';

// The labels are spoken as the package speaks them; only typesetting is left out.
vi.mock('@pie-element/shared-math-rendering-mathjax', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@pie-element/shared-math-rendering-mathjax')>()),
  renderMath: () => {},
}));

const { default: Categorize } = await import('../index');

const TAG = 'test-categorize-answer-masking';
if (!customElements.get(TAG)) {
  customElements.define(TAG, Categorize as unknown as CustomElementConstructor);
}

interface Target {
  id: string;
  label: string;
  container: HTMLElement;
  content: Element;
  isSelected(): boolean;
  isEliminable(): boolean;
  setEliminated(eliminated: boolean): void;
  setEliminatedText(text: string): void;
}

const question = {
  prompt: '<p>Sort the numbers.</p>',
  promptEnabled: true,
  lockChoiceOrder: true,
  categories: [
    { id: '0', label: 'Even' },
    { id: '1', label: 'Odd' },
  ],
  choices: [
    { id: '0', content: 'Two', categoryCount: 1 },
    { id: '1', content: 'Three', categoryCount: 1 },
    { id: '2', content: 'Four', categoryCount: 1 },
  ],
  correctResponse: [
    { category: '0', choices: ['0', '2'] },
    { category: '1', choices: ['1'] },
  ],
};

type Answers = { category: string; choices: string[] }[];

const mount = async (answers: Answers = [], mode = 'gather') => {
  const element = document.createElement(TAG) as any;
  document.body.appendChild(element);
  element.model = await buildModel(question as CategorizeModel, { answers }, { mode } as PieEnvironment, vi.fn());
  element.session = { answers };
  await waitFor(() => expect(element.querySelector('.main-container')).not.toBeNull());
  return element;
};

const targets = (element: any): Target[] => element.pieSupportTargets('answer-masking');

const target = (element: any, id: string) => targets(element).find((choice) => choice.id === id) as Target;

const poolTile = (name: string) => screen.getByRole('button', { name: `Answer choice: ${name}` });

// A category's target is named only while it is a tab stop (see droppable-placeholder.tsx), which it is not
// while nothing is selected, so it is found beside the label it takes that name from.
const category = (label: string) => {
  const labelElement = Array.from(document.querySelectorAll('[id*="-category-label-"]')).find(
    (element) => element.textContent === label,
  );
  return labelElement?.parentElement?.querySelector('[role="group"]') as HTMLElement;
};

const oddCategory = () => category('Odd');

const placed = (element: any) =>
  (element.session.answers as Answers).flatMap(({ category, choices }) => choices.map((id) => `${id}@${category}`));

// What the element announced, in its own live region; dnd-kit's has an id of its own.
const announced = () =>
  Array.from(document.querySelectorAll('[role="status"]'))
    .filter((region) => !region.id.startsWith('DndLiveRegion'))
    .map((region) => region.textContent)
    .join(' ');

afterEach(() => {
  document.body.innerHTML = '';
});

describe('categorize answer masking', () => {
  it('declares answer masking on its class', () => {
    expect((Categorize as any).pieSupports).toEqual(['answer-masking']);
  });

  it('supplies each choice in the pool by its id, in a container beside its tile', async () => {
    const element = await mount();

    const supplied = targets(element);

    expect(supplied.map(({ id, label }) => [id, label])).toEqual([
      ['0', 'Two'],
      ['1', 'Three'],
      ['2', 'Four'],
    ]);
    for (const { container, content } of supplied) {
      expect(container.contains(content)).toBe(true);
      expect(content).not.toBe(container);
      expect(container.closest('[role="button"]')).toBeNull();
    }
    expect(supplied.every((choice) => !choice.isSelected() && choice.isEliminable())).toBe(true);
    expect(element.pieSupportTargets('text-to-speech')).toEqual([]);
  });

  it('supplies a placed choice by where it sits, which can never be eliminated', async () => {
    const element = await mount([{ category: '0', choices: ['0'] }]);

    const supplied = targets(element);

    expect(supplied.map(({ id }) => id).sort()).toEqual(['1', '2', 'placed:0:0']);
    const placedChoice = target(element, 'placed:0:0');
    expect(placedChoice.label).toBe('Two');
    expect(placedChoice.isEliminable()).toBe(false);
    expect(placedChoice.isSelected()).toBe(false);
  });

  it('locks a placed choice while the masking mode blocks every choice, and frees it after', async () => {
    const element = await mount([{ category: '0', choices: ['0'] }]);
    const block = (value: boolean) => targets(element).forEach((choice) => choice.setEliminated(value));

    block(true);
    const placedTile = () => target(element, 'placed:0:0').container;
    await waitFor(() => expect(placedTile().getAttribute('aria-disabled')).toBe('true'));
    fireEvent.click(placedTile());
    fireEvent.click(oddCategory());
    expect(placed(element)).toEqual(['0@0']);

    block(false);
    await waitFor(() => expect(placedTile().getAttribute('aria-disabled')).toBe('false'));
    fireEvent.click(placedTile());
    fireEvent.click(oddCategory());
    await waitFor(() => expect(placed(element)).toEqual(['0@1']));
  });

  it('puts down a selected placed choice when the masking mode blocks it', async () => {
    const element = await mount([{ category: '0', choices: ['0'] }]);

    fireEvent.click(target(element, 'placed:0:0').container);
    target(element, 'placed:0:0').setEliminated(true);
    await waitFor(() => expect(target(element, 'placed:0:0').container.getAttribute('aria-disabled')).toBe('true'));
    target(element, 'placed:0:0').setEliminated(false);
    await waitFor(() => expect(target(element, 'placed:0:0').container.getAttribute('aria-disabled')).toBe('false'));
    fireEvent.click(oddCategory());
    expect(placed(element)).toEqual(['0@0']);
  });

  it('blocks dragging and selecting an eliminated choice until it is restored', async () => {
    const element = await mount();

    target(element, '1').setEliminated(true);
    await waitFor(() => expect(poolTile('Three').getAttribute('aria-disabled')).toBe('true'));
    fireEvent.click(poolTile('Three'));
    fireEvent.click(oddCategory());
    expect(placed(element)).toEqual([]);

    target(element, '1').setEliminated(false);
    await waitFor(() => expect(poolTile('Three').getAttribute('aria-disabled')).toBe('false'));
    fireEvent.click(poolTile('Three'));
    fireEvent.click(oddCategory());
    await waitFor(() => expect(placed(element)).toEqual(['1@1']));
  });

  it('puts down a selected choice the eliminator blocks, and says so', async () => {
    const element = await mount();

    fireEvent.click(poolTile('Three'));
    target(element, '1').setEliminated(true);
    await waitFor(() => expect(poolTile('Three').getAttribute('aria-disabled')).toBe('true'));
    await waitFor(() => expect(announced()).toContain('Three is no longer selected'));
    fireEvent.click(oddCategory());
    expect(placed(element)).toEqual([]);
  });

  it('offers no choice for elimination outside gather', async () => {
    const element = await mount([], 'view');

    expect(targets(element).map((choice) => choice.isEliminable())).toEqual([false, false, false]);
  });

  it("names an eliminated choice's tile with the eliminator's wording, until it is restored", async () => {
    const element = await mount();

    target(element, '2').setEliminatedText('(masked)');
    await waitFor(() => expect(poolTile('Four (masked)')).toBeTruthy());
    // The wording names the tile; the content the eliminator paints stays the choice.
    expect(target(element, '2').content.textContent).toBe('Four');

    target(element, '2').setEliminatedText('');
    await waitFor(() => expect(poolTile('Four')).toBeTruthy());
  });

  it('says an empty category takes no choice while the masking mode is on', async () => {
    const element = await mount([{ category: '0', choices: ['0'] }]);
    const evenCategory = () => category('Even');

    expect(oddCategory().hasAttribute('aria-disabled')).toBe(false);
    element.pieSupportMode('text-to-speech', true);
    element.pieSupportMode('answer-masking', true);
    await waitFor(() => expect(oddCategory().getAttribute('aria-disabled')).toBe('true'));
    // A category holding a choice is told by the choice, which the masking mode blocks.
    expect(evenCategory().hasAttribute('aria-disabled')).toBe(false);

    element.pieSupportMode('answer-masking', false);
    await waitFor(() => expect(oddCategory().hasAttribute('aria-disabled')).toBe(false));
  });
});
