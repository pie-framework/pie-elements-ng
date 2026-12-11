import { afterEach, describe, expect, it, vi } from 'vitest';

// The labels are spoken as the package speaks them; only typesetting is left out.
vi.mock('@pie-element/shared-math-rendering-mathjax', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@pie-element/shared-math-rendering-mathjax')>()),
  renderMath: () => {},
}));

const { default: MultipleChoice } = await import('../index.js');

const TAG = 'pie-multiple-choice-answer-masking-test';
if (!customElements.get(TAG)) {
  customElements.define(TAG, MultipleChoice as CustomElementConstructor);
}

const choices = [
  { value: 'a', label: 'Alpha' },
  { value: 'b', label: 'Beta' },
  { value: 'c', label: 'Gamma' },
];

async function mount(model: Record<string, unknown> = {}) {
  const element = document.createElement(TAG) as any;
  document.body.appendChild(element);
  element.model = { mode: 'gather', choiceMode: 'radio', prompt: 'p', choices, ...model };
  element.session = {};
  await vi.waitFor(() => expect(element.querySelectorAll('.choice-input')).toHaveLength(choices.length));
  return element;
}

interface Target {
  id: string;
  label: string;
  container: HTMLElement;
  content: Element;
  isSelected(): boolean;
  isEliminable(): boolean;
  setEliminated(eliminated: boolean): void;
}

const targets = (element: any): Target[] => element.pieSupportTargets('answer-masking');

const input = (element: HTMLElement, value: string) =>
  element.querySelector<HTMLInputElement>(`.choice-input input[value="${value}"]`) as HTMLInputElement;

const target = (element: any, id: string) => targets(element).find((choice) => choice.id === id) as Target;

describe('multiple-choice answer masking', () => {
  afterEach(() => {
    document.body.innerHTML = '';
  });

  it('declares answer masking on its class', () => {
    expect(MultipleChoice.pieSupports).toEqual(['answer-masking']);
  });

  it('supplies each rendered choice by value, its row holding its label text', async () => {
    const element = await mount({ choices: choices.map((choice, i) => ({ ...choice, rationale: `Why ${i}` })) });
    // The rationale renders in the choice, after its row.
    expect(element.querySelector('.choice-input').textContent).toContain('Why 0');

    const supplied = targets(element);

    expect(supplied.map(({ id, label }) => [id, label])).toEqual([
      ['a', 'Alpha'],
      ['b', 'Beta'],
      ['c', 'Gamma'],
    ]);
    for (const { container, content } of supplied) {
      expect(container.parentElement?.classList.contains('choice-input')).toBe(true);
      expect(container.contains(content)).toBe(true);
      expect(container.querySelector('input')).not.toBe(null);
      // The eliminator marks the content, and appends its toggle to the row.
      expect(content.querySelector('input')).toBe(null);
      expect(content.textContent).not.toContain('Why');
      expect(container.textContent).not.toContain('Why');
    }
    expect(element.pieSupportTargets('text-to-speech')).toEqual([]);
  });

  it('names a choice holding math by its key, as its control is, and the rest by their text', async () => {
    // MathJax's CHTML output for \frac{1}{2}: aria-hidden glyphs beside the assistive MathML.
    const half =
      '<mjx-container class="MathJax" jax="CHTML"><mjx-math aria-hidden="true"><mjx-mfrac><mjx-frac>' +
      '<mjx-num><mjx-mn><mjx-c>1</mjx-c></mjx-mn></mjx-num><mjx-dbox><mjx-dtable><mjx-line></mjx-line>' +
      '<mjx-row><mjx-den><mjx-mn><mjx-c>2</mjx-c></mjx-mn></mjx-den></mjx-row></mjx-dtable></mjx-dbox>' +
      '</mjx-frac></mjx-mfrac></mjx-math><mjx-assistive-mml unselectable="on" display="inline">' +
      '<math><mfrac><mn>1</mn><mn>2</mn></mfrac></math></mjx-assistive-mml></mjx-container>';
    const element = await mount({
      choices: [
        { value: 'a', label: `${half} cup` },
        { value: 'b', label: 'An <img src="apple.png" alt="apple"> a day' },
        { value: 'c', label: 'Gamma' },
      ],
    });

    // The math reaches the student from the MathML, never as generated speech (PIE-1244); a
    // choice shown without a key is keyed by its position, as its control is.
    expect(targets(element).map(({ label }) => label)).toEqual(['1', 'An apple a day', 'Gamma']);
  });

  it('blocks selecting an eliminated choice until it is restored', async () => {
    const element = await mount();

    target(element, 'b').setEliminated(true);
    await vi.waitFor(() => expect(input(element, 'b').disabled).toBe(true));
    expect(input(element, 'a').disabled).toBe(false);

    element._onChange({ value: 'b', selected: true, selector: 'Mouse' });
    element.handleKeyDown({ key: '2' });
    expect(element.session.value ?? []).toEqual([]);

    target(element, 'b').setEliminated(false);
    await vi.waitFor(() => expect(input(element, 'b').disabled).toBe(false));
    element._onChange({ value: 'b', selected: true, selector: 'Mouse' });
    expect(element.session.value).toEqual(['b']);
  });

  it('keeps a blocked choice selected, as the masking mode blocks every choice', async () => {
    const element = await mount({ choiceMode: 'checkbox', keyboardEventsEnabled: true });
    element._onChange({ value: 'a', selected: true, selector: 'Mouse' });
    expect(element.session.value).toEqual(['a']);

    target(element, 'a').setEliminated(true);
    element._onChange({ value: 'a', selected: false, selector: 'Mouse' });
    element.handleKeyDown({ key: '1' });
    expect(element.session.value).toEqual(['a']);
  });

  it('names a choice with no text and no image description as its control is named', async () => {
    const element = await mount({
      choices: [
        { value: 'a', label: '<img src="apple.png">' },
        { value: 'b', label: 'Beta' },
        { value: 'c', label: 'Gamma' },
      ],
    });

    const [nameless] = targets(element);
    expect(nameless.label).not.toBe('');
    expect(nameless.label).toBe(input(element, 'a').labels?.[0]?.textContent?.trim());
  });

  it('reports a selected choice, which cannot be eliminated', async () => {
    const element = await mount();

    element._onChange({ value: 'a', selected: true, selector: 'Mouse' });

    expect(target(element, 'a').isSelected()).toBe(true);
    expect(target(element, 'a').isEliminable()).toBe(false);
    expect(target(element, 'b').isSelected()).toBe(false);
    expect(target(element, 'b').isEliminable()).toBe(true);
  });

  it.each([{ mode: 'view' }, { mode: 'evaluate' }, { disabled: true }])(
    'offers no choice for elimination with %o',
    async (model) => {
      const element = await mount(model);

      expect(targets(element).map((choice) => choice.isEliminable())).toEqual([
        false,
        false,
        false,
      ]);
    },
  );
});
