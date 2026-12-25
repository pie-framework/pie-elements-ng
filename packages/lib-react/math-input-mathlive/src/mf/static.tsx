// @ts-nocheck

import React from 'react';
import PropTypes from 'prop-types';
import { styled } from '@mui/material/styles';
import { debug } from '@pie-element/shared-utils';
import {
  loadMathLive,
  createMathField,
  latexToMarkup,
  latexToMathMl,
  MATH_MODE_SPACE,
  applyShadowStyles,
  trackPlaceholderCaret,
} from '../mathlive-instance.js';
import { trackLongDivision, fixLongDivisionWhenReady } from '../longdiv.js';
import { keepCaretWhileKeypadFocused } from './inactive-caret.js';
import { trackVerticalMoves } from './vertical-move.js';
import { describeMathField, labelMathField } from './field-label.js';
import {
  toFieldValue,
  loadableAnswer,
  fromMathLive,
  fieldIds,
  fieldTemplate,
  fieldValues,
  inlineFields,
  copiedAnswer,
  keyToAction,
  KEYSTROKES,
} from '../latex-bridge.js';
import { placeholderStyles, rootIndexStyles, parallelStyles } from './common-styles.js';

const log = debug('pie-lib:math-input-mathlive:static');

// Visually hidden, still read: the text alternative of display markup.
const SR_ONLY =
  'position:absolute;width:1px;height:1px;margin:-1px;padding:0;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0';

