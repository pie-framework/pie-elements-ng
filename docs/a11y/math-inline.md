# Math Inline A11y Coverage

## Intended Use

Students enter math responses inline with prompt content through a math editor or rendered math controls.

## Automated Coverage

- `inline-math-editor-controls`: editor naming, keyboard reachability, rendered math semantics, and math alternatives.
- `inline-math-evaluate-feedback`: evaluate-mode feedback, math alternatives, and status semantics.

The response areas are prompts of one MathLive `<math-field>`, which `@pie-lib/math-input-mathlive` names "Enter answer", and math-inline adds the keypad instructions as its description ([PIE-1164](https://illuminate.atlassian.net/browse/PIE-1164)). The advanced response type names it in the item language; the simple one stays English because `@pie-lib/math-toolbar` does not pass the language to its input.

Up and Down move between the numerator and denominator of a fraction typed in an answer block, as in MathQuill, from an empty slot too. Down from the bottom of the field moves into the keypad, as the keypad instructions say; Shift+Down there leaves focus in the field. The translations of the instructions' "from the bottom of the field" are machine-made and await review. The element-demo Playwright specs `math-vertical-arrows.spec.ts` (math-inline and math-templated) and `math-inline-keypad-on-focus.spec.ts` check this against real MathLive.

Keypad keys draw the [THEMING.md](../THEMING.md) focus chain on keyboard focus, backed inside by a 2px `--pie-background` ring, and their labels take `--pie-text` darkened to hold 4.5:1 on the key fills under grey-on-light-grey and purple-on-light-green ([PIE-1200](https://illuminate.atlassian.net/browse/PIE-1200)). The response field draws MathLive's own caret, bars and border. Submitted answers in evaluate and view render as MathLive static markup, whose bars take the text colour.

## Not Covered / Manual

- Confirm equation editor operation and rendered math output are usable with screen readers.
- Confirm spoken math alternatives preserve enough meaning for the task.
