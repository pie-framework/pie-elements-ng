/**
 * This element's side of the authoring contract. `assertAuthorModelUpdate`
 * checks what every author element owes a host; the rest covers what this
 * element's edits and configuration produce.
 */
import { afterEach, describe, expect, it } from 'vitest';
import { flushSync } from 'svelte';
import { assertAuthorModelUpdate } from '@pie-element/shared-test-utils';
import SimpleClozeAuthor from '../src/author/index.js';
import defaults from '../src/controller/defaults.js';

const TAG = 'simple-cloze-config--version-0-0-0-author-contract-test';
if (!customElements.get(TAG)) {
  customElements.define(TAG, SimpleClozeAuthor as CustomElementConstructor);
}

const MODEL = {
  id: '1',
  element: 'simple-cloze--version-0-0-0',
  prompt: '<p>Fill in</p>',
  correctAnswer: 'look',
  rationale: '<p>Kept</p>',
};

/** The item after an edit: the controller's defaults filled in, the edit applied. */
const edited = (patch: Record<string, unknown>) => ({ ...defaults.model, ...MODEL, ...patch });

let root: HTMLElement | null = null;

async function settle() {
  await new Promise((resolve) => setTimeout(resolve, 0));
  flushSync();
}

async function mount(configuration?: Record<string, unknown>) {
  root = document.createElement('div');
  document.body.appendChild(root);
  const updates: CustomEvent[] = [];
  const element = document.createElement(TAG) as any;
  root.addEventListener('model.updated', (e) => updates.push(e as CustomEvent), true);
  root.appendChild(element);
  element.model = { ...MODEL };
  if (configuration) element.configuration = configuration;
  await settle();
  return { element, updates };
}

function typeAnswer(element: HTMLElement, value: string) {
  const input = element.querySelector('input[type="text"]') as HTMLInputElement;
  input.value = value;
  input.dispatchEvent(new Event('input', { bubbles: true }));
  flushSync();
}

const switches = (element: HTMLElement) =>
  [...element.querySelectorAll('aside input[role="switch"]')] as HTMLInputElement[];

const switchLabels = (element: HTMLElement) =>
  switches(element).map((input) => input.closest('label')?.textContent?.trim());

const switchFor = (element: HTMLElement, label: string) =>
  switches(element).find(
    (input) => input.closest('label')?.textContent?.trim() === label
  ) as HTMLInputElement;

const fieldLabels = (element: HTMLElement) =>
  [...element.querySelectorAll('.input-label')].map((el) => el.textContent?.trim());

const editorNames = (element: HTMLElement) =>
  [...element.querySelectorAll('[contenteditable]')].map((el) => el.getAttribute('aria-label'));

afterEach(() => {
  root?.remove();
  root = null;
});

describe('simple-cloze author model contract', () => {
  it('meets the authoring contract, announcing the whole model', async () => {
    const { event, cleanup } = await assertAuthorModelUpdate({
      tag: TAG,
      model: MODEL,
      settle,
      edit: (element) => typeAnswer(element, 'looks'),
    });

    expect(event.detail).toEqual({ update: edited({ correctAnswer: 'looks' }), reset: false });
    cleanup();
  });

  it('builds each edit on the previous one', async () => {
    const { element, updates } = await mount();
    typeAnswer(element, 'looks');
    typeAnswer(element, 'looked');

    expect(updates.at(-1)?.detail.update).toEqual(edited({ correctAnswer: 'looked' }));
  });

  it('names its settings and fields after the configuration', async () => {
    const { element } = await mount({
      prompt: { label: 'Question' },
      teacherInstructions: { label: 'Notes for teachers' },
      foldLetterVariants: { settings: true, label: 'Accept spelling variants' },
    });

    expect(switchLabels(element)).toEqual([
      'Question',
      'Accept spelling variants',
      'Notes for teachers',
    ]);
    expect(fieldLabels(element)).toEqual(['Notes for teachers', 'Question']);
    expect(editorNames(element)).toEqual(['Notes for teachers', 'Question']);
  });

  it('announces a setting turned off and hides its field', async () => {
    const { element, updates } = await mount();
    switchFor(element, 'Prompt').click();
    flushSync();

    expect(updates.at(-1)?.detail.update).toEqual(edited({ promptEnabled: false }));
    expect(fieldLabels(element)).toEqual(['Teacher Instructions']);
  });

  it('leaves out settings the configuration does not offer', async () => {
    const { element } = await mount({
      prompt: { settings: false },
    });

    expect(switchLabels(element)).toEqual(['Teacher Instructions']);
  });

  it('offers Arabic spelling variants off, and announces turning them on', async () => {
    const { element, updates } = await mount({ foldLetterVariants: { settings: true } });
    const toggle = switchFor(element, 'Accept Arabic Spelling Variants');

    expect(switchLabels(element)).toEqual([
      'Prompt',
      'Accept Arabic Spelling Variants',
      'Teacher Instructions',
    ]);
    expect(toggle.checked).toBe(false);

    toggle.click();
    flushSync();

    expect(updates.at(-1)?.detail.update).toEqual(edited({ foldLetterVariants: true }));
  });

  it('describes the Arabic spelling variants toggle with the variants it accepts', async () => {
    const { element } = await mount({ foldLetterVariants: { settings: true } });
    const toggle = switchFor(element, 'Accept Arabic Spelling Variants');
    const help = document.getElementById(toggle.getAttribute('aria-describedby') ?? '');

    expect(help?.textContent?.trim()).toBe(
      'Accepts أ إ آ ٱ as ا, ignores tashkeel, accepts ه for ة and ي for ى.'
    );
    expect([...(help?.querySelectorAll('[lang="ar"]') ?? [])].map((el) => el.textContent)).toEqual([
      'أ إ آ ٱ',
      'ا',
      'ه',
      'ة',
      'ي',
      'ى',
    ]);
    expect(switchFor(element, 'Prompt').hasAttribute('aria-describedby')).toBe(false);
  });

  it('hides the settings panel when the configuration disables it', async () => {
    const { element } = await mount({ settingsPanelDisabled: true });

    expect(element.querySelector('aside')).toBeNull();
    expect(fieldLabels(element)).toEqual(['Teacher Instructions', 'Prompt']);
  });

  it('gives each instance its own answer input id', async () => {
    const first = await mount();
    const firstRoot = root;
    root = null;
    const second = await mount();
    const ids = [first.element, second.element].map(
      (el) => (el.querySelector('input[type="text"]') as HTMLInputElement).id
    );
    expect(ids[0]).not.toBe(ids[1]);
    firstRoot?.remove();
  });
});
