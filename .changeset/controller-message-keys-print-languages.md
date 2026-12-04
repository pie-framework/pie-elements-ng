---
"@pie-element/shared-controller-utils": minor
"@pie-element/shared-i18n": minor
"@pie-lib/render-ui": minor
"@pie-element/multiple-choice": minor
"@pie-element/ebsr": minor
"@pie-element/math-inline": minor
"@pie-element/explicit-constructed-response": minor
"@pie-element/extended-text-entry": minor
"@pie-element/passage": minor
"@pie-element/inline-dropdown": patch
"@pie-element/mc-populated-blank": minor
---

Default feedback follows the interface language, and print views mark languages as delivery does.

Controllers send the default feedback's catalog key in a new `feedbackKey` field, next to the English `feedback` they have always sent. Multiple choice sends it per choice, ebsr per choice in each part, and math inline and extended text entry send it on the view model. Delivery renders the key in the chrome language: the interface locale, else the item's declared language. The rendered text is marked with that language's `lang` and `dir`. Custom feedback, and default text an author wrote (the `defaultFeedback` of multiple choice or an ebsr part, or an edited default), comes without a key and renders as sent, even when it reads "Correct". A delivery older than this release still renders the English `feedback`, and a controller older than it sends no key, so delivery renders its English.

An item that declares a language, such as `es_ES`, now shows its default feedback in that language ("Correcto") under a host that sets no interface locale. Before, it showed "Correct".

`@pie-element/shared-controller-utils` adds `messageKey`, and `@pie-element/shared-i18n` adds `controllerMessage`, `stampOwnLanguage` and `chromeLabelRef`. `@pie-lib/render-ui`'s `Feedback` takes optional `lang` and `dir` props.

The print views of multiple choice, math inline, explicit constructed response, extended text entry, passage and mc-populated-blank now mark their host's `lang` and `dir` with the content language: the declared language, else a new optional `options.env.locale`. Their chrome follows the interface locale when a player publishes one, else the declared language, and is marked with its `lang` and `dir`. The React print views also name their region as delivery does, with `role="region"` and an `aria-labelledby` pointing at a hidden label. When nothing names a language, print leaves any `lang` and `dir` the page put on the element. Before, print hosts carried no `lang`, `dir`, role or name. Print views also render when a host sets the model before `options`, where they threw before.

Multiple choice, math inline, explicit constructed response, extended text entry, inline dropdown and passage set the host's `aria-labelledby` when their region label is drawn, through a ref (`chromeLabelRef`). Before, they set it before React committed the label, so the reference briefly pointed at a node that was not there yet. Math inline also compares a stored default note against the content language, as explicit constructed response does, so the default stored by an item whose language comes only from `env.locale` renders in the chrome language.

Print views fall back to the declared language when a player clears its interface locale. Multiple choice, math inline and explicit constructed response print now prepare a copy of the host's model, so switching the role from student to instructor prints the teacher instructions and rationale again.
