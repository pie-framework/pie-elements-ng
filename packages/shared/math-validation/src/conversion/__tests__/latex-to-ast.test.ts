import { LatexToAst } from '../latex-to-ast.js';
// import { latexParser } from "latex-utensils";

// conversion of degrees in radians - angle configuration
const degree = Math.PI / 180;

//conversion of gradians in radians - angle configuration
const gradian = Math.PI / 200;

const fixtures = [
  //parentheses are stripped!
  ['(1 + (1 + 1))', ['+', 1, 1, 1]],
  ['\\frac{1}{2}', ['/', 1, 2]],
  ['15%', ['%', 15]],
  ['(4 + 1) / (3 + 2 - 1)', ['/', ['+', 4, 1], ['+', 3, 2, ['-', 1]]]],
  ['1000', 1000],
  ['1,000', 1000],
  ['1,000,000', 1000000],
  ['1,000,000.000', ['tzn', 1000000, 3]],
  ['1,000,000.001', 1000000.001],
  ['1,000,000.00000000000000000', ['tzn', 1000000, 17]],
  ['1.00', ['tzn', 1, 2]],
  ['1.10', ['tzn', 1.1, 1]],
  ['1,001.10', ['tzn', 1001.1, 1]],
  ['1.11000', ['tzn', 1.11, 3]],
  ['1{,}000', 1000],
  ['1{,}000{,}000.5', 1000000.5],
  ['1\\,000', 1000],
  ['1,0000', ['list', 1, 0]],
  ['000', 0],
  ['2\\,3', ['*', 2, 3]],

  // \dfrac and \tfrac are fractions
  ['\\dfrac{1}{2}', ['/', 1, 2]],
  ['\\tfrac{1}{2}', ['/', 1, 2]],
  ['2\\dfrac{1}{2}', ['+', 2, ['/', 1, 2]]],

  // a spacing command before a numeric fraction keeps a mixed number
  ['2\\ \\frac{1}{2}', ['+', 2, ['/', 1, 2]]],
  ['10\\ \\ \\frac{8}{10}', ['+', 10, ['/', 8, 10]]],
  ['2\\,\\frac{1}{2}', ['+', 2, ['/', 1, 2]]],
  ['2\\ \\frac{m}{s}', ['*', 2, ['/', 'm', 's']]],

  // Arabic: the list comma, letters as variables and inside \text
  ['(1،2)', ['list', 1, 2]],
  ['س+2ص', ['+', 'س', ['*', 2, 'ص']]],
  ['5\\text{سم}', ['*', 5, 'text{سم}']],
  ['5\\text{café}', ['*', 5, 'text{café}']],

  // dollar sign
  ['1000$', ['*', 1000, '$']],
  ['1000\\$', ['*', 1000, '$']],
  ['\\$1000', ['*', '$', 1000]],

  // list of elements
  ['1,0,0,0', ['list', 1, 0, 0, 0]],
  ['a,b,c,d,e', ['list', 'a', 'b', 'c', 'd', 'e']],
  ['(x,y)', ['list', 'x', 'y']],
  ['(1,000,-20)', ['list', 1000, ['-', 20]]],

  // treat × as multiplication operator
  ['a×b', ['*', 'a', 'b']],

  // treat • as multiplication operator
  ['a•b', ['*', 'a', 'b']],

  // treat · as multiplication operator
  ['a·b', ['*', 'a', 'b']],

  // treat ÷ as devide operator
  ['a÷b', ['/', 'a', 'b']],

  // accept comparison operator ≤
  ['a≤b', ['le', 'a', 'b']],

  // accept comparison operator ≥
  ['a≥b', ['ge', 'a', 'b']],

  // parse text
  ['\\text{eggs}=8', ['=', 'text{eggs}', 8]],
  ['4\\text{eggs}+5\\text{onions}', ['+', ['*', 4, 'text{eggs}'], ['*', 5, 'text{onions}']]],
  ['8=\\text{eggs}', ['=', 8, 'text{eggs}']],

  // convert sqrt when root=2
  ['\\sqrt {x}', ['apply', 'sqrt', 'x']],
  ['\\sqrt [2]{x}', ['apply', 'sqrt', 'x']],
  ['\\sqrt [2]x', ['apply', 'sqrt', 'x']],
  ['\\sqrt x', ['apply', 'sqrt', 'x']],

  // convert sqrt when root!=2
  ['\\sqrt [3]{x}', ['^', 'x', ['/', 1, 3]]],

  // convert log
  ['\\log (x)', ['apply', 'log', ['tuple', 'x', 10]]],
  ['\\log x', ['apply', 'log', ['tuple', 'x', 10]]],
  ['\\log_{10} (x)', ['apply', 'log', ['tuple', 'x', 10]]],
  ['\\ln x', ['apply', 'log', 'x']],
  ['\\ln_{e}x', ['apply', 'log', 'x']],

  // relational expression
  ['a < b > c', ['relational', ['tuple', 'a', 'b', 'c'], ['tuple', 'smaller', 'larger']]],

  ['c < b > a', ['relational', ['tuple', 'c', 'b', 'a'], ['tuple', 'smaller', 'larger']]],

  [
    '6\\frac{\\pi }{x}\\ \\text{radians}\\ \\text{per}\\ \\text{second}',
    ['*', ['+', 6, ['/', 'pi', 'x']], 'text{radians}', 'text{per}', 'text{second}'],
  ],

  // fractions
  [`\\frac{7x}{12}\\ \\text{dollars}`, ['*', ['/', ['*', 7, 'x'], 12], 'text{dollars}']],

  [
    `x\\times \\frac{1}{12}\\times 7\\ \\text{dollars}`,
    ['*', 'x', ['/', 1, 12], 7, 'text{dollars}'],
  ],

  [
    `x\\times 7\\times \\frac{1}{12}\\ \\text{dollars}`,
    ['*', 'x', 7, ['/', 1, 12], 'text{dollars}'],
  ],

  // inverse functions
  ['f^{-1}(x)', ['*', 'f^{-1}', 'x']],
  ['f^{-1}(x) = x+5', ['=', ['*', 'f^{-1}', 'x'], ['+', 'x', 5]]],
  ['g^{-1}(y)', ['*', 'g^{-1}', 'y']],
  ['g^{-1}(y) = y-5', ['=', ['*', 'g^{-1}', 'y'], ['+', 'y', ['-', 5]]]],

  ['\\cos\\pi', ['apply', 'cos', 'pi']],
  ['\\cos \\π', ['apply', 'cos', 'pi']],

  // degrees
  ['\\sin180°', ['*', ['apply', 'sin', 180], degree]],
  ['\\sin90°', ['*', ['apply', 'sin', 90], degree]],
  ['\\tan90\\deg', ['*', ['apply', 'tan', 90], degree]],

  // grades
  ['\\sin100\\grad', ['*', ['apply', 'sin', 100], gradian]],
  ['\\cos90\\grade', ['*', ['apply', 'cos', 90], gradian]],
  ['\\tan90\\gon', ['*', ['apply', 'tan', 90], gradian]],

  ['\\cosec(x)', ['apply', 'csc', 'x']],

  // inverse trigonometric functions
  ['\\sin^{-1}(x)', ['apply', 'asin', 'x']],
  ['\\arcsin(x)', ['apply', 'asin', 'x']],
  ['\\arsin(x)', ['apply', 'asin', 'x']],

  ['\\cos^{-1}(x)', ['apply', 'acos', 'x']],
  ['\\arcos(x)', ['apply', 'acos', 'x']],
  ['\\arccos(x)', ['apply', 'acos', 'x']],

  ['\\tan^{-1}(x)', ['apply', 'atan', 'x']],
  ['\\artan(x)', ['apply', 'atan', 'x']],
  ['\\arctan(x)', ['apply', 'atan', 'x']],

  ['\\cot^{-1}(x)', ['apply', 'acot', 'x']],
  ['\\arcot(x)', ['apply', 'acot', 'x']],
  ['\\arccot(x)', ['apply', 'acot', 'x']],

  ['\\sec^{-1}(x)', ['apply', 'asec', 'x']],
  ['\\arsec(x)', ['apply', 'asec', 'x']],
  ['\\arcsec(x)', ['apply', 'asec', 'x']],

  ['\\csc^{-1}(x)', ['apply', 'acsc', 'x']],
  ['\\arcsc(x)', ['apply', 'acsc', 'x']],
  ['\\arccsc(x)', ['apply', 'acsc', 'x']],

  // geometry
  ['\\nparallel x', ['*', 'nparallel', 'x']],
  ['\\overrightarrow x', ['*', 'overrightarrow', 'x']],
  ['\\overleftrightarrow x', ['*', 'overleftrightarrow', 'x']],
  ['\\perp x', ['*', 'perp', 'x']],
  ['\\angle x', ['*', 'angle', 'x']],
  ['\\measuredangle x', ['*', 'measuredangle', 'x']],
  ['\\triangle x', ['*', 'triangle', 'x']],
  ['\\parallelogram x', ['*', 'parallelogram', 'x']],
  ['\\odot x', ['*', 'odot', 'x']],
  ['\\degree x', ['*', degree, 'x']],
  ['a\\sim x', ['~', 'a', 'x']],
  ['z\\cong x', ['≅', 'z', 'x']],
  ['y\\ncong x', ['≆', 'y', 'x']],
  [' x\\napprox y', ['≉', 'x', 'y']],
  ['\\nim x', ['*', 'nim', 'x']],
  ['\\angle x', ['*', 'angle', 'x']],
];

