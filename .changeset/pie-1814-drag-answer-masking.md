---
"@pie-element/drag-in-the-blank": patch
"@pie-element/categorize": patch
"@pie-element/image-cloze-association": patch
"@pie-lib/drag": patch
"@pie-lib/mask-markup": patch
---

Drag in the blank, categorize and image cloze association declare the AfA PNP 3.0 `answer-masking` support (`static pieSupports`) and supply the choices in their pool through `pieSupportTargets('answer-masking')`, so a PIE toolkit offers them the answer eliminator (PIE-1814). An eliminated choice can be neither dragged nor selected until it is restored, and a selected choice that is eliminated is put down. A placed answer is no target, as in Learnosity's Response Masking. A target's id is its choice's id; image cloze association's choices have none, so it uses the choice's position in the model. `@pie-lib/drag` exports `answerMaskingTargets` and the `data-answer-masking-id` and `data-answer-masking-content` attributes it reads, and `@pie-lib/mask-markup`'s `DragInTheBlank` takes `eliminatedChoices`.
