// The MathLive editor turns typed `pi`, `!=` and `+-` into `\pi`, `\ne` and `\pm` (PIE-1830). MathQuill
// kept what was typed, and some keys were authored that way, so the answer typed in MathLive scored
// as wrong against them. Both sides now read the typed forms as the commands: `pi` is π, not p times
// i, `!=` is ≠, not a factorial, and `+-` is ±, not plus minus.
//
// `\pm` and `\mp` were read as a variable named `pm`, so `x=\pm3` matched `x=\pm4`. An expression
// with them now stands for its two readings, the upper signs and the lower signs, and two expressions
// are equal when their readings are, in either order.
export default {
  mode: 'symbolic',
  tests: [
    // A production key, typed in MathQuill.
    {
      target: 'c=\\frac{pi}{b}',
      eq: ['c=\\frac{\\pi}{b}', 'c=\\frac {\\pi}{b}'],
      ne: ['c=\\frac{p}{b}', 'c=\\frac{2\\pi}{b}'],
    },
    { target: '2pi', eq: ['2\\pi', '\\pi+\\pi', '\\pi\\cdot2'], ne: ['2', '\\pi', '2ip'] },
    { target: 'pir^{2}', eq: ['\\pi r^{2}', 'r^{2}\\pi'], ne: ['2\\pi r'] },
    { target: 'x!=3', eq: ['x\\ne3', '3\\ne x', 'x\\neq 3'], ne: ['x=3', 'x\\ne4'] },
    { target: 'x=+-3', eq: ['x=\\pm3', '\\pm3=x', 'x=\\mp3'], ne: ['x=-3', 'x=3', 'x=\\pm4'] },
    { target: '5+-3', eq: ['5\\pm3'], ne: ['2', '8'] },
    // Keys typed with the ± sign.
    {
      target: 'x=\\pm3',
      eq: ['x=\\pm 3', '\\pm3=x', 'x=\\mp3'],
      ne: ['x=\\pm4', 'x=3', 'x=-3', 'x=\\pm3y'],
    },
    {
      target: '2\\pm\\sqrt{5}',
      eq: ['2\\pm\\sqrt5', '\\pm\\sqrt{5}+2', '2\\mp\\sqrt{5}'],
      ne: ['2\\pm\\sqrt{6}', '2+\\sqrt{5}', '-2\\pm\\sqrt{5}', '2\\sqrt{5}'],
    },
    { target: 'a\\pm b', eq: ['\\pm b+a'], ne: ['b\\pm a', 'a+b', 'ab'] },
    // The upper signs go together: a ± b ∓ c is a + b - c or a - b + c.
    { target: 'a\\pm b\\mp c', eq: ['a\\mp c\\pm b'], ne: ['a\\pm b\\pm c'] },
  ],
};
