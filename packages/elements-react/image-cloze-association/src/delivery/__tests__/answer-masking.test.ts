import { afterEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, screen, waitFor } from '@testing-library/react';

import { model as buildModel } from '../../controller/index';
import type { PieEnvironment } from '@pie-element/shared-types';

// The labels are spoken as the package speaks them; only typesetting is left out.
vi.mock('@pie-element/shared-math-rendering-mathjax', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@pie-element/shared-math-rendering-mathjax')>()),
  renderMath: () => {},
}));

const { default: ImageClozeAssociation } = await import('../index');

const TAG = 'test-ica-answer-masking';
if (!customElements.get(TAG)) {
  customElements.define(TAG, ImageClozeAssociation as unknown as CustomElementConstructor);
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
  id: '1',
  element: 'image-cloze-association',
  prompt: '<p>Place the sun.</p>',
  image: { src: 'sky.png', width: 400, height: 200 },
  possible_responses: ['<p>Sun</p>', '<p>Moon</p>', '<p>Mars</p>'],
  response_containers: [
    { x: 0, y: 0, width: '20%', height: '20%' },
    { x: 50, y: 0, width: '20%', height: '20%' },
  ],
  validation: {
    scoring_type: 'exactMatch',
    valid_response: { score: 1, value: [{ images: ['<p>Sun</p>'] }, { images: ['<p>Moon</p>'] }] },
  },
};

type Answers = { value: string; containerIndex: number }[];

const mount = async (answers: Answers = [], mode = 'gather', extra: object = {}) => {
  const element = document.createElement(TAG) as any;
  document.body.appendChild(element);
  element.model = await buildModel({ ...question, ...extra }, { answers }, { mode } as PieEnvironment, vi.fn());
  element.session = { answers };
  await waitFor(() => expect(element.querySelector('.main-container')).not.toBeNull());
  return element;
};

const targets = (element: any): Target[] => element.pieSupportTargets('answer-masking');

const target = (element: any, id: string) => targets(element).find((choice) => choice.id === id) as Target;

const poolTile = (name: string) => screen.getByRole('button', { name: `Answer choice: ${name}` });

// An area is a button while a choice is selected, which it can take, and a group otherwise.
const firstArea = () =>
  screen.queryByRole('button', { name: /Response area 1 of 2/ }) ??
  screen.getByRole('group', { name: /Response area 1 of 2/ });

const placed = (element: any) =>
  ((element.session.answers ?? []) as Answers).map(({ value, containerIndex }) => `${value}@${containerIndex}`);

// What the element announced, in its own live region; dnd-kit's has an id of its own.
const announced = () =>
  Array.from(document.querySelectorAll('[role="status"]'))
    .filter((region) => !region.id.startsWith('DndLiveRegion'))
    .map((region) => region.textContent)
    .join(' ');

afterEach(() => {
  document.body.innerHTML = '';
});

