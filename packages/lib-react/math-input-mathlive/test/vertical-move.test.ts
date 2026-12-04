import { describe, expect, it, vi } from 'vitest';
import { movesWithinPrompt, trackVerticalMoves, type VerticalMoveField } from '../src/mf/vertical-move';

/**
 * Offset tables captured from MathLive 0.111.4 `getElementInfo(i)` in Chrome, as [depth, latex]
 * per offset, with each prompt's `getPromptRange`. Offset `i` is the atom ending at caret `i`.
 */
const table = (rows: [number, string][]) => (i: number) => (rows[i] ? { depth: rows[i][0], latex: rows[i][1] } : undefined);

// \placeholder[r1]{\frac{12}{34}}
const FRACTION = table([
  [0, ''],
  [1, ''],
  [2, ''],
  [2, '1'],
  [2, '2'],
  [2, ''],
  [2, '3'],
  [2, '4'],
  [1, '\\frac{12}{34}'],
  [0, '\\placeholder[r1]{\\frac{12}{34}}'],
]);
const FRACTION_RANGE: [number, number] = [1, 8];

// \placeholder[r1]{\frac{x^2}{\frac{a}{b}}}
const NESTED = table([
  [0, ''],
  [1, ''],
  [2, ''],
  [2, 'x'],
  [3, ''],
  [3, '2'],
  [2, '^2'],
  [2, ''],
  [3, ''],
  [3, 'a'],
  [3, ''],
  [3, 'b'],
  [2, '\\frac{a}{b}'],
  [1, '\\frac{x^2}{\\frac{a}{b}}'],
  [0, '\\placeholder[r1]{\\frac{x^2}{\\frac{a}{b}}}'],
]);
const NESTED_RANGE: [number, number] = [1, 13];

// \frac{\placeholder[r1]{1}}{\placeholder[r2]{2}}: an authored fraction around two blocks.
const AUTHORED = table([
  [0, ''],
  [1, ''],
  [2, ''],
  [2, '1'],
  [1, '\\placeholder[r1]{1}'],
  [1, ''],
  [2, ''],
  [2, '2'],
  [1, '\\placeholder[r2]{2}'],
  [0, '\\frac{\\placeholder[r1]{1}}{\\placeholder[r2]{2}}'],
]);

// \placeholder[r1]{\sqrt[3]{\frac{a}{b}}}: the index branch comes before the radicand.
const ROOT = table([
  [0, ''],
  [1, ''],
  [2, ''],
  [2, '3'],
  [2, ''],
  [3, ''],
  [3, 'a'],
  [3, ''],
  [3, 'b'],
  [2, '\\frac{a}{b}'],
  [1, '\\sqrt[3]{\\frac{a}{b}}'],
  [0, '\\placeholder[r1]{\\sqrt[3]{\\frac{a}{b}}}'],
]);
const ROOT_RANGE: [number, number] = [1, 10];

// \placeholder[r1]{\begin{bmatrix}1&2\\3&4\end{bmatrix}}
const MATRIX = table([
  [0, ''],
  [1, ''],
  [2, ''],
  [2, '1'],
  [2, ''],
  [2, '2'],
  [2, ''],
  [2, '3'],
  [2, ''],
  [2, '4'],
  [1, '\\begin{bmatrix}1 & 2\\\\ 3 & 4\\end{bmatrix}'],
  [0, '\\placeholder[r1]{\\begin{bmatrix}1 & 2\\\\ 3 & 4\\end{bmatrix}}'],
]);

// x=\placeholder[r1]{a}+\placeholder[r2]{\frac{b}{c}}
const TWO_BLOCKS = table([
  [0, ''],
  [0, 'x'],
  [0, '='],
  [1, ''],
  [1, 'a'],
  [0, '\\placeholder[r1]{a}'],
  [0, '+'],
  [1, ''],
  [2, ''],
  [2, 'b'],
  [2, ''],
  [2, 'c'],
  [1, '\\frac{b}{c}'],
  [0, '\\placeholder[r2]{\\frac{b}{c}}'],
]);

// The tables below are math-inline's field, whose value opens with `\$`, so its block starts at 2.

// \placeholder[r1]{\frac{12}{\placeholder{}}}, as typing `12/` leaves it: the empty denominator
// selected as [6, 7].
const TYPED_OVER = table([
  [0, ''],
  [0, '\\$'],
  [1, ''],
  [2, ''],
  [2, '1'],
  [2, '2'],
  [2, ''],
  [2, '\\placeholder{}'],
  [1, '\\frac{12}{\\placeholder{}}'],
  [0, '\\placeholder[r1]{\\frac{12}{\\placeholder{}}}'],
]);

