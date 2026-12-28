import { describe, it, expect, vi, afterEach } from 'vitest';
import Static from '../src/mf/static';
import { answerFieldLatex } from '../src/latex-bridge';
import { loadMathLive } from '../src/mathlive-instance';

/**
 * The answer-block contract: `\MathQuillMathField[id]{}` in stored latex becomes
 * a MathLive prompt, and sub-field values/focus are surfaced through the same
 * callbacks @pie-lib/math-input exposed (`onSubFieldChange`, `onSubFieldFocus`,
 * `getFieldName`, `setInput`).
 *
 * Driven against a stub mathfield: a real <math-field> needs a browser, and what
 * matters here is the mapping, not MathLive's rendering.
 */
const stubField = (values = {}, selection = null) => ({
  values: { ...values },
  getPrompts() {
    return Object.keys(this.values);
  },
  getPromptValue(id) {
    return this.values[id];
  },
  setPromptValue(id, v) {
    this.values[id] = v;
  },
  getPromptRange(id) {
    const i = Object.keys(this.values).indexOf(id);

    return [i * 10, i * 10 + 5];
  },
  selection,
  // Caret bookkeeping: MathLive exposes the caret offset as `position`, and any
  // executeCommand triggers the render that reveals the caret.
  position: undefined,
  commands: [],
  executeCommand(name) {
    this.commands.push(name);
  },
  addEventListener() {},
  removeEventListener() {},
  focus() {
    this.focused = true;
  },
  blur() {
    this.blurred = true;
  },
  remove() {},
});

const make = (props = {}) => new Static({ latex: 'x=\\MathQuillMathField[r1]{}', getFieldName: () => {}, ...props });

