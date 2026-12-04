/**
 * Up and Down inside an answer block.
 *
 * In a read-only field with answer blocks (MathLive prompts), MathLive moves the caret up or down
 * only to a branch that holds a prompt: from one block to another one under an authored fraction
 * bar. A fraction typed inside a block holds no prompt, so Up from its denominator does nothing
 * and Down from its numerator leaves the field. An editable field moves between them, as
 * MathQuill did in both.
 *
 * Where the move stays inside the caret's block, the field's prompts are locked while MathLive's
 * own `moveUp` / `moveDown` runs. With no editable prompt left, MathLive moves as in an editable
 * field: to the nearest atom across the bar, with its usual announcement. Every other Up and
 * Down is left to MathLive, including its `move-out` event where there is nowhere to go.
 */

/** A caret move, as MathLive's `moveUp` and `moveDown` make it. */
export type VerticalDirection = 'up' | 'down';

/** What MathLive's `getElementInfo(offset)` tells about the atom ending at caret `offset`. */
export type AtomInfo = { depth?: number; latex?: string } | undefined;

/** The parts of a `<math-field>` this module uses. */
export interface VerticalMoveField {
  readonly readOnly: boolean;
  readonly mode?: string;
  readonly selection: { readonly ranges: readonly (readonly [number, number])[] };
  getElementInfo(offset: number): AtomInfo;
  getPrompts(): string[];
  getPromptRange(id: string): [number, number];
  getPromptState(id: string): [string | undefined, boolean | undefined];
  setPromptState(id: string, state: undefined, locked: boolean): void;
  executeCommand(command: string): boolean;
  addEventListener(type: 'keydown', listener: (event: KeyboardEvent) => void, capture: boolean): void;
  removeEventListener(type: 'keydown', listener: (event: KeyboardEvent) => void, capture: boolean): void;
}