// \placeholder[r1]{\frac{\placeholder{}}{\placeholder{}}}, as typing `/` in an empty block or the
// keypad's fraction key leaves it: the empty numerator selected as [3, 4].
const EMPTY_FRACTION = table([
  [0, ''],
  [0, '\\$'],
  [1, ''],
  [2, ''],
  [2, '\\placeholder{}'],
  [2, ''],
  [2, '\\placeholder{}'],
  [1, '\\frac{\\placeholder{}}{\\placeholder{}}'],
  [0, '\\placeholder[r1]{\\frac{\\placeholder{}}{\\placeholder{}}}'],
]);

// \placeholder[r1]{\frac{\sqrt[3]{8}}{2}}: a root with an index (the keypad's \nthroot) over a bar.
const ROOT_OVER = table([
  [0, ''],
  [0, '\\$'],
  [1, ''],
  [2, ''],
  [3, ''],
  [3, '3'],
  [3, ''],
  [3, '8'],
  [2, '\\sqrt[3]{8}'],
  [2, ''],
  [2, '2'],
  [1, '\\frac{\\sqrt[3]{8}}{2}'],
  [0, '\\placeholder[r1]{\\frac{\\sqrt[3]{8}}{2}}'],
]);

// \placeholder[r1]{\frac{\sum_{i}^{n}x}{2}}: the limits are the symbol's subscript and superscript.
const SUM_OVER = table([
  [0, ''],
  [0, '\\$'],
  [1, ''],
  [2, ''],
  [3, ''],
  [3, 'i'],
  [3, ''],
  [3, 'n'],
  [2, '\\sum_{i}^{n}'],
  [2, 'x'],
  [2, ''],
  [2, '2'],
  [1, '\\frac{\\sum_{i}^{n}x}{2}'],
  [0, '\\placeholder[r1]{\\frac{\\sum_{i}^{n}x}{2}}'],
]);

// \placeholder[r1]{\frac{2}{\sum_{i}^{n}x}}
const SUM_UNDER = table([
  [0, ''],
  [0, '\\$'],
  [1, ''],
  [2, ''],
  [2, '2'],
  [2, ''],
  [3, ''],
  [3, 'i'],
  [3, ''],
  [3, 'n'],
  [2, '\\sum_{i}^{n}'],
  [2, 'x'],
  [1, '\\frac{2}{\\sum_{i}^{n}x}'],
  [0, '\\placeholder[r1]{\\frac{2}{\\sum_{i}^{n}x}}'],
]);

// \placeholder[r1]{\frac{\int_{a}^{b}x}{2}}
const INT_OVER = table([
  [0, ''],
  [0, '\\$'],
  [1, ''],
  [2, ''],
  [3, ''],
  [3, 'a'],
  [3, ''],
  [3, 'b'],
  [2, '\\int_{a}^{b}'],
  [2, 'x'],
  [2, ''],
  [2, '2'],
  [1, '\\frac{\\int_{a}^{b}x}{2}'],
  [0, '\\placeholder[r1]{\\frac{\\int_{a}^{b}x}{2}}'],
]);

// \placeholder[r1]{\frac{x_1^2}{3}}: both scripts on one script atom.
const SCRIPTS_OVER = table([
  [0, ''],
  [0, '\\$'],
  [1, ''],
  [2, ''],
  [2, 'x'],
  [3, ''],
  [3, '1'],
  [3, ''],
  [3, '2'],
  [2, '_1^2'],
  [2, ''],
  [2, '3'],
  [1, '\\frac{x_1^2}{3}'],
  [0, '\\placeholder[r1]{\\frac{x_1^2}{3}}'],
]);

