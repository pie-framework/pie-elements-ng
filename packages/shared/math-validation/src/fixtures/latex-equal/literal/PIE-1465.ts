// Known issues from the PIE-1465 plan; see symbolic/PIE-1465.ts for how they run.
export default {
  mode: 'literal',
  tests: [
    // never throw: latexEqual('6cm', '6') threw until a unit and a node compared as unequal (PIE-1828)
    { target: '6cm', ne: ['6'] },
  ],
};