// `\frac`, `\dfrac`, `\cfrac`, `\binom`, ...: a numerator branch over a denominator branch.
const FRACTION = /^\\(?:[dtc]?frac|[dt]?binom)(?![a-zA-Z])/;
// `\begin{bmatrix}...`: MathLive moves between its rows, or reports that there is no row to go to.
const ARRAY = /^\\begin\{/;
// `\sqrt{x}`, `\sqrt[3]{x}`: the index, when there is one, is the first branch.
const ROOT = /^\\sqrt(?![a-zA-Z])/;
// `^2`, `_1`: a script, which MathLive's vertical move passes through to the structure around it.
const SCRIPT = /^[\^_]/;
// `\sum_{i}^{n}`, `\int_{a}^{b}`, `\lim_{x\to 0}`: a symbol that carries its own scripts.
const SCRIPTED_SYMBOL = /^\\[a-zA-Z]+\s*(?:\\(?:no|display)?limits\s*)?[\^_]/;

/**
 * What MathLive's vertical move makes of branch `index` of the `count` branches owned by an atom
 * whose latex is `kind`: `above` or `below`, the only branches it can stop at, or `through` for a
 * body or a script, which it walks past. Undefined for any other atom with several branches, such
 * as `\overset`, which may hold an above or below branch.
 */
const branchName = (kind: string, index: number, count: number): 'above' | 'below' | 'through' | undefined => {
  if (FRACTION.test(kind)) {
    return count === 2 ? (index === 0 ? 'above' : 'below') : undefined;
  }

  // MathLive keeps a root's index in its `above` branch, before the radicand (its body).
  if (ROOT.test(kind)) {
    if (count > 2) {
      return undefined;
    }

    return count === 2 && index === 0 ? 'above' : 'through';
  }

  return SCRIPT.test(kind) || SCRIPTED_SYMBOL.test(kind) || count === 1 ? 'through' : undefined;
};

/**
 * Whether MathLive's vertical move from `position`, once the prompts are locked, stays inside the
 * answer block spanning `promptRange` (as `getPromptRange` gives it).
 *
 * The tree is recovered from `getElementInfo`, as in `selection.ts`: each branch opens with an
 * empty-latex atom, and the atom owning a branch takes the offset right after its branches.
 * MathLive walks up from the caret to the first `above` branch, for Down, or `below` branch, for
 * Up, or to the first matrix cell. The move stays inside the block when that walk stops inside it:
 *
 *  - at a numerator, for Down, or a denominator, for Up;
 *  - at a matrix cell, where MathLive moves between rows.
 *
 * A body, such as a root's radicand, and a script, such as an exponent or the limits of `\sum`,
 * are walked through, as MathLive does. Down from a root's index, or from an atom whose branches
 * this cannot name, is left to MathLive.
 *
 * Pure, so it can be tested without a browser.
 */
export function movesWithinPrompt(
  position: number,
  direction: VerticalDirection,
  info: (offset: number) => AtomInfo,
  promptRange: [number, number],
): boolean {
  const [promptStart, promptEnd] = promptRange;
  // Each lookup queries the field's DOM and serializes the atom, its subtree included.
  const seen = new Map<number, AtomInfo>();
  const atom = (i: number) => {
    if (!seen.has(i)) {
      seen.set(i, info(i));
    }

    return seen.get(i);
  };
  const depth = (i: number) => atom(i)?.depth ?? 0;
  const latex = (i: number) => atom(i)?.latex ?? '';
  const isBranchStart = (i: number, level: number) => depth(i) === level && latex(i) === '';

  if (position < promptStart || position > promptEnd) {
    return false;
  }

  let offset = position;
  let level = depth(offset);

  while (level > 0) {
    let start = offset;

    while (start > promptStart && !isBranchStart(start, level)) {
      start -= 1;
    }

    let owner = offset + 1;

    while (owner <= promptEnd && depth(owner) >= level) {
      owner += 1;
    }

    // The branch is the block's own: there is nothing across a bar inside it.
    if (owner > promptEnd || depth(owner) !== level - 1 || !isBranchStart(start, level)) {
      return false;
    }

    const branches: number[] = [];

    for (let i = owner - 1; i >= promptStart && depth(i) >= level; i -= 1) {
      if (isBranchStart(i, level)) {
        branches.unshift(i);
      }
    }

    const kind = latex(owner);

    if (ARRAY.test(kind)) {
      return true;
    }

    const name = branchName(kind, branches.indexOf(start), branches.length);

    if (!name) {
      return false;
    }

    // Where MathLive's walk stops: across a fraction bar, or a root's index with nothing below it.
    if (name === (direction === 'down' ? 'above' : 'below')) {
      return FRACTION.test(kind);
    }

    offset = owner;
    level -= 1;
  }

  return false;
}

/** The prompt whose range holds `position`, if any. */
const promptAt = (mathField: VerticalMoveField, position: number) =>
  (mathField.getPrompts() || []).find((id) => {
    const range = mathField.getPromptRange(id);

    return !!range && position >= range[0] && position <= range[1];
  });

/**
 * Run MathLive's own vertical move with every prompt locked, then restore their locks.
 *
 * A move renders the field at once, prompts still locked, and an atom inside a locked prompt is
 * rendered without the id MathLive finds it by. The next move, before the frame's render, could
 * not find the caret's atom and threw. Rendering again once the locks are back restores the ids:
 * `scrollIntoView` renders a field with a change pending, as unlocking leaves it.
 */
const moveWithPromptsLocked = (mathField: VerticalMoveField, command: 'moveUp' | 'moveDown') => {
  const prompts = mathField.getPrompts() || [];
  const locked = prompts.map((id) => !!mathField.getPromptState(id)[1]);

  prompts.forEach((id) => {
    mathField.setPromptState(id, undefined, true);
  });

  try {
    mathField.executeCommand(command);
  } finally {
    prompts.forEach((id, i) => {
      mathField.setPromptState(id, undefined, locked[i]);
    });

    mathField.executeCommand('scrollIntoView');
  }
};

const DIRECTIONS: Record<string, VerticalDirection> = { ArrowUp: 'up', ArrowDown: 'down' };

/**
 * Where MathLive's `moveUp` / `moveDown` moves from: it collapses a selection first, to its start
 * for Up and its end for Down. The caret on an empty slot (`\placeholder{}`) is such a selection,
 * one atom wide, as typing `/` or a keypad fraction key leaves it.
 */
const caretFor = (field: VerticalMoveField, direction: VerticalDirection): number | undefined => {
  const ranges = field.selection?.ranges ?? [];

  if (ranges.length !== 1) {
    return undefined;
  }

  const [anchor, focus] = ranges[0];

  return direction === 'up' ? Math.min(anchor, focus) : Math.max(anchor, focus);
};

/**
 * Let Up and Down move across a fraction (or between matrix rows) typed inside an answer block of
 * a read-only `<math-field>`, as they do in an editable one. See the module comment.
 *
 * @returns A function that removes the listener.
 */
export function trackVerticalMoves(mathField: VerticalMoveField | null | undefined): () => void {
  if (!mathField || typeof mathField.addEventListener !== 'function') {
    return () => {};
  }

  const field = mathField;

  const onKeyDown = (event: KeyboardEvent) => {
    const direction = DIRECTIONS[event.key];

    if (
      !direction ||
      event.defaultPrevented ||
      event.isComposing ||
      event.shiftKey ||
      event.altKey ||
      event.ctrlKey ||
      event.metaKey ||
      // In LaTeX mode the arrows pick an autocomplete suggestion.
      field.mode === 'latex' ||
      !field.readOnly
    ) {
      return;
    }

    const position = caretFor(field, direction);
    const prompt = position === undefined ? undefined : promptAt(field, position);

    if (
      position === undefined ||
      !prompt ||
      !movesWithinPrompt(position, direction, (i) => field.getElementInfo(i), field.getPromptRange(prompt))
    ) {
      return;
    }

    // Before MathLive's keyboard input, inside the shadow root, sees the key: it ignores a
    // keystroke whose default is prevented. The key still reaches the listeners around the field.
    event.preventDefault();
    moveWithPromptsLocked(field, direction === 'up' ? 'moveUp' : 'moveDown');
  };

  field.addEventListener('keydown', onKeyDown, true);

  return () => field.removeEventListener('keydown', onKeyDown, true);
}
