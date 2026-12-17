// The MathLive editor turns typed `pi`, `!=` and `+-` into `\pi`, `\ne` and `\pm` (PIE-1830). MathQuill
// kept what was typed, and some keys were authored that way, so the answer typed in MathLive scored
// as wrong against them. Both sides now read the typed forms as the commands.
export default {
  mode: 'literal',
  tests: [
    { target: '2pi', eq: ['2\\pi', '2\\pi '], ne: ['2', '2p', '\\pi2', '2\\pi^{2}'] },
    {
      target: 'c=\\frac{pi}{b}',
      eq: ['c=\\frac{\\pi}{b}'],
      ne: ['c=\\frac{p}{b}', 'c=\\frac{b}{\\pi}'],
    },
    // A letter after the command is a separate factor: MathLive saves `\pi r^{2}`.
    { target: 'pir^{2}', eq: ['\\pi r^{2}', '\\pi r^2'], ne: ['\\pi r', '2\\pi r'] },
    { target: 'x!=3', eq: ['x\\ne3', 'x\\ne 3', 'x\\neq3', 'x≠3'], ne: ['x=3', 'x\\ne4', 'x<3'] },
    { target: 'x!=y', eq: ['x\\ne y'], ne: ['x=y'] },
    // `+-` reads as `\pm`, so the key no longer matches `x=-3`, which only gives one of the two values.
    { target: 'x=+-3', eq: ['x=\\pm3', 'x=\\pm 3'], ne: ['x=-3', 'x=3', 'x=\\pm4', 'x=\\mp3'] },
    { target: '+-x', eq: ['\\pm x'], ne: ['-x', 'x'] },
  ],
};
