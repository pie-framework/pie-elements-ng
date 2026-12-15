// The MathLive editor writes the delimiters typed as `[`, `]`, `{` and `}` as commands: `[-3,2)` is
// saved as `\left\lbrack-3,2\right)`, where MathQuill saved `\left[-3,2\right)` (PIE-1827). TeX reads
// both spellings as the same delimiter. Intervals and sets are not converted for comparison, so only
// the exact text matched them, and a correct interval typed in MathLive scored as wrong. The space
// after a command name is not part of the answer: MathLive writes `\lbrack x`.
export default {
  mode: 'literal',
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
    {
      target: '2\\left[x+1\\right]',
      eq: ['2\\left\\lbrack x+1\\right\\rbrack'],
      ne: ['2\\left\\lbrack x+2\\right\\rbrack', '2x+2'],
    },
    {
      target: '\\left[x+1\\right]^{2}',
      eq: ['\\left\\lbrack x+1\\right\\rbrack^{2}', '\\left(x+1\\right)^{2}'],
    },
  ],
};
