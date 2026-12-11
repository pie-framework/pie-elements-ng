---
"@pie-element/shared-types": patch
"@pie-element/shared-controller-utils": patch
"@pie-element/multiple-choice": patch
"@pie-element/ebsr": patch
"@pie-element/explicit-constructed-response": patch
"@pie-element/inline-dropdown": patch
"@pie-element/math-inline": patch
---

feat: withhold the correct response in evaluate mode when the env sets `revealCorrectResponse: false`

With `role: "student"`, multiple-choice, ebsr, explicit-constructed-response, inline-dropdown and math-inline mark only the student's own response, and offer no Show correct answer toggle. Their view model holds no correct response. pie-players' item session control sets the field under `feedback: "correctness"`. An env without the field, or with `role: "instructor"`, renders as before. `withholdsCorrectResponse(env)` in `@pie-element/shared-controller-utils` is the check.
