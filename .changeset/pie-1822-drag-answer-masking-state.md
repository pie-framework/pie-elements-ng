---
"@pie-element/drag-in-the-blank": patch
"@pie-element/categorize": patch
"@pie-element/image-cloze-association": patch
"@pie-element/match-list": patch
"@pie-lib/drag": patch
"@pie-lib/mask-markup": patch
---

Drag in the blank, categorize, image cloze association and match list name a masked choice's tile with the answer eliminator's wording for its state, such as "(masked)", as a masked multiple-choice option is named (PIE-1822). Each answer-masking target takes the wording through `setEliminatedText`; a tile named by its content takes it as hidden text. While the eliminator's masking mode is on, which it tells the element through `pieSupportMode('answer-masking', active)`, an empty blank, category or response area reports `aria-disabled`. Both need an eliminator that calls them; with an earlier one a masked tile is named as before. `@pie-lib/drag`'s `answerMaskingTargets` takes `eliminatedText` and it exports `withEliminatedText` and `EliminatedText`; `@pie-lib/mask-markup`'s `DragInTheBlank` takes `eliminatedText` and `maskingMode`.
