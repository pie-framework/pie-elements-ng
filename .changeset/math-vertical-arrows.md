---
"@pie-lib/math-input-mathlive": patch
"@pie-element/math-inline": patch
"@pie-element/math-templated": patch
---

ArrowUp and ArrowDown move the caret between the numerator and the denominator of a fraction typed in an answer block, as they did in MathQuill and do in the authoring editor. That includes an empty numerator or denominator, as typing `/` or the keypad's fraction key leaves it, and a caret in a root or in the limits of a sum or integral inside the fraction. MathLive only moves vertically to another answer block in a read-only field, so in gather mode ArrowUp did nothing there and ArrowDown left the fraction. A matrix typed in an answer block gets ArrowUp and ArrowDown between its rows the same way. In math-inline, ArrowDown no longer moves into the keypad on every press: it moves into the keypad from the bottom of the field, as the keypad instructions now say in every locale, and it still opens the keypad again after Escape. Shift+ArrowDown at the bottom of the field leaves focus there.
