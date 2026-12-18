import type { MathInlineResponse, MathInlineStoredAlternate } from '../types.js';

export const ResponseTypes = {
  advanced: 'Advanced Multi',
  simple: 'Simple',
} as const;

/** The LaTeX of an alternate, which some stored content holds as `{ answer, id }` */
export const alternateLatex = (alternate: string | MathInlineStoredAlternate | undefined): string => {
  if (typeof alternate === 'string') {
    return alternate;
  }
  return typeof alternate?.answer === 'string' ? alternate.answer : '';
};

/** A response's answer, then the LaTeX of each of its alternates */
export const acceptedAnswers = (response: MathInlineResponse): string[] => [
  response.answer,
  ...Object.values(response.alternates || {}).map(alternateLatex),
];

/** An operator name made of letters: `\operatorname{\mathrm{cm}}` or `\operatorname{ch}`. */
const LETTERS_OPERATOR_NAME = /\\operatorname\{(?:\\mathrm\{([A-Za-z]+)\}|([A-Za-z]+))\}/g;

const isLetter = (char: string) => (char >= 'a' && char <= 'z') || (char >= 'A' && char <= 'Z');

/** Whether `latex` ends in a control word such as `\pi` just before `index`, so letters there would join it. */
const endsInControlWord = (latex: string, index: number): boolean => {
  let start = index;
  while (start > 0 && isLetter(latex.charAt(start - 1))) start--;
  let backslashes = 0;
  while (latex.charAt(start - 1 - backslashes) === '\\') backslashes++;

  return start < index && backslashes % 2 === 1;
};

/**
 * LaTeX with each operator name of letters written as its letters (PIE-1828). The MathLive editor
 * saves units after a number, and `ch` and `th` inside words, as operator names: typing `5cm` saves
 * `5\operatorname{\mathrm{cm}}`. MathQuill saved the letters, and keys from it hold them. After a
 * control word the letters take a space, so that `\pi` and `cm` do not become `\picm`.
 */
export const operatorNamesAsLetters = (latex: string): string =>
  latex.replace(
    LETTERS_OPERATOR_NAME,
    (_match, upright: string | undefined, plain: string | undefined, offset: number, whole: string) => {
      const letters = upright ?? plain ?? '';

      return endsInControlWord(whole, offset) ? ` ${letters}` : letters;
    },
  );