describe('image-cloze-association answer masking', () => {
  it('declares answer masking on its class', () => {
    expect((ImageClozeAssociation as any).pieSupports).toEqual(['answer-masking']);
  });

  it('supplies each choice in the pool by its position, in a container beside its tile', async () => {
    const element = await mount();

    const supplied = targets(element);

    expect(supplied.map(({ id, label }) => [id, label])).toEqual([
      ['0', 'Sun'],
      ['1', 'Moon'],
      ['2', 'Mars'],
    ]);
    for (const { container, content } of supplied) {
      expect(container.contains(content)).toBe(true);
      expect(content).not.toBe(container);
      expect(container.closest('[role="button"]')).toBeNull();
    }
    expect(supplied.every((choice) => !choice.isSelected() && choice.isEliminable())).toBe(true);
    expect(element.pieSupportTargets('text-to-speech')).toEqual([]);
  });

  it('supplies a placed answer by where it sits, which can never be eliminated, and keeps the others at their positions', async () => {
    const element = await mount([{ value: '<p>Sun</p>', containerIndex: 0 }]);

    const supplied = targets(element);
    const placedAnswer = supplied.find(({ id }) => id.startsWith('placed:0:')) as Target;

    expect(supplied.filter((choice) => choice !== placedAnswer).map(({ id, label }) => [id, label])).toEqual([
      ['1', 'Moon'],
      ['2', 'Mars'],
    ]);
    expect(placedAnswer.label).toBe('Sun');
    expect(placedAnswer.isEliminable()).toBe(false);
    expect(placedAnswer.isSelected()).toBe(false);
  });

  it('locks a placed answer while the masking mode blocks every choice, and frees it after', async () => {
    const element = await mount([{ value: '<p>Sun</p>', containerIndex: 0 }]);
    const block = (value: boolean) => targets(element).forEach((choice) => choice.setEliminated(value));
    const placedTile = () => (targets(element).find(({ id }) => id.startsWith('placed:0:')) as Target).container;
    const secondArea = () =>
      screen.queryByRole('button', { name: /Response area 2 of 2/ }) ??
      screen.getByRole('group', { name: /Response area 2 of 2/ });

    block(true);
    await waitFor(() => expect(placedTile().getAttribute('aria-disabled')).toBe('true'));
    fireEvent.click(placedTile());
    fireEvent.click(secondArea());
    expect(placed(element)).toEqual(['<p>Sun</p>@0']);

    block(false);
    await waitFor(() => expect(placedTile().getAttribute('aria-disabled')).toBe('false'));
    fireEvent.click(placedTile());
    fireEvent.click(secondArea());
    await waitFor(() => expect(placed(element)).toEqual(['<p>Sun</p>@1']));
  });

  it('puts down a selected placed answer when the masking mode blocks it', async () => {
    const element = await mount([{ value: '<p>Sun</p>', containerIndex: 0 }]);
    const placedAnswer = () => targets(element).find(({ id }) => id.startsWith('placed:0:')) as Target;

    fireEvent.click(placedAnswer().container);
    placedAnswer().setEliminated(true);
    await waitFor(() => expect(placedAnswer().container.getAttribute('aria-disabled')).toBe('true'));
    placedAnswer().setEliminated(false);
    await waitFor(() => expect(placedAnswer().container.getAttribute('aria-disabled')).toBe('false'));
    fireEvent.click(
      screen.queryByRole('button', { name: /Response area 2 of 2/ }) ??
        screen.getByRole('group', { name: /Response area 2 of 2/ }),
    );
    expect(placed(element)).toEqual(['<p>Sun</p>@0']);
  });

  it('gives choices with the same content positions of their own', async () => {
    const element = await mount([], 'gather', { possible_responses: ['<p>Sun</p>', '<p>Sun</p>', '<p>Mars</p>'] });

    expect(targets(element).map(({ id }) => id)).toEqual(['0', '1', '2']);
  });

  it('blocks dragging and selecting an eliminated choice until it is restored', async () => {
    const element = await mount();

    target(element, '2').setEliminated(true);
    await waitFor(() => expect(poolTile('Mars').getAttribute('aria-disabled')).toBe('true'));
    fireEvent.click(poolTile('Mars'));
    fireEvent.click(firstArea());
    expect(placed(element)).toEqual([]);

    target(element, '2').setEliminated(false);
    await waitFor(() => expect(poolTile('Mars').getAttribute('aria-disabled')).toBe('false'));
    fireEvent.click(poolTile('Mars'));
    fireEvent.click(firstArea());
    await waitFor(() => expect(placed(element)).toEqual(['<p>Mars</p>@0']));
  });

  it('puts down a selected choice the eliminator blocks, and says so', async () => {
    const element = await mount();

    fireEvent.click(poolTile('Mars'));
    target(element, '2').setEliminated(true);
    await waitFor(() => expect(poolTile('Mars').getAttribute('aria-disabled')).toBe('true'));
    await waitFor(() => expect(announced()).toContain('Mars is no longer selected'));
    fireEvent.click(firstArea());
    expect(placed(element)).toEqual([]);
  });

  it('offers no choice for elimination outside gather', async () => {
    const element = await mount([], 'view');

    expect(targets(element).map((choice) => choice.isEliminable())).toEqual([false, false, false]);
  });

  it("names an eliminated choice's tile with the eliminator's wording, until it is restored", async () => {
    const element = await mount();

    target(element, '2').setEliminatedText('(masked)');
    await waitFor(() => expect(poolTile('Mars (masked)')).toBeTruthy());
    // The wording names the tile; the content the eliminator paints stays the choice.
    expect(target(element, '2').content.textContent).toBe('Mars');

    target(element, '2').setEliminatedText('');
    await waitFor(() => expect(poolTile('Mars')).toBeTruthy());
  });

  it('says an empty response area takes no choice while the masking mode is on', async () => {
    const element = await mount([{ value: '<p>Sun</p>', containerIndex: 0 }]);
    const secondArea = () => screen.getByRole('group', { name: 'Response area 2 of 2' });

    expect(secondArea().hasAttribute('aria-disabled')).toBe(false);
    element.pieSupportMode('text-to-speech', true);
    element.pieSupportMode('answer-masking', true);
    await waitFor(() => expect(secondArea().getAttribute('aria-disabled')).toBe('true'));
    // An area holding an answer is told by the answer, which the masking mode blocks.
    expect(screen.getByRole('group', { name: 'Response area 1 of 2' }).hasAttribute('aria-disabled')).toBe(false);

    element.pieSupportMode('answer-masking', false);
    await waitFor(() => expect(secondArea().hasAttribute('aria-disabled')).toBe(false));
  });
});