const lta = new LatexToAst();

describe('bugs in lta', () => {
  // @ts-expect-error
  it.each(fixtures)('%s => %s', (input, expected) => {
    // console.time("l-u");
    // const ast = latexParser.parse(input as string, { timeout: 5000 });
    // console.timeEnd("l-u");
    // let generator = new HtmlGenerator({ hyphenate: false });

    // console.time("latex.js");
    // let doc = parse(input, { generator: generator });
    // console.timeEnd("latex.js");

    console.time('lta');
    const out = lta.convert(input);
    // console.log("out", out);
    // console.timeEnd("lta");
    expect(out).toEqual(expected);
  });
});

describe('keepMixedNumbers', () => {
  it.each([
    ['2\\frac{1}{2}', ['mixed', 2, ['/', 1, 2]]],
    ['-2\\frac{1}{2}', ['-', ['mixed', 2, ['/', 1, 2]]]],
    ['2+\\frac{1}{2}', ['+', 2, ['/', 1, 2]]],
  ])('%s => %j', (input, expected) => {
    expect(new LatexToAst({ keepMixedNumbers: true }).convert(input)).toEqual(expected);
  });

  it('reads a mixed number as a sum by default', () => {
    expect(lta.convert('2\\frac{1}{2}')).toEqual(['+', 2, ['/', 1, 2]]);
  });
});

