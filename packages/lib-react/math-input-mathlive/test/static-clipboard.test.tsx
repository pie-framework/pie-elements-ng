import { afterEach, describe, expect, it, vi } from 'vitest';
import Static from '../src/mf/static';

/**
 * Copy and paste between answer blocks (PIE-1829). With nothing selected, MathLive copies the whole
 * field, so the copy of an answer block holds the block itself: `\placeholder[r0]{12}` for MathLive,
 * `\MathQuillMathField[r0]{12}` as text. A paste into another block put that block inside it, and
 * the answer saved as `\MathQuillMathField[r0]{12}` scored 0.
 *
 * Driven against a stub mathfield, as in static-prompts.test.tsx: a real <math-field> needs a
 * browser (the e2e spec math-templated-copy-paste.spec.ts runs one).
 */
const stubField = ({ position = 2, mode = 'math', selection = [position, position] } = {}) => ({
  prompts: { r0: [1, 3], r1: [5, 7] },
  // MathLive's latex of each answer: `\frac12` is `\frac{1}{2}` in pie's.
  answers: { r0: '\\frac12', r1: '' },
  getPrompts() {
    return Object.keys(this.prompts);
  },
  getPromptRange(id) {
    return this.prompts[id];
  },
  // As MathLive's: `latex-expanded` has the pie macros expanded, `\degree` is `^{\circ}`.
  getPromptValue(id, format = 'latex') {
    return format === 'latex-expanded' ? this.answers[id].replace(/\\degree/g, '^{\\circ}') : this.answers[id];
  },
  position,
  mode,
  selection: { ranges: [selection] },
  inserted: [] as Array<[string, object]>,
  insert(latex, options) {
    this.inserted.push([latex, options]);
  },
});

const clipboard = (data: Record<string, string>) => ({
  written: {} as Record<string, string>,
  getData: (type: string) => data[type] ?? '',
  setData(type: string, value: string) {
    this.written[type] = value;
  },
});

const event = (props: object) => ({
  preventDefault: vi.fn(),
  stopImmediatePropagation: vi.fn(),
  ...props,
});

const make = () => new Static({ latex: '\\MathQuillMathField[r0]{}+\\MathQuillMathField[r1]{}', getFieldName: () => {} });

const withField = (options?: Parameters<typeof stubField>[0]) => {
  const s = make();
  const field = stubField(options);

  s.mathField = field;

  return { s, field };
};

/** What MathLive 0.111 put on the clipboard for a copy of block r0 holding `12`, recorded in Chrome. */
const COPIED_BLOCK = {
  'text/plain': '\\MathQuillMathField[r0]{12}',
  'application/x-latex': '\\placeholder[r0]{12}',
  'application/json+mathlive':
    '[{"type":"prompt","command":"\\\\placeholder","body":[{"type":"mord","value":"1"},{"type":"mord","value":"2"}],"placeholderId":"r0","locked":false}]',
};

