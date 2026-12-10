import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('@pie-element/shared-math-rendering-mathjax', () => ({ renderMath: () => {} }));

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

  it('names a choice as assistive technology reads it, without hidden math glyphs', async () => {
    // MathJax output as rendered: aria-hidden glyphs beside the assistive MathML.
    const math =
      '<mjx-container><mjx-math aria-hidden="true">𝑥 =2</mjx-math>' +
      '<mjx-assistive-mml><math><mi>x</mi><mo>=</mo><mn>2</mn></math></mjx-assistive-mml></mjx-container>';
    const element = await mount({
      choices: [
        { value: 'a', label: math },
        { value: 'b', label: 'An <img src="apple.png" alt="apple"> a day' },
        { value: 'c', label: 'Gamma' },
      ],
    });

    expect(targets(element).map(({ label }) => label)).toEqual(['x=2', 'An apple a day', 'Gamma']);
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
