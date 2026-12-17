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
  ],
};