describe('movesWithinPrompt', () => {
  it('moves down from anywhere in the numerator of a fraction typed in the block', () => {
    for (const position of [2, 3, 4]) {
      expect(movesWithinPrompt(position, 'down', FRACTION, FRACTION_RANGE)).toBe(true);
    }
  });

  it('moves up from anywhere in its denominator', () => {
    for (const position of [5, 6, 7]) {
      expect(movesWithinPrompt(position, 'up', FRACTION, FRACTION_RANGE)).toBe(true);
    }
  });

  it('leaves to MathLive a move with nothing across the bar in that direction', () => {
    expect(movesWithinPrompt(3, 'up', FRACTION, FRACTION_RANGE)).toBe(false);
    expect(movesWithinPrompt(6, 'down', FRACTION, FRACTION_RANGE)).toBe(false);
  });

  it('leaves to MathLive a caret outside every fraction of the block', () => {
    // At the start of the block and after the fraction.
    expect(movesWithinPrompt(1, 'down', FRACTION, FRACTION_RANGE)).toBe(false);
    expect(movesWithinPrompt(8, 'down', FRACTION, FRACTION_RANGE)).toBe(false);
    expect(movesWithinPrompt(8, 'up', FRACTION, FRACTION_RANGE)).toBe(false);
  });

  it('leaves to MathLive a caret outside the block', () => {
    expect(movesWithinPrompt(0, 'down', FRACTION, FRACTION_RANGE)).toBe(false);
    expect(movesWithinPrompt(9, 'down', FRACTION, FRACTION_RANGE)).toBe(false);
  });

  it('moves down from an exponent in the numerator, through the script', () => {
    expect(movesWithinPrompt(5, 'down', NESTED, NESTED_RANGE)).toBe(true);
    expect(movesWithinPrompt(6, 'down', NESTED, NESTED_RANGE)).toBe(true);
  });

  it('moves up and down inside a fraction in the denominator, and up out of it', () => {
    expect(movesWithinPrompt(9, 'down', NESTED, NESTED_RANGE)).toBe(true);
    expect(movesWithinPrompt(11, 'up', NESTED, NESTED_RANGE)).toBe(true);
    // From the inner numerator, up goes to the outer numerator.
    expect(movesWithinPrompt(9, 'up', NESTED, NESTED_RANGE)).toBe(true);
    // From the inner denominator, down has nowhere to go inside the block.
    expect(movesWithinPrompt(11, 'down', NESTED, NESTED_RANGE)).toBe(false);
  });

  // MathLive moves between blocks under an authored bar itself.
  it('leaves to MathLive a move between blocks of an authored fraction', () => {
    expect(movesWithinPrompt(3, 'down', AUTHORED, [2, 3])).toBe(false);
    expect(movesWithinPrompt(7, 'up', AUTHORED, [6, 7])).toBe(false);
  });

  it('moves across a fraction under a root, but leaves the root index to MathLive', () => {
    expect(movesWithinPrompt(6, 'down', ROOT, ROOT_RANGE)).toBe(true);
    expect(movesWithinPrompt(8, 'up', ROOT, ROOT_RANGE)).toBe(true);
    // Down from the index stops at the root, with no branch below it: MathLive's.
    expect(movesWithinPrompt(3, 'down', ROOT, ROOT_RANGE)).toBe(false);
    // After the fraction in the radicand: the root holds no bar above or below it.
    expect(movesWithinPrompt(9, 'down', ROOT, ROOT_RANGE)).toBe(false);
  });

  // The empty slot's selection collapses to its start for Up and its end for Down.
  it('moves from an empty denominator or numerator, as typing `/` leaves them', () => {
    // `12/`: the empty denominator, [6, 7].
    expect(movesWithinPrompt(6, 'up', TYPED_OVER, [2, 8])).toBe(true);
    expect(movesWithinPrompt(7, 'down', TYPED_OVER, [2, 8])).toBe(false);
    // `/` or the keypad's fraction key: the empty numerator, [3, 4].
    expect(movesWithinPrompt(4, 'down', EMPTY_FRACTION, [2, 7])).toBe(true);
    expect(movesWithinPrompt(3, 'up', EMPTY_FRACTION, [2, 7])).toBe(false);
    // Down then into the empty denominator, [5, 6], and Up back.
    expect(movesWithinPrompt(5, 'up', EMPTY_FRACTION, [2, 7])).toBe(true);
  });

  it('moves across a bar from a root radicand, through the root, as MathLive walks it', () => {
    // After the 8, and at the start of the radicand.
    expect(movesWithinPrompt(7, 'down', ROOT_OVER, [2, 11])).toBe(true);
    expect(movesWithinPrompt(6, 'down', ROOT_OVER, [2, 11])).toBe(true);
    // Up from the index walks through the root too, and out of the top of the block.
    expect(movesWithinPrompt(5, 'up', ROOT_OVER, [2, 11])).toBe(false);
    expect(movesWithinPrompt(5, 'down', ROOT_OVER, [2, 11])).toBe(false);
    // After the root, in the numerator.
    expect(movesWithinPrompt(8, 'down', ROOT_OVER, [2, 11])).toBe(true);
  });

  it('moves across a bar from the limits of a sum or an integral, and from scripts', () => {
    for (const position of [5, 7]) {
      expect(movesWithinPrompt(position, 'down', SUM_OVER, [2, 12])).toBe(true);
      expect(movesWithinPrompt(position, 'down', INT_OVER, [2, 12])).toBe(true);
      expect(movesWithinPrompt(position + 2, 'up', SUM_UNDER, [2, 12])).toBe(true);
    }

    expect(movesWithinPrompt(6, 'down', SCRIPTS_OVER, [2, 12])).toBe(true);
    expect(movesWithinPrompt(8, 'down', SCRIPTS_OVER, [2, 12])).toBe(true);
    // Down from a limit of the sum in the denominator: nothing below it in the block.
    expect(movesWithinPrompt(9, 'down', SUM_UNDER, [2, 12])).toBe(false);
  });

  it('leaves to MathLive an atom whose branches it cannot name', () => {
    // \placeholder[r1]{\frac{\overset{a}{b}}{2}}, constructed: \overset has `above` and a body.
    const OVERSET = table([
      [0, ''],
      [1, ''],
      [2, ''],
      [3, ''],
      [3, 'b'],
      [3, ''],
      [3, 'a'],
      [2, '\\overset{a}{b}'],
      [2, ''],
      [2, '2'],
      [1, '\\frac{\\overset{a}{b}}{2}'],
      [0, '\\placeholder[r1]{\\frac{\\overset{a}{b}}{2}}'],
    ]);

    expect(movesWithinPrompt(4, 'down', OVERSET, [1, 10])).toBe(false);
    expect(movesWithinPrompt(6, 'down', OVERSET, [1, 10])).toBe(false);
  });

  it('looks each atom up once per call', () => {
    const info = vi.fn(NESTED);

    movesWithinPrompt(5, 'down', info, NESTED_RANGE);

    const offsets = info.mock.calls.map(([offset]) => offset);
    expect(new Set(offsets).size).toBe(offsets.length);
  });

  it('lets MathLive move between the rows of a matrix typed in the block', () => {
    expect(movesWithinPrompt(3, 'down', MATRIX, [1, 10])).toBe(true);
    expect(movesWithinPrompt(9, 'up', MATRIX, [1, 10])).toBe(true);
  });

  it('works in a block that does not start the field', () => {
    expect(movesWithinPrompt(9, 'down', TWO_BLOCKS, [7, 12])).toBe(true);
    expect(movesWithinPrompt(11, 'up', TWO_BLOCKS, [7, 12])).toBe(true);
    expect(movesWithinPrompt(4, 'down', TWO_BLOCKS, [3, 4])).toBe(false);
  });
});

