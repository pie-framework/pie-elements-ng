// The MathLive editor writes the delimiters typed as `[`, `]`, `{` and `}` as commands: `[-3,2)` is
// saved as `\left\lbrack-3,2\right)`, where MathQuill saved `\left[-3,2\right)` (PIE-1827). TeX reads
// both spellings as the same delimiter. Intervals and sets are not converted for comparison, so only
// the exact text matched them, and a correct interval typed in MathLive scored as wrong. The space
// after a command name is not part of the answer: MathLive writes `\lbrack x`.
export default {
  mode: 'symbolic',
  tests: [
    // The keys of production items be008cf6… and efd3df49….
    {
      target: '\\left[-5,\\infty\\right)',
      eq: ['\\left\\lbrack-5,\\infty\\right)', '\\left\\lbrack -5,\\infty\\right)'],
    },
    { target: '\\left[-3,2\\right)', eq: ['\\left\\lbrack-3,2\\right)'] },
    { target: '\\left(1,4\\right]', eq: ['\\left(1,4\\right\\rbrack'] },
    { target: '\\left\\{1,2\\right\\}', eq: ['\\left\\lbrace1,2\\right\\rbrace'] },
    { target: '\\{x\\}', eq: ['\\lbrace x\\rbrace'] },
    // Closed brackets and brackets around an expression are compared as math, so other answers
    // are still told apart.
    {
      target: '\\left[1,4\\right]',
      eq: ['\\left\\lbrack1,4\\right\\rbrack'],
      ne: ['\\left\\lbrack1,5\\right\\rbrack', '\\left\\lbrack4,1\\right\\rbrack'],
    },
    {
      target: '[1,4]',
      eq: ['\\lbrack1,4\\rbrack', '\\lbrack 1,4\\rbrack'],
      ne: ['\\lbrack1,5\\rbrack'],
    },
    // Square brackets around two numbers are a closed interval: not the open interval or point in
    // parentheses, not a list without brackets, and not the interval with its ends swapped. The
    // parser read all of them as one list, in any order, which MathQuill answers already met
    // (PIE-1831) and the commands above let MathLive answers reach.
    {
      target: '\\left(-3,2\\right)',
      ne: ['\\left\\lbrack-3,2\\right\\rbrack', '\\lbrack-3,2\\rbrack', '\\left[-3,2\\right]'],
    },
    {
      target: '\\left\\lbrack-3,2\\right\\rbrack',
      eq: ['\\left[-3,2\\right]', '[-3,2]', '\\left[ -3, 2 \\right]'],
      ne: ['\\left(-3,2\\right)', '(-3,2)', '-3,2'],
    },
    {
      target: '1,4',
      ne: ['\\left\\lbrack1,4\\right\\rbrack', '\\lbrack1,4\\rbrack', '\\left[1,4\\right]'],
    },
    {
      target: '\\left(1,4\\right)',
      ne: ['\\left\\lbrack1,4\\right\\rbrack', '\\left[1,4\\right]'],
    },
    {
      target: '\\left[-3,2\\right]',
      ne: ['\\left\\lbrack2,-3\\right\\rbrack', '\\left[2,-3\\right]', '\\left(2,-3\\right)'],
    },
    // The ends are compared as math.
    {
      target: '\\left[\\frac{1}{2},3\\right]',
      eq: ['\\left\\lbrack0.5,3\\right\\rbrack', '\\left\\lbrack\\frac{2}{4},1+2\\right\\rbrack'],
      ne: ['\\left(0.5,3\\right)', '\\left\\lbrack0.5,4\\right\\rbrack'],
    },
    // A set is compared as its text, where a minus sign pasted as U+2212 is still a minus sign.
    {
      target: '\\left\\lbrace-1,1\\right\\rbrace',
      eq: ['\\left\\lbrace\u22121,1\\right\\rbrace', '\\left\\{\u22121,1\\right\\}'],
    },
    {
      target: '2\\left[x+1\\right]',
      eq: ['2\\left\\lbrack x+1\\right\\rbrack', '2x+2'],
      ne: ['2\\left\\lbrack x+2\\right\\rbrack'],
    },
    {
      target: '\\left[x+1\\right]^{2}',
      eq: ['\\left\\lbrack x+1\\right\\rbrack^{2}', 'x^{2}+2x+1'],
    },
  ],
};
