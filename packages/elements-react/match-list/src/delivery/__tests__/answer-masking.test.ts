import { afterEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, screen, waitFor } from '@testing-library/react';

// The labels are spoken as the package speaks them; only typesetting is left out.
vi.mock('@pie-element/shared-math-rendering-mathjax', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@pie-element/shared-math-rendering-mathjax')>()),
  renderMath: () => {},
}));

const { default: MatchList } = await import('../index');

const TAG = 'test-match-list-answer-masking';
if (!customElements.get(TAG)) {
  customElements.define(TAG, MatchList as unknown as CustomElementConstructor);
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

const config = {
  prompt: '<p>Match each event to its year.</p>',
  prompts: [
    { id: 1, title: 'Boston Tea Party', relatedAnswer: 3 },
    { id: 2, title: 'Declaration of Independence', relatedAnswer: 4 },
  ],
  answers: [
    { id: 3, title: '1773' },
    { id: 4, title: '1776' },
    { id: 5, title: '1812' },
  ],
  duplicates: false,
};

const mount = async (value: Record<string, number> = {}, mode = 'gather') => {
  const element = document.createElement(TAG) as any;
  document.body.appendChild(element);
  element.model = { mode, config };
  element.session = { value: { ...value } };
  await waitFor(() => expect(element.querySelector('.prompt')).not.toBeNull());
  return element;
};

const targets = (element: any): Target[] => element.pieSupportTargets('answer-masking');

const target = (element: any, id: string) => targets(element).find((choice) => choice.id === id) as Target;

const poolTile = (name: string) => screen.getByRole('button', { name: `Answer choice: ${name}` });

// A response area is a button while it is empty and a choice is selected; otherwise it has no role, and is
// found in its prompt's row.
const area = (name: string) =>
  screen.queryByRole('button', { name }) ??
  (screen.getByText(name).parentElement?.querySelector('[data-drop-area]') as HTMLElement);

const placed = (element: any) =>
  Object.entries(element.session.value as Record<string, number | undefined>)
    .filter(([, answer]) => answer != null)
    .map(([prompt, answer]) => `${answer}@${prompt}`);

// What the element announced, in its own live region; dnd-kit's has an id of its own.
const announced = () =>
  Array.from(document.querySelectorAll('[role="status"]'))
    .filter((region) => !region.id.startsWith('DndLiveRegion'))
    .map((region) => region.textContent)
    .join(' ');

afterEach(() => {
  document.body.innerHTML = '';
});

describe('match-list answer masking', () => {
  it('declares answer masking on its class', () => {
    expect((MatchList as any).pieSupports).toEqual(['answer-masking']);
  });

  it('supplies each choice in the pool by its id, in a container beside its tile', async () => {
    const element = await mount();

    const supplied = targets(element);

    expect(supplied.map(({ id, label }) => [id, label])).toEqual([
      ['3', '1773'],
      ['4', '1776'],
      ['5', '1812'],
    ]);
    for (const { container, content } of supplied) {
      expect(container.contains(content)).toBe(true);
      expect(content).not.toBe(container);
      expect(container.closest('[role="button"]')).toBeNull();
    }
    expect(supplied.every((choice) => !choice.isSelected() && choice.isEliminable())).toBe(true);
    expect(element.pieSupportTargets('text-to-speech')).toEqual([]);
  });

  it('supplies a placed answer by its prompt, which can never be eliminated', async () => {
    const element = await mount({ 1: 3 });

    expect(targets(element).map(({ id }) => id)).toEqual(['placed:1', '4', '5']);
    const placedAnswer = target(element, 'placed:1');
    expect(placedAnswer.label).toBe('1773');
    expect(placedAnswer.isEliminable()).toBe(false);
    expect(placedAnswer.isSelected()).toBe(false);
  });

  it('blocks dragging and selecting an eliminated choice until it is restored', async () => {
    const element = await mount();

    target(element, '5').setEliminated(true);
    await waitFor(() => expect(poolTile('1812').getAttribute('aria-disabled')).toBe('true'));
    fireEvent.click(poolTile('1812'));
    fireEvent.click(area('Boston Tea Party'));
    expect(placed(element)).toEqual([]);

    target(element, '5').setEliminated(false);
    await waitFor(() => expect(poolTile('1812').getAttribute('aria-disabled')).toBe('false'));
    fireEvent.click(poolTile('1812'));
    fireEvent.click(area('Boston Tea Party'));
    await waitFor(() => expect(placed(element)).toEqual(['5@1']));
  });

  it('puts down a selected choice the eliminator blocks, and says so', async () => {
    const element = await mount();

    fireEvent.click(poolTile('1812'));
    target(element, '5').setEliminated(true);
    await waitFor(() => expect(poolTile('1812').getAttribute('aria-disabled')).toBe('true'));
    await waitFor(() => expect(announced()).toContain('1812 is no longer selected'));
    fireEvent.click(area('Boston Tea Party'));
    expect(placed(element)).toEqual([]);
  });

  it('locks a placed answer while the masking mode blocks every choice, and frees it after', async () => {
    const element = await mount({ 1: 3 });
    const block = (value: boolean) => targets(element).forEach((choice) => choice.setEliminated(value));
    const placedTile = () => target(element, 'placed:1').container;

    block(true);
    await waitFor(() => expect(placedTile().getAttribute('aria-disabled')).toBe('true'));
    fireEvent.click(placedTile());
    fireEvent.click(area('Declaration of Independence'));
    expect(placed(element)).toEqual(['3@1']);

    block(false);
    await waitFor(() => expect(placedTile().getAttribute('aria-disabled')).toBe('false'));
    fireEvent.click(placedTile());
    fireEvent.click(area('Declaration of Independence'));
    await waitFor(() => expect(placed(element)).toEqual(['3@2']));
  });

  it('puts down a selected placed answer when the masking mode blocks it', async () => {
    const element = await mount({ 1: 3 });

    fireEvent.click(target(element, 'placed:1').container);
    target(element, 'placed:1').setEliminated(true);
    await waitFor(() => expect(target(element, 'placed:1').container.getAttribute('aria-disabled')).toBe('true'));
    target(element, 'placed:1').setEliminated(false);
    await waitFor(() => expect(target(element, 'placed:1').container.getAttribute('aria-disabled')).toBe('false'));
    fireEvent.click(area('Declaration of Independence'));
    expect(placed(element)).toEqual(['3@1']);
  });

  it('offers no choice for elimination outside gather', async () => {
    const element = await mount({}, 'view');

    expect(targets(element).map((choice) => choice.isEliminable())).toEqual([false, false, false]);
  });

  it("names an eliminated choice's tile with the eliminator's wording, until it is restored", async () => {
    const element = await mount();

    target(element, '5').setEliminatedText('(masked)');
    await waitFor(() => expect(poolTile('1812 (masked)')).toBeTruthy());
    // The wording names the tile; the content the eliminator paints stays the choice.
    expect(target(element, '5').content.textContent).toBe('1812');

    target(element, '5').setEliminatedText('');
    await waitFor(() => expect(poolTile('1812')).toBeTruthy());
  });

  it("adds the eliminator's wording to a tile named by its content", async () => {
    const element = document.createElement(TAG) as any;
    document.body.appendChild(element);
    element.model = {
      mode: 'gather',
      config: { ...config, answers: [...config.answers, { id: 6, title: '<img src="m.png" alt="A map">' }] },
    };
    element.session = { value: {} };
    await waitFor(() => expect(element.querySelector('.prompt')).not.toBeNull());

    target(element, '6').setEliminatedText('(masked)');
    await waitFor(() => expect(screen.getByRole('button', { name: 'A map (masked)' })).toBeTruthy());
    target(element, '6').setEliminatedText('');
    await waitFor(() => expect(screen.getByRole('button', { name: 'A map' })).toBeTruthy());
  });

  it('says an empty response area takes no answer while the masking mode is on', async () => {
    const element = await mount({ 1: 3 });

    expect(area('Declaration of Independence').hasAttribute('aria-disabled')).toBe(false);
    element.pieSupportMode('text-to-speech', true);
    element.pieSupportMode('answer-masking', true);
    await waitFor(() => expect(area('Declaration of Independence').getAttribute('aria-disabled')).toBe('true'));
    // An area holding an answer is told by the answer, which the masking mode blocks.
    expect(area('Boston Tea Party').hasAttribute('aria-disabled')).toBe(false);

    element.pieSupportMode('answer-masking', false);
    await waitFor(() => expect(area('Declaration of Independence').hasAttribute('aria-disabled')).toBe(false));
  });
});