/** A read-only field holding FRACTION, its caret at `position`. */
const fakeField = (position: number, overrides: Partial<Record<string, unknown>> = {}) => {
  const target = new EventTarget();
  const locks = new Map<string, boolean>([['r1', false]]);
  const lockedDuringCommand: [string, boolean][] = [];

  const field = {
    readOnly: true,
    mode: 'math',
    selection: { ranges: [[position, position]] },
    getElementInfo: FRACTION,
    getPrompts: () => [...locks.keys()],
    getPromptRange: () => FRACTION_RANGE,
    getPromptState: (id: string) => [undefined, locks.get(id)],
    setPromptState: vi.fn((id: string, _state: undefined, locked: boolean) => {
      locks.set(id, locked);
    }),
    executeCommand: vi.fn((command: string) => {
      lockedDuringCommand.push([command, locks.get('r1') as boolean]);
      return true;
    }),
    addEventListener: target.addEventListener.bind(target),
    removeEventListener: target.removeEventListener.bind(target),
    dispatchEvent: target.dispatchEvent.bind(target),
    ...overrides,
  };

  return { field: field as unknown as VerticalMoveField & EventTarget, locks, lockedDuringCommand };
};

const press = (field: EventTarget, key: string, init: KeyboardEventInit = {}) => {
  const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...init });

  field.dispatchEvent(event);

  return event;
};

