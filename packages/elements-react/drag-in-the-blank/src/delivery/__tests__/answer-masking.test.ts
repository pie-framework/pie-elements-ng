import { afterEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, screen, waitFor } from '@testing-library/react';

import { model as buildModel } from '../../controller/index';
import type { PieEnvironment } from '@pie-element/shared-types';
import type { DragInTheBlankModel } from '../../types';

// The labels are spoken as the package speaks them; only typesetting is left out.
vi.mock('@pie-element/shared-math-rendering-mathjax', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@pie-element/shared-math-rendering-mathjax')>()),
  renderMath: () => {},
}));

// The page's math renderer, as a player installs it, so the mask-markup bundle loads no MathJax.
(window as unknown as Record<string, unknown>)['@pie-lib/math-rendering'] = { renderMath: () => {} };

const { default: DragInTheBlank } = await import('../index');

const TAG = 'test-ditb-answer-masking';
if (!customElements.get(TAG)) {
  customElements.define(TAG, DragInTheBlank as unknown as CustomElementConstructor);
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
  prompt: '<p>Complete the sentence.</p>',
  promptEnabled: true,
  lockChoiceOrder: true,
  markup: '<p>The {{0}} is the largest planet and {{1}} the smallest.</p>',
  choices: [
    { id: '0', value: 'Jupiter' },
    { id: '1', value: 'Mercury' },
    { id: '2', value: 'Mars' },
  ],
  correctResponse: { '0': '0', '1': '1' },
};

const mount = async (value: Record<string, string> = {}, mode = 'gather', extra: object = {}) => {
  const element = document.createElement(TAG) as any;
  document.body.appendChild(element);
  element.model = await buildModel(
    { ...question, ...extra } as unknown as DragInTheBlankModel,
    { value },
    { mode } as PieEnvironment,
    vi.fn(),
  );
  element.session = { value };
  await waitFor(() => expect(element.querySelector('.main-container')).not.toBeNull());
  return element;
};

const targets = (element: any): Target[] => element.pieSupportTargets('answer-masking');

const target = (element: any, id: string) => targets(element).find((choice) => choice.id === id) as Target;

const poolTile = (name: string) => screen.getByRole('button', { name: `Answer choice: ${name}` });

// What the element announced, in its own live region; dnd-kit's has an id of its own.
const announced = () =>
  Array.from(document.querySelectorAll('[role="status"]'))
    .filter((region) => !region.id.startsWith('DndLiveRegion'))
    .map((region) => region.textContent)
    .join(' ');

afterEach(() => {
  document.body.innerHTML = '';
});