describe('Static: answer blocks / prompts', () => {
  describe('isInteractive', () => {
    it('is interactive when the latex has answer blocks', () => {
      expect(make({ latex: 'x=\\MathQuillMathField[r1]{}' }).isInteractive()).toBe(true);
      expect(make({ latex: 'x=\\placeholder[r1]{}' }).isInteractive()).toBe(true);
    });

    it('is display-only for plain latex', () => {
      expect(make({ latex: '\\frac{1}{2}' }).isInteractive()).toBe(false);
      expect(make({ latex: '' }).isInteractive()).toBe(false);
    });
  });

  describe('values', () => {
    it('returns {} before the field exists', () => {
      expect(make().values()).toEqual({});
    });

    it('maps each prompt id to its stored-form latex', () => {
      const s = make();

      s.mathField = stubField({ r1: '7', r2: '\\placeholder{}' });

      // \placeholder must not leak into stored values
      expect(s.values()).toEqual({ r1: '7', r2: '' });
    });
  });

  describe('promptHandle / innerFields', () => {
    it('exposes a MathQuill-field-like handle with get/set latex', () => {
      const s = make();

      s.mathField = stubField({ r1: '7' });

      const h = s.promptHandle('r1');

      expect(h.id).toEqual('r1');
      expect(h.latex()).toEqual('7');

      h.latex('9');
      expect(s.mathField.values.r1).toEqual('9');
    });

    it('handle latex() is safe with no field', () => {
      expect(make().promptHandle('r1').latex()).toEqual('');
    });

    it('innerFields returns one handle per prompt', () => {
      const s = make();

      s.mathField = stubField({ r1: '1', r2: '2' });

      expect(s.innerFields.map((f) => f.id)).toEqual(['r1', 'r2']);
      expect(make().innerFields).toEqual([]);
    });

    // As MathQuill's latex() did: an answer block serialises as its answer only.
    // math-inline scores this as the Advanced Multi completeAnswer.
    it('returns the whole expression with the answers in place, without field wrappers', () => {
      const s = make();

      expect(s.latex()).toEqual('');

      s.mathField = stubField({ r1: '2' });

      expect(s.latex()).toEqual('x=2');
    });

    it('keeps the latex around the answers exactly as stored', () => {
      const s = make({ latex: '$\\MathQuillMathField[r1]{}' });

      s.mathField = stubField({ r1: '\\frac{1}{2}' });

      expect(s.latex()).toEqual('$\\frac{1}{2}');
    });

    it('braces the answers MathLive wrote without braces', () => {
      const s = make();

      s.mathField = stubField({ r1: '\\frac12' });

      expect(s.latex()).toEqual('x=\\frac{1}{2}');
    });
  });

  describe('keypad editing through a prompt handle', () => {
    const editable = (values) => {
      const field = stubField(values);

      field.inserted = [];
      field.insert = (latex) => field.inserted.push([field.position, latex]);

      return field;
    };

    it('writes into its own prompt, moving the caret there first', () => {
      const s = make();

      s.mathField = editable({ r1: '', r2: '' });
      s.mathField.selection = undefined;
      Object.defineProperty(s.mathField, 'selection', {
        set(v) {
          this.position = v.ranges[0][0];
        },
        get() {
          return undefined;
        },
      });

      s.promptHandle('r2').write('7');

      expect(s.mathField.inserted).toEqual([[10, '7']]);
    });

    it('leaves a caret already inside the prompt where it is', () => {
      const s = make();

      s.mathField = editable({ r1: '' });
      s.mathField.position = 3;
      s.promptHandle('r1').write(['1', '2']);

      expect(s.mathField.inserted).toEqual([
        [3, '1'],
        [3, '2'],
      ]);
    });

    it('expands a command into its MathLive template', () => {
      const s = make();

      s.mathField = editable({ r1: '' });
      s.mathField.position = 0;
      s.promptHandle('r1').cmd('\\frac');

      expect(s.mathField.inserted).toEqual([[0, '\\frac{#?}{#?}']]);
    });

    it('maps a MathQuill keystroke name to a MathLive command', () => {
      const s = make();

      s.mathField = editable({ r1: '' });
      s.mathField.position = 0;
      s.promptHandle('r1').keystroke('Backspace');

      expect(s.mathField.commands).toContain('deleteBackward');
    });

    it('clears its prompt and reports the change', () => {
      const onSubFieldChange = vi.fn();
      const s = make({ onSubFieldChange });

      s.mathField = editable({ r1: '5' });
      s.mathField.position = 0;
      s.promptValues = { r1: '5' };
      s.promptHandle('r1').clear();

      expect(s.mathField.values.r1).toEqual('');
      expect(onSubFieldChange).toHaveBeenCalledWith('r1', '');
    });
  });

  describe('onSubFieldChange', () => {
    it('fires only for prompts whose value changed', () => {
      const onSubFieldChange = vi.fn();
      const s = make({ onSubFieldChange });

      s.mathField = stubField({ r1: '1', r2: '2' });
      s.promptValues = { r1: '1', r2: '2' };

      s.mathField.values.r2 = '5';
      s.onPromptInput();

      expect(onSubFieldChange).toHaveBeenCalledTimes(1);
      expect(onSubFieldChange).toHaveBeenCalledWith('r2', '5');
    });

    it('uses getFieldName when it returns a name', () => {
      const onSubFieldChange = vi.fn();
      const s = make({ onSubFieldChange, getFieldName: (handle) => 'named-' + handle.id });

      s.mathField = stubField({ r1: '1' });
      s.promptValues = {};

      s.onPromptInput();

      expect(onSubFieldChange).toHaveBeenCalledWith('named-r1', '1');
    });

    it('still tracks values when no callback is supplied', () => {
      const s = make();

      s.mathField = stubField({ r1: '3' });
      s.onPromptInput();

      expect(s.promptValues).toEqual({ r1: '3' });
    });
  });

  describe('the caret before the field has focus', () => {
    it('starts in the first block, so focus from Tab stays in the field', () => {
      const s = make();

      s.mathField = stubField({ r1: '', r2: '' }, { ranges: [[30, 30]] });
      s.parkCaret();

      expect(s.mathField.selection).toEqual({ ranges: [[0, 0]] });
    });

    it('is left alone while the field has focus', () => {
      const s = make();

      s.mathField = stubField({ r1: '', r2: '' }, { ranges: [[12, 12]] });
      s.mathField.hasFocus = () => true;
      s.parkCaret();

      expect(s.mathField.selection).toEqual({ ranges: [[12, 12]] });
    });

    it('reports no focused block when it is placed without focus', () => {
      const onSubFieldFocus = vi.fn();
      const s = make({ onSubFieldFocus });

      s.mathField = stubField({ r1: '', r2: '' }, { ranges: [[12, 12]] });
      s.mathField.hasFocus = () => false;
      s.onSelectionChange();

      expect(onSubFieldFocus).not.toHaveBeenCalled();
    });
  });

  // Read as an accent, a bare `\~` takes in the box after it, and `\\` before the box is a row break.
  it.each([
    ['5\\~\\MathQuillMathField[r1]{}', '5\\typedTilde \\placeholder[r1]{}', '5\\~2'],
    ['y=\\\\MathQuillMathField[r1]{}', 'y=\\placeholder[r1]{}', 'y=\\2'],
  ])('writes the item text in %s so that its answer block stays, and returns it as stored', (latex, value, whole) => {
    const s = make({ latex: 'x' });

    s.mathField = stubField({ r1: '2' });
    s.interactive = true;
    s.props = { ...s.props, latex };
    s.componentDidUpdate({ ...s.props, latex: 'x' }, s.state);

    expect(s.mathField.value).toEqual(value);
    expect(s.latex()).toEqual(whole);
  });

  // Read as an accent, a bare `\~` takes in the 7. `\(` and `\)` only mark where math starts and ends.
  it.each([
    ['5\\~7', /^5.7$/],
    ['\\(x\\)', /^x$/],
  ])('shows math without answer blocks in full: %s', async (latex, shown) => {
    await loadMathLive();
    const s = make({ latex });
    const host = document.createElement('div');

    s.setState = ({ markup }) => {
      host.innerHTML = markup;
    };
    s.renderMarkup();

    expect(host.querySelector('.ML__latex')?.textContent).toMatch(shown);
  });

  it('shows an answer again after the item text changed and the answer was cleared', () => {
    const onSubFieldChange = vi.fn();
    const s = make({ latex: `x=${answerFieldLatex('r1', '5')}`, onSubFieldChange });
    const update = (latex, values) => {
      const prevProps = s.props;

      s.props = { ...s.props, latex };
      s.componentDidUpdate(prevProps, s.state);
      Object.assign(s.mathField.values, values);
    };

    s.interactive = true;
    s.mathField = stubField({ r1: '5' });
    s.promptValues = { r1: '5' };

    // A stub does not read its prompts from the value it is given.
    update(`y=${answerFieldLatex('r1')}`, { r1: '' });
    update(`y=${answerFieldLatex('r1', '5')}`, {});
    expect(s.mathField.values.r1).toEqual('5');

    s.onPromptInput();
    expect(onSubFieldChange).not.toHaveBeenCalled();
  });

  describe('a new latex prop while the field is live', () => {
    const update = (s, latex) => {
      const prevProps = s.props;

      s.props = { ...s.props, latex };
      // As mount() records it: the field is live.
      s.interactive = true;
      s.componentDidUpdate(prevProps, s.state);
    };

    it('leaves the field alone when the prop echoes what the student typed', () => {
      const s = make({ latex: 'x=\\MathQuillMathField[r1]{4}' });

      s.mathField = stubField({ r1: '41' });
      s.mathField.value = 'untouched';
      s.promptValues = { r1: '41' };
      update(s, 'x=\\MathQuillMathField[r1]{41}');

      expect(s.mathField.value).toEqual('untouched');
      expect(s.mathField.values).toEqual({ r1: '41' });
    });

    it('leaves the field alone when the prop echoes a typed ~ in the form it is loaded with', () => {
      const s = make({ latex: `x=${answerFieldLatex('r1', '9')}` });

      s.mathField = stubField({ r1: '9\\~5' });
      s.mathField.setPromptValue = vi.fn();
      s.promptValues = { r1: '9\\~5' };
      update(s, `x=${answerFieldLatex('r1', '9\\~5')}`);

      expect(s.mathField.setPromptValue).not.toHaveBeenCalled();
    });

    it('keeps a key typed after a ~ before the prop echoes the earlier answer', () => {
      const s = make({ latex: `x=${answerFieldLatex('r1', '9')}` });

      s.mathField = stubField({ r1: '9\\~56' });
      s.promptValues = { r1: '9\\~5' };
      update(s, `x=${answerFieldLatex('r1', '9\\~5')}`);

      expect(s.mathField.values.r1).toEqual('9\\~56');
    });

    it.each([
      ['prompt', 'x='],
      ['item text', 'y='],
    ])('does not report a ~ set from outside as typed (%s)', (_where, text) => {
      const onSubFieldChange = vi.fn();
      const s = make({ latex: `x=${answerFieldLatex('r1', '9')}`, onSubFieldChange });

      s.interactive = true;
      s.mathField = stubField({ r1: '9' });
      s.promptValues = { r1: '9' };
      update(s, `${text}${answerFieldLatex('r1', '1\\~')}`);
      // A stub does not read its prompts from the value it is given.
      s.mathField.values.r1 = '1\\~{}';

      // MathLive fires `input` a moment after a prompt is set.
      s.onPromptInput();
      expect(onSubFieldChange).not.toHaveBeenCalled();
    });

    it('puts an answer changed elsewhere into its prompt only', () => {
      const s = make({ latex: 'x=\\MathQuillMathField[r1]{7}' });

      s.mathField = stubField({ r1: '7' });
      s.mathField.value = 'untouched';
      s.promptValues = { r1: '7' };
      update(s, 'x=\\MathQuillMathField[r1]{}');

      expect(s.mathField.value).toEqual('untouched');
      expect(s.mathField.values).toEqual({ r1: '' });
    });

    it('replaces the whole field when the latex around the answers changes', () => {
      const s = make({ latex: 'x=\\MathQuillMathField[r1]{}' });

      s.mathField = stubField({ r1: '' });
      update(s, 'y=\\MathQuillMathField[r1]{}');

      expect(s.mathField.value).toEqual('y=\\placeholder[r1]{}');
    });

    // Setting a prompt moves MathLive's caret out of it.
    it.each([
      [true, [[15, 15]]],
      [false, [[20, 20]]],
    ])('puts the caret back in its block after an answer from outside (focused: %s)', (focused, ranges) => {
      const s = make({ latex: '\\MathQuillMathField[r1]{}\\MathQuillMathField[r2]{7}' });

      s.mathField = stubField({ r1: '', r2: '7' }, { ranges: [[20, 20]] });
      s.mathField.hasFocus = () => focused;
      s.focusedPrompt = 'r2';
      s.promptValues = { r1: '', r2: '7' };
      update(s, '\\MathQuillMathField[r1]{}\\MathQuillMathField[r2]{8}');

      expect(s.mathField.values.r2).toEqual('8');
      expect(s.mathField.selection.ranges).toEqual(ranges);
    });
  });

  describe('onSubFieldFocus', () => {
    it('reports the prompt containing the selection, plus setInput', () => {
      const onSubFieldFocus = vi.fn();
      const setInput = vi.fn();
      const s = make({ onSubFieldFocus, setInput });

      // r2 occupies offsets 10..15
      s.mathField = stubField({ r1: '', r2: '' }, { ranges: [[11, 11]] });
      s.onPromptFocus();

      expect(onSubFieldFocus).toHaveBeenCalledTimes(1);
      expect(onSubFieldFocus.mock.calls[0][0]).toEqual('r2');
      expect(onSubFieldFocus.mock.calls[0][1].id).toEqual('r2');
      expect(setInput).toHaveBeenCalled();
    });

    it('puts the caret in the first block when focus arrives outside every block, as Tab does', () => {
      const onSubFieldFocus = vi.fn();
      const s = make({ onSubFieldFocus });

      s.mathField = stubField({ r1: '', r2: '' }, null);
      s.onPromptFocus();

      expect(s.mathField.selection).toEqual({ ranges: [[0, 0]] });
      expect(onSubFieldFocus.mock.calls[0][0]).toEqual('r1');
    });

    it('leaves the caret where a click put it', () => {
      const onSubFieldFocus = vi.fn();
      const s = make({ onSubFieldFocus });

      s.mathField = stubField({ r1: '', r2: '' }, { ranges: [[50, 50]] });
      s.onPointerDown();
      s.onPromptFocus();

      expect(s.mathField.selection).toEqual({ ranges: [[50, 50]] });
      expect(onSubFieldFocus).not.toHaveBeenCalled();
    });

    it('follows the caret to another block, which fires no new focusin', () => {
      const onSubFieldFocus = vi.fn();
      const setInput = vi.fn();
      const s = make({ onSubFieldFocus, setInput });

      s.mathField = stubField({ r1: '', r2: '' }, { ranges: [[1, 1]] });
      s.mathField.hasFocus = () => true;
      s.onPromptFocus();
      s.mathField.selection = { ranges: [[12, 12]] };
      s.onSelectionChange();
      // Moving within the same block reports nothing new.
      s.mathField.selection = { ranges: [[13, 13]] };
      s.onSelectionChange();

      expect(onSubFieldFocus.mock.calls.map((c) => c[0])).toEqual(['r1', 'r2']);
      expect(setInput.mock.calls.at(-1)[0].id).toEqual('r2');
    });

    it('does not throw when the field is missing', () => {
      const s = make({ onSubFieldFocus: vi.fn() });

      expect(() => s.onPromptFocus()).not.toThrow();
    });
  });

  describe('accessibility announcements', () => {
    afterEach(() => {
      document.body.innerHTML = '';
    });

    it('creates a polite off-screen live region', () => {
      const s = make();

      s.createLiveRegion();

      expect(s.liveRegion.getAttribute('aria-live')).toEqual('polite');
      expect(s.liveRegion.getAttribute('aria-atomic')).toEqual('true');
      expect(document.body.contains(s.liveRegion)).toBe(true);

      s.removeLiveRegion();
      expect(s.liveRegion).toBeUndefined();
    });

    it('does not create a second region', () => {
      const s = make();

      s.createLiveRegion();
      const first = s.liveRegion;

      s.createLiveRegion();
      expect(s.liveRegion).toBe(first);
      s.removeLiveRegion();
    });

    it('announces when typed input expands into a command', () => {
      const s = make();

      s.createLiveRegion();
      s.promptValues = { r1: 'x' };
      // grew by more than one char AND gained a backslash => a conversion
      s.announceConversion({ r1: 'x\\frac{}{}' });

      expect(s.liveRegion.textContent).toEqual('Converted to math symbol');
      s.removeLiveRegion();
    });

    it('does not announce ordinary typing', () => {
      const s = make();

      s.createLiveRegion();
      s.promptValues = { r1: 'x' };
      s.announceConversion({ r1: 'xy' });

      expect(s.liveRegion.textContent).toEqual('');
      s.removeLiveRegion();
    });

    it('does not announce a deletion', () => {
      const s = make();

      s.createLiveRegion();
      s.promptValues = { r1: 'x\\frac{}{}' };
      s.onKeyDown({ key: 'Backspace' });
      s.announceConversion({ r1: 'x' });

      expect(s.liveRegion.textContent).toEqual('');
      s.removeLiveRegion();
    });
  });

  describe('focus / blur', () => {
    it('delegates to the field and is safe without one', () => {
      const s = make();

      expect(() => {
        s.focus();
        s.blur();
      }).not.toThrow();

      s.mathField = stubField();
      s.focus();
      s.blur();

      expect(s.mathField.focused).toBe(true);
      expect(s.mathField.blurred).toBe(true);
    });
  });

  /**
   * MathLive shows the caret only while the field carries `ML__focused`, which
   * it adds during a render gated on `isSelectionEditable && hasFocus()`. In a
   * read-only field only prompt interiors are editable, so after a bare
   * `focus()` - whose selection sits outside every prompt - the answer block
   * looked focused but had no blinking cursor. Verified in Chromium: the caret
   * span goes from visibility:hidden to visible once the selection is inside a
   * prompt AND a render has run.
   */
  describe('caret placement', () => {
    it('puts a collapsed caret in the first prompt on focus', () => {
      const s = make();

      s.mathField = stubField({ r1: '', r2: '' });
      s.focus();

      // stub ranges are [0,5] for r1, [10,15] for r2
      expect(s.mathField.selection).toEqual({ ranges: [[0, 0]] });
    });

    it('forces the render that makes the caret visible', () => {
      const s = make();

      s.mathField = stubField({ r1: '' });
      s.focus();

      // assigning `selection` alone updates the model without re-rendering, so
      // ML__focused would never be added
      expect(s.mathField.commands).toEqual(['scrollIntoView']);
    });

    it('does not move a caret that is already inside a prompt', () => {
      const s = make();

      s.mathField = stubField({ r1: '', r2: '' });
      s.mathField.position = 12; // inside r2
      s.focus();

      expect(s.mathField.selection).toBe(null);
      expect(s.mathField.commands).toEqual([]);
    });

    it('targets a specific prompt', () => {
      const s = make();

      s.mathField = stubField({ r1: '', r2: '' });
      s.focusPrompt('r2');

      expect(s.mathField.selection).toEqual({ ranges: [[10, 10]] });
    });

    it('falls back to the first prompt for an unknown id', () => {
      const s = make();

      s.mathField = stubField({ r1: '', r2: '' });
      s.focusPrompt('nope');

      expect(s.mathField.selection).toEqual({ ranges: [[0, 0]] });
    });

    it('is a no-op when there are no prompts', () => {
      const s = make();

      s.mathField = stubField({});

      expect(() => s.focusPrompt()).not.toThrow();
      expect(s.mathField.selection).toBe(null);
    });

    it('is safe without a field', () => {
      expect(() => make().focusPrompt('r1')).not.toThrow();
    });

    describe('promptContaining', () => {
      it('finds the prompt whose range holds the offset, inclusive', () => {
        const s = make();

        s.mathField = stubField({ r1: '', r2: '' });

        expect(s.promptContaining(0)).toEqual('r1');
        expect(s.promptContaining(5)).toEqual('r1');
        expect(s.promptContaining(10)).toEqual('r2');
        expect(s.promptContaining(7)).toBeUndefined();
      });

      it('treats a missing position as outside', () => {
        const s = make();

        s.mathField = stubField({ r1: '' });

        expect(s.promptContaining(undefined)).toBeUndefined();
      });
    });

    // MathQuill's inner fields could be focused directly.
    it('promptHandle exposes focus() for its own prompt', () => {
      const s = make();

      s.mathField = stubField({ r1: '', r2: '' });
      s.promptHandle('r2').focus();

      expect(s.mathField.focused).toBe(true);
      expect(s.mathField.selection).toEqual({ ranges: [[10, 10]] });
    });
  });
  /**
   * Escape in LaTeX mode finishes the command and selects what it inserted, which can be the whole
   * answer block or the item after it. From there nothing can be typed, and the next Escape makes
   * MathLive throw and delete the block.
   */
  describe('the caret after Escape leaves LaTeX mode', () => {
    // stub ranges are [0,5] for r1, [10,15] for r2
    const afterEscape = (selection, { focused, mode = 'math', prompts = { r1: '', r2: '' } } = {}) => {
      const s = make();

      s.mathField = stubField(prompts, selection);
      s.mathField.mode = mode;
      s.focusedPrompt = focused;
      s.onKeyDown({ key: 'Escape' });

      return s.mathField;
    };

    it('puts the caret at the end of the block that had it when the selection is the block itself', () => {
      // A block with no content has its range collapsed, so selecting the block reaches past it.
      const field = afterEscape({ ranges: [[10, 16]] }, { focused: 'r2' });

      expect(field.selection).toEqual({ ranges: [[15, 15]] });
      // The caret is drawn only by a render, which assigning the selection does not run.
      expect(field.commands).toEqual(['scrollIntoView']);
    });

    it('does the same when the selection is the item after the block', () => {
      expect(afterEscape({ ranges: [[5, 6]] }, { focused: 'r1' }).selection).toEqual({ ranges: [[5, 5]] });
    });

    it('reads a selection made backwards', () => {
      expect(afterEscape({ ranges: [[16, 10]] }, { focused: 'r2' }).selection).toEqual({ ranges: [[15, 15]] });
    });

    it('uses the first block when none has had the caret', () => {
      expect(afterEscape({ ranges: [[20, 21]] }).selection).toEqual({ ranges: [[5, 5]] });
    });

    it('leaves a selection inside a block, such as the LaTeX the command inserted', () => {
      const selection = { ranges: [[11, 14]] };
      const field = afterEscape(selection, { focused: 'r2' });

      expect(field.selection).toBe(selection);
      expect(field.commands).toEqual([]);
    });

    it('leaves a caret inside a block, at either end of it', () => {
      for (const offset of [10, 15]) {
        const selection = { ranges: [[offset, offset]] };

        expect(afterEscape(selection, { focused: 'r2' }).selection).toBe(selection);
      }
    });

    it('leaves the selection while the field is in LaTeX mode, whose command is in a block', () => {
      const selection = { ranges: [[7, 8]] };

      expect(afterEscape(selection, { mode: 'latex' }).selection).toBe(selection);
    });

    it('leaves a field with no blocks alone', () => {
      const selection = { ranges: [[7, 8]] };

      expect(afterEscape(selection, { prompts: {} }).selection).toBe(selection);
    });

    it('is run for Escape only', () => {
      for (const key of ['a', 'Enter', 'Backspace', 'Tab']) {
        const s = make();

        s.mathField = stubField({ r1: '' }, { ranges: [[20, 21]] });
        s.mathField.mode = 'math';
        s.onKeyDown({ key });

        expect(s.mathField.selection).toEqual({ ranges: [[20, 21]] });
      }
    });

    it('is safe without a field', () => {
      expect(() => make().onKeyDown({ key: 'Escape' })).not.toThrow();
    });
  });

  describe('keys that move the caret to the edge of the field', () => {
    afterEach(() => {
      vi.restoreAllMocks();
    });

    // stub ranges are [0,5] for r1, [10,15] for r2
    const press = (init, { platform = 'MacIntel', at = 12, mode = 'math' } = {}) => {
      vi.spyOn(navigator, 'platform', 'get').mockReturnValue(platform);

      const s = make();
      const event = { preventDefault: vi.fn(), stopImmediatePropagation: vi.fn(), ...init };

      s.mathField = stubField({ r1: '1', r2: '23' }, { ranges: [[at, at]] });
      s.mathField.mode = mode;
      s.onFieldEdge(event);

      return { offset: s.mathField.selection.ranges[0][0], handled: event.preventDefault.mock.calls.length > 0 };
    };

    it.each([
      [{ key: 'Home' }, 10],
      [{ key: 'End' }, 15],
      [{ key: 'ArrowLeft', metaKey: true }, 10],
      [{ key: 'ArrowRight', metaKey: true }, 15],
      [{ key: 'a', ctrlKey: true }, 10],
      [{ key: 'e', ctrlKey: true }, 15],
    ])('keep it in its answer block: %o', (init, offset) => {
      expect(press(init)).toEqual({ offset, handled: true });
    });

    it.each([
      [{ key: 'ArrowLeft' }],
      [{ key: 'ArrowLeft', altKey: true }],
      [{ key: 'Home', shiftKey: true }],
      [{ key: 'a' }],
      [{ key: 'a', metaKey: true }],
    ])('leave %o to MathLive', (init) => {
      expect(press(init)).toEqual({ offset: 12, handled: false });
    });

    it('leave Ctrl+A, which selects all, to MathLive on other platforms', () => {
      expect(press({ key: 'a', ctrlKey: true }, { platform: 'Win32' })).toEqual({ offset: 12, handled: false });
      expect(press({ key: 'End' }, { platform: 'Win32' })).toEqual({ offset: 15, handled: true });
    });

    it('do nothing outside every block', () => {
      expect(press({ key: 'Home' }, { at: 20 })).toEqual({ offset: 20, handled: false });
    });

    // MathLive ends the command on these keys too, and moves the caret out of the block.
    it('keep it in its answer block while a command is typed', () => {
      expect(press({ key: 'Home' }, { mode: 'latex' })).toEqual({ offset: 10, handled: true });
    });
  });

  describe('a selection that reaches past its answer block', () => {
    const select = (selection, { focused = 'r2', mode = 'math' } = {}) => {
      const s = make();

      s.mathField = stubField({ r1: '1', r2: '23' }, selection);
      s.mathField.mode = mode;
      s.mathField.hasFocus = () => true;
      s.focusedPrompt = focused;
      s.onSelectionChange();

      return s.mathField.selection;
    };

    it.each([
      ['the end of the field', { ranges: [[12, 30]], direction: 'forward' }, { ranges: [[12, 15]], direction: 'forward' }],
      ['its start', { ranges: [[0, 12]], direction: 'backward' }, { ranges: [[10, 12]], direction: 'backward' }],
      ['both', { ranges: [[0, 30]] }, { ranges: [[10, 15]] }],
      // The block itself, which a double click on an empty one selects.
      ['the block itself', { ranges: [[9, 10]] }, { ranges: [[10, 10]] }],
    ])('is cut back to the block: %s', (_name, selection, expected) => {
      expect(select(selection)).toEqual(expected);
    });

    it.each([
      ['inside the block', { ranges: [[11, 14]] }, {}],
      ['a caret', { ranges: [[7, 7]] }, {}],
      ['in LaTeX mode', { ranges: [[12, 30]] }, { mode: 'latex' }],
      ['of a field whose blocks never had the caret', { ranges: [[6, 30]] }, { focused: null }],
    ])('is left alone: %s', (_name, selection, options) => {
      expect(select(selection, options)).toBe(selection);
    });
  });
});
