/**
 * The label is hidden from screen readers only inside a player whose read-aloud reads text marked
 * `data-tts-read`; in any other host it stays exposed, so read-aloud never loses a choice.
 */
import { afterEach, describe, expect, it, vi } from 'vitest';
import McPopulatedBlankElement from '../src/delivery/index.js';
import { model as buildViewModel } from '../src/controller/index.js';

const TAG = 'mc-populated-blank--version-0-0-0-read-aloud-test';
if (!customElements.get(TAG)) {
  customElements.define(TAG, McPopulatedBlankElement as CustomElementConstructor);
}

const QUESTION = {
  id: '1',
  element: TAG,
  template: '<p>The answer is {{blank}}.</p>',
  interactionMode: 'populate_blank' as const,
  choiceMode: 'text' as const,
  choices: [{ id: 'a', labelHtml: '<p>Alpha</p>' }],
  correctChoiceId: 'a',
  hasAudio: false,
};
const SESSION = { id: '1', element: TAG };

/** A stand-in player whose read-aloud reads marked hidden text. */
function mountPlayer() {
  const player = document.createElement('div');
  player.addEventListener('context-request', (event) => {
    const request = event as Event & { context?: unknown; callback?: (value: unknown) => void };
    if (request.context !== Symbol.for('pie.readAloud')) return;
    event.stopPropagation();
    request.callback?.({ readsMarkedHiddenText: true });
  });
  document.body.appendChild(player);
  return player;
}

async function render(parent: HTMLElement) {
  const element = document.createElement(TAG) as HTMLElement & { model: unknown; session: unknown };
  parent.appendChild(element);
  element.model = await buildViewModel(QUESTION as never, SESSION, {
    mode: 'gather',
    role: 'student',
  });
  element.session = SESSION;
  await vi.waitFor(() => expect(element.querySelector('.pie-choice')).not.toBeNull());
  return element;
}

const radioName = (element: HTMLElement) =>
  element.querySelector('.pie-choice input')?.getAttribute('aria-label') ?? null;
const hiddenText = (element: HTMLElement) =>
  element.querySelector('.pie-choice-label [aria-hidden="true"][data-tts-read]')?.textContent;

afterEach(() => {
  document.body.innerHTML = '';
});

describe('mc-populated-blank read-aloud context', () => {
  it('hides the label where read-aloud reads marked hidden text', async () => {
    const element = await render(mountPlayer());

    await vi.waitFor(() => expect(radioName(element)).toBe('Alpha'));
    expect(hiddenText(element)).toBe('Alpha');
  });

  it('leaves the label exposed where nothing answers', async () => {
    const element = await render(document.body);

    expect(radioName(element)).toBeNull();
    expect(element.querySelector('.pie-choice-label')?.innerHTML).toContain('<p>Alpha</p>');
  });

  it('exposes the label again when moved to where nothing answers', async () => {
    const element = await render(mountPlayer());
    await vi.waitFor(() => expect(radioName(element)).toBe('Alpha'));

    document.body.appendChild(element);

    await vi.waitFor(() => expect(radioName(element)).toBeNull());
    expect(hiddenText(element)).toBeUndefined();
  });

  it('keeps the label hidden when moved within the player', async () => {
    const player = mountPlayer();
    const element = await render(player);
    await vi.waitFor(() => expect(radioName(element)).toBe('Alpha'));

    player.appendChild(document.createElement('div')).appendChild(element);
    await new Promise((resolve) => setTimeout(resolve, 0));

    await vi.waitFor(() => expect(radioName(element)).toBe('Alpha'));
    expect(hiddenText(element)).toBe('Alpha');
  });
});
