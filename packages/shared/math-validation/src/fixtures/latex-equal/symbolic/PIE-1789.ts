// An answer of just a relation sign, such as `<` for "3 _ 5", is not an expression the parser can
// read, so only the exact text matched. The MathLive keypad stored `\lt` for the sign typed as
// `<`, and the answer scored as wrong (PIE-1789). The other spellings the lexer reads as the same
// sign are equal too.
export default {
  mode: 'symbolic',
  tests: [
    { target: '<', eq: ['\\lt', '\\lt ', ' < '], ne: ['>', '\\gt', '\\le', '\\ne', '='] },
    { target: '>', eq: ['\\gt'], ne: ['<', '\\lt', '\\ge'] },
    { target: '\\ne', eq: ['\\neq', '≠', '\\not='], ne: ['=', '<'] },
    { target: '\\le', eq: ['\\leq', '≤'], ne: ['<', '\\ge'] },
    { target: '\\ge', eq: ['\\geq', '≥'], ne: ['>', '\\le'] },
    { target: '\\approx', eq: ['≈'], ne: ['='] },
    // A sign with an operand is an expression, and these already matched.
    { target: 'x<5', eq: ['x\\lt5', 'x\\lt 5'], ne: ['x>5', 'x\\le5'] },
    { target: '3<5', eq: ['3\\lt5'] },
  ],
};