// An answer block in pasted latex: pie's `\MathQuillMathField[id]{…}` or MathLive's `\placeholder[id]{…}`.
const HOLDS_FIELD = /\\(?:MathQuillMathField|placeholder)\[/;

const isApple = () => typeof navigator !== 'undefined' && /Mac|iPhone|iPad|iPod/.test(navigator.platform || '');

/** MathLive's select all: Cmd+A, and Ctrl+A except on macOS, where Ctrl+A moves to the start. */
const isSelectAll = (event) => {
  if (event?.key?.toLowerCase() !== 'a' || event.altKey || event.shiftKey) {
    return false;
  }

  return !!event.metaKey || (!!event.ctrlKey && !isApple());
};

/**
 * Where a key moves the caret in the whole field: Home, End, Cmd+Left and Cmd+Right, and Ctrl+A and
 * Ctrl+E on macOS.
 *
 * @returns {'start' | 'end' | undefined}
 */
const fieldEdge = (event) => {
  const { key, altKey, ctrlKey, metaKey, shiftKey } = event || {};

  if (altKey || shiftKey || (ctrlKey && metaKey)) {
    return undefined;
  }

  if (ctrlKey) {
    return isApple() ? { a: 'start', e: 'end' }[key?.toLowerCase()] : undefined;
  }

  return (metaKey ? { ArrowLeft: 'start', ArrowRight: 'end' } : { Home: 'start', End: 'end' })[key];
};

const Holder = styled('span')({
  display: 'inline-block',
  // Shared static-math rules: muted empty-slot glyphs and svg containment.
  ...placeholderStyles,
  // Readable radical index - display mode renders in the light DOM, so the
  // shadow-root copy of this rule does not reach it.
  ...rootIndexStyles,
  ...parallelStyles,
  '& math-field': {
    display: 'inline-block',
    border: 'none',
    background: 'transparent',
  },
  '& math-field::part(virtual-keyboard-toggle)': {
    display: 'none',
  },
  '& math-field::part(menu-toggle)': {
    display: 'none',
  },
});

/**
 * Static math. Drop-in replacement for @pie-lib/math-input's `mq.Static`.
 *
 * Two modes, chosen automatically:
 *
 *  - **display** (no answer blocks in the latex): rendered with
 *    `convertLatexToMarkup`. No mathfield instance, so it is cheap enough for
 *    keypad labels - the old implementation created a full MathQuill
 *    StaticMath per button.
 *
 *  - **interactive** (latex contains `\MathQuillMathField[..]{}` /
 *    `\placeholder[..]{}`): a read-only `<math-field>` whose placeholders stay
 *    editable. Sub-field values are surfaced through the prompts API, replacing
 *    MathQuill's `innerFields`.
 */
export default class Static extends React.Component {
  static propTypes = {
    latex: PropTypes.string.isRequired,
    className: PropTypes.string,
    onFocus: PropTypes.func,
    onBlur: PropTypes.func,
    language: PropTypes.string,
    ariaDescribedBy: PropTypes.string,
    getFieldName: PropTypes.func,
    onSubFieldChange: PropTypes.func,
    onSubFieldFocus: PropTypes.func,
    setInput: PropTypes.func,
  };

  static defaultProps = {
    getFieldName: () => {},
  };

  /** Renames the field once the language's catalog lands, for an element that did not preload it. */
  relabel = () => labelMathField(this.mathField, this.props.language);

  constructor(props) {
    super(props);
    this.holderRef = React.createRef();
    this.state = { markup: '' };
    this.promptValues = {};
  }

  componentDidMount() {
    this.mount();
  }

  /** Render display markup, or mount a live field when the latex has answer blocks. */
  async mount() {
    // See the note in mf/input.jsx: a generation counter, not a boolean, so a
    // StrictMode mount -> unmount -> mount on the same instance still ends up
    // with exactly one field.
    const generation = (this.mountGeneration = (this.mountGeneration || 0) + 1);

    this.interactive = this.isInteractive();

    if (!this.interactive) {
      await loadMathLive();

      if (generation === this.mountGeneration) {
        this.renderMarkup();
      }

      return;
    }

    const ml = await loadMathLive();

    if (generation !== this.mountGeneration || !ml?.MathfieldElement || !this.holderRef.current || this.mathField) {
      return;
    }

    this.mathField = createMathField(ml);
    labelMathField(this.mathField, this.props.language, this.relabel);
    describeMathField(this.mathField, this.props.ariaDescribedBy);
    this.mathField.readOnly = true;
    this.mathField.mathVirtualKeyboardPolicy = 'manual';
    // Without this the spacebar does nothing: MathLive's mathModeSpace
    // defaults to an empty string.
    this.mathField.mathModeSpace = MATH_MODE_SPACE;
    // Same as the editor: stay in the exponent after a digit (see mf/input.jsx).
    this.mathField.smartSuperscript = false;
    // Same as the editor: no autocomplete for a latex command typed after `\` (see mf/input.jsx).
    this.mathField.popoverPolicy = 'off';
    this.mathField.value = toFieldValue(this.props.latex, true);

    // The mathfield renders in shadow DOM, so page CSS cannot reach it - the
    // stretchy-accent fix has to be injected there directly.
    applyShadowStyles(this.mathField);

    // A selected `\placeholder{}` gets no MathLive caret; draw one. Answer
    // blocks are typed into with the same keypad, so they grow placeholders too.
    this.untrackCaret = trackPlaceholderCaret(this.mathField);

    // MathLive misdraws long division; correct it after every render.
    this.untrackLongDivision = trackLongDivision(this.mathField);

    // MathLive hides the caret on blur; keep it in the answer block while a keypad button has focus.
    this.stopKeepingCaret = keepCaretWhileKeypadFocused(this.mathField, () => this.returnCaretToPrompt());

    // Up and Down move across a fraction typed in an answer block, which MathLive refuses here.
    this.untrackVerticalMoves = trackVerticalMoves(this.mathField);

    this.mathField.addEventListener('input', this.onPromptInput);
    // Capture: MathLive handles the pointer inside its shadow root and stops it there.
    this.mathField.addEventListener('pointerdown', this.onPointerDown, true);
    this.mathField.addEventListener('focusin', this.onPromptFocus);
    this.mathField.addEventListener('selection-change', this.onSelectionChange);
    this.mathField.addEventListener('keydown', this.onKeyDown);
    // Capture: MathLive handles these on its keyboard input, inside the shadow root.
    this.mathField.addEventListener('keydown', this.onSelectAll, true);
    this.mathField.addEventListener('keydown', this.onFieldEdge, true);
    this.mathField.addEventListener('copy', this.onCopy, true);
    this.mathField.addEventListener('cut', this.onCopy, true);
    this.mathField.addEventListener('paste', this.onPaste, true);

    // Belt and braces: drop anything a previous mount may have left behind.
    this.holderRef.current.replaceChildren(this.mathField);
    // Its keyboard input only exists now that it is connected, and connecting resets the caret.
    labelMathField(this.mathField, this.props.language, this.relabel);
    this.parkCaret();

    this.createLiveRegion();
  }

  componentDidUpdate(prevProps, prevState) {
    // Display mode: new markup was just written into the DOM.
    if (!this.mathField && this.state.markup !== (prevState && prevState.markup)) {
      fixLongDivisionWhenReady(this.holderRef.current);
    }

    if (this.mathField && prevProps.language !== this.props.language) {
      labelMathField(this.mathField, this.props.language, this.relabel);
    }

    if (this.mathField && prevProps.ariaDescribedBy !== this.props.ariaDescribedBy) {
      describeMathField(this.mathField, this.props.ariaDescribedBy);
    }

    if (prevProps.latex === this.props.latex) {
      return;
    }

    // Answer blocks came or went (a gather view switching to view or evaluate, or
    // back), so the other kind of rendering is needed.
    if (this.isInteractive() !== this.interactive) {
      this.unmountField();
      this.setState({ markup: '' });
      this.mount();
      return;
    }

    if (!this.mathField) {
      this.renderMarkup();
    } else if (fieldTemplate(this.props.latex) === fieldTemplate(prevProps.latex)) {
      this.syncPrompts();
    } else {
      this.mathField.value = toFieldValue(this.props.latex, true);
      // Kept as reported, since the latex prop has a typed `~` in the form it is loaded with.
      this.promptValues = Object.fromEntries(
        Object.entries(fieldValues(this.props.latex)).map(([id, value]) => [id, fromMathLive(value)]),
      );
      this.parkCaret();
    }
  }

  /**
   * Put the caret at the start of the first answer block, without focusing.
   *
   * Setting `value` leaves the caret at the end, after every block. When the field
   * then takes focus from Tab, MathLive looks for the next block after the caret,
   * finds none, and moves focus on to the next element on the page: Tab skipped
   * the field. With the caret in a block, MathLive leaves focus where it is.
   */
  parkCaret() {
    if (!this.mathField || this.mathField.hasFocus?.()) {
      return;
    }

    const [first] = this.mathField.getPrompts?.() || [];
    const range = first && this.mathField.getPromptRange(first);

    if (range) {
      this.mathField.selection = { ranges: [[range[0], range[0]]] };
    }
  }

  /**
   * Put answers from the latex prop into their prompts, leaving alone any the
   * field reported itself: the prop is usually the parent echoing the last
   * `onSubFieldChange`. Reassigning a prompt moves the caret out of it, where the
   * next keys typed would be lost, so a focused field gets its caret back.
   */
  syncPrompts() {
    const values = fieldValues(this.props.latex);
    let written = false;

    Object.keys(values).forEach((id) => {
      const stored = fromMathLive(values[id]);

      if (stored === this.promptValues[id] || stored === fromMathLive(this.mathField.getPromptValue(id))) {
        return;
      }

      this.mathField.setPromptValue(id, toFieldValue(values[id]), {});
      this.promptValues[id] = stored;
      written = true;
    });

    if (written && this.mathField.hasFocus?.()) {
      this.returnCaretToPrompt();
    }
  }

  componentWillUnmount() {
    this.unmountField();
    this.removeLiveRegion();
  }

  /** Remove the live field, if any, and invalidate any mount still awaiting the MathLive load. */
  unmountField() {
    this.mountGeneration = (this.mountGeneration || 0) + 1;

    if (this.untrackCaret) {
      this.untrackCaret();
      this.untrackCaret = undefined;
    }

    if (this.untrackLongDivision) {
      this.untrackLongDivision();
      this.untrackLongDivision = undefined;
    }

    if (this.stopKeepingCaret) {
      this.stopKeepingCaret();
      this.stopKeepingCaret = undefined;
    }

    if (this.untrackVerticalMoves) {
      this.untrackVerticalMoves();
      this.untrackVerticalMoves = undefined;
    }

    if (this.mathField) {
      this.mathField.removeEventListener('input', this.onPromptInput);
      this.mathField.removeEventListener('pointerdown', this.onPointerDown, true);
      this.mathField.removeEventListener('focusin', this.onPromptFocus);
      this.mathField.removeEventListener('selection-change', this.onSelectionChange);
      this.mathField.removeEventListener('keydown', this.onKeyDown);
      this.mathField.removeEventListener('keydown', this.onSelectAll, true);
      this.mathField.removeEventListener('keydown', this.onFieldEdge, true);
      this.mathField.removeEventListener('copy', this.onCopy, true);
      this.mathField.removeEventListener('cut', this.onCopy, true);
      this.mathField.removeEventListener('paste', this.onPaste, true);
      this.mathField.remove();
      this.mathField = undefined;
    }

    this.promptValues = {};
    this.focusedPrompt = undefined;
  }

  /**
   * Off-screen aria-live region, ported from @pie-lib/math-input's Static.
   *
   * MathLive has its own accessibility layer, but it does not announce that
   * typed input was converted into a math symbol, which screen-reader users
   * relied on in the MathQuill implementation.
   */
  createLiveRegion = () => {
    if (typeof document === 'undefined' || this.liveRegion) {
      return;
    }

    this.liveRegion = document.createElement('div');
    Object.assign(this.liveRegion.style, {
      position: 'absolute',
      width: '1px',
      height: '1px',
      marginTop: '-1px',
      clip: 'rect(1px, 1px, 1px, 1px)',
      overflow: 'hidden',
    });
    this.liveRegion.setAttribute('aria-live', 'polite');
    this.liveRegion.setAttribute('aria-atomic', 'true');

    document.body.appendChild(this.liveRegion);
  };

  removeLiveRegion = () => {
    if (this.liveRegion && this.liveRegion.parentNode) {
      this.liveRegion.parentNode.removeChild(this.liveRegion);
    }

    this.liveRegion = undefined;
  };

  announce = (message) => {
    if (!this.liveRegion) {
      return;
    }

    this.liveRegion.textContent = message;

    // Clear once announced, so the same message can be announced again.
    clearTimeout(this.announceTimeout);
    this.announceTimeout = setTimeout(() => {
      if (this.liveRegion) {
        this.liveRegion.textContent = '';
      }
    }, 500);
  };

  onKeyDown = (event) => {
    // Deletions should not be announced as conversions.
    this.isDeleting = event?.key === 'Backspace' || event?.key === 'Delete';

    // This runs after MathLive has handled the key, which it does on the way up to the field. Escape
    // pressed on a keypad button is not handled there: keepCaretWhileKeypadFocused runs it, and
    // calls returnCaretToPrompt itself.
    if (event?.key === 'Escape') {
      this.returnCaretToPrompt();
    }
  };

  /**
   * Cmd+A, or Ctrl+A off macOS, selects the answer in the block that has the caret, as MathQuill
   * did (PIE-1829). MathLive's select all spans the whole field, which a read-only field reduces to
   * the caret, so nothing was selected, and a copy then held the whole block.
   */
  onSelectAll = (event) => {
    const field = this.mathField;

    if (!field || !isSelectAll(event)) {
      return;
    }

    const prompt = this.promptContaining(this.caretOffset());
    const range = prompt && field.getPromptRange(prompt);

    if (!range) {
      return;
    }

    event.preventDefault();
    event.stopImmediatePropagation();
    field.selection = { ranges: [[range[0], range[1]]] };
  };

  /**
   * Home, End and their macOS equivalents move the caret to the edge of the answer in the block that
   * has it, as MathQuill did. MathLive moves it to the edge of the whole field, outside every block,
   * where nothing can be typed. With Shift they extend the selection, which `keepSelectionInPrompt`
   * confines to the block.
   */
  onFieldEdge = (event) => {
    const field = this.mathField;
    const edge = field && fieldEdge(event);

    if (!edge) {
      return;
    }

    const prompt = this.promptContaining(this.caretOffset());

    if (!prompt) {
      return;
    }

    event.preventDefault();
    event.stopImmediatePropagation();
    this.focusPrompt(prompt, edge === 'end');
  };

  /**
   * Cut a selection that reaches past the answer block it was made in back to that block. MathLive
   * extends one to the edge of the field on Shift+Home and Shift+End, and selects a whole block, or
   * the whole field, on a double and a triple click. What is typed over such a selection is lost.
   */
  keepSelectionInPrompt() {
    const field = this.mathField;
    const [from, to] = field.selection?.ranges?.[0] ?? [];
    const range = this.focusedPrompt && field.getPromptRange(this.focusedPrompt);

    if (field.mode === 'latex' || typeof from !== 'number' || from === to || !range) {
      return;
    }

    const start = Math.max(from, range[0]);
    const end = Math.min(to, range[1]);

    if (start > end || (start === from && end === to)) {
      return;
    }

    field.selection = { ranges: [[start, end]], direction: field.selection.direction };
    field.executeCommand?.('scrollIntoView');
  }

  /**
   * A copy, or a cut, with nothing selected in an answer block puts that block's answer on the
   * clipboard (PIE-1829). MathLive's puts the whole field there: in math-inline's Advanced Multi
   * the item's text and every box, which a paste into the next box saved as its answer. The block
   * with the caret is the one the student meant, and the clipboard is the one record of it that
   * a paste in another item, bundle or tab can read. A cut of nothing deletes nothing, as
   * MathLive's does. The text is pie's latex, as the field's other copies are (see
   * `createMathField`), and `application/x-latex` MathLive's, which a paste into a math field reads.
   * That latex keeps the pie macros, as the answer is saved: with them expanded, a paste saved
   * `90\degree` as `90^{\circ}` and `AB\parallel CD` with the macro's markup, and scored 0. A paste
   * into another pie field reads them with its own macros.
   */
  onCopy = (event) => {
    const field = this.mathField;
    const data = event?.clipboardData;

    if (!field || !data || field.mode === 'latex') {
      return;
    }

    const [from, to] = field.selection?.ranges?.[0] ?? [field.position, field.position];
    const prompt = from === to && this.promptContaining(from);

    if (!prompt) {
      return;
    }

    const latex = field.getPromptValue(prompt, 'latex');

    event.preventDefault();
    event.stopImmediatePropagation();
    data.setData('text/plain', fromMathLive(latex));
    data.setData('application/x-latex', latex);
  };

  /**
   * A paste into an answer block of latex that holds a block pastes the block's answer, and nothing
   * when it holds more than one (PIE-1829). Pasted as MathLive would, the block went inside this
   * one, and the answer was saved as `\MathQuillMathField[r0]{…}` and scored 0. A copy out of an
   * earlier version holds the whole field, in math-inline's Advanced Multi the item's text and
   * every box: which box was meant is not known, and nothing of the item's text belongs in an
   * answer. Any other paste is MathLive's. The clipboard's text is pie's latex (see
   * `createMathField`), so it is read first; MathLive's own latex has the pie macros expanded.
   */
  onPaste = (event) => {
    const field = this.mathField;
    const data = event?.clipboardData;

    if (!field || !data || field.mode === 'latex' || !this.promptContaining(this.caretOffset())) {
      return;
    }

    const text = data.getData('text/plain');
    const latex = data.getData('application/x-latex');
    const atoms = data.getData('application/json+mathlive');

    if (!HOLDS_FIELD.test(text) && !HOLDS_FIELD.test(latex) && !/"type"\s*:\s*"prompt"/.test(atoms)) {
      return;
    }

    event.preventDefault();
    event.stopImmediatePropagation();

    const answer = copiedAnswer(text || latex);

    if (answer) {
      field.insert(text ? toFieldValue(answer) : answer, {
        format: 'latex',
        insertionMode: 'replaceSelection',
        selectionMode: 'after',
      });
    }
  };

  /**
   * Escape in LaTeX mode finishes the command and selects what it inserted. In an answer block that
   * can leave the selection outside every block: the block itself when nothing was typed, the item
   * after it otherwise. Nothing can be typed there, and the next Escape asks MathLive to switch to
   * LaTeX mode with the block selected, which throws and deletes the block. So when the selection is
   * outside every block, the caret goes back to the end of the one that had it. A selection inside a
   * block, such as the LaTeX that was inserted, stays selected.
   */
  returnCaretToPrompt() {
    const field = this.mathField;

    // In LaTeX mode the caret is in the command being typed, which is in a block.
    if (!field || field.mode === 'latex') {
      return;
    }

    const ids = field.getPrompts?.() || [];
    const [from, to] = field.selection?.ranges?.[0] ?? [field.position, field.position];

    if (!ids.length || typeof from !== 'number' || typeof to !== 'number') {
      return;
    }

    const [start, end] = from <= to ? [from, to] : [to, from];
    const inside = ids.some((id) => {
      const range = field.getPromptRange(id);

      return range && start >= range[0] && end <= range[1];
    });

    if (!inside) {
      this.focusPrompt(ids.includes(this.focusedPrompt) ? this.focusedPrompt : undefined, true);
    }
  }

  /**
   * Announce when typed input became a math symbol. The MathQuill version
   * inferred this by counting braces; here a prompt whose latex grew by more
   * than the single character typed means a command was expanded.
   */
  announceConversion = (next) => {
    if (this.isDeleting) {
      this.isDeleting = false;
      return;
    }

    const converted = Object.keys(next).some((id) => {
      const before = this.promptValues[id] || '';
      const after = next[id] || '';

      return after.length > before.length + 1 && /\\/.test(after.slice(before.length));
    });

    if (converted) {
      this.announce('Converted to math symbol');
    }
  };

  /** Does this latex contain answer blocks? */
  isInteractive() {
    const latex = this.props.latex || '';

    return fieldIds(latex).length > 0 || latex.indexOf('\\placeholder') !== -1;
  }

  renderMarkup() {
    const latex = loadableAnswer(this.props.latex, true);
    const visual = latexToMarkup(latex);
    const mathMl = visual && latexToMathMl(latex);
    // Static markup reads as its glyphs in DOM order, so it is hidden from
    // assistive technology in favour of MathML, as MathLive's own <math-span> does.
    const markup = mathMl ? `<span aria-hidden="true">${visual}</span><span style="${SR_ONLY}">${mathMl}</span>` : visual;

    if (markup !== this.state.markup) {
      this.setState({ markup });
    }
  }

  /** MathQuill's `innerFields` equivalent, keyed by prompt id. */
  values() {
    if (!this.mathField) {
      return {};
    }

    const out = {};

    (this.mathField.getPrompts() || []).forEach((id) => {
      out[id] = fromMathLive(this.mathField.getPromptValue(id));
    });

    return out;
  }

  /**
   * The whole expression with the current answers in place, as MathQuill's
   * `mathField.latex()` returned it: an answer block serialises as its answer
   * alone, with no `\MathQuillMathField` wrapper. math-inline stores this as
   * `completeAnswer` and scores it in Advanced Multi, so a wrapper left in would
   * make every answer wrong.
   */
  latex() {
    // Rebuilt from the prop rather than read back from MathLive, so everything
    // outside the answers is kept as stored.
    return this.mathField ? inlineFields(this.props.latex, this.values()) : '';
  }

  /** Put the selection inside prompt `id`, unless it is there already, so edits land in it. */
  selectPrompt(id) {
    if (this.promptContaining(this.mathField.position) !== id) {
      this.focusPrompt(id);
    }
  }

  /**
   * A MathQuill-inner-field-like handle for a prompt.
   *
   * The old API handed callers a MathQuill field object: consumers called
   * `field.latex()` on it, and drove it from a keypad with `write()`, `cmd()`,
   * `keystroke()` and `clear()`. There is no equivalent object in MathLive -
   * prompts are addressed by id - so this adapter exposes those parts. Edits go
   * through the field, which reports them with its `input` event as typing does.
   */
  promptHandle(id) {
    const edit = (fn) => {
      if (this.mathField) {
        this.selectPrompt(id);
        fn(this.mathField);
      }
    };

    return {
      id,
      write: (value) =>
        edit((mf) => (Array.isArray(value) ? value : [value]).forEach((v) => mf.insert(v, { focus: true }))),
      cmd: (value) =>
        edit((mf) => {
          const action = keyToAction({ command: value });

          if (action) {
            mf.insert(action.value, { focus: true });
          }
        }),
      keystroke: (value) =>
        edit((mf) => {
          try {
            mf.executeCommand(KEYSTROKES[value] || value);
          } catch (e) {
            log('unknown keystroke/selector "%s": %s', value, e && e.message);
          }
        }),
      clear: () =>
        edit((mf) => {
          mf.setPromptValue(id, '', {});
          // Setting a prompt programmatically fires no input event.
          this.onPromptInput();
        }),
      // MathQuill's inner fields could be focused directly; keep that. A caret
      // already inside the prompt stays where it is, so a keypad edit followed
      // by focus() keeps typing at the same place.
      focus: () => {
        if (this.mathField) {
          this.mathField.focus();
          this.selectPrompt(id);
        }
      },
      el: () => this.mathField,
      latex: (value) => {
        if (!this.mathField) {
          return '';
        }

        if (value === undefined) {
          return fromMathLive(this.mathField.getPromptValue(id));
        }

        this.mathField.setPromptValue(id, toFieldValue(value), {});

        return value;
      },
    };
  }

  /** All prompt handles, the analogue of `mathField.innerFields`. */
  get innerFields() {
    if (!this.mathField) {
      return [];
    }

    return (this.mathField.getPrompts() || []).map((id) => this.promptHandle(id));
  }

  onPromptInput = () => {
    const { onSubFieldChange, getFieldName } = this.props;

    if (!this.mathField) {
      return;
    }

    const next = this.values();

    this.announceConversion(next);

    if (!onSubFieldChange) {
      this.promptValues = next;
      return;
    }

    const fields = this.innerFields;

    // Emit only the prompts whose value actually changed, mirroring the
    // per-field granularity of the old onSubFieldChange(name, latex).
    Object.keys(next).forEach((id) => {
      if (next[id] === this.promptValues[id]) {
        return;
      }

      const name = getFieldName(this.promptHandle(id), fields) || id;

      onSubFieldChange(name, next[id]);
    });

    this.promptValues = next;
  };

  onPointerDown = () => {
    // MathLive puts the caret where the pointer is; focusin must not move it.
    this.pointerFocus = true;
  };

  onPromptFocus = () => {
    const pointer = this.pointerFocus;

    this.pointerFocus = false;

    if (!this.mathField) {
      return;
    }

    // Focus from the keyboard (Tab) leaves the caret outside every prompt, where
    // nothing can be typed: start in the first answer block.
    if (!pointer && !this.promptContaining(this.caretOffset())) {
      this.focusPrompt();
    }

    this.reportFocusedPrompt(true);
  };

  // The caret moving to another answer block (a click, Tab, an arrow key) fires
  // no new focusin, since the blocks share one field.
  onSelectionChange = () => {
    // Only a caret the student moves: placing it without focus (see parkCaret) is no focus.
    if (this.mathField?.hasFocus?.()) {
      this.keepSelectionInPrompt();
      this.reportFocusedPrompt(false);
    }
  };

  /**
   * Tell the parent which answer block has the caret, through `setInput` and
   * `onSubFieldFocus`, so keypad input goes to that block.
   *
   * @param {boolean} always report even when it is the block reported last
   */
  reportFocusedPrompt(always) {
    const { onSubFieldFocus, getFieldName } = this.props;

    if (!this.mathField || !onSubFieldFocus) {
      return;
    }

    try {
      const focused = this.promptContaining(this.caretOffset());

      if (!focused || (!always && focused === this.focusedPrompt)) {
        return;
      }

      this.focusedPrompt = focused;

      const handle = this.promptHandle(focused);
      const name = getFieldName(handle, this.innerFields) || focused;

      if (this.props.setInput) {
        this.props.setInput(handle);
      }

      onSubFieldFocus(name, handle);
    } catch (e) {
      log('error resolving focused prompt: %s', e.message);
    }
  }

  /** Where the selection starts, which is the caret when nothing is selected. */
  caretOffset() {
    const selection = this.mathField?.selection;

    return selection?.ranges?.length ? selection.ranges[0][0] : this.mathField?.position;
  }

  /** The id of the prompt whose range contains `position`, if any. */
  promptContaining(position) {
    if (!this.mathField || typeof position !== 'number') {
      return undefined;
    }

    return (this.mathField.getPrompts() || []).find((id) => {
      const range = this.mathField.getPromptRange(id);

      return range && position >= range[0] && position <= range[1];
    });
  }

  /**
   * Put a blinking caret inside an answer block.
   *
   * MathLive only makes the caret visible while the field element carries the
   * `ML__focused` class, and it adds that class during a *render*, gated on
   * `isSelectionEditable && hasFocus()`. In a read-only field only prompt
   * interiors are editable, so the two things both have to be true:
   *
   *  - the selection must sit inside a prompt, and
   *  - a render must run afterwards.
   *
   * Assigning `selection` satisfies the first but not the second - it updates
   * the model without re-rendering, so the class stays off and the caret span
   * remains `visibility: hidden`. Executing any command does trigger the
   * render, and `scrollIntoView` is the one with no other effect: it keeps the
   * caret on screen, which the preceding `focus()` already does anyway.
   *
   * @param {string} [id] prompt to focus; defaults to the first one
   * @param {boolean} [atEnd] put the caret after the prompt's content instead of before it
   */
  focusPrompt(id, atEnd = false) {
    if (!this.mathField) {
      return;
    }

    const ids = this.mathField.getPrompts() || [];
    const target = id && ids.indexOf(id) !== -1 ? id : ids[0];

    if (!target) {
      return;
    }

    const range = this.mathField.getPromptRange(target);

    if (!range) {
      return;
    }

    const offset = atEnd ? range[1] : range[0];

    this.mathField.selection = { ranges: [[offset, offset]] };

    if (typeof this.mathField.executeCommand === 'function') {
      this.mathField.executeCommand('scrollIntoView');
    }
  }

  focus() {
    if (!this.mathField) {
      return;
    }

    this.mathField.focus();

    // A bare focus() leaves the selection outside every prompt, which in a
    // read-only field is not editable - the block looked focused but had no
    // cursor. Clicking a prompt already works, because MathLive's own pointer
    // handling moves the selection and re-renders.
    if (!this.promptContaining(this.mathField.position)) {
      this.focusPrompt();
    }
  }

  blur() {
    this.mathField && this.mathField.blur();
  }

  render() {
    const { className, onFocus, onBlur } = this.props;
    const { markup } = this.state;

    if (this.mathField || this.isInteractive()) {
      return <Holder className={className} onFocus={onFocus} onBlur={onBlur} ref={this.holderRef} />;
    }

    return (
      <Holder
        className={className}
        onFocus={onFocus}
        onBlur={onBlur}
        ref={this.holderRef}
        // eslint-disable-next-line react/no-danger
        dangerouslySetInnerHTML={{ __html: markup }}
      />
    );
  }
}
