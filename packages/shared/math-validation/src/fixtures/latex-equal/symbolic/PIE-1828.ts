// A number times a unit the lexer knows (`mi`, `cm`, `pt`, ...) is read as a quantity: `5mi` is 5
// miles. The lexer also finds a unit at the start of a longer run of letters, so `5min` is read as 5,
// the unit mi and n. Such a product kept only the number and the unit and dropped every factor after
// them, so minutes equalled miles, `5pts` equalled `5pt` and `5cm\cdot2` equalled `5cm` (PIE-1828).
export default {
  mode: 'symbolic',
  tests: [
    {
      target: '5mi',
      eq: ['5\\ mi'],
      ne: ['5min', '5\\ min', '5mil', '5miles', '5min^2', '5mi\\ n', '5mi\\cdot n'],
    },
    { target: '5min', eq: ['5\\ min', '5mi\\ n'], ne: ['5min^2', '5min^{3}', '30min', '5mins'] },
    { target: '5cm', ne: ['5cmx', '5cm\\cdot2', '5cms', '5cmcm'] },
    { target: '5km', ne: ['5kmh', '5kms'] },
    { target: '5pt', ne: ['5pts'] },
    { target: '5yd', ne: ['5yds'] },
    { target: '5ft', ne: ['5ftlb', '5fts'] },
    { target: '5mm', ne: ['5mmi'] },
    // Equations and inequalities with a factor after the unit. Read as one variable of two letters,
    // the unit wasn't counted as a variable when comparing equations, so any number was accepted:
    // `A=30cm2` equalled `A=24cm2`. The unit is now read as its letters, as letters that aren't a unit are.
    { target: 'A=30cm2', eq: ['A=30cm\\cdot2', '30cm2=A'], ne: ['A=24cm2', 'A=30cm3'] },
    { target: 'V=7ft3', ne: ['V=5ft3'] },
    { target: 'x=60mi\\cdot2', ne: ['x=50mi\\cdot2'] },
    { target: 'x=2pt\\cdot3', ne: ['x=5pt\\cdot3'] },
    { target: 'x=5mL\\cdot2', ne: ['x=9mL\\cdot2'] },
    { target: '2x=5cm\\cdot2', ne: ['2x=7cm\\cdot2'] },
    { target: 'x=5cm\\cdot2', ne: ['x=5cm\\cdot2+1', 'x=5cmx'] },
    { target: 'x>5cm\\cdot2', ne: ['x>7cm\\cdot2'] },
    { target: 'x<5cm\\cdot2', ne: ['x<7cm\\cdot2'] },
    { target: 'x\\ge5cm\\cdot2', ne: ['x\\ge7cm\\cdot2'] },
    // a unit spelled with a digit, read as its letters and the digit
    { target: 'h=5in3\\cdot2', ne: ['h=7in3\\cdot2'] },
  ],
};