describe('drag-in-the-blank answer masking', () => {
  it('declares answer masking on its class', () => {
    expect((DragInTheBlank as any).pieSupports).toEqual(['answer-masking']);
  });

  it('supplies each choice in the pool by its id, in a container beside its tile', async () => {
    const element = await mount();

    const supplied = targets(element);

    expect(supplied.map(({ id, label }) => [id, label])).toEqual([
      ['0', 'Jupiter'],
      ['1', 'Mercury'],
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

  it('supplies a placed answer by its blank, which can never be eliminated', async () => {
    const element = await mount({ '0': '0' }, 'gather', { duplicates: false });

    expect(targets(element).map(({ id }) => id).sort()).toEqual(['1', '2', 'placed:0']);
    const placedAnswer = target(element, 'placed:0');
    expect(placedAnswer.label).toBe('Jupiter');
    expect(placedAnswer.isEliminable()).toBe(false);
    expect(placedAnswer.isSelected()).toBe(false);
  });

  it('supplies the pool copy of a reusable choice that is placed', async () => {
    const element = await mount({ '0': '0' }, 'gather', { duplicates: true });

    expect(targets(element).map(({ id }) => id).sort()).toEqual(['0', '1', '2', 'placed:0']);
  });

  it('locks a placed answer while the masking mode blocks every choice, and frees it after', async () => {
    const element = await mount({ '0': '0' }, 'gather', { duplicates: false });
    const block = (value: boolean) => targets(element).forEach((choice) => choice.setEliminated(value));
    const placedTile = () => target(element, 'placed:0').content;
    const emptyBlank = () => screen.getByRole('button', { name: 'Blank 2 is empty' });

    block(true);
    await waitFor(() => expect(placedTile().getAttribute('aria-disabled')).toBe('true'));
    fireEvent.click(placedTile());
    fireEvent.click(emptyBlank());
    expect(element.session.value).toEqual({ '0': '0' });

    block(false);
    await waitFor(() => expect(placedTile().getAttribute('aria-disabled')).toBe('false'));
    fireEvent.click(placedTile());
    fireEvent.click(emptyBlank());
    await waitFor(() => expect(element.session.value).toEqual({ '1': '0' }));
  });

  it('puts down a selected placed answer when the masking mode blocks it', async () => {
    const element = await mount({ '0': '0' }, 'gather', { duplicates: false });

    fireEvent.click(target(element, 'placed:0').content);
    target(element, 'placed:0').setEliminated(true);
    await waitFor(() => expect(target(element, 'placed:0').content.getAttribute('aria-disabled')).toBe('true'));
    target(element, 'placed:0').setEliminated(false);
    await waitFor(() => expect(target(element, 'placed:0').content.getAttribute('aria-disabled')).toBe('false'));
    fireEvent.click(screen.getByRole('button', { name: 'Blank 2 is empty' }));
    expect(element.session.value).toEqual({ '0': '0' });
  });

  it('blocks dragging and selecting an eliminated choice until it is restored', async () => {
    const element = await mount();

    target(element, '2').setEliminated(true);
    await waitFor(() => expect(poolTile('Mars').getAttribute('aria-disabled')).toBe('true'));
    fireEvent.click(poolTile('Mars'));
    fireEvent.click(screen.getByRole('button', { name: 'Blank 1 is empty' }));
    expect(element.session.value).toEqual({});

    target(element, '2').setEliminated(false);
    await waitFor(() => expect(poolTile('Mars').getAttribute('aria-disabled')).toBe('false'));
    fireEvent.click(poolTile('Mars'));
    fireEvent.click(screen.getByRole('button', { name: 'Blank 1 is empty' }));
    await waitFor(() => expect(element.session.value).toEqual({ '0': '2' }));
  });

  it('puts down a selected choice the eliminator blocks, and says so', async () => {
    const element = await mount();

    fireEvent.click(poolTile('Mars'));
    target(element, '2').setEliminated(true);
    await waitFor(() => expect(poolTile('Mars').getAttribute('aria-disabled')).toBe('true'));
    await waitFor(() => expect(announced()).toContain('Mars is no longer selected'));
    fireEvent.click(screen.getByRole('button', { name: 'Blank 1 is empty' }));
    expect(element.session.value).toEqual({});
  });

  it('offers no choice for elimination outside gather', async () => {
    const element = await mount({}, 'view');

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

  it('says an empty blank takes no answer while the masking mode is on', async () => {
    const element = await mount({ '0': '0' }, 'gather', { duplicates: false });
    const emptyBlank = () => screen.getByRole('button', { name: 'Blank 2 is empty' });
    const filledBlank = () => screen.getByText(/^Blank 1 contains/).parentElement as HTMLElement;

    expect(emptyBlank().hasAttribute('aria-disabled')).toBe(false);
    element.pieSupportMode('text-to-speech', true);
    element.pieSupportMode('answer-masking', true);
    await waitFor(() => expect(emptyBlank().getAttribute('aria-disabled')).toBe('true'));
    // A filled blank is told by its placed answer, which the masking mode blocks.
    expect(filledBlank().hasAttribute('aria-disabled')).toBe(false);

    element.pieSupportMode('answer-masking', false);
    await waitFor(() => expect(emptyBlank().hasAttribute('aria-disabled')).toBe(false));
  });
});
