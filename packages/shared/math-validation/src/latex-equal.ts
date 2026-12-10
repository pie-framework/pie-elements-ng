import { LatexToAst, latex_rules, whitespace_rule } from './conversion/latex-to-ast.js';
import lexer from './conversion/lexer.js';
import { AstToMathJs } from './conversion/ast-to-mathjs.js';
import { isMathEqual as isSymbolicEqual } from './symbolic/index.js';
import { isMathEqual as isLiteralEqual } from './literal/index.js';
import { differenceIsTooGreat } from './difference.js';
import { compareArithmetic, compareNumbers } from './value.js';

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

export const latexEqual = (a: Latex, b: Latex, opts: Opts): boolean => {
  if (!a || !b) {
    return false;
  }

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

  if (differenceIsTooGreat(al, bl)) {
    return false;
  }

  const amo = atm.convert(al);

  const bmo = atm.convert(bl);

  if (opts.mode === 'literal') {
    return isLiteralEqual(amo, bmo, opts.literal);
  } else {
    return isSymbolicEqual(amo, bmo);
  }
};
