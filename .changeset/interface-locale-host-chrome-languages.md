---
"@pie-element/shared-i18n": minor
"@pie-element/multiple-choice": minor
"@pie-element/math-inline": minor
"@pie-element/explicit-constructed-response": minor
"@pie-element/extended-text-entry": minor
"@pie-element/inline-dropdown": minor
"@pie-element/passage": minor
"@pie-element/video-stimulus": minor
---

Elements keep the content language and the interface language apart.

Multiple choice, math inline, explicit constructed response, extended text entry, inline dropdown and passage name their region through `aria-labelledby`. It points at a hidden label marked with the interface language's `lang` and `dir`, in place of an `aria-label` on a host that carries the content language. `@pie-element/shared-i18n` adds `chromeLabelId` and `nameByChromeLabel` for this. `chromeLanguageAttributes` now always returns the served locale, `en-US` when nothing usable is requested, so chrome never inherits a content language from its host. The same marking now covers each element's hidden screen-reader heading. In multiple choice it also covers the answer-choices legend and the selection-limit messages; in math inline, the keypad instructions and the default note; in explicit constructed response, the default note; and in passage, numbered tab labels.

These elements and video stimulus stamp their host's `lang` and `dir` from a new view-model field, `contentLanguage`: the item's declared language, else the player's `env.locale`. The chrome still falls back to the declared language alone, so a host that sets no interface locale renders the same text as before.

Video stimulus reads the declared language as every element does: an item saved with `es_ES` now marks its host `es-ES`, where it marked nothing before. Video stimulus also marks `dir` beside `lang` on its stimulus root and caption, and a new video stimulus item no longer declares `language: 'en'`.
