import { describe, it, expect, vi } from 'vitest';
/**
 * MathLive loads asynchronously, so `componentDidMount` resumes after an await
 * before appending a <math-field>. Two orderings must both hold:
 *
 *  - StrictMode dev double-mount (mount -> unmount -> mount on the SAME
 *    instance) must end up with exactly ONE field. A boolean "unmounted" flag
 *    latches here and blocks the remount entirely - which is why this uses a
 *    generation counter.
 *  - A genuine unmount while the load is in flight must append nothing.
 *
 * MathLive cannot load under happy-dom, so it is mocked with a minimal stub in
 * order to actually count appended fields.
 */
vi.mock('../src/mathlive-instance', () => {
  // Must be a real DOM node: the component uses replaceChildren(), which
  // rejects anything that is not a Node. Returning an element from the
  // constructor replaces `this`, so callers get a genuine <math-field>.
  class FakeMathfieldElement {
    constructor() {
      // `global` rather than `document`: a hoisted mock factory must not close over
      // module-scope variables, and `global` is always in scope.
      const el = global.document.createElement('math-field');

      el.value = '';
      el.getValue = () => el.value;
      // MathLive's default Tab bindings, as `keybindings` lists them.
      el.keybindings = [
        { key: '[Tab]', command: 'moveToNextGroup' },
        { key: 'shift+[Tab]', command: 'moveToPreviousGroup' },
        { key: '[Tab]', ifMode: 'latex', command: ['complete', 'accept-suggestion'] },
        { key: 'alt+[Tab]', ifMode: 'math', command: 'addColumnAfter' },
      ];

      return el;
    }
  }

  return {
    loadMathLive: () => Promise.resolve({ MathfieldElement: FakeMathfieldElement }),
    getMacros: () => ({}),
    // must mirror the real export, otherwise the component sets `undefined`
    MATH_MODE_SPACE: '\\ ',
    applyShadowStyles: () => {},
    trackPlaceholderCaret: () => () => {},
    latexToMarkup: (l) => `<span>${l}</span>`,
    latexToMathMl: () => '',
    createMathField: (ml) => new ml.MathfieldElement(),
  };
});

// eslint-disable-next-line import/first
import Input from '../src/mf/input';

const holderFor = (cmp) => {
  const el = document.createElement('span');

  cmp.holderRef = { current: el };

  return el;
};

const fieldCount = (el) => Array.from(el.childNodes).filter((n) => n.tagName === 'MATH-FIELD').length;

describe('async mount race', () => {
  it('StrictMode mount -> unmount -> mount yields exactly one field', async () => {
    const input = new Input({});
    const el = holderFor(input);

    const first = input.componentDidMount();

    input.componentWillUnmount();

    const second = input.componentDidMount();

    await Promise.all([first, second]);

    expect(fieldCount(el)).toBe(1);
    expect(input.mathField).toBeDefined();
  });

  it('appends nothing when unmounted while the load is in flight', async () => {
    const input = new Input({});
    const el = holderFor(input);

    const pending = input.componentDidMount();

    input.componentWillUnmount();

    await pending;

    expect(fieldCount(el)).toBe(0);
    expect(input.mathField).toBeUndefined();
  });

  it('a normal single mount creates the field', async () => {
    const input = new Input({});
    const el = holderFor(input);

    await input.componentDidMount();

    expect(fieldCount(el)).toBe(1);
  });

  it('repeated mounts never accumulate fields', async () => {
    const input = new Input({});
    const el = holderFor(input);

    await input.componentDidMount();
    await input.componentDidMount();
    await input.componentDidMount();

    expect(fieldCount(el)).toBe(1);
  });

  // MathLive's mathModeSpace defaults to '', which makes the spacebar a no-op.
  it('configures the spacebar so a space can be typed', async () => {
    const input = new Input({});

    holderFor(input);
    await input.componentDidMount();

    // a LaTeX control space - what MathQuill produced, and MathJax understands
    expect(input.mathField.mathModeSpace).toEqual('\\ ');
    expect(input.mathField.mathModeSpace).not.toEqual('');
  });

  // MathLive's Tab walks the cursor through the expression before leaving, so the insertion point
  // is lost before a keypad button can use it.
  it('leaves Tab to move focus on, keeping its latex suggestion and column bindings', async () => {
    const input = new Input({});

    holderFor(input);
    await input.componentDidMount();

    expect(input.mathField.keybindings).toEqual([
      { key: '[Tab]', ifMode: 'latex', command: ['complete', 'accept-suggestion'] },
      { key: 'alt+[Tab]', ifMode: 'math', command: 'addColumnAfter' },
    ]);
  });

  // MathLive leaves a superscript after one digit by default (`smartSuperscript`),
  // so x^23 / 10^6 cannot be typed.
  it('stays in the exponent after a digit instead of jumping out', async () => {
    const input = new Input({});

    holderFor(input);
    await input.componentDidMount();

    expect(input.mathField.smartSuperscript).toBe(false);
  });

  // MathLive autocompletes a latex command typed after `\` by default (`popoverPolicy`).
  it('shows no suggestions for a latex command', async () => {
    const input = new Input({});

    holderFor(input);
    await input.componentDidMount();

    expect(input.mathField.popoverPolicy).toBe('off');
  });

  // MathLive reports an edit with an `input` event a tick later, so the toolbar can re-render with
  // the mounted latex while the first key is already in the field (PIE-1509).
  it('keeps the first edit when it re-renders with the mounted latex before the edit is reported', async () => {
    const input = new Input({ latex: '' });

    holderFor(input);
    await input.componentDidMount();

    input.mathField.value = '1';
    input.componentDidUpdate({ latex: '' });

    expect(input.mathField.value).toEqual('1');
  });

  // Read as an accent, a bare `\~` takes in the 7, and `\\right` is a row break and a word.
  it.each([
    ['5\\~7', '5\\typedTilde 7'],
    ['\\left(9\\\\right)', '\\left(9\\right)'],
    [0, '0'],
  ])('loads a stored %s in full on mount, on a new prop and through setLatex', async (stored, loaded) => {
    const input = new Input({ latex: stored });

    holderFor(input);
    await input.componentDidMount();
    expect(input.mathField.value).toEqual(loaded);

    input.mathField.value = '';
    input.setLatex(stored);
    expect(input.mathField.value).toEqual(loaded);

    input.mathField.value = '1';
    input.componentDidUpdate({ latex: '1' });
    expect(input.mathField.value).toEqual(loaded);
  });

  it('leaves the field alone when the prop is a late echo of a typed ~', async () => {
    const input = new Input({ latex: '5\\~7' });

    holderFor(input);
    await input.componentDidMount();
    input.mathField.value = '5\\typedTilde 78';
    input.echoes.push('5\\~7');
    input.echoes.push('5\\~78');
    input.componentDidUpdate({ latex: '5' });

    expect(input.mathField.value).toEqual('5\\typedTilde 78');
  });

  it('reports itself through innerRef on mount and clears it on unmount', async () => {
    const innerRef = vi.fn();
    const input = new Input({ innerRef });

    holderFor(input);
    await input.componentDidMount();

    expect(innerRef).toHaveBeenCalledWith(input);

    input.componentWillUnmount();

    expect(innerRef).toHaveBeenLastCalledWith(null);
  });
});