describe('Static: a paste into an answer block', () => {
  it('pastes the answer of a copied block, not the block', () => {
    const { s, field } = withField({ position: 6 });
    const e = event({ clipboardData: clipboard(COPIED_BLOCK) });

    s.onPaste(e);

    expect(e.preventDefault).toHaveBeenCalled();
    expect(e.stopImmediatePropagation).toHaveBeenCalled();
    expect(field.inserted).toEqual([
      ['12', { format: 'latex', insertionMode: 'replaceSelection', selectionMode: 'after' }],
    ]);
  });

  it('pastes the answer of a block copied as text, as after a paste through another app', () => {
    const { s, field } = withField({ position: 6 });
    const e = event({ clipboardData: clipboard({ 'text/plain': '\\MathQuillMathField[r0]{\\frac{1}{2}}' }) });

    s.onPaste(e);

    expect(e.preventDefault).toHaveBeenCalled();
    expect(field.inserted.map(([latex]) => latex)).toEqual(['\\frac{1}{2}']);
  });

  it('takes the answer out of a block nested by an earlier paste', () => {
    const { s, field } = withField({ position: 6 });

    s.onPaste(
      event({ clipboardData: clipboard({ 'text/plain': '\\MathQuillMathField[r1]{\\MathQuillMathField[r0]{x^{2}}}' }) }),
    );

    expect(field.inserted.map(([latex]) => latex)).toEqual(['x^{2}']);
  });

  // With nothing selected in math-inline's Advanced Multi, MathLive copied the whole field: the item's
  // text and every box. A paste into the next box saved `x=\frac{1}{2}+` there.
  it.each([
    [
      'two boxes',
      'x=\\MathQuillMathField[r1]{\\frac{1}{2}}+\\MathQuillMathField[r2]{}',
      'x=\\placeholder[r1]{\\frac12}+\\placeholder[r2]{}',
    ],
    [
      'text after the last box',
      'x=\\MathQuillMathField[r1]{\\frac{1}{2}}+\\MathQuillMathField[r2]{}=1',
      'x=\\placeholder[r1]{\\frac12}+\\placeholder[r2]{}=1',
    ],
    [
      'three boxes',
      '\\MathQuillMathField[r1]{}+\\MathQuillMathField[r2]{\\frac{1}{2}}+\\MathQuillMathField[r3]{}',
      '\\placeholder[r1]{}+\\placeholder[r2]{\\frac12}+\\placeholder[r3]{}',
    ],
    [
      'two boxes and nothing else',
      '\\MathQuillMathField[r1]{1}\\MathQuillMathField[r2]{2}',
      '\\placeholder[r1]{1}\\placeholder[r2]{2}',
    ],
  ])('pastes nothing from a copy of the whole field, %s', (_name, text, latex) => {
    const { s, field } = withField({ position: 6 });
    const e = event({
      clipboardData: clipboard({
        'text/plain': text,
        'application/x-latex': latex,
        'application/json+mathlive': '["x",{"type":"mrel","value":"="},{"type":"prompt","placeholderId":"r1","body":[]}]',
      }),
    });

    s.onPaste(e);

    // Cancelled all the same: MathLive would put the boxes inside this one.
    expect(e.preventDefault).toHaveBeenCalled();
    expect(e.stopImmediatePropagation).toHaveBeenCalled();
    expect(field.inserted).toEqual([]);
  });

  it('pastes nothing from a whole field that only MathLive’s own latex holds', () => {
    const { s, field } = withField({ position: 6 });
    const e = event({
      clipboardData: clipboard({ 'application/x-latex': 'x=\\placeholder[r1]{\\frac12}+\\placeholder[r2]{}' }),
    });

    s.onPaste(e);

    expect(e.preventDefault).toHaveBeenCalled();
    expect(field.inserted).toEqual([]);
  });

  it('pastes nothing from a field an earlier paste put inside a block', () => {
    const { s, field } = withField({ position: 6 });

    s.onPaste(
      event({
        clipboardData: clipboard({
          'text/plain': '\\MathQuillMathField[r2]{x=\\MathQuillMathField[r1]{\\frac{1}{2}}+\\MathQuillMathField[r2]{}}',
        }),
      })
    );

    expect(field.inserted).toEqual([]);
  });

  // One box and some of the item's text: a selection the student extended past the box, a field
  // with a single box, or MathLive's default `$$ … $$` copy text.
  it.each([
    ['\\MathQuillMathField[r1]{\\frac{1}{2}}+', '\\frac{1}{2}'],
    ['x=\\MathQuillMathField[r1]{5}', '5'],
    ['$$\\placeholder[r0]{12}$$', '12'],
    ['\\placeholder[r0][correct]{12}', '12'],
    // Read as an accent, a bare `\~` takes in the 7.
    ['\\MathQuillMathField[r0]{5\\~7}', '5\\typedTilde 7'],
  ])('pastes only the box’s answer from %s', (text, answer) => {
    const { s, field } = withField({ position: 6 });

    s.onPaste(event({ clipboardData: clipboard({ 'text/plain': text }) }));

    expect(field.inserted.map(([latex]) => latex)).toEqual([answer]);
  });

  it('pastes the answer when only MathLive’s own latex holds the block', () => {
    const { s, field } = withField({ position: 6 });

    s.onPaste(event({ clipboardData: clipboard({ 'application/x-latex': '\\placeholder[r0]{\\sqrt{2}}' }) }));

    expect(field.inserted.map(([latex]) => latex)).toEqual(['\\sqrt{2}']);
  });

  it('pastes the text when only MathLive’s atoms hold the block', () => {
    const { s, field } = withField({ position: 6 });
    const e = event({
      clipboardData: clipboard({
        'text/plain': '12',
        'application/json+mathlive': COPIED_BLOCK['application/json+mathlive'],
      }),
    });

    s.onPaste(e);

    expect(e.preventDefault).toHaveBeenCalled();
    expect(field.inserted.map(([latex]) => latex)).toEqual(['12']);
  });

  it('leaves any other paste to MathLive', () => {
    const { s, field } = withField({ position: 6 });
    const e = event({ clipboardData: clipboard({ 'text/plain': '\\frac{1}{2}', 'application/x-latex': '\\frac12' }) });

    s.onPaste(e);

    expect(e.preventDefault).not.toHaveBeenCalled();
    expect(e.stopImmediatePropagation).not.toHaveBeenCalled();
    expect(field.inserted).toEqual([]);
  });

  it('leaves a paste outside every block, or in LaTeX mode, to MathLive', () => {
    for (const options of [{ position: 4 }, { position: 6, mode: 'latex' }]) {
      const { s, field } = withField(options);
      const e = event({ clipboardData: clipboard(COPIED_BLOCK) });

      s.onPaste(e);

      expect(e.preventDefault).not.toHaveBeenCalled();
      expect(field.inserted).toEqual([]);
    }
  });

  it('does nothing without a field or clipboard data', () => {
    const e = event({ clipboardData: clipboard(COPIED_BLOCK) });

    make().onPaste(e);
    withField().s.onPaste(event({}));

    expect(e.preventDefault).not.toHaveBeenCalled();
  });
});

