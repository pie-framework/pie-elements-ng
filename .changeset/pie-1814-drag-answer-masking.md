---
"@pie-element/drag-in-the-blank": patch
"@pie-element/categorize": patch
"@pie-element/image-cloze-association": patch
"@pie-element/match-list": patch
"@pie-lib/drag": patch
"@pie-lib/mask-markup": patch
---

Drag in the blank, categorize, image cloze association and match list declare the AfA PNP 3.0 `answer-masking` support (`static pieSupports`) and supply their choices through `pieSupportTargets('answer-masking')`, so a PIE toolkit offers them the answer eliminator (PIE-1814). A host that places the eliminator gets it on these elements too; `tools.providers.answerEliminator.elements` limits it to the elements the host lists, such as `["multiple-choice"]`. As in Learnosity's Response Masking, the learner masks choices in the pool, and while the eliminator's masking mode is on nothing can be dragged, placed or moved, placed answers included. An eliminated choice can be neither dragged nor selected until it is restored; a selected choice that is blocked is put down, and the learner is told, and a drag already under way when its choice is blocked drops nothing. A pool choice's target id is its choice's id; image cloze association's choices have none, so it uses the choice's position in the model. `@pie-lib/drag` exports `answerMaskingTargets`, `placedAnswerMaskingId` and the `data-answer-masking-id`, `data-answer-masking-placed` and `data-answer-masking-content` attributes it reads, and `@pie-lib/mask-markup`'s `DragInTheBlank` takes `eliminatedChoices`. `draggableAttributes` no longer describes a disabled draggable by the instructions for picking it up.