describe('trackVerticalMoves', () => {
  // The render the move makes with the prompts locked leaves their atoms without ids; the one
  // after unlocking puts them back.
  it("runs MathLive's move with the prompts locked, then unlocks them and renders", () => {
    const { field, locks, lockedDuringCommand } = fakeField(3);
    trackVerticalMoves(field);

    const event = press(field, 'ArrowDown');

    expect(lockedDuringCommand).toEqual([
      ['moveDown', true],
      ['scrollIntoView', false],
    ]);
    expect(locks.get('r1')).toBe(false);
    expect(event.defaultPrevented).toBe(true);
  });

  it('moves up from the denominator', () => {
    const { field } = fakeField(6);
    trackVerticalMoves(field);

    press(field, 'ArrowUp');

    expect(field.executeCommand).toHaveBeenCalledWith('moveUp');
  });

  it('keeps a prompt that was locked locked', () => {
    const { field, locks } = fakeField(3);
    locks.set('r1', true);
    trackVerticalMoves(field);

    press(field, 'ArrowDown');

    expect(locks.get('r1')).toBe(true);
  });

  it('unlocks the prompts and renders when the move throws', () => {
    const { field, locks } = fakeField(3, {
      executeCommand: vi.fn((command: string) => {
        if (command === 'moveDown') {
          throw new Error('boom');
        }
        return true;
      }),
    });
    trackVerticalMoves(field);

    // Whether an error thrown in a listener reaches dispatchEvent's caller depends on the DOM.
    try {
      press(field, 'ArrowDown');
    } catch {
      // The lock is what matters.
    }

    expect(field.executeCommand).toHaveBeenLastCalledWith('scrollIntoView');
    expect(locks.get('r1')).toBe(false);
  });

  it('leaves to MathLive a move that does not stay in the block', () => {
    const { field } = fakeField(6);
    trackVerticalMoves(field);

    const event = press(field, 'ArrowDown');

    expect(field.executeCommand).not.toHaveBeenCalled();
    expect(field.setPromptState).not.toHaveBeenCalled();
    expect(event.defaultPrevented).toBe(false);
  });

  // As MathLive's own move does: the start of a selection for Up, its end for Down.
  it('moves from a selection collapsed the way the move goes', () => {
    // 1 to 3: the start is outside the fraction, the end in its numerator.
    const down = fakeField(0, { selection: { ranges: [[1, 3]] } });
    trackVerticalMoves(down.field);
    press(down.field, 'ArrowDown');
    expect(down.field.executeCommand).toHaveBeenCalledWith('moveDown');

    const up = fakeField(0, { selection: { ranges: [[1, 3]] } });
    trackVerticalMoves(up.field);
    press(up.field, 'ArrowUp');
    expect(up.field.executeCommand).not.toHaveBeenCalled();

    // 6 to 7, in the denominator: Up from its start.
    const fromDenominator = fakeField(0, { selection: { ranges: [[6, 7]] } });
    trackVerticalMoves(fromDenominator.field);
    press(fromDenominator.field, 'ArrowUp');
    expect(fromDenominator.field.executeCommand).toHaveBeenCalledWith('moveUp');
  });

  // Listeners around the field, such as math-inline's on the document, still see the key.
  it('lets the key it handles go on to the listeners around the field', () => {
    const around = document.createElement('div');
    const element = around.appendChild(document.createElement('div'));
    const { field } = fakeField(3, {
      addEventListener: element.addEventListener.bind(element),
      removeEventListener: element.removeEventListener.bind(element),
      dispatchEvent: element.dispatchEvent.bind(element),
    });
    const outer = vi.fn();
    around.addEventListener('keydown', outer);
    trackVerticalMoves(field);

    press(field, 'ArrowDown');

    expect(field.executeCommand).toHaveBeenCalledWith('moveDown');
    expect(outer).toHaveBeenCalledTimes(1);
    expect(outer.mock.calls[0][0].defaultPrevented).toBe(true);
  });

  it('leaves alone several selections, a modifier, LaTeX mode, and an editable field', () => {
    const cases: [Partial<Record<string, unknown>>, KeyboardEventInit][] = [
      [{ selection: { ranges: [[3, 3], [6, 6]] } }, {}],
      [{}, { shiftKey: true }],
      [{}, { altKey: true }],
      [{}, { ctrlKey: true }],
      [{}, { metaKey: true }],
      [{ mode: 'latex' }, {}],
      [{ readOnly: false }, {}],
    ];

    for (const [overrides, init] of cases) {
      const { field } = fakeField(3, overrides);
      trackVerticalMoves(field);

      press(field, 'ArrowDown', init);

      expect(field.executeCommand).not.toHaveBeenCalled();
    }
  });

  it('leaves other keys alone', () => {
    const { field } = fakeField(3);
    trackVerticalMoves(field);

    press(field, 'ArrowRight');
    press(field, 'Tab');

    expect(field.executeCommand).not.toHaveBeenCalled();
  });

  it('stops listening once torn down', () => {
    const { field } = fakeField(3);
    const stop = trackVerticalMoves(field);

    stop();
    press(field, 'ArrowDown');

    expect(field.executeCommand).not.toHaveBeenCalled();
  });

  it('does nothing without a field', () => {
    expect(() => trackVerticalMoves(undefined)()).not.toThrow();
  });
});
