/**
 * Typed shortcuts and the ± sign (PIE-1830).
 *
 * The MathLive editor turns `pi`, `!=` and `+-` into `\pi`, `\ne` and `\pm` as they are typed.
 * MathQuill kept the characters, and keys authored with it hold them: `2pi`, `x!=3`, `x=+-3`. The
 * parser reads those as p times i, a factorial, and plus minus, so the answer typed in MathLive
 * scored as wrong against them.
 */

const isLetter = (char: string) => (char >= 'a' && char <= 'z') || (char >= 'A' && char <= 'Z');

const SHORTCUTS = new Map([
  ['pi', 'pi'],
  ['!=', 'ne'],
  ['+-', 'pm'],
]);

// Commands whose braced argument is text or a name, not math: MathLive applies no shortcut there, and
// the letters of `\text{spin}` or `\begin{pmatrix}` are not a product.
const NAME_ARGUMENT = new Set([
  'text',
  'textrm',
  'textit',
  'textbf',
  'textsf',
  'texttt',
  'textnormal',
  'textup',
  'mbox',
  'operatorname',
  'mathrm',
  'begin',
  'end',
  'color',
  'textcolor',
]);

/** The index after the braced group that starts at `start`, past any spaces; `start` when none does. */
const afterGroup = (latex: string, start: number): number => {
  let i = start;
  while (latex.charAt(i) === ' ') i++;
  if (latex.charAt(i) !== '{') {
    return start;
  }
  let depth = 0;
  for (; i < latex.length; i++) {
    const char = latex.charAt(i);
    if (char === '\\') {
      i++;
    } else if (char === '{') {
      depth++;
    } else if (char === '}' && --depth === 0) {
      return i + 1;
    }
  }
  return latex.length;
};

/**
 * The latex with typed `pi`, `!=` and `+-` written as `\pi`, `\ne` and `\pm`, as MathLive saves them.
 * A command that a letter follows takes a space, so `pir^{2}` reads `\pi r^{2}`.
 *
 * Command names are kept whole (`\varpi`, `\!`), and so is the argument of a text, name, environment
 * or colour command (`\text{}`, `\operatorname{}`, `\begin{}`, `\color{}`). One pass, so the time is
 * linear in the length.
 */
export const typedAsCommands = (latex: string): string => {
  let out = '';
  let i = 0;
  while (i < latex.length) {
    const char = latex.charAt(i);
    if (char === '\\') {
      let end = i + 1;
      if (isLetter(latex.charAt(end))) {
        while (isLetter(latex.charAt(end))) end++;
        if (NAME_ARGUMENT.has(latex.slice(i + 1, end))) {
          end = afterGroup(latex, end);
        }
      } else if (end < latex.length) {
        // A one-character command: `\!`, `\{`, or the `\\` line break.
        end++;
      }
      out += latex.slice(i, end);
      i = end;
      continue;
    }
    const command = SHORTCUTS.get(latex.slice(i, i + 2));
    if (command) {
      out += `\\${command}${isLetter(latex.charAt(i + 2)) ? ' ' : ''}`;
      i += 2;
      continue;
    }
    out += char;
    i++;
  }
  return out;
};

// `\pm` and `\mp`. A `\\` line break is matched first and kept, so the letters after it (`\\pm`) are
// not read as a command.
const SIGN = /\\\\|\\(pm|mp)(?![a-zA-Z])/g;

/**
 * The two readings of an expression with `\pm` or `\mp`: the upper signs (`\pm` as `+`, `\mp` as
 * `-`) and the lower signs. `undefined` when it has neither sign.
 *
 * The parser reads `\pm` as a variable named `pm`, so `x=\pm3` matched `x=\pm4`. The upper signs go
 * together, as in a ± b ∓ c.
 */
export const plusMinusReadings = (latex: string): [string, string] | undefined => {
  const reading = (pm: string, mp: string) =>
    latex.replace(SIGN, (match, sign?: string) =>
      sign === 'pm' ? pm : sign === 'mp' ? mp : match
    );
  const upper = reading('+', '-');
  const lower = reading('-', '+');
  // The readings differ where the first sign is.
  return upper === lower ? undefined : [upper, lower];
};
