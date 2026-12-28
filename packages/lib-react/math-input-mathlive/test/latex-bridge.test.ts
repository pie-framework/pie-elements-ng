import { describe, it, test, expect } from 'vitest';
import { divide } from '../src/keys/basic-operators';
import { perpindicular as perpendicular } from '../src/keys/geometry';
import { xOverBlank } from '../src/keys/fractions';
import { lessThan, greaterThan } from '../src/keys/comparison';
import { notEqual } from '../src/keys/misc';
import {
  toMathLive,
  toFieldValue,
  fromMathLive,
  fieldIds,
  fieldTemplate,
  fieldValues,
  fillFields,
  inlineFields,
  copiedAnswer,
  braceArguments,
  toAccessibleLatex,
  keyToAction,
  toNativeCommands,
  toCanonicalCommands,
  MATHQUILL_ALIASES,
  NEWLINE_EMBED,
  DEFAULT_FIELD_ID,
  answerBlockLatex,
  answerFieldLatex,
  loadableAnswer,
  dropDanglingBackslashes,
  withTypedTildes,
  withVisibleEmptySlots,
} from '../src/latex-bridge';

describe('latex-bridge', () => {
  describe('backslashes with no command', () => {
    it.each([
      ['\\', ''],
      ['90\\', '90'],
      ['\\\\\\', '\\\\'],
      ['\\frac{1}{4\\}', '\\frac{1}{4}'],
      ['\\frac{1\\}{4}', '\\frac{1}{4}'],
      ['\\sqrt{\\frac{1}{4\\}}', '\\sqrt{\\frac{1}{4}}'],
      ['\\frac{1\\}{4\\}', '\\frac{1}{4}'],
      ['\\frac{\\{2\\}}{4\\}', '\\frac{\\{2\\}}{4}'],
      ['\\frac{1}{', '\\frac{1}{}'],
      ['\\frac{9\\}}{4', '\\frac{9\\}}{4}'],
      ['\\left(9\\\\right)', '\\left(9\\right)'],
      ['\\frac{\\left\\lbrack9\\\\right\\rbrack}{2}', '\\frac{\\left\\lbrack9\\right\\rbrack}{2}'],
      ['\\left(\\left(9\\\\right)\\\\right)', '\\left(\\left(9\\right)\\right)'],
      ['9\\\\left(5\\right)', '9\\left(5\\right)'],
      ['9\\\\left(5\\\\right)', '9\\left(5\\right)'],
      ['\\left(\\rightarrow9\\\\right)', '\\left(\\rightarrow9\\right)'],
      ['9\\\\begin{matrix}a\\\\ b\\end{matrix}', '9\\begin{matrix}a\\\\ b\\end{matrix}'],
      ['\\begin{bmatrix} & \\\\  & 9\\\\end{bmatrix}', '\\begin{bmatrix} & \\\\  & 9\\end{bmatrix}'],
      ['\\begin{matrix}9\\\\left(3\\right)\\end{matrix}', '\\begin{matrix}9\\left(3\\right)\\end{matrix}'],
      ['\\begin{matrix}9\\\\frac{1}{2} & 2\\\\ 3 & 4\\end{matrix}', '\\begin{matrix}9\\frac{1}{2} & 2\\\\ 3 & 4\\end{matrix}'],
      ['\\begin{matrix}9\\\\text{ab} & 2\\end{matrix}', '\\begin{matrix}9\\text{ab} & 2\\end{matrix}'],
      ['\\left\\{9\\\\right\\}', '\\left\\{9\\right\\}'],
      ['9\\\\%', '9\\%'],
      ['\\left|9\\\\right|', '\\left|9\\right|'],
      ['\\left[9\\\\right]', '\\left[9\\right]'],
      ['9\\\\left|3\\right|', '9\\left|3\\right|'],
      ['9\\\\frac{1}{2}', '9\\frac{1}{2}'],
      ['9\\\\sqrt[3]{8}', '9\\sqrt[3]{8}'],
      ['9\\\\text{abc}', '9\\text{abc}'],
      ['9\\\\#5', '9\\#5'],
      ['9\\\\$5', '9\\$5'],
      ['x\\^', 'x^{}'],
      ['x\\^\\', 'x^{}'],
      ['9\\\\left[3\\right]', '9\\left[3\\right]'],
      ['9\\\\sqrt[10]{8}', '9\\sqrt[10]{8}'],
      ['9\\\\enclose{longdiv}{8}', '9\\enclose{longdiv}{8}'],
      ['9\\\\enclose{longdiv}[a]{8}', '9\\enclose{longdiv}[a]{8}'],
      ["\\text{\\'e", "\\text{\\'e}"],
      ['\\frac{x\\^}{2}', '\\frac{x^{}}{2}'],
      ['\\frac{x\\^\\}{2}', '\\frac{x^{}}{2}'],
      ['\\left(x\\^\\right)', '\\left(x^{}\\right)'],
      ['\\begin{matrix}x\\^& y\\^\\\\ 2\\end{matrix}', '\\begin{matrix}x^{}& y^{}\\\\ 2\\end{matrix}'],
      ['90\\4', '904'],
      ['x\\-3', 'x-3'],
      ['\\left(9\\=5\\right)', '\\left(9=5\\right)'],
      ['\\left(9\\^2\\right)', '\\left(9^2\\right)'],
      ['2\\(3+4)', '2(3+4)'],
      ['\\[2,3)', '[2,3)'],
      ['\\sqrt[3\\]{8}', '\\sqrt[3]{8}'],
      ["\\text{\\'e}\\=2", "\\text{\\'e}=2"],
      ['\\text{9\\', '\\text{9}'],
      ['x^{2\\+3}', 'x^{2+3}'],
      ['\\left\\{\\frac{1}{4\\}\\right\\}', '\\left\\{\\frac{1}{4}\\right\\}'],
      ['\\sqrt{\\left\\{1\\right\\}9\\}', '\\sqrt{\\left\\{1\\right\\}9}'],
      ['\\frac{44\\}{\\sqrt{4\\}\\{1\\}}', '\\frac{44}{\\sqrt{4}\\{1\\}}'],
      ['\\frac{\\sqrt{9\\}\\}{4\\}', '\\frac{\\sqrt{9}}{4}'],
      ['\\left(1\\right)\\\\left(2\\right)', '\\left(1\\right)\\left(2\\right)'],
      ['\\left(9\\\\right.', '\\left(9\\right.'],
      ['\\left(9\\\\right<', '\\left(9\\right<'],
      ['\\left(9\\\\right>', '\\left(9\\right>'],
      ['\\left(9\\\\right/', '\\left(9\\right/'],
      ['\\frac{x\\^ }{2}', '\\frac{x^{} }{2}'],
      ['\\begin{matrix}x\\^\\end{matrix}', '\\begin{matrix}x^{}\\end{matrix}'],
      ['x\\^\\rightarrow', 'x^\\rightarrow'],
      ['\\begin{matrix}1\\ & 2\\\\ 3\\ & 4\\end{matrix}', '\\begin{matrix}1 & 2\\\\ 3 & 4\\end{matrix}'],
      ['\\begin{matrix}1 & 2\\\\\\ 3 & 4\\end{matrix}', '\\begin{matrix}1 & 2\\\\ 3 & 4\\end{matrix}'],
      ['\\frac{\\{2\\}\\}{3}', '\\frac{\\{2\\}}{3}'],
      ['\\frac{1\\}+2\\}{3}', '\\frac{1\\}+2}{3}'],
      ['9\\\\cdot7', '9\\cdot7'],
      ['9\\\\pi', '9\\pi'],
      ['9\\\\le7', '9\\le7'],
      ['9\\\\log_2', '9\\log_2'],
      ['\\\\rightarrow', '\\rightarrow'],
      ['\\left(9\\\\rightarrow3\\right)', '\\left(9\\rightarrow3\\right)'],
      ['\\left(9\\\\leftarrow3\\right)', '\\left(9\\leftarrow3\\right)'],
      ['\\frac{9\\\\rbrace}{2}', '\\frac{9\\rbrace}{2}'],
      ['9\\\\~7', '9\\~7'],
      ['9\\\\\\~7', '9\\\\\\~7'],
      ['\\begin{matrix}1\\\\ 2\\end{matrix}\\\\pi', '\\begin{matrix}1\\\\ 2\\end{matrix}\\pi'],
      ['9\\\\begin{matrix}1\\end{matrix}\\\\pi', '9\\begin{matrix}1\\end{matrix}\\pi'],
      ['\\(x\\)', '(x)'],
    ])('are dropped from %s', (saved, repaired) => {
      expect(dropDanglingBackslashes(saved)).toEqual(repaired);
      expect(fromMathLive(saved)).toEqual(repaired);
    });

    it.each([
      '90\\ ',
      '\\{',
      '9\\}',
      '\\\\',
      '\\{1,2\\}',
      '\\frac{1}{4\\}}',
      '\\frac{\\left\\{1\\right.}{2}',
      '5}',
      '90',
      '\\left(9\\\\\\right)',
      '\\left(9\\ \\right)',
      '9\\\\right',
      '9\\\\pie',
      '9\\\\ \\pi',
      '\\begin{matrix}9\\\\pi\\end{matrix}',
      '\\begin{matrix}9\\\\~5\\end{matrix}',
      '\\begin{array}{l}a\\\\$5\\end{array}',
      '\\begin{matrix}1&2\\\\#&3\\end{matrix}',
      '\\text{a\\\\%5}',
      '\\text{9\\\\pi}',
      'AB\\~DE',
      '\\Delta',
      '9\\\\left[5]',
      '9\\\\sqrt[]',
      '9\\\\sqrt[3',
      '\\left(9\\\\sqrt[3]\\right)',
      '9\\\\enclose{longdiv}',
      '9\\\\frac5',
      '9\\\\frac{5}',
      '9\\\\frac{12}',
      '9\\\\dfrac{5}',
      '9\\\\tfrac{5}',
      'a\\\\right\\\\b',
      'a\\\\right\\ b',
      'a\\\\right\\left(3\\right)',
      'a\\\\right\\frac{1}{2}',
      '\\begin{array}{l}1\\\\\\frac{1}{2}\\end{array}',
      '\\begin{array}{l}1\\\\ab{2}\\end{array}',
      '9\\,5\\%\\ \\$\\|\\:\\;\\!\\>\\/\\#\\&\\_',
      '\\frac{9\\}}{4}',
      "\\textbf{\\'e}\\mbox{\\'e}\\hbox{\\'e}",
      "\\text{\\textbf{\\'e} \\(x\\) a\\-b}",
      '\\begin{array}{l}1\\\\2\\\\-3\\end{array}',
      '\\begin{matrix}a\\\\& b\\\\\\end{matrix}',
      '\\left(\\begin{matrix}a\\\\right\\end{matrix}\\right)',
      '\\begin{matrix}a\\\\left\\end{matrix}',
      'a\\\\right\\right)',
      'a\\\\right\\sqrt[3]{8}',
      '\\text{\\^}',
      '\\text{a\\ & b}',
      '\\begin{matrix}1\\  & 2\\\\ \\ 3 & 4\\end{matrix}',
    ])('leave %s as it is', (latex) => {
      expect(dropDanglingBackslashes(latex)).toEqual(latex);
    });

    it.each([
      ['\\displaylines{90\\ \\\\ 5}', '90\\embed{newLine}[]5'],
      ['\\displaylines{5\\\\ 90\\}', '5\\embed{newLine}[]90'],
      ['\\displaylines{\\frac{1}{4\\} \\\\ \\left(5\\\\right)}', '\\frac{1}{4}\\embed{newLine}[]\\left(5\\right)'],
      ['90\\\\placeholder{}', '90'],
      ['9\\\\answerBlock{r1}', '9\\embed{answerBlock}[r1]'],
      ['9\\\\placeholder[r1]{}', '9\\MathQuillMathField[r1]{}'],
      ['9\\\\frac12', '9\\frac{1}{2}'],
      ['9\\\\sqrt4', '9\\sqrt{4}'],
      ['9\\\\sqrt[\\placeholder{}]\\placeholder{}', '9\\\\sqrt[]'],
      ['9\\\\%response\\%', '9\\%response\\%'],
    ])('are dropped from %s when it is saved', (latex, saved) => {
      expect(fromMathLive(latex)).toEqual(saved);
    });

    it.each([
      '\\begin{matrix}1\\ & 2\\\\ 3\\ & 4\\end{matrix}',
      '\\begin{matrix}1 & 2\\\\\\ 3 & 4\\end{matrix}',
    ])('are told from the spaces at the edge of a cell when %s is loaded', (saved) => {
      expect(loadableAnswer(saved)).toEqual(saved);
      expect(toFieldValue(saved)).toEqual(saved);
      expect(answerFieldLatex('r1', saved)).toEqual(`\\MathQuillMathField[r1]{${saved}}`);
    });

    it('are dropped from long latex without rescanning it', () => {
      const n = 100_000;

      expect(dropDanglingBackslashes(`${'\\'.repeat(n)}x`)).toHaveLength(n + 1);
      expect(dropDanglingBackslashes('{4\\}'.repeat(n))).toEqual('{4}'.repeat(n));
      expect(dropDanglingBackslashes('\\text{'.repeat(n))).toHaveLength(7 * n);
      expect(dropDanglingBackslashes('\\left(9\\\\right)'.repeat(n))).toEqual('\\left(9\\right)'.repeat(n));
    });

    it('leave the answer fields around them readable', () => {
      const latex = `${answerFieldLatex('r1', '90\\')}+${answerFieldLatex('r2', '\\frac{1}{4\\}')}=${answerFieldLatex('r3')}`;

      expect(fieldValues(latex)).toEqual({ r1: '90', r2: '\\frac{1}{4}', r3: '' });
      expect(answerBlockLatex('r1', '90\\')).toEqual(answerBlockLatex('r1', '90'));
      expect(answerBlockLatex('r1', '\\left(9\\\\right)')).toEqual(answerBlockLatex('r1', '\\left(9\\right)'));
    });

    it.each([
      ['\\left(9\\~A\\right)', '\\left(9\\~{}A\\right)'],
      ['\\frac{9\\~}{2}', '\\frac{9\\~{}}{2}'],
      ['9\\~\\', '9\\~{}'],
      ['\\left(9\\~^2\\right)', '\\left(9\\~{}\u200b^2\\right)'],
      ['9\\~_{2}5', '9\\~{}\u200b_{2}5'],
      ["9\\~'", "9\\~{}\u200b'"],
      ['9\\\\~7', '9\\~{}7'],
    ])('load the typed ~ in %s so that what follows stays out of the accent, and save it unchanged', (saved, loaded) => {
      expect(answerFieldLatex('r1', saved)).toEqual(`\\MathQuillMathField[r1]{${loaded}}`);
      expect(answerFieldLatex('r1', loaded)).toEqual(answerFieldLatex('r1', saved));
      expect(answerBlockLatex('r1', saved)).toContain(`\\enspace ${loaded}}`);
      expect(fromMathLive(loaded)).toEqual(fromMathLive(saved));
      expect(fromMathLive(loaded)).not.toMatch(/\{\}|\u200b/);
    });

    it.each([
      ['\\(x^2\\)+\\[y\\]', '\\(x^2\\)+\\[y\\]'],
      ['2\\(3+4)\\(x\\)', '2\\(3+4)(x\\)'],
      ['\\(x\\)+\\(3+4)', '\\(x\\)+(3+4)'],
      ['\\[2,3\\)', '[2,3)'],
      ['x\\)+\\(y', 'x)+(y'],
      ['\\text{\\(x\\)}\\(3', '\\text{\\(x\\)}(3'],
    ])('keep a pair of math delimiters in the item text %s', (latex, value) => {
      expect(toFieldValue(latex, true)).toEqual(value);
    });

    it.each([[5, '5'], [0, '0'], [undefined, ''], [null, '']])('load an answer stored as %s', (saved, shown) => {
      expect(loadableAnswer(saved)).toEqual(shown);
    });

    it('do not save the zero-width space a typed ~ is loaded with', () => {
      expect(fromMathLive('9\u200b^2')).toEqual('9^2');
      expect(fromMathLive('\\frac{9\u200b^2}{\u200b}')).toEqual('\\frac{9^2}{}');
    });

    it.each(['9\\~A', '9\\~^2'])('do not mark the empty argument of the typed ~ in %s as a slot', (saved) => {
      const block = answerBlockLatex('r1', saved);

      expect(withVisibleEmptySlots(block)).toEqual(block);
    });

    it.each(['\\text{\\~n}', '\\text{\\~{}}', '\\~{n}', '9\\\\\\text{\\~A}'])('keep the ~ in %s', (latex) => {
      expect(answerFieldLatex('r1', latex)).toEqual(`\\MathQuillMathField[r1]{${latex}}`);
      expect(fromMathLive(latex)).toEqual(latex);
    });
  });

  describe('a typed ~ inside MathLive', () => {
    it.each([
      ['1\\~2', '1\\typedTilde 2'],
      ['1\\~^2', '1\\typedTilde ^2'],
      ['1\\~\\frac{2}{7}', '1\\typedTilde \\frac{2}{7}'],
      ['x\\~', 'x\\typedTilde '],
    ])('goes into the field from %s as %s, and back', (stored, value) => {
      expect(toFieldValue(stored)).toEqual(value);
      expect(fromMathLive(value)).toEqual(stored);
    });

    it('is drawn as a tilde in a response area', () => {
      expect(withTypedTildes(loadableAnswer('1\\~^2'))).toEqual('1\\typedTilde ^2');
      expect(withTypedTildes('\\text{\\~n}')).toEqual('\\text{\\~n}');
    });
  });

  describe('toMathLive', () => {
    it('passes plain latex through', () => {
      expect(toMathLive('\\frac{1}{2}')).toEqual('\\frac{1}{2}');
    });

    it('handles empty/nullish', () => {
      expect(toMathLive('')).toEqual('');
      expect(toMathLive(undefined)).toEqual('');
      expect(toMathLive(null)).toEqual('');
    });

    it('converts a newLine embed to a multiline environment', () => {
      expect(toMathLive(`a${NEWLINE_EMBED}b`)).toEqual('\\displaylines{a \\\\ b}');
    });

    it('converts multiple newLine embeds', () => {
      expect(toMathLive(`a${NEWLINE_EMBED}b${NEWLINE_EMBED}c`)).toEqual('\\displaylines{a \\\\ b \\\\ c}');
    });

    it('converts MathQuill answer blocks to placeholders', () => {
      expect(toMathLive('x=\\MathQuillMathField[r1]{}')).toEqual('x=\\placeholder[r1]{}');
    });

    it('preserves answer block content', () => {
      expect(toMathLive('\\MathQuillMathField[r2]{7}')).toEqual('\\placeholder[r2]{7}');
    });

    it('defaults an unnamed answer block id', () => {
      expect(toMathLive('\\MathQuillMathField[]{}')).toEqual(`\\placeholder[${DEFAULT_FIELD_ID}]{}`);
    });

    it('handles answer blocks and newlines together', () => {
      expect(toMathLive(`\\MathQuillMathField[r1]{}${NEWLINE_EMBED}x`)).toEqual(
        '\\displaylines{\\placeholder[r1]{} \\\\ x}',
      );
    });
  });

  describe('response areas', () => {
    it('maps the stored answerBlock embed to the answerBlock macro and back', () => {
      const stored = 'x+\\embed{answerBlock}[r1]=\\embed{answerBlock}[r2]';

      expect(toMathLive(stored)).toEqual('x+\\answerBlock{r1}=\\answerBlock{r2}');
      expect(fromMathLive(toMathLive(stored))).toEqual(stored);
    });

    it('keeps a response area inside a multiline template', () => {
      const stored = `\\embed{answerBlock}[r1]${NEWLINE_EMBED}y`;

      expect(fromMathLive(toMathLive(stored))).toEqual(stored);
    });

    it('draws an answer inside a box tagged with the response id', () => {
      expect(answerBlockLatex('r1', '12')).toEqual(
        '\\htmlData{answer-block=r1}{\\boxed{\\htmlData{answer-block-index=r1}{\\textsf{R}}\\enspace 12}}',
      );
    });

    it('keeps the box open for an empty answer', () => {
      expect(answerBlockLatex('r1', '')).toContain('\\phantom{0}');
    });

    it('breaks a multiline answer inside the box, not across it', () => {
      const latex = answerBlockLatex('r1', `a${NEWLINE_EMBED}b`);

      expect(latex).toContain('\\begin{array}{l}a \\\\ b\\end{array}');
      expect(toMathLive(`x=${latex}`)).toEqual(`x=${latex}`);
    });
  });

  describe('answer fields holding nested groups', () => {
    const stored = 'x=\\MathQuillMathField[r1]{\\frac{1}{2}}+\\MathQuillMathField[r2]{x^{2}}';

    it('converts a filled field to a prompt and back', () => {
      expect(toMathLive(stored)).toEqual('x=\\placeholder[r1]{\\frac{1}{2}}+\\placeholder[r2]{x^{2}}');
      expect(fromMathLive(toMathLive(stored))).toEqual(stored);
    });

    it('finds the field ids', () => {
      expect(fieldIds(stored)).toEqual(['r1', 'r2']);
    });

    it('reads a field whose answer has a line break', () => {
      expect(fieldIds(`\\MathQuillMathField[r1]{a${NEWLINE_EMBED}b}`)).toEqual(['r1']);
    });

    it('ignores escaped braces when matching the group', () => {
      expect(toMathLive('\\MathQuillMathField[r1]{\\{x\\}}')).toEqual('\\placeholder[r1]{\\{x\\}}');
    });
  });

  describe('dollar signs', () => {
    it('escapes a literal dollar, which MathLive would read as a math delimiter', () => {
      expect(toMathLive('$\\MathQuillMathField[r1]{}')).toEqual('\\$\\placeholder[r1]{}');
    });

    it('leaves an escaped dollar alone', () => {
      expect(toMathLive('\\$5')).toEqual('\\$5');
    });
  });

  describe('line breaks inside a group', () => {
    it('turns the blank lines of a print field into a one-column array', () => {
      expect(toMathLive(`\\MathQuillMathField[r1]{a${NEWLINE_EMBED}b}`)).toEqual(
        '\\placeholder[r1]{\\begin{array}{l}a \\\\ b\\end{array}}',
      );
    });

    it('still makes top-level breaks displaylines rows', () => {
      expect(toMathLive(`x${NEWLINE_EMBED}\\MathQuillMathField[r1]{a${NEWLINE_EMBED}b}`)).toEqual(
        '\\displaylines{x \\\\ \\placeholder[r1]{\\begin{array}{l}a \\\\ b\\end{array}}}',
      );
    });
  });

  describe('answer field values', () => {
    const stored = '$\\MathQuillMathField[r1]{\\frac{1}{2}}+\\MathQuillMathField[r2]{}';

    it('reads each answer by id', () => {
      expect(fieldValues(stored)).toEqual({ r1: '\\frac{1}{2}', r2: '' });
    });

    it('empties the answers to give the template', () => {
      expect(fieldTemplate(stored)).toEqual('$\\MathQuillMathField[r1]{}+\\MathQuillMathField[r2]{}');
    });

    it('fills the answers, keeping everything else as stored', () => {
      expect(fillFields(stored, { r2: '3' })).toEqual('$\\MathQuillMathField[r1]{\\frac{1}{2}}+\\MathQuillMathField[r2]{3}');
    });
  
    // MathQuill's latex() serialised a MathQuillMathField as its content only.
    it('inlines the answers without the field wrapper', () => {
      expect(inlineFields(stored, { r2: '3' })).toEqual('$\\frac{1}{2}+3');
      expect(inlineFields('x=\\MathQuillMathField[r1]{}', { r1: '2' })).toEqual('x=2');
      expect(inlineFields('x=\\MathQuillMathField[r1]{}', {})).toEqual('x=');
    });
  });

  // MathLive 0.110 drops the braces around single-digit arguments of typed
  // content; MathQuill stored them, and the scorer only parses braced arguments.
  describe('braceArguments', () => {
    test.each([
      ['\\frac12', '\\frac{1}{2}'],
      ['2\\frac12', '2\\frac{1}{2}'],
      ['9\\frac34', '9\\frac{3}{4}'],
      ['\\frac12x', '\\frac{1}{2}x'],
      ['\\dfrac12', '\\dfrac{1}{2}'],
      ['\\tfrac12', '\\tfrac{1}{2}'],
      ['\\sqrt2', '\\sqrt{2}'],
      ['\\sqrt[3]8', '\\sqrt[3]{8}'],
      ['x^{\\frac12}', 'x^{\\frac{1}{2}}'],
      ['\\frac{a}{\\sqrt2}', '\\frac{a}{\\sqrt{2}}'],
      ['\\sqrt{\\frac14}', '\\sqrt{\\frac{1}{4}}'],
      ['\\sqrt[\\frac12]x', '\\sqrt[\\frac{1}{2}]{x}'],
      ['\\frac{x}2', '\\frac{x}{2}'],
    ])('%s -> %s', (input, expected) => {
      expect(braceArguments(input)).toEqual(expected);
    });

    test.each([
      '\\frac{1}{2}',
      '\\frac {3}{7}',
      '\\frac{12}{34}',
      '\\sqrt[3]{8}',
      '\\frac{}{}',
      'x^2+\\log_2{8}',
      '\\begin{matrix}1&2\\\\3&4\\end{matrix}',
      '\\left|x\\right|',
      '\\text{m}',
      // MathQuill-only roots, still in stored content: the scorer reads them as roots.
      '\\sqrt(16)',
      '\\sqrt[4](16)',
      '\\sqrt\\left(x\\right)',
      '\\frac\\pi2',
      '',
    ])('leaves %s unchanged', (input) => {
      expect(braceArguments(input)).toEqual(input);
    });

    it('stops at a missing argument instead of taking what follows', () => {
      expect(braceArguments('\\frac1}')).toEqual('\\frac{1}}');
      expect(braceArguments('\\sqrt')).toEqual('\\sqrt');
      expect(braceArguments('{\\frac}')).toEqual('{\\frac}');
      expect(braceArguments('x\\')).toEqual('x\\');
    });

    it('is applied by fromMathLive, inside answer blocks too', () => {
      expect(fromMathLive('\\frac12')).toEqual('\\frac{1}{2}');
      expect(fromMathLive('x=\\placeholder[r1]{2\\frac12}')).toEqual('x=\\MathQuillMathField[r1]{2\\frac{1}{2}}');
    });
  });

  describe('toAccessibleLatex', () => {
    it('keeps the answer in an answer block and drops its label', () => {
      expect(toAccessibleLatex(`x+${answerBlockLatex('r1', '\\frac{1}{2}')}=3`)).toEqual('x+{{\\frac{1}{2}}}=3');
    });

    it('reads an empty response area as a blank', () => {
      expect(toAccessibleLatex('x+\\answerBlock{r1}')).toEqual('x+\\square');
    });

    it('leaves plain latex alone', () => {
      expect(toAccessibleLatex('\\frac12')).toEqual('\\frac12');
    });
  });

  describe('row separators that are not line breaks', () => {
    it('keeps a matrix row separator outside displaylines', () => {
      const matrix = '\\begin{bmatrix}&\\\\&\\end{bmatrix}';

      expect(fromMathLive(matrix)).toEqual(matrix);
    });

    it('keeps a matrix row separator inside a multiline expression', () => {
      const matrix = '\\begin{bmatrix}1\\\\2\\end{bmatrix}';

      expect(fromMathLive(`\\displaylines{${matrix} \\\\ y}`)).toEqual(`${matrix}${NEWLINE_EMBED}y`);
    });
  });

  describe('fromMathLive', () => {
    it('passes plain latex through', () => {
      expect(fromMathLive('\\frac{1}{2}')).toEqual('\\frac{1}{2}');
    });

    it('unwraps displaylines back to newLine embeds', () => {
      expect(fromMathLive('\\displaylines{a \\\\ b}')).toEqual(`a${NEWLINE_EMBED}b`);
    });

    it('converts placeholders back to MathQuill answer blocks', () => {
      expect(fromMathLive('x=\\placeholder[r1]{}')).toEqual('x=\\MathQuillMathField[r1]{}');
    });

    it('round-trips a newline document', () => {
      const stored = `a${NEWLINE_EMBED}b${NEWLINE_EMBED}c`;

      expect(fromMathLive(toMathLive(stored))).toEqual(stored);
    });

    it('round-trips an answer-block document', () => {
      const stored = 'x=\\MathQuillMathField[r1]{}+\\MathQuillMathField[r2]{3}';

      expect(fromMathLive(toMathLive(stored))).toEqual(stored);
    });

    // MathLive serialises empty slots as \placeholder{}, which MathJax (used by
    // @pie-lib/math-rendering for prompts/previews) renders as red error text.
    it('strips unnamed placeholders that MathLive adds', () => {
      expect(fromMathLive('\\longdiv{\\placeholder{}}')).toEqual('\\longdiv{}');
      expect(fromMathLive('\\frac{\\placeholder{}}{\\placeholder{}}')).toEqual('\\frac{}{}');
    });

    it('keeps content inside an unnamed placeholder', () => {
      expect(fromMathLive('\\sqrt{\\placeholder{7}}')).toEqual('\\sqrt{7}');
    });

    it('handles a bare \\placeholder with no argument', () => {
      expect(fromMathLive('\\longdiv{\\placeholder}')).toEqual('\\longdiv{}');
    });

    it('never leaks the token \\placeholder', () => {
      ['\\longdiv{\\placeholder{}}', '\\frac{\\placeholder{}}{x}', '\\placeholder{}'].forEach((l) => {
        expect(fromMathLive(l)).not.toContain('\\placeholder');
      });
    });

    it('still maps NAMED placeholders to answer blocks', () => {
      // named ones are answer blocks and must survive
      expect(fromMathLive('\\placeholder[r1]{}')).toEqual('\\MathQuillMathField[r1]{}');
    });

    it('round-trips answer blocks combined with newlines', () => {
      const stored = `\\MathQuillMathField[r1]{}${NEWLINE_EMBED}y`;

      expect(fromMathLive(toMathLive(stored))).toEqual(stored);
    });
  });

  // A MathLive macro serialises from the arguments it was created with, so text
  // typed inside its expansion never comes back out of getValue('latex').
  // Argument-taking pie commands must therefore become native constructs before
  // they reach a mathfield.
  describe('toNativeCommands', () => {
    it('expands \\longdiv to native \\enclose', () => {
      expect(toNativeCommands('\\longdiv{1234}')).toEqual('\\enclose{longdiv}{1234}');
      expect(toNativeCommands('\\longdiv{}')).toEqual('\\enclose{longdiv}{}');
    });

    it('expands \\overarc to native \\overparen', () => {
      expect(toNativeCommands('\\overarc{AB}')).toEqual('\\overparen{AB}');
    });

    it('expands \\abs to native \\left|..\\right|', () => {
      expect(toNativeCommands('\\abs{x}')).toEqual('\\left|x\\right|');
      expect(toNativeCommands('\\abs{}')).toEqual('\\left|\\right|');
    });

    it('handles nested braces inside \\abs', () => {
      expect(toNativeCommands('\\abs{\\frac{1}{2}}')).toEqual('\\left|\\frac{1}{2}\\right|');
    });

    it('handles several occurrences', () => {
      expect(toNativeCommands('\\abs{a}+\\abs{b}')).toEqual('\\left|a\\right|+\\left|b\\right|');
      expect(toNativeCommands('\\longdiv{1}\\longdiv{2}')).toEqual('\\enclose{longdiv}{1}\\enclose{longdiv}{2}');
    });

    // `%` starts a comment in real LaTeX, so MathLive drops it and everything
    // after it. MathQuill had no comments, so latex authored under it - or by
    // hand - can carry a bare `%` that would silently truncate the expression.
    it('escapes a bare % so it cannot comment out the rest of the line', () => {
      expect(toNativeCommands('%')).toEqual('\\%');
      expect(toNativeCommands('50%')).toEqual('50\\%');
      expect(toNativeCommands('x%y')).toEqual('x\\%y');
      expect(toNativeCommands('a%b%c')).toEqual('a\\%b\\%c');
    });

    it('leaves an already-escaped % alone', () => {
      expect(toNativeCommands('\\%')).toEqual('\\%');
      expect(toNativeCommands('50\\%')).toEqual('50\\%');
      // idempotent: toMathLive may run over latex that came back out of a field
      expect(toNativeCommands(toNativeCommands('50%'))).toEqual('50\\%');
    });

    // `\\` is a line break, not an escape, so the `%` after it is still bare.
    it('counts backslashes to decide whether a % is escaped', () => {
      expect(toNativeCommands('a\\\\%b')).toEqual('a\\\\\\%b');
    });

    it('leaves other latex untouched', () => {
      ['\\frac{1}{2}', '\\pi', '\\sqrt{x}', '\\overline{AB}'].forEach((l) => {
        expect(toNativeCommands(l)).toEqual(l);
      });
    });

    it('handles nullish input', () => {
      expect(toNativeCommands(undefined)).toEqual('');
      expect(toNativeCommands('')).toEqual('');
    });

    it('is applied by toMathLive', () => {
      expect(toMathLive('\\longdiv{5}')).toEqual('\\enclose{longdiv}{5}');
    });

    it('does not leave a pie macro in what reaches the field', () => {
      ['\\longdiv{7}', '\\abs{7}', '\\overarc{7}'].forEach((l) => {
        const out = toMathLive(l);

        expect(out).not.toMatch(/\\longdiv|\\abs|\\overarc/);
      });
    });
  });

  describe('fieldIds', () => {
    it('returns ids in document order', () => {
      expect(fieldIds('\\MathQuillMathField[r1]{}+\\MathQuillMathField[r2]{}')).toEqual(['r1', 'r2']);
    });

    it('returns [] when there are none', () => {
      expect(fieldIds('x+y')).toEqual([]);
      expect(fieldIds(undefined)).toEqual([]);
    });

    it('is repeatable (regex lastIndex is reset)', () => {
      const latex = '\\MathQuillMathField[r1]{}';

      expect(fieldIds(latex)).toEqual(['r1']);
      expect(fieldIds(latex)).toEqual(['r1']);
    });
  });

  // MathQuill registered some keypad names as aliases of a different command:
  // the divide key stored `\div`, not `\divide`. MathLive knows `\divide` only as
  // a pie macro and serialises it under that name, so it reached storage and
  // MathJax (which has no `\divide`) rendered it as red text.
  describe('MathQuill command aliases', () => {
    it('the divide and perpendicular keys insert the command MathQuill stored', () => {
      expect(keyToAction(divide)).toEqual({ type: 'insert', value: '\\div' });
      expect(keyToAction(perpendicular)).toEqual({ type: 'insert', value: '\\perp' });
    });

    it('stores the canonical command for latex that still carries an alias', () => {
      // Typed into the field, or saved before the keypad resolved the alias.
      expect(fromMathLive('1\\divide 6')).toEqual('1\\div 6');
      expect(fromMathLive('a\\perpendicular b')).toEqual('a\\perp b');
    });

    it('only replaces whole command names', () => {
      // \divideontimes is a real AMS symbol and must survive.
      expect(toCanonicalCommands('a\\divideontimes b')).toEqual('a\\divideontimes b');
      expect(toCanonicalCommands('\\divide\\divide')).toEqual('\\div\\div');
    });

    // PIE-1789: MathQuill stored `<`, `>` and `\ne` for the `\lt`, `\gt` and `\neq` keys. MathLive
    // keeps the command it is given, so the keypad stored `\lt` while the keyboard stored `<`. An
    // answer of just `<` is not an expression the scorer can parse, so only the exact text matched
    // and a keypad `<` scored as wrong.
    it('the comparison keys insert the sign MathQuill stored', () => {
      expect(keyToAction(lessThan)).toEqual({ type: 'insert', value: '<' });
      expect(keyToAction(greaterThan)).toEqual({ type: 'insert', value: '>' });
      expect(keyToAction(notEqual)).toEqual({ type: 'insert', value: '\\ne' });
    });

    it('stores the sign MathQuill stored for latex that still carries the command', () => {
      // Pasted, or saved by the keypad before PIE-1789.
      expect(fromMathLive('\\lt')).toEqual('<');
      expect(fromMathLive('\\gt')).toEqual('>');
      expect(fromMathLive('\\neq')).toEqual('\\ne');
      expect(fromMathLive('x\\lt5')).toEqual('x<5');
      expect(fromMathLive('2\\lt x\\gt-1')).toEqual('2< x>-1');
      expect(fromMathLive('x\\neq y')).toEqual('x\\ne y');
    });

    it('leaves commands that only start with lt, gt or neq', () => {
      expect(toCanonicalCommands('a\\ltimes b')).toEqual('a\\ltimes b');
      expect(toCanonicalCommands('a\\gtrsim b')).toEqual('a\\gtrsim b');
      expect(toCanonicalCommands('a\\neqq b')).toEqual('a\\neqq b');
    });

    it('does not read a row separator followed by letters as a command', () => {
      // `\\` then the variables l and t, not `\` then `\lt`.
      expect(toCanonicalCommands('\\begin{pmatrix}a\\\\lt\\end{pmatrix}')).toEqual(
        '\\begin{pmatrix}a\\\\lt\\end{pmatrix}',
      );
      // A row separator before a real `\lt` still resolves it.
      expect(toCanonicalCommands('a\\\\\\lt b')).toEqual('a\\\\< b');
    });

    // The double prime key: MathLive serialises `5''` as `5^{\doubleprime}`,
    // which MathJax cannot render (red `\doubleprime`). MathQuill stored `5''`.
    it('stores the double prime key as apostrophes', () => {
      expect(fromMathLive('5^{\\doubleprime}')).toEqual("5''");
      expect(fromMathLive('x^{\\prime}')).toEqual("x'");
      expect(fromMathLive('x^{\\prime\\prime\\prime}')).toEqual("x'''");
      expect(fromMathLive('\\doubleprime')).toEqual("''");
    });

    // Typing `'` twice yields two superscript groups - a MathJax double-exponent
    // error - so they collapse into apostrophes too.
    it('collapses adjacent prime superscripts', () => {
      expect(fromMathLive('x^{\\prime}^{\\prime}')).toEqual("x''");
      expect(fromMathLive('5^{\\prime}^{\\doubleprime}')).toEqual("5'''");
    });

    it('leaves superscripts that hold more than primes alone', () => {
      expect(fromMathLive('x^{\\prime 2}')).toEqual('x^{\\prime 2}');
      expect(fromMathLive('x^{2}')).toEqual('x^{2}');
    });

    it('round-trips stored primes unchanged', () => {
      expect(fromMathLive("12^{\\circ}30'15''")).toEqual("12^{\\circ}30'15''");
    });

    // `5′6″` typed or pasted as characters serialises as bare commands. A bare
    // `\prime` is full size in MathJax while `''` is a superscript, so storing
    // `5\prime6''` drew the single prime larger than each stroke of the double.
    it('stores bare primes as apostrophes, so single and double match', () => {
      expect(fromMathLive('5\\prime6\\doubleprime')).toEqual("5'6''");
      expect(fromMathLive('5\\prime 6\\doubleprime')).toEqual("5' 6''");
      expect(fromMathLive('\\prime')).toEqual("'");
      expect(fromMathLive('\\frac{5\\prime}{2}')).toEqual("\\frac{5'}{2}");
    });

    // Inside a script a prime is already a superscript; an apostrophe there
    // would be a prime *of* the script.
    it('keeps primes that are inside a superscript or subscript', () => {
      expect(fromMathLive('x^{\\prime 2}')).toEqual('x^{\\prime 2}');
      expect(fromMathLive('x^\\prime')).toEqual('x^\\prime');
      expect(fromMathLive('x_{\\prime}')).toEqual('x_{\\prime}');
      // MathJax has no \doubleprime: spell it out rather than leave red text
      expect(fromMathLive('x^{\\doubleprime 2}')).toEqual('x^{\\prime\\prime 2}');
    });

    it('closes the script scope at the matching brace', () => {
      expect(fromMathLive('x^{2}\\prime')).toEqual("x^{2}'");
      expect(fromMathLive('x^{\\frac{a}{b}}6\\doubleprime')).toEqual("x^{\\frac{a}{b}}6''");
    });

    it('does not touch commands that merely start with "prime"', () => {
      expect(fromMathLive('\\primes')).toEqual('\\primes');
      expect(fromMathLive('\\backprime')).toEqual('\\backprime');
    });

    it('no keypad key inserts an alias name', () => {
      const keyModules = import.meta.glob('../src/keys/*.ts', { eager: true });
      const keys = [];

      const collect = (v) => {
        if (Array.isArray(v)) return v.forEach(collect);
        if (v && typeof v === 'object' && (v.command || v.latex || v.write)) keys.push(v);
      };

      Object.values(keyModules).forEach((m) => Object.values(m).forEach(collect));

      expect(keys.length).toBeGreaterThan(50);

      keys.forEach((k) => {
        const action = keyToAction(k);
        const value = (action && action.value) || '';

        Object.keys(MATHQUILL_ALIASES).forEach((alias) => {
          expect(new RegExp(`\\${alias}(?![a-zA-Z])`).test(value)).toBe(false);
        });
      });
    });
  });

  describe('keyToAction', () => {
    it('prefers latex when there is no command', () => {
      expect(keyToAction({ latex: '\\pi', write: 'p' })).toEqual({ type: 'insert', value: '\\pi' });
    });

    it('uses write', () => {
      expect(keyToAction({ write: 'x' })).toEqual({ type: 'insert', value: 'x' });
    });

    it('expands commands that take arguments into placeholders', () => {
      expect(keyToAction({ command: '\\frac' })).toEqual({ type: 'insert', value: '\\frac{#?}{#?}' });
      expect(keyToAction({ command: '\\sqrt' })).toEqual({ type: 'insert', value: '\\sqrt{#?}' });
      expect(keyToAction({ command: '^' })).toEqual({ type: 'insert', value: '^{#?}' });
    });

    // MathQuill's `/` turned the preceding expression into the numerator: type
    // 5, press the key, get 5/_ with the caret in the denominator. `#@` is
    // MathLive's "selection, or the item before the cursor" token, and is what
    // MathLive binds to `/` itself.
    it('division takes the preceding item as the numerator', () => {
      expect(keyToAction({ command: '/' })).toEqual({ type: 'insert', value: '\\frac{#@}{#?}' });
    });

    it('an explicit blank-over-blank fraction stays empty', () => {
      // distinct from `/`: this key is meant to insert two empty slots
      expect(keyToAction({ command: '\\frac' })).toEqual({ type: 'insert', value: '\\frac{#?}{#?}' });
    });

    it('the x-over-blank key routes through division', () => {

      expect(xOverBlank.command).toEqual('/');
      expect(keyToAction(xOverBlank).value).toEqual('\\frac{#@}{#?}');
    });

    it('passes argument-less commands through', () => {
      expect(keyToAction({ command: '\\pi' })).toEqual({ type: 'insert', value: '\\pi' });
    });

    it('concatenates array commands (MathQuill cmd() applied them in sequence)', () => {
      // Measured Angle
      expect(keyToAction({ command: ['m', '\\angle'] })).toEqual({ type: 'insert', value: 'm\\angle' });
      // log base n - the `_` part must still expand to a placeholder
      expect(keyToAction({ command: ['\\log', '_'] })).toEqual({ type: 'insert', value: '\\log_{#?}' });
    });

    it('always returns a string value for insert actions', () => {
      [{ command: ['m', '\\angle'] }, { command: '\\frac' }, { write: 'x' }, { latex: '\\pi' }].forEach((k) => {
        expect(typeof keyToAction(k).value).toBe('string');
      });
    });

    it('maps keystrokes to MathLive selectors', () => {
      expect(keyToAction({ keystroke: 'Left' })).toEqual({ type: 'command', value: 'moveToPreviousChar' });
      expect(keyToAction({ keystroke: 'Right' })).toEqual({ type: 'command', value: 'moveToNextChar' });
      expect(keyToAction({ keystroke: 'Backspace' })).toEqual({ type: 'command', value: 'deleteBackward' });
    });

    it('returns undefined for unknown/empty input', () => {
      expect(keyToAction(undefined)).toBeUndefined();
      expect(keyToAction({})).toBeUndefined();
      expect(keyToAction({ keystroke: 'Nope' })).toBeUndefined();
    });

    it('latex wins over command only when command is absent', () => {
      // a key with both should use the command path (matches MathInput.keypadPress)
      expect(keyToAction({ latex: '\\frac{}{}', command: '\\frac' })).toEqual({
        type: 'insert',
        value: '\\frac{#?}{#?}',
      });
    });
  });

  // A copy of a whole response area holds the area itself, which a paste must not put inside
  // another area, and a copy of a whole Advanced Multi field holds the item's text and every box,
  // which a paste must not put in a box (PIE-1829).
  describe('copiedAnswer', () => {
    it.each([
      ['\\MathQuillMathField[r0]{\\frac{1}{2}}', '\\frac{1}{2}'],
      ['\\placeholder[r0]{12}', '12'],
      ['\\placeholder[]{12}', '12'],
      ['\\placeholder[r0][correct]{12}', '12'],
      ['\\placeholder[r1]{\\placeholder[r0]{12}}', '12'],
      ['\\MathQuillMathField[r1]{\\placeholder[r0]{x^{2}}}', 'x^{2}'],
      ['\\placeholder[r0]{\\left\\{1,2\\right\\}}', '\\left\\{1,2\\right\\}'],
      ['\\placeholder[r0]{}', ''],
      // The item's text around a single box is not part of its answer.
      ['x=\\MathQuillMathField[r1]{5}', '5'],
      ['\\MathQuillMathField[r1]{\\frac{1}{2}}+', '\\frac{1}{2}'],
      ['$$ \\placeholder[r0]{12} $$', '12'],
    ])('takes the answer out of %s', (latex, answer) => {
      expect(copiedAnswer(latex)).toEqual(answer);
    });

    it.each(['\\frac{1}{2}', 'x+\\placeholder{}', '\\sqrt[3]{8}', ''])(
      'leaves %s, which holds no block, as it is',
      (latex) => {
        expect(copiedAnswer(latex)).toEqual(latex);
      }
    );

    // More than one box: which one was copied is not known.
    it.each([
      'x=\\MathQuillMathField[r1]{\\frac{1}{2}}+\\MathQuillMathField[r2]{}',
      'x=\\placeholder[r1]{\\frac12}+\\placeholder[r2]{}=1',
      '\\placeholder[r1]{}+\\placeholder[r2]{\\frac12}+\\placeholder[r3]{}',
      '\\placeholder[r1]{a}\\placeholder[r2]{b}',
      // Develop's paste of a whole field into a box.
      '\\placeholder[r2]{x=\\placeholder[r1]{\\frac12}+\\placeholder[r2]{}}',
      // A box that does not close.
      '\\placeholder[r1]{12',
    ])('takes no answer out of %s', (latex) => {
      expect(copiedAnswer(latex)).toBeUndefined();
    });

    it('takes no answer out of what is not latex', () => {
      expect(copiedAnswer(undefined)).toBeUndefined();
    });
  });
});
