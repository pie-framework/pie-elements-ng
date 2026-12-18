# Withholding the correct response in evaluate mode

Status: **Proposal** · Impl. path: Cross-cutting (`@pie-element/shared-types`, `@pie-element/shared-controller-utils`, `multiple-choice`, `ebsr`, `explicit-constructed-response`, `inline-dropdown`, `math-inline`)

## Context

pie-players' item session control lets a student try an item more than once, and reveals feedback after a Try at one of two levels. `feedback: "correctness"`, the default, projects `mode: "evaluate"` and `role: "student"` onto the item; `feedback: "solution"` projects `role: "instructor"`. Every element releases its answer key in evaluate mode whatever the role, so under `"correctness"` a student who checks a wrong answer can see the right one, and the next Try is a copy:

- multiple-choice, and ebsr through its view, marks the correct choice the student did not pick (an X, and its "Correct" feedback when feedback is on), and offers Show correct answer after an answer that is not fully correct.
- explicit-constructed-response and inline-dropdown offer Show correct answer after every check, a correct one included.
- math-inline offers Show correct answer after an answer that is not fully correct.

`role: "instructor"` adds only the rationale and teacher instructions. Hosts outside item session control render evaluate mode for a student reviewing a finished test, and rely on today's rendering there.

## Goals

- In evaluate mode, with `role: "student"` and `env.revealCorrectResponse: false`, the five elements mark the student's own response right or wrong and show nothing of the correct one: no Show correct answer toggle, no mark or feedback on an option the student did not pick, no correct-answer note.
- The view model `model()` returns then holds no correct response, so the page cannot be read for it either.
- Without the field, or with `role: "instructor"`, the view model and the rendering are what they are today.

## Non-goals

- **The other elements with a correct-answer view.** categorize, drag-in-the-blank, image-cloze-association, match, match-list, placement-ordering, select-text, hotspot, graphing, graphing-solution-set, charting, number-line, fraction-model, math-templated, mc-populated-blank, simple-cloze and venn-classification release their keys in evaluate mode the same way, and select-text and hotspot also mark the correct options a student missed. Each follows in its own change against this field.
- **No new default.** An env without the field keeps today's evaluate rendering, because a host reviewing a finished test with a student may mean to show the key.
- **No partial-correctness signal from the element.** Under withholding, a checkbox answer holding one of two correct choices shows one tick and nothing else. The section player's Try outcome says the answer is partly correct.
- **No change to gather or view.** Each element keeps its own rules there; the field is read in evaluate mode only.
- **Marks kept across Tries** are PIE-1493.

## Proposed surface

- **Env**: `revealCorrectResponse?: boolean` on `PieEnvironment`. `false` withholds the correct response in evaluate mode from a student; absent or `true` keeps today's rendering, and `role: "instructor"` always reveals. `withholdsCorrectResponse(env)` in `@pie-element/shared-controller-utils` is the one check, and each controller applies it on its evaluate path only.
- **View model under withholding**, each element adding `showToggle: false`:
  - multiple-choice, and each ebsr part: `correct`, `feedback` and `feedbackKey` on the selected choices only. Each ebsr part also leaves out `complete`, its count of correct choices, which next to one tick would say a choice was missed.
  - explicit-constructed-response: `choices: {}`, `showNote: false` and no `note`, and `maxLengthPerChoice` as gather sends it, only when it caps the input, because it is sized from the answers.
  - inline-dropdown: no `correct` on any choice.
  - math-inline: `config.responses: []`, `config.showNote: false`, and no `config.note`, `config.feedback`, `config.defaultResponse` or nested `config.config`; an authored note or feedback level can restate the answer. The answer is still marked from `correctness`, and the feedback that applies still comes computed in `feedback`.
- **Delivery**: hides the toggle when `showToggle` is `false`, and keeps today's rule when it is absent, so an older controller renders as before. A model with `showToggle: false` also turns off a correct-answer view the student had toggled on, which the hidden toggle could no longer turn off. math-inline marks the answer from `correctness` when `showToggle` is `false`, where today it needs `config.responses` to mark it.
- **Player**: pie-players' section player adds `revealCorrectResponse: false` to the `"correctness"` projection. An element older than this ignores the field, so neither release waits for the other. A host that runs `model()` on a server forwards the field with the rest of the env.

## Worked example

> _Prompt_: "Which planet is the largest?" (radio) — Mercury, Jupiter (correct), Mars, with default feedback on.

The student picks Mars and checks. The section player projects `{ mode: "evaluate", role: "student", revealCorrectResponse: false }`, and `model()` returns Mars as `{ correct: false, feedback: "Incorrect" }`, Mercury and Jupiter as label and value only, and `showToggle: false`. Mars shows an X and "Incorrect"; Jupiter and Mercury show nothing; there is no toggle. The student retries and picks again from a clean slate. Under `feedback: "solution"` the same Try projects `role: "instructor"`: Jupiter is marked as the missed correct choice, with its "Correct" feedback, and the toggle offers the answer.

## Accessibility

- **Keyboard model**: unchanged. The withheld toggle is hidden the way it is after a correct answer, so it leaves no stop in the tab order and nothing for a screen reader to find.
- **Screen-reader model**: the marks announced are those on the student's own choices and blanks; an option the student did not pick carries no correctness.

## Open questions

- [ ] explicit-constructed-response and inline-dropdown offer the toggle after a fully correct answer, where multiple-choice and math-inline do not. Should they match outside withholding too?
