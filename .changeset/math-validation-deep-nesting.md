---
"@pie-framework/math-validation": patch
"@pie-element/math-inline": patch
"@pie-element/math-templated": patch
---

Long and deeply nested answers are read and compared in less time. The parser no longer reads a nested part of an answer again after a failed attempt, so an answer is read in time that grows with its length. The symbolic mode limits the work of one comparison, far above what ordinary answers need. Past the limit a plain expression is compared at sample points, and an equation, an inequality or a list by its form.

The symbolic mode no longer scores two answers as different because their written sizes are far apart: such a pair is compared like any other, with less work allowed.

Score changes to expect when re-scoring: no pair in the existing fixtures that should be unequal became equal. Two pairs of correct answers that scored as different now match, in both orders: `57.06 - 24.74 ≤ 24.74 - 24.74 + 1.54b ≤ 171.02- 24.74` with `32.32 ≤1.54b ≤146.28`, and `-108/-12≥ -12r/-12 ≥  36/-12` with `9 ≥ r ≥  -3`. Equal answers of very different size, such as a degree 8 polynomial in Horner form and written out, now match, as do equal answers that are deeply nested. An equation, inequality or list that needs more work than the limit allows matches only an answer of the same form.
