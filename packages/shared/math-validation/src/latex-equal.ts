import { LatexToAst, latex_rules, whitespace_rule } from './conversion/latex-to-ast.js';
import lexer from './conversion/lexer.js';
import { AstToMathJs } from './conversion/ast-to-mathjs.js';
import { isMathEqual as isSymbolicEqual } from './symbolic/index.js';
import { isMathEqual as isLiteralEqual } from './literal/index.js';
import { differenceIsTooGreat } from './difference.js';
import { compareArithmetic, compareNumbers } from './value.js';
import { plusMinusReadings, typedAsCommands } from './typed-shortcuts.js';

import type { Latex, Opts } from './options.js';

const lta = new LatexToAst();
const atm = new AstToMathJs();

// The relation signs, as the lexer names them. Several have more than one spelling: `<` and `\lt`,
// `\ne`, `\neq` and `≠`.
const RELATIONS = new Set(['=', 'NE', '<', '>', 'LE', 'GE', '≈', '≉', '≃', '~', '≁', '≅', '≆']);
const signs = new lexer(latex_rules, whitespace_rule);

/**
 * The sign, when the latex is one relation sign and nothing else: `<` and `\lt` both give `<`.
 *
 * A sign alone, the answer to "3 _ 5", is not an expression the parser can read, so only the exact
 * text used to match it: the MathLive keypad stored `\lt` for the sign typed as `<`, and that
 * answer scored as wrong (PIE-1789).
 */
const loneRelation = (latex: Latex): string | undefined => {
  signs.set_input(latex);
  const { token_type } = signs.advance();
  if (!RELATIONS.has(token_type)) {
    return undefined;
  }
  return signs.advance().token_type === 'EOF' ? token_type : undefined;
};

const DELIMITERS: Record<string, string> = {
  lbrack: '[',
  rbrack: ']',
  lbrace: '\\{',
  rbrace: '\\}',
};

// The commands, with the spaces after them, which TeX skips. A `\\` line break is matched first and
// kept, so the letters after it (`\\lbrack`) are not read as a command.
const DELIMITER_COMMAND = /\\\\|\\(lbrack|rbrack|lbrace|rbrace)(?![a-zA-Z])\s*/g;

// U+2212, the minus sign of pasted text, which the parser reads as `-`.
const MINUS_SIGN = /\u2212/g;

/**
 * The latex with `\lbrack`, `\rbrack`, `\lbrace` and `\rbrace` written as `[`, `]`, `\{` and `\}`,
 * and the minus sign U+2212 as `-`.
 *
 * The MathLive editor writes the delimiters typed as `[`, `]`, `{` and `}` as commands, so `[-3,2)`
 * is saved as `\left\lbrack-3,2\right)` where MathQuill saved `\left[-3,2\right)` (PIE-1827). An
 * interval or a set is not converted for comparison and matches only as the exact text, so the
 * correct interval typed in MathLive scored as wrong. For the same reason the minus sign is written
 * one way: the text of a set with a pasted U+2212 would differ from its key.
 */
const plainDelimiters = (latex: Latex): Latex =>
  // Untyped callers can pass another value, which reaches the comparisons as before.
  typeof latex === 'string'
    ? latex
        .replace(DELIMITER_COMMAND, (match, name?: string) => (name ? DELIMITERS[name] : match))
        .replace(MINUS_SIGN, '-')
    : latex;

const compare = (a: Latex, b: Latex, opts: Opts): boolean => {
  if (a === b) {
    return true;
  }

  const sign = loneRelation(a);
  const otherSign = sign === undefined ? undefined : loneRelation(b);
  if (sign !== undefined && otherSign !== undefined) {
    return sign === otherSign;
  }

  if (opts.mode === 'literal' && opts.literal?.compareNumbersByValue) {
    const byValue = compareNumbers(a, b);
    if (byValue !== undefined) {
      return byValue;
    }
  }

  if (opts.mode === 'symbolic') {
    const exact = compareArithmetic(a, b);
    if (exact !== undefined) {
      return exact;
    }
  }

  const al = lta.convert(a);
  const bl = lta.convert(b);

  // Literal answers match only when they are close in size, so a pair far apart is a quick no. The
  // symbolic mode can match a longer form with a shorter one, as a product written out and the same
  // product in factors, so there the size doesn't decide: such a pair is compared like any other, with
  // less work allowed.
  const lopsided = differenceIsTooGreat(al, bl);

  if (lopsided && opts.mode === 'literal') {
    return false;
  }

  let amo: ReturnType<typeof atm.convert>;
  let bmo: ReturnType<typeof atm.convert>;

  try {
    amo = atm.convert(al);
    bmo = atm.convert(bl);
  } catch (error) {
    // Notation the symbolic mode doesn't read, as f'(x), throws here. A pair far apart in size stays
    // the quick no it was before its size stopped deciding, so a caller that compares one answer with
    // several in a row, as math-templated does, still reaches the others.
    if (lopsided) {
      return false;
    }
    throw error;
  }

  if (opts.mode === 'literal') {
    return isLiteralEqual(amo, bmo, opts.literal);
  }

  return isSymbolicEqual(amo, bmo, { lopsided });
};

export const latexEqual = (typedA: Latex, typedB: Latex, opts: Opts): boolean => {
  if (!typedA || !typedB) {
    return false;
  }

  // The delimiters first, then the typed shortcuts: `\lbrack2pi,3pi\rbrack` becomes `[2\pi,3\pi]`.
  // Untyped callers can pass another value, which reaches the comparisons as before.
  const a = typeof typedA === 'string' ? typedAsCommands(plainDelimiters(typedA)) : typedA;
  const b = typeof typedB === 'string' ? typedAsCommands(plainDelimiters(typedB)) : typedB;

  // Any mode but literal compares symbolically, as in `compare`.
  if (opts.mode !== 'literal' && a !== b && typeof a === 'string' && typeof b === 'string') {
    const readingsA = plusMinusReadings(a);
    const readingsB = plusMinusReadings(b);
    if (readingsA || readingsB) {
      const [upperA, lowerA] = readingsA ?? [a, a];
      const [upperB, lowerB] = readingsB ?? [b, b];
      try {
        return (
          (compare(upperA, upperB, opts) && compare(lowerA, lowerB, opts)) ||
          (compare(upperA, lowerB, opts) && compare(lowerA, upperB, opts))
        );
      } catch {
        // A sign the parser can't read as `+` or `-`, as in an unfinished `x\pm`: compare as before.
      }
    }
  }

  return compare(a, b, opts);
};