/**
 * A copy with nothing selected, as recorded in Chrome and WebKit: MathLive copies the whole field,
 * in math-inline's Advanced Multi the item's text and every box,
 * `x=\MathQuillMathField[r1]{\frac{1}{2}}+\MathQuillMathField[r2]{}`, and its cut does the same
 * without deleting anything. The student copied the box the caret is in.
 */
describe('Static: a copy or a cut with nothing selected in an answer block', () => {
  it.each(['copy', 'cut'])('puts only that block’s answer on the clipboard, on %s', (type) => {
    const { s, field } = withField({ position: 2 });
    const data = clipboard({});
    const e = event({ type, clipboardData: data });

    s.onCopy(e);

    expect(e.preventDefault).toHaveBeenCalled();
    expect(e.stopImmediatePropagation).toHaveBeenCalled();
    // Pie's latex as text, as the field's own copies are (see createMathField), and MathLive's,
    // which a paste into a math field reads.
    expect(data.written).toEqual({ 'text/plain': '\\frac{1}{2}', 'application/x-latex': '\\frac12' });
    // A cut of nothing deletes nothing.
    expect(field.inserted).toEqual([]);
    expect(field.answers).toEqual({ r0: '\\frac12', r1: '' });
  });

  // With the macro expanded, MathLive's paste saved `90^{\circ}`, which scored 0 against `90\degree`.
  it('keeps the pie macros in MathLive’s latex, as the answer is saved', () => {
    const { s, field } = withField({ position: 2 });
    const data = clipboard({});

    field.answers.r0 = '90\\degree';
    s.onCopy(event({ type: 'copy', clipboardData: data }));

    expect(data.written).toEqual({ 'text/plain': '90\\degree', 'application/x-latex': '90\\degree' });
  });

  it('puts an empty block’s answer, nothing, on the clipboard', () => {
    const { s } = withField({ position: 5 });
    const data = clipboard({});

    s.onCopy(event({ type: 'copy', clipboardData: data }));

    expect(data.written).toEqual({ 'text/plain': '', 'application/x-latex': '' });
  });

  it('leaves a copy of a selection, outside every block, or in LaTeX mode, to MathLive', () => {
    for (const options of [{ position: 1, selection: [1, 3] }, { position: 4 }, { position: 2, mode: 'latex' }]) {
      const { s } = withField(options);
      const data = clipboard({});
      const e = event({ type: 'copy', clipboardData: data });

      s.onCopy(e);

      expect(e.preventDefault).not.toHaveBeenCalled();
      expect(e.stopImmediatePropagation).not.toHaveBeenCalled();
      expect(data.written).toEqual({});
    }
  });

  it('does nothing without a field or clipboard data', () => {
    const e = event({ type: 'copy', clipboardData: clipboard({}) });

    make().onCopy(e);
    withField().s.onCopy(event({ type: 'copy' }));

    expect(e.preventDefault).not.toHaveBeenCalled();
  });
});

describe('Static: select all in an answer block', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  const platform = (name: string) => vi.spyOn(navigator, 'platform', 'get').mockReturnValue(name);

  it('selects the answer of the block the caret is in, on Cmd+A', () => {
    platform('MacIntel');
    const { s, field } = withField({ position: 6 });
    const e = event({ key: 'a', metaKey: true });

    s.onSelectAll(e);

    expect(e.preventDefault).toHaveBeenCalled();
    expect(e.stopImmediatePropagation).toHaveBeenCalled();
    expect(field.selection).toEqual({ ranges: [[5, 7]] });
  });

  it('selects the answer on Ctrl+A off macOS', () => {
    platform('Win32');
    const { s, field } = withField({ position: 2 });
    const e = event({ key: 'A', ctrlKey: true });

    s.onSelectAll(e);

    expect(e.preventDefault).toHaveBeenCalled();
    expect(field.selection).toEqual({ ranges: [[1, 3]] });
  });

  it('leaves Ctrl+A on macOS, and other keys, to MathLive', () => {
    platform('MacIntel');

    for (const props of [
      { key: 'a', ctrlKey: true },
      { key: 'a', metaKey: true, shiftKey: true },
      { key: 'a', metaKey: true, altKey: true },
      { key: 'c', metaKey: true },
      { key: 'a' },
    ]) {
      const { s, field } = withField({ position: 2 });
      const e = event(props);

      s.onSelectAll(e);

      expect(e.preventDefault).not.toHaveBeenCalled();
      expect(field.selection).toEqual({ ranges: [[2, 2]] });
    }
  });

  it('leaves select all outside every block to MathLive', () => {
    platform('MacIntel');
    const { s } = withField({ position: 4 });
    const e = event({ key: 'a', metaKey: true });

    s.onSelectAll(e);

    expect(e.preventDefault).not.toHaveBeenCalled();
  });
});