describe('multiplyNamedFractions', () => {
  const parser = new LatexToAst({ multiplyNamedFractions: true });

  it.each([
    // a name in the fraction: a product, with each exponent on its own factor
    ['3\\frac{x}{2}', ['*', 3, ['/', 'x', 2]]],
    ['60\\frac{\\text{mi}}{\\text{h}}', ['*', 60, ['/', 'text{mi}', 'text{h}']]],
    ['2\\frac{\\pi}{3}', ['*', 2, ['/', 'pi', 3]]],
    ['3\\frac{x}{2}^2', ['*', 3, ['^', ['/', 'x', 2], 2]]],
    ['x^3\\frac{y}{2}', ['*', ['^', 'x', 3], ['/', 'y', 2]]],
    ['2\\frac{3\\frac{x}{2}}{5}', ['*', 2, ['/', ['*', 3, ['/', 'x', 2]], 5]]],
    // parsed again after the first try at the bars fails
    ['3\\frac{x}{2}|y', ['|', ['*', 3, ['/', 'x', 2]], 'y']],
    // only numbers: a mixed number, as without the option
    ['3\\frac{1}{2}', ['+', 3, ['/', 1, 2]]],
    ['3\\frac{1}{2}x', ['*', ['+', 3, ['/', 1, 2]], 'x']],
    ['3\\frac{1.0}{2}', ['+', 3, ['/', ['tzn', 1, 1], 2]]],
  ])('%s => %j', (input, expected) => {
    expect(parser.convert(input)).toEqual(expected);
  });

  it('reads a named fraction after a whole number as a sum by default', () => {
    expect(lta.convert('3\\frac{x}{2}')).toEqual(['+', 3, ['/', 'x', 2]]);
  });
});

describe('exactNumbers', () => {
  it.each([
    ['0.10000000000000001', ['decimal', '0.10000000000000001']],
    ['12,345,678,901,234,567', ['decimal', '12345678901234567']],
    ['.50', ['decimal', '0.50']],
    ['007', ['decimal', '7']],
    ['2E3', ['decimal', '2E3']],
    ['2\\frac{1}{2}', ['mixed', ['decimal', '2'], ['/', ['decimal', '1'], ['decimal', '2']]]],
  ])('%s => %j', (input, expected) => {
    expect(new LatexToAst({ keepMixedNumbers: true, exactNumbers: true }).convert(input)).toEqual(
      expected
    );
  });
});
