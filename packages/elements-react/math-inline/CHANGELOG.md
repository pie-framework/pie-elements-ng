# @pie-element/math-inline

## 13.1.3

### Patch Changes

- [#835](https://github.com/pie-framework/pie-elements-ng/pull/835) [`26f9685`](https://github.com/pie-framework/pie-elements-ng/commit/26f9685d7009682d119ac9cea80b444d55ddff7c) Thanks [@dependabot](https://github.com/apps/dependabot)! - chore(deps)(deps-dev): bump vite from 8.4.1 to 8.4.2

- [#840](https://github.com/pie-framework/pie-elements-ng/pull/840) [`b39ff82`](https://github.com/pie-framework/pie-elements-ng/commit/b39ff82b03eb728fd54f56abdc98848ed973d173) Thanks [@CarlaCostea](https://github.com/CarlaCostea)! - fix(math-inline): score Advanced Multi answers saved with the spaces around their box (PIE-1826)

- [#846](https://github.com/pie-framework/pie-elements-ng/pull/846) [`a174d8f`](https://github.com/pie-framework/pie-elements-ng/commit/a174d8f46f021250ed9844c028f7d5b8b68eca7e) Thanks [@CarlaCostea](https://github.com/CarlaCostea)! - fix(math-inline): score units that MathLive saves as operator names (PIE-1828)

- [#820](https://github.com/pie-framework/pie-elements-ng/pull/820) [`9b22772`](https://github.com/pie-framework/pie-elements-ng/commit/9b227720060f4ecfdc97b7b10caafd9e62fbf393) Thanks [@lakatosandrei](https://github.com/lakatosandrei)! - feat: withhold the correct response in evaluate mode when the env sets `revealCorrectResponse: false`
  
  With `role: "student"`, multiple-choice, ebsr, explicit-constructed-response, inline-dropdown and math-inline mark only the student's own response, and offer no Show correct answer toggle. Their view model holds no correct response. pie-players' item session control sets the field under `feedback: "correctness"`. An env without the field, or with `role: "instructor"`, renders as before. `withholdsCorrectResponse(env)` in `@pie-element/shared-controller-utils` is the check.
- Updated dependencies [[`cd89359`](https://github.com/pie-framework/pie-elements-ng/commit/cd8935934e73f31f095f81eceb59c8ef78844399), [`a55c24f`](https://github.com/pie-framework/pie-elements-ng/commit/a55c24ffd72c3aa7833ec0faaf3616423789808b), [`eccaacc`](https://github.com/pie-framework/pie-elements-ng/commit/eccaacc198076bdcf207c515a9411598a4db7b5c), [`6280717`](https://github.com/pie-framework/pie-elements-ng/commit/6280717892096c93d6799abfead04c00e5eeaaec), [`2244e5e`](https://github.com/pie-framework/pie-elements-ng/commit/2244e5e0310b038058ee03cee692d9c1801dfb1b), [`56837d1`](https://github.com/pie-framework/pie-elements-ng/commit/56837d1ca4f946904041d97dcf5889b36af14454), [`578f698`](https://github.com/pie-framework/pie-elements-ng/commit/578f69881b8b5f8d7d217f4c61408cd81caeb208), [`0857e62`](https://github.com/pie-framework/pie-elements-ng/commit/0857e62c30633323c5b12de9950b08fbfc411921), [`9d6055f`](https://github.com/pie-framework/pie-elements-ng/commit/9d6055fb4c21287d34b0d23c703bbf6aa076324b), [`63ab3a5`](https://github.com/pie-framework/pie-elements-ng/commit/63ab3a545c0b14620bead5e7f3f62a530eaf1b19), [`50a883a`](https://github.com/pie-framework/pie-elements-ng/commit/50a883a185a44d8b5ddf76b9f395409d88de0fa8), [`467490c`](https://github.com/pie-framework/pie-elements-ng/commit/467490ca98df1c5911f8ac8ce12d20b98807fa1f), [`323fd89`](https://github.com/pie-framework/pie-elements-ng/commit/323fd89b79b02baef84cfb342ac7bdab998038dd), [`9b22772`](https://github.com/pie-framework/pie-elements-ng/commit/9b227720060f4ecfdc97b7b10caafd9e62fbf393)]:
  - @pie-element/shared-math-rendering-mathjax@0.1.14
  - @pie-lib/editable-html-tip-tap@3.2.3
  - @pie-lib/render-ui@8.1.3
  - @pie-lib/math-input-mathlive@2.0.7
  - @pie-lib/correct-answer-toggle@5.0.14
  - @pie-element/shared-i18n@0.2.2
  - @pie-element/shared-player-events@0.2.7
  - @pie-element/shared-configure-events@0.1.7
  - @pie-element/shared-controller-utils@0.2.1
  - @pie-element/shared-feedback@0.1.8
  - @pie-element/shared-lodash@0.1.8
  - @pie-element/shared-types@0.2.8
  - @pie-element/shared-utils@0.1.13
  - @pie-framework/math-validation@2.0.6
  - @pie-lib/config-ui@14.0.14
  - @pie-lib/math-toolbar@4.0.14

## 13.1.2

### Patch Changes

- Updated dependencies [[`7894535`](https://github.com/pie-framework/pie-elements-ng/commit/78945354827de1d6ea32ab572aa9526246214f95), [`a3d2e87`](https://github.com/pie-framework/pie-elements-ng/commit/a3d2e87497443f43e065859020066898ba4a64ae), [`866b2e3`](https://github.com/pie-framework/pie-elements-ng/commit/866b2e35043b9aa142822959a3472b801cc0fd21)]:
  - @pie-lib/config-ui@14.0.13
  - @pie-lib/math-toolbar@4.0.13
  - @pie-element/shared-utils@0.1.12
  - @pie-lib/render-ui@8.1.2
  - @pie-framework/math-validation@2.0.5
  - @pie-lib/math-input-mathlive@2.0.6
  - @pie-lib/editable-html-tip-tap@3.2.2
  - @pie-lib/correct-answer-toggle@5.0.13

## 13.1.1

### Patch Changes

- [#788](https://github.com/pie-framework/pie-elements-ng/pull/788) [`7228c97`](https://github.com/pie-framework/pie-elements-ng/commit/7228c978694585e87028d91b8b4cb534e7f484aa) Thanks [@chillenious](https://github.com/chillenious)! - chore(deps): replace or drop small, rarely-changing dependencies PIE-1706

- [#795](https://github.com/pie-framework/pie-elements-ng/pull/795) [`b348c14`](https://github.com/pie-framework/pie-elements-ng/commit/b348c1475174935ce8e1b508df5becf6dd7208bc) Thanks [@dependabot](https://github.com/apps/dependabot)! - chore(deps)(deps-dev): bump @vitejs/plugin-react from 6.3.0 to 6.3.1
- Updated dependencies [[`f24e492`](https://github.com/pie-framework/pie-elements-ng/commit/f24e492aa90741fb1796a1e230bf1efb5c8e61db), [`d339f63`](https://github.com/pie-framework/pie-elements-ng/commit/d339f6314f4f885b5b90acd5418700a7d4f99dca), [`6c06b39`](https://github.com/pie-framework/pie-elements-ng/commit/6c06b392c77aee13c957ff2374b916355ddffbb0), [`ff6db22`](https://github.com/pie-framework/pie-elements-ng/commit/ff6db2279ac11d44fd8b5a701677879d252a7705), [`a76eef9`](https://github.com/pie-framework/pie-elements-ng/commit/a76eef9382b6bfc0ac9a3419047c4fccc6821415), [`928d805`](https://github.com/pie-framework/pie-elements-ng/commit/928d805a7d23eb5eec2b3b03e87aed3d5f0bfee8), [`8ad7e97`](https://github.com/pie-framework/pie-elements-ng/commit/8ad7e972900f5e522a12dbfea09ba9f66b4f5da6)]:
  - @pie-element/shared-utils@0.1.11
  - @pie-framework/math-validation@2.0.4
  - @pie-lib/config-ui@14.0.12
  - @pie-lib/correct-answer-toggle@5.0.12
  - @pie-lib/editable-html-tip-tap@3.2.1
  - @pie-lib/math-input-mathlive@2.0.5
  - @pie-lib/math-toolbar@4.0.12
  - @pie-lib/render-ui@8.1.1
  - @pie-element/shared-math-rendering-mathjax@0.1.13
  - @pie-element/shared-i18n@0.2.1
  - @pie-element/shared-player-events@0.2.6

## 13.1.0

### Minor Changes

- [#781](https://github.com/pie-framework/pie-elements-ng/pull/781) [`ef6b26b`](https://github.com/pie-framework/pie-elements-ng/commit/ef6b26bb83e82546b681c726d13dcb5f17a9684f) Thanks [@arimieandreea](https://github.com/arimieandreea)! - Default feedback follows the interface language, and print views mark languages as delivery does.
  
  Controllers send the default feedback's catalog key in a new `feedbackKey` field, next to the English `feedback` they have always sent. Multiple choice sends it per choice, ebsr per choice in each part, and math inline and extended text entry send it on the view model. Delivery renders the key in the chrome language: the interface locale, else the item's declared language. The rendered text is marked with that language's `lang` and `dir`. Custom feedback, and default text an author wrote (the `defaultFeedback` of multiple choice or an ebsr part, or an edited default), comes without a key and renders as sent, even when it reads "Correct". A delivery older than this release still renders the English `feedback`, and a controller older than it sends no key, so delivery renders its English.
  
  An item that declares a language, such as `es_ES`, now shows its default feedback in that language ("Correcto") under a host that sets no interface locale. Before, it showed "Correct".
  
  `@pie-element/shared-controller-utils` adds `messageKey`, and `@pie-element/shared-i18n` adds `controllerMessage`, `stampOwnLanguage` and `chromeLabelRef`. `@pie-lib/render-ui`'s `Feedback` takes optional `lang` and `dir` props.
  
  The print views of multiple choice, math inline, explicit constructed response, extended text entry, passage and mc-populated-blank now mark their host's `lang` and `dir` with the content language: the declared language, else a new optional `options.env.locale`. Their chrome follows the interface locale when a player publishes one, else the declared language, and is marked with its `lang` and `dir`. The React print views also name their region as delivery does, with `role="region"` and an `aria-labelledby` pointing at a hidden label. When nothing names a language, print leaves any `lang` and `dir` the page put on the element. Before, print hosts carried no `lang`, `dir`, role or name. Print views also render when a host sets the model before `options`, where they threw before.
  
  Multiple choice, math inline, explicit constructed response, extended text entry, inline dropdown and passage set the host's `aria-labelledby` when their region label is drawn, through a ref (`chromeLabelRef`). Before, they set it before React committed the label, so the reference briefly pointed at a node that was not there yet. Math inline also compares a stored default note against the content language, as explicit constructed response does, so the default stored by an item whose language comes only from `env.locale` renders in the chrome language.
  
  Print views fall back to the declared language when a player clears its interface locale. Multiple choice, math inline and explicit constructed response print now prepare a copy of the host's model, so switching the role from student to instructor prints the teacher instructions and rationale again.

- [#776](https://github.com/pie-framework/pie-elements-ng/pull/776) [`9b2d275`](https://github.com/pie-framework/pie-elements-ng/commit/9b2d2750878d15c9b019e2fc910930a2556455b9) Thanks [@arimieandreea](https://github.com/arimieandreea)! - Elements keep the content language and the interface language apart.
  
  Multiple choice, math inline, explicit constructed response, extended text entry, inline dropdown and passage name their region through `aria-labelledby`. It points at a hidden label marked with the interface language's `lang` and `dir`, in place of an `aria-label` on a host that carries the content language. `@pie-element/shared-i18n` adds `chromeLabelId` and `nameByChromeLabel` for this. `chromeLanguageAttributes` now always returns the served locale, `en-US` when nothing usable is requested, so chrome never inherits a content language from its host. The same marking now covers each element's hidden screen-reader heading. In multiple choice it also covers the answer-choices legend and the selection-limit messages; in math inline, the keypad instructions and the default note; in explicit constructed response, the default note; and in passage, numbered tab labels.
  
  These elements and video stimulus stamp their host's `lang` and `dir` from a new view-model field, `contentLanguage`: the item's declared language, else the player's `env.locale`. The chrome still falls back to the declared language alone, so a host that sets no interface locale renders the same text as before. That includes the editors: `@pie-lib/editable-html-tip-tap` takes an optional `chromeLanguage`, which its toolbar follows when no interface locale is published, ahead of `language`, the content language. Extended text entry passes it to the response and comment editors, and the mask's constructed-response blanks pass their interface language, so under `env.locale` alone the toolbars stay in the declared language, else `en-US`. An editor given no `chromeLanguage` labels its toolbar as before.
  
  Video stimulus reads the declared language as every element does: an item saved with `es_ES` now marks its host `es-ES`, where it marked nothing before. Video stimulus also marks `dir` beside `lang` on its stimulus root and caption, and a new video stimulus item no longer declares `language: 'en'`.

### Patch Changes

- [#782](https://github.com/pie-framework/pie-elements-ng/pull/782) [`4f47d41`](https://github.com/pie-framework/pie-elements-ng/commit/4f47d416440b2927892663b19ac49fa1ca2f1b2a) Thanks [@lakatosandrei](https://github.com/lakatosandrei)! - ArrowUp and ArrowDown move the caret between the numerator and the denominator of a fraction typed in an answer block, as they did in MathQuill and do in the authoring editor. That includes an empty numerator or denominator, as typing `/` or the keypad's fraction key leaves it, and a caret in a root or in the limits of a sum or integral inside the fraction. MathLive only moves vertically to another answer block in a read-only field, so in gather mode ArrowUp did nothing there and ArrowDown left the fraction. A matrix typed in an answer block gets ArrowUp and ArrowDown between its rows the same way. In math-inline, ArrowDown no longer moves into the keypad on every press: it moves into the keypad from the bottom of the field, as the keypad instructions now say in every locale, and it still opens the keypad again after Escape. Shift+ArrowDown at the bottom of the field leaves focus there.

- [#760](https://github.com/pie-framework/pie-elements-ng/pull/760) [`c216707`](https://github.com/pie-framework/pie-elements-ng/commit/c216707c763cffb637f925e9e6f2d8477b41da26) Thanks [@dependabot](https://github.com/apps/dependabot)! - chore(deps)(deps-dev): bump the test-dependencies group across 1 directory with 2 updates

- [#768](https://github.com/pie-framework/pie-elements-ng/pull/768) [`4b4f178`](https://github.com/pie-framework/pie-elements-ng/commit/4b4f178222f9a5084a730a0eb3e62d0ca0ed7ede) Thanks [@dependabot](https://github.com/apps/dependabot)! - chore(deps)(deps-dev): bump vite from 8.3.8 to 8.4.0

- [#780](https://github.com/pie-framework/pie-elements-ng/pull/780) [`d347446`](https://github.com/pie-framework/pie-elements-ng/commit/d347446c5984af96a3007bacdef66adca7c72ffb) Thanks [@PatriciaRomaniuc](https://github.com/PatriciaRomaniuc)! - feat(render-ui,config-ui): give the React elements one MUI theme driven by the --pie-* tokens (PIE-1568)
- Updated dependencies [[`c0d1d9a`](https://github.com/pie-framework/pie-elements-ng/commit/c0d1d9aee02fb8c01d4e748b2b272c1f7a47fe1a), [`ef6b26b`](https://github.com/pie-framework/pie-elements-ng/commit/ef6b26bb83e82546b681c726d13dcb5f17a9684f), [`9b2d275`](https://github.com/pie-framework/pie-elements-ng/commit/9b2d2750878d15c9b019e2fc910930a2556455b9), [`4f47d41`](https://github.com/pie-framework/pie-elements-ng/commit/4f47d416440b2927892663b19ac49fa1ca2f1b2a), [`56f39bd`](https://github.com/pie-framework/pie-elements-ng/commit/56f39bd47f69727607b3a5325118d3a2400d0f9e), [`56c963d`](https://github.com/pie-framework/pie-elements-ng/commit/56c963d145d353528852cb819c21ede17b7f9842), [`51dba27`](https://github.com/pie-framework/pie-elements-ng/commit/51dba27ebfde842d63f1260117f95676c3e94bbe), [`73e9b1f`](https://github.com/pie-framework/pie-elements-ng/commit/73e9b1fead4bbec7281e974347ce48ff2eab54c2), [`a864e68`](https://github.com/pie-framework/pie-elements-ng/commit/a864e68b6dc6f247e8f467058332b90d07dedddf), [`545cc1e`](https://github.com/pie-framework/pie-elements-ng/commit/545cc1e8e706ff7cc5ae02dbf0d3a7702c833bee), [`b10f82c`](https://github.com/pie-framework/pie-elements-ng/commit/b10f82c621fcef62c3c141178d5d3b5ff53c6c55)]:
  - @pie-lib/config-ui@14.0.11
  - @pie-element/shared-controller-utils@0.2.0
  - @pie-element/shared-i18n@0.2.0
  - @pie-lib/render-ui@8.1.0
  - @pie-lib/editable-html-tip-tap@3.2.0
  - @pie-lib/math-input-mathlive@2.0.4
  - @pie-element/shared-configure-events@0.1.6
  - @pie-element/shared-feedback@0.1.7
  - @pie-element/shared-lodash@0.1.7
  - @pie-element/shared-math-rendering-mathjax@0.1.12
  - @pie-element/shared-player-events@0.2.5
  - @pie-element/shared-types@0.2.7
  - @pie-element/shared-utils@0.1.10
  - @pie-framework/math-validation@2.0.3
  - @pie-lib/math-toolbar@4.0.11
  - @pie-lib/correct-answer-toggle@5.0.11

## 13.0.10

### Patch Changes

- [#725](https://github.com/pie-framework/pie-elements-ng/pull/725) [`0179f77`](https://github.com/pie-framework/pie-elements-ng/commit/0179f77af5f5ff71c98cf990ebdca043a64b2000) Thanks [@dependabot](https://github.com/apps/dependabot)! - chore(deps)(deps): bump the test-dependencies group across 1 directory with 3 updates

- [#726](https://github.com/pie-framework/pie-elements-ng/pull/726) [`6251543`](https://github.com/pie-framework/pie-elements-ng/commit/62515439569d6deae0f6ddadab198d122281510f) Thanks [@dependabot](https://github.com/apps/dependabot)! - chore(deps)(deps): bump mathlive from 0.110.0 to 0.111.4

- [#731](https://github.com/pie-framework/pie-elements-ng/pull/731) [`a6fdb77`](https://github.com/pie-framework/pie-elements-ng/commit/a6fdb77fbccdf1f16e0edd988323767982cb86a6) Thanks [@dependabot](https://github.com/apps/dependabot)! - chore(deps)(deps): bump @testing-library/jest-dom from 7.0.1 to 8.0.0
- Updated dependencies [[`758ed46`](https://github.com/pie-framework/pie-elements-ng/commit/758ed4698ec9866774a08e2a650a2c79f1713b7b), [`b374f1d`](https://github.com/pie-framework/pie-elements-ng/commit/b374f1d429e17ffa530d9a3c42f30c6f04357d7a), [`1e71f45`](https://github.com/pie-framework/pie-elements-ng/commit/1e71f45e16b2de4dd327910afbea325add4960fd), [`9d45dff`](https://github.com/pie-framework/pie-elements-ng/commit/9d45dff4b2af6b91295df3afa9f5d476701a4d50), [`c70c18f`](https://github.com/pie-framework/pie-elements-ng/commit/c70c18fbc6db7cbe47cf30b944cd27166fa0cad8), [`4cd6edd`](https://github.com/pie-framework/pie-elements-ng/commit/4cd6edd6c287992d1154d9247417e5498d2ea821), [`28d3d30`](https://github.com/pie-framework/pie-elements-ng/commit/28d3d3073a92041963b7b9a49574922c02f56bd8), [`8af641b`](https://github.com/pie-framework/pie-elements-ng/commit/8af641b172318e911622b70e77403d5546d23181)]:
  - @pie-element/shared-utils@0.1.9
  - @pie-element/shared-configure-events@0.1.5
  - @pie-element/shared-controller-utils@0.1.7
  - @pie-element/shared-feedback@0.1.6
  - @pie-element/shared-i18n@0.1.5
  - @pie-element/shared-lodash@0.1.6
  - @pie-element/shared-math-rendering-mathjax@0.1.11
  - @pie-element/shared-player-events@0.2.4
  - @pie-element/shared-types@0.2.6
  - @pie-framework/math-validation@2.0.2
  - @pie-lib/config-ui@14.0.10
  - @pie-lib/correct-answer-toggle@5.0.10
  - @pie-lib/editable-html-tip-tap@3.1.5
  - @pie-lib/math-input-mathlive@2.0.3
  - @pie-lib/math-toolbar@4.0.10
  - @pie-lib/render-ui@8.0.10

## 13.0.9

### Patch Changes

- [#714](https://github.com/pie-framework/pie-elements-ng/pull/714) [`3596afb`](https://github.com/pie-framework/pie-elements-ng/commit/3596afb8b2327ab7690243f5299519ec9418ab68) Thanks [@PatriciaRomaniuc](https://github.com/PatriciaRomaniuc)! - The math keypad opens when the learner focuses the answer field, by Tab or a click, as in math-templated. It follows the caret between answer blocks and closes on Escape. ArrowDown moves focus into the open keypad, and reopens it after Escape. Escape in the keypad now returns focus to the answer field, where it used to drop focus. The keypad instructions read to screen-reader users now say to use the down arrow key to move into the keypad and the tab key to move between its buttons, in every locale. `focusFirstInput()`, and with it the item player's `focus()`, still leaves the keypad closed, as the element contract's focus hook requires (WCAG 3.2.1) (PIE-1512).

- [#718](https://github.com/pie-framework/pie-elements-ng/pull/718) [`32d8334`](https://github.com/pie-framework/pie-elements-ng/commit/32d83340a0939d588bea7ab6297964ac68665821) Thanks [@chillenious](https://github.com/chillenious)! - chore: bump Kit, DaisyUI and Vite, share the IIFE and resolver configs, fix the dev:demo port lock
- Updated dependencies [[`5d5d6ab`](https://github.com/pie-framework/pie-elements-ng/commit/5d5d6abcdf7d12a03700d47d6744b404bd6187d3)]:
  - @pie-element/shared-configure-events@0.1.4
  - @pie-element/shared-controller-utils@0.1.6
  - @pie-element/shared-feedback@0.1.5
  - @pie-element/shared-i18n@0.1.4
  - @pie-element/shared-lodash@0.1.5
  - @pie-element/shared-math-rendering-mathjax@0.1.10
  - @pie-element/shared-player-events@0.2.3
  - @pie-element/shared-types@0.2.5
  - @pie-element/shared-utils@0.1.8
  - @pie-framework/math-validation@2.0.1
  - @pie-lib/config-ui@14.0.9
  - @pie-lib/correct-answer-toggle@5.0.9
  - @pie-lib/editable-html-tip-tap@3.1.4
  - @pie-lib/math-input-mathlive@2.0.2
  - @pie-lib/math-toolbar@4.0.9
  - @pie-lib/render-ui@8.0.9

## 13.0.8

### Patch Changes

- [#662](https://github.com/pie-framework/pie-elements-ng/pull/662) [`37648bb`](https://github.com/pie-framework/pie-elements-ng/commit/37648bbd3f84acb84b61cc8df5cc32c41bd7f719) Thanks [@chillenious](https://github.com/chillenious)! - Where the content language names a region that writes a decimal comma (`es-ES`, `de-DE`), math-inline and math-templated read a number's one `,` or `{,}` as its decimal point and `;` as the list separator. A `.` is still a decimal point, and a number with two marks stays as typed. A language without a region, such as `es`, keeps the point, and so does an underscore code such as `es_ES`, which math scoring reads as its language alone. A `model.language` that names no language, `und` among them, gives way to `env.locale`.

- [#632](https://github.com/pie-framework/pie-elements-ng/pull/632) [`44270c3`](https://github.com/pie-framework/pie-elements-ng/commit/44270c3fb1178fd00cd72c70f86570d9f915c20b) Thanks [@chillenious](https://github.com/chillenious)! - These elements' interface text follows the interface locale a player publishes, else the item's `language`, in fourteen languages, and an element stamps `lang` and `dir` only when the item declares a language. ebsr reads the declared language from part A when the item sets none, and both parts, including a part that declares no language, follow the same locale. Text that rendered in English whatever the language now translates: rubric's point counts and sample-answer heading, the editor's accessible name and the annotation buttons in extended-text-entry, and math-inline's note label. The alternates note in explicit-constructed-response and math-inline shows in the interface locale unless the item carries an authored note; a stored copy of the default note counts as no note, and math-inline no longer shows its note label twice.

- [#635](https://github.com/pie-framework/pie-elements-ng/pull/635) [`dda73a6`](https://github.com/pie-framework/pie-elements-ng/commit/dda73a6124deccb371b9b93ab9c515495e1e7f35) Thanks [@chillenious](https://github.com/chillenious)! - complex-rubric passes the item's `language` to its embedded rubric unless that rubric declares its own. `@pie-element/shared-i18n` exports `authoredOrDefault`, which the alternates notes now share; a stored default with non-breaking spaces also counts as no note. `ConstructedResponse` in `@pie-lib/mask-markup` names its blanks in `language` and marks their text in the new `contentLanguage`, so explicit-constructed-response's blank names follow the interface locale. `@pie-lib/editable-html-tip-tap` labels its toolbar in the published interface locale, else its `language`.

- [#550](https://github.com/pie-framework/pie-elements-ng/pull/550) [`8f90c30`](https://github.com/pie-framework/pie-elements-ng/commit/8f90c30d2149d0070c660208729d0cb506ebdc26) Thanks [@chillenious](https://github.com/chillenious)! - Keys that commit or steer an IME composition no longer trigger element shortcuts: Enter and Escape in a drawing-response text box, Escape in math-inline, the arrow keys on fraction-model's count fields, and multiple choice's number and letter shortcuts. Safari's committing Enter, which reports `keyCode` 229 with `isComposing` false, is covered. `@pie-element/shared-utils` exports the check as `isComposingKeyEvent`.

- [#650](https://github.com/pie-framework/pie-elements-ng/pull/650) [`312f3b0`](https://github.com/pie-framework/pie-elements-ng/commit/312f3b082a988ca65f051d9e5ed0488ffd31b20c) Thanks [@chillenious](https://github.com/chillenious)! - Score with `@pie-framework/math-validation` 2.0.0, which is now developed in this repository, in place of 1.x (`^1.0.0`). The package depends on exactly 2.0.0, and its browser bundles include it. The [`@pie-framework/math-validation` changelog](https://github.com/pie-framework/pie-elements-ng/blob/master/packages/shared/math-validation/CHANGELOG.md) for 1.4.3 and 2.0.0 lists the score changes.

- [#693](https://github.com/pie-framework/pie-elements-ng/pull/693) [`4415bd4`](https://github.com/pie-framework/pie-elements-ng/commit/4415bd49e80674802f8e2a7d3f6ead3abc302a5a) Thanks [@PatriciaRomaniuc](https://github.com/PatriciaRomaniuc)! - Theme the evaluate-mode tooltip (the show correct answer toggle, teacher instructions, note, rationale and feedback). It now renders inside the element rather than at the end of the page, so it follows the host's color scheme, and it paints the theme's raised surface (`--pie-surface`) with `--pie-text` and a `--pie-border-dark` frame instead of a fixed purple with a pink border. The Show/Hide links keep the `--pie-tertiary` link color, and the toggle no longer sits on a page-background box.

- [#648](https://github.com/pie-framework/pie-elements-ng/pull/648) [`d62da7a`](https://github.com/pie-framework/pie-elements-ng/commit/d62da7a0d3a24a890a57cd48bbb328e0a8db8b50) Thanks [@chillenious](https://github.com/chillenious)! - Score alternates stored as `{ answer, id }`, which were skipped, and show them in the authoring editor.

- [#679](https://github.com/pie-framework/pie-elements-ng/pull/679) [`71557c8`](https://github.com/pie-framework/pie-elements-ng/commit/71557c80bb642f3bbeb2f0c182dfa928a9405c45) Thanks [@PatriciaRomaniuc](https://github.com/PatriciaRomaniuc)! - Show one correctness border on the math response area in evaluate mode: the answer box turns red or green instead of getting a second border drawn around it. The correct answer, when shown or printed for an instructor, keeps its green frame.

- [#708](https://github.com/pie-framework/pie-elements-ng/pull/708) [`9845305`](https://github.com/pie-framework/pie-elements-ng/commit/9845305219ed56ce012d4650b68863038f97a974) Thanks [@CarlaCostea](https://github.com/CarlaCostea)! - In literal mode with `ignoreOrder`, a product of several fractions now matches the same fractions in another order, also with the factors inside them reordered, as `\frac{c}{d}\cdot\frac{bz}{2}` matches `\frac{zb}{2}\cdot\frac{c}{d}` (PIE-1541). Terms and factors are sorted inside out, so the sums of a product may be reordered inside too, as `(b+z)(c+w)` matches `(z+b)(w+c)`. 1.4.3 rejected these, so re-scoring can also turn answers like this from incorrect to correct. Sorting only reorders them: a numerator or denominator moved to another fraction still doesn't match, so neither `\frac{4}{3}\cdot\frac{2}{5}` nor `\frac{2\cdot4}{3\cdot5}` matches `\frac{2}{3}\cdot\frac{4}{5}`. A single fraction still takes the factors beside it into its numerator, as in 1.4.3, so `2\cdot\frac{4}{5}` matches `\frac{2\cdot4}{5}`.

- [#694](https://github.com/pie-framework/pie-elements-ng/pull/694) [`c6477cc`](https://github.com/pie-framework/pie-elements-ng/commit/c6477cc179b3924b6e2a1c85f2e12dfcdb89342b) Thanks [@CarlaCostea](https://github.com/CarlaCostea)! - Symbolic mode no longer takes seconds to minutes to compare high powers and products of sums, such as `(x+1)^{8}` or `(a+b+c+d)^{3}`: past a size limit, `@pie-framework/math-validation` compares the two expressions at sample points instead of multiplying them out (PIE-1532).
  
  Score changes to expect when re-scoring: past that limit, some correct answers that were rejected now match, such as `(x+y)^{2}(x+y)^{3}` for `(x+y)^{5}` and `(x+1)^{7.0}` for `(1+x)^{7}`. A wrong answer that differs from the key by less than about 1e-10 of its value now matches too, such as `(x+100)^{6}+1` for `(x+100)^{6}`. With a variable in a denominator, the denominators must also be zero at the same values, complex ones included (PIE-1540). So `(x+1)^{5}x^{-1}` matches `\frac{(x+1)^{5}}{x}`, and a factor may be written out, as `\frac{(x+1)^{5}}{x^{3}+2x^{2}}` matches `\frac{(x+1)^{5}}{x^{2}(x+2)}`, while a form with a removable hole, such as `\frac{x^{6}-1}{x-1}(x+1)^{4}`, still does not match `(x^{5}+x^{4}+x^{3}+x^{2}+x+1)(x+1)^{4}`. 1.4.3 compared the multiplied-out denominators instead, so some correct answers it rejected now match, such as `(x+1)^{8}+\frac{1}{x-1}+\frac{1}{x^{2}-1}` for `(x+1)^{8}+\frac{x+2}{x^{2}-1}` and `-\frac{(x+1)^{5}}{x-1}` for `\frac{(x+1)^{5}}{1-x}`. A fraction inside a denominator can still hide a hole, as in 1.4.3: `\frac{(x+1)^{8}}{\frac{1}{x}}` matches `x(x+1)^{8}`. A sum under a variable exponent, such as `(x+1)^{y}`, keeps the verdict it gets without multiplying out. The existing fixtures keep their verdicts in both argument orders.

- [#698](https://github.com/pie-framework/pie-elements-ng/pull/698) [`c335d4f`](https://github.com/pie-framework/pie-elements-ng/commit/c335d4f0e08dd47c845c173adb94a9619ba3474a) Thanks [@CarlaCostea](https://github.com/CarlaCostea)! - Ships the license notice of math-validation's LaTeX parser, which is derived from math-expressions and used under Apache-2.0, in the `THIRD_PARTY_LICENSES.txt` of math-validation's build and of every math-inline and math-templated bundle that includes the parser (PIE-1535).

- [#702](https://github.com/pie-framework/pie-elements-ng/pull/702) [`ebc82a5`](https://github.com/pie-framework/pie-elements-ng/commit/ebc82a53824fda260f0e2ab52fc918ba027801e7) Thanks [@CarlaCostea](https://github.com/CarlaCostea)! - `@pie-framework/math-validation` no longer accepts some wrong answers that sorting made identical to the key (PIE-1541), in symbolic mode and in literal mode with `ignoreOrder`. A product with a fraction or a negative power among its factors kept only the single symbols and numbers beside it, so `(x+2)x^{-1}` matched `(x+1)x^{-1}`. A nested negation, quotient or power was merged into its parent, so `-(-x)` matched `-x`, `\frac{\frac{b}{c}}{a}` matched `\frac{a}{\frac{b}{c}}` and `2^{3^{x}}` matched `(3^{x})^{2}`. 1.4.3 has the same fault, so re-scoring can turn answers like these from correct to incorrect.

- [#671](https://github.com/pie-framework/pie-elements-ng/pull/671) [`63067bb`](https://github.com/pie-framework/pie-elements-ng/commit/63067bbba582453a7c93207838bb0ad4b530f32f) Thanks [@CarlaCostea](https://github.com/CarlaCostea)! - Answers typed in the MathLive editor score again as they did in MathQuill (PIE-1514). MathLive writes a single-digit argument without braces (`\frac12`, `2\frac34`, `\sqrt2`), which the math scorer does not parse, so a correct fraction or root scored 0, and an author's key typed with the fraction key matched nothing else. The editor now stores the braced form MathQuill stored (`\frac{1}{2}`). In Advanced Multi, the complete answer is the expression with the answers in place, as MathQuill gave it (`x=2`), no longer wrapped in `\MathQuillMathField[r1]{2}`, which no key matched.

- [#559](https://github.com/pie-framework/pie-elements-ng/pull/559) [`efc633c`](https://github.com/pie-framework/pie-elements-ng/commit/efc633cb4a3b7870f2237d374d43bcd6d1b18d8c) Thanks [@dependabot](https://github.com/apps/dependabot)! - chore(deps)(deps-dev): bump vite from 8.3.4 to 8.3.5

- [#566](https://github.com/pie-framework/pie-elements-ng/pull/566) [`a760d62`](https://github.com/pie-framework/pie-elements-ng/commit/a760d62cbe133327784d57dd1719292c44452f5e) Thanks [@dependabot](https://github.com/apps/dependabot)! - chore(deps)(deps-dev): bump @vitejs/plugin-react from 6.1.1 to 6.1.2

- [#570](https://github.com/pie-framework/pie-elements-ng/pull/570) [`0585bc2`](https://github.com/pie-framework/pie-elements-ng/commit/0585bc20bf7669c380e6a30e6f8816152063d514) Thanks [@dependabot](https://github.com/apps/dependabot)! - chore(deps)(deps-dev): bump vitest from 4.1.11 to 5.0.5

- [#572](https://github.com/pie-framework/pie-elements-ng/pull/572) [`2f210d0`](https://github.com/pie-framework/pie-elements-ng/commit/2f210d0d36ae63fa953153c5354e26e1cadeb76a) Thanks [@dependabot](https://github.com/apps/dependabot)! - chore(deps)(deps-dev): bump happy-dom from 20.14.5 to 21.0.4

- [#611](https://github.com/pie-framework/pie-elements-ng/pull/611) [`36adf8d`](https://github.com/pie-framework/pie-elements-ng/commit/36adf8de8c13d0c19ec7af57dd1599fa22e514fc) Thanks [@lakatosandrei](https://github.com/lakatosandrei)! - feat: migrate math-input-mathlive to this repo [PIE-1345]

- [#615](https://github.com/pie-framework/pie-elements-ng/pull/615) [`ca4e017`](https://github.com/pie-framework/pie-elements-ng/commit/ca4e01737d08875caa6b334f0f596332a31be45e) Thanks [@chillenious](https://github.com/chillenious)! - chore: declare the MIT licence in every published manifest

- [#618](https://github.com/pie-framework/pie-elements-ng/pull/618) [`807b250`](https://github.com/pie-framework/pie-elements-ng/commit/807b2509f5e13c571ccf78175fedd749d9d311e3) Thanks [@chillenious](https://github.com/chillenious)! - feat(math-inline): add a literal validation option that compares numbers by value (PIE-1502)

- [#641](https://github.com/pie-framework/pie-elements-ng/pull/641) [`6b3a398`](https://github.com/pie-framework/pie-elements-ng/commit/6b3a3987fe0b11cc885d75168622ccbfa85d5e44) Thanks [@dependabot](https://github.com/apps/dependabot)! - chore(deps)(deps-dev): bump the test-dependencies group across 1 directory with 2 updates

- [#643](https://github.com/pie-framework/pie-elements-ng/pull/643) [`9db0a48`](https://github.com/pie-framework/pie-elements-ng/commit/9db0a48bd03a2d31bdb805d45258700317b6d8b7) Thanks [@dependabot](https://github.com/apps/dependabot)! - chore(deps)(deps-dev): bump @vitejs/plugin-react from 6.1.2 to 6.2.1

- [#647](https://github.com/pie-framework/pie-elements-ng/pull/647) [`7d3a323`](https://github.com/pie-framework/pie-elements-ng/commit/7d3a32301eb3393937961919256da39e57e8104f) Thanks [@dependabot](https://github.com/apps/dependabot)! - chore(deps)(deps-dev): bump vite from 8.3.5 to 8.3.6

- [#656](https://github.com/pie-framework/pie-elements-ng/pull/656) [`ab1c731`](https://github.com/pie-framework/pie-elements-ng/commit/ab1c7310a6129afbbcfff49d9055ad726e2b9356) Thanks [@chillenious](https://github.com/chillenious)! - fix(packaging): ship the MIT LICENSE in every publishable package

- [#670](https://github.com/pie-framework/pie-elements-ng/pull/670) [`64b779e`](https://github.com/pie-framework/pie-elements-ng/commit/64b779e23cd4fb04b9be44e22e60135a84bd0f11) Thanks [@chillenious](https://github.com/chillenious)! - feat(math-inline): focusFirstInput() focuses the answer field (PIE-1503)

- [#684](https://github.com/pie-framework/pie-elements-ng/pull/684) [`e729ead`](https://github.com/pie-framework/pie-elements-ng/commit/e729eadca70c1057ca896f84e5033d72a1fbdcff) Thanks [@dependabot](https://github.com/apps/dependabot)! - chore(deps)(deps-dev): bump @vitejs/plugin-react from 6.2.1 to 6.3.0

- [#547](https://github.com/pie-framework/pie-elements-ng/pull/547) [`9072e7c`](https://github.com/pie-framework/pie-elements-ng/commit/9072e7cca26f08246c8f85984651f5b3cbad1a93) Thanks [@chillenious](https://github.com/chillenious)! - Typed responses compare through a shared normalizer: digits in any Unicode digit system match their ASCII form, `٫` and `٬` read as the content language's decimal and group marks, and bidi controls, tatweel and presentation forms no longer break a match. Simple-cloze and charting labels fold Turkish and Azerbaijani İ/ı correctly. ASCII responses score as before, except in Turkish and Azerbaijani content, where `I` folds to `ı` and so no longer matches `i`. `PieEnvironment` gains an optional `locale`, the item's content language, which an element's `model.language` overrides.

- [#692](https://github.com/pie-framework/pie-elements-ng/pull/692) [`8957038`](https://github.com/pie-framework/pie-elements-ng/commit/895703874913fe412c271bc26ce4c75232b4c766) Thanks [@chillenious](https://github.com/chillenious)! - Screen-reader-only text is clipped in place, where it was moved 10,000px to the left, which gave right-to-left pages a horizontal scroll that long. Multiple choice, and EBSR through it, supply the answer eliminator each choice's row as its container and the label text as its content, so the toggle ends the row and the eliminator marks the text, leaving the radio button or checkbox untouched.

- [#655](https://github.com/pie-framework/pie-elements-ng/pull/655) [`38838ba`](https://github.com/pie-framework/pie-elements-ng/commit/38838bae2b474a1cb629b6d47022c4b64b740850) Thanks [@chillenious](https://github.com/chillenious)! - Ship the license and NOTICE texts of every bundled third-party package in `THIRD_PARTY_LICENSES.txt` files beside the build output that bundles it.
- Updated dependencies [[`0a4b2fc`](https://github.com/pie-framework/pie-elements-ng/commit/0a4b2fc8b89bf4929e582824ad196a82561aa1f0), [`37648bb`](https://github.com/pie-framework/pie-elements-ng/commit/37648bbd3f84acb84b61cc8df5cc32c41bd7f719), [`7ef03df`](https://github.com/pie-framework/pie-elements-ng/commit/7ef03dff834d80f56305af5f8e09c153af32b62b), [`83ca35e`](https://github.com/pie-framework/pie-elements-ng/commit/83ca35e55d19a15920960c6cc3dd8eebbbd718d4), [`ef6f5d9`](https://github.com/pie-framework/pie-elements-ng/commit/ef6f5d9c3ae4733ff70e4f056f1b524e62553f87), [`c6d745b`](https://github.com/pie-framework/pie-elements-ng/commit/c6d745b2e3216502c4488bd1504771f04a095206), [`dda73a6`](https://github.com/pie-framework/pie-elements-ng/commit/dda73a6124deccb371b9b93ab9c515495e1e7f35), [`c16bda2`](https://github.com/pie-framework/pie-elements-ng/commit/c16bda219ae96974e60e6e747809b1481c01bee8), [`c9ddebe`](https://github.com/pie-framework/pie-elements-ng/commit/c9ddebe12ab58d1d1c98a27f09aeca7005464253), [`b93d1e1`](https://github.com/pie-framework/pie-elements-ng/commit/b93d1e1d4d775938abc5d51df0529d6f7fd88aa3), [`8f90c30`](https://github.com/pie-framework/pie-elements-ng/commit/8f90c30d2149d0070c660208729d0cb506ebdc26), [`fabbfd6`](https://github.com/pie-framework/pie-elements-ng/commit/fabbfd6760a323315d4cb0dacef8cafc4d62fdbb), [`bcb1514`](https://github.com/pie-framework/pie-elements-ng/commit/bcb15145be9740e5ed5f355a37c9bc0f2d9540e9), [`ca1d678`](https://github.com/pie-framework/pie-elements-ng/commit/ca1d678afbf8e3291f2611de49611cc13276625b), [`f2c076c`](https://github.com/pie-framework/pie-elements-ng/commit/f2c076c334457490e07ea3995639998f178140af), [`81c8941`](https://github.com/pie-framework/pie-elements-ng/commit/81c8941e768b04403d47620ee2d5ce835def8b95), [`99bb5f8`](https://github.com/pie-framework/pie-elements-ng/commit/99bb5f8eabf168e686af739cc65ba45e0d744b8d), [`9845305`](https://github.com/pie-framework/pie-elements-ng/commit/9845305219ed56ce012d4650b68863038f97a974), [`67e54ad`](https://github.com/pie-framework/pie-elements-ng/commit/67e54ad81d769577ae69b681e1439b7102ee35b2), [`c6477cc`](https://github.com/pie-framework/pie-elements-ng/commit/c6477cc179b3924b6e2a1c85f2e12dfcdb89342b), [`859a118`](https://github.com/pie-framework/pie-elements-ng/commit/859a1182873e32d272be3996ab2b5b21e059b074), [`c335d4f`](https://github.com/pie-framework/pie-elements-ng/commit/c335d4f0e08dd47c845c173adb94a9619ba3474a), [`ebc82a5`](https://github.com/pie-framework/pie-elements-ng/commit/ebc82a53824fda260f0e2ab52fc918ba027801e7), [`312f3b0`](https://github.com/pie-framework/pie-elements-ng/commit/312f3b082a988ca65f051d9e5ed0488ffd31b20c), [`8574fb0`](https://github.com/pie-framework/pie-elements-ng/commit/8574fb0be686830c9e67c15931dd114d349cd357), [`63067bb`](https://github.com/pie-framework/pie-elements-ng/commit/63067bbba582453a7c93207838bb0ad4b530f32f), [`5be734a`](https://github.com/pie-framework/pie-elements-ng/commit/5be734ab5041b69fe3b2b0f984fcb7ea00ebb428), [`3d364e6`](https://github.com/pie-framework/pie-elements-ng/commit/3d364e651386bd5ec5c03c0cbac9800dbed51ea8), [`6ac2b66`](https://github.com/pie-framework/pie-elements-ng/commit/6ac2b6616b4c49333cf0aee02d08d89b453a73cd), [`5479c19`](https://github.com/pie-framework/pie-elements-ng/commit/5479c19523118e69286e8dc8d142eb183edbdf2b), [`2a1c76f`](https://github.com/pie-framework/pie-elements-ng/commit/2a1c76f514ca7f96448032b5a9a05a3363f7aab6), [`b0cf3ee`](https://github.com/pie-framework/pie-elements-ng/commit/b0cf3ee97bb6bce681b4aa080e5e613d49b0d9b5), [`2867c08`](https://github.com/pie-framework/pie-elements-ng/commit/2867c082419e42a211067959be12d8e310403e2e), [`56815e9`](https://github.com/pie-framework/pie-elements-ng/commit/56815e989a915ee488f53127558eb3c2f2cdff55), [`d72e661`](https://github.com/pie-framework/pie-elements-ng/commit/d72e6613edc3bccfa6a08fca9fa4e1131bed1c3d), [`85b7459`](https://github.com/pie-framework/pie-elements-ng/commit/85b7459adb3f4cd4a16dea431e125564836897de), [`d1b289a`](https://github.com/pie-framework/pie-elements-ng/commit/d1b289aab510f096acd4c4e72d6295e47e4ae6dd), [`dad2ab7`](https://github.com/pie-framework/pie-elements-ng/commit/dad2ab753822922fd39bcd1dccc0ec260666892f), [`8c2f4b2`](https://github.com/pie-framework/pie-elements-ng/commit/8c2f4b2d2dc6c0565da0d78b27d76d3c2091217f), [`c7c7bd4`](https://github.com/pie-framework/pie-elements-ng/commit/c7c7bd4b475feca995456ecb80ad3d1f4df80fc1), [`ba356b8`](https://github.com/pie-framework/pie-elements-ng/commit/ba356b834b71ac81b5d54d856f3af35b4c5dd3e9), [`1a8c0d5`](https://github.com/pie-framework/pie-elements-ng/commit/1a8c0d547e56ab4078f7a399c8667325d3db1dcd), [`23ff76a`](https://github.com/pie-framework/pie-elements-ng/commit/23ff76ae0604fe93b4b4f0f2929238a1d7d3774e), [`a9c801f`](https://github.com/pie-framework/pie-elements-ng/commit/a9c801f65bd099524f6f8da9612e334967e70b4b), [`ba9faca`](https://github.com/pie-framework/pie-elements-ng/commit/ba9facaa40cce2266b5357e137f83108101f346d), [`f953c48`](https://github.com/pie-framework/pie-elements-ng/commit/f953c485c93a9ecdedc7f2fa42a01b9a4af0b72f), [`1f9a93f`](https://github.com/pie-framework/pie-elements-ng/commit/1f9a93f3e43c01c1c30fc811152b87a601888fa3), [`811b988`](https://github.com/pie-framework/pie-elements-ng/commit/811b988459b787adc5efaf9fb020055e67c6dbad), [`5314efa`](https://github.com/pie-framework/pie-elements-ng/commit/5314efacd01cac72358aceaaf157ed60d7c511f0), [`37be6b8`](https://github.com/pie-framework/pie-elements-ng/commit/37be6b84f1a50dcf53f6df9dccce05fd58d54c60), [`d18d9e7`](https://github.com/pie-framework/pie-elements-ng/commit/d18d9e72bb88dc5911cbbd3dab7d314682536961), [`3317723`](https://github.com/pie-framework/pie-elements-ng/commit/33177237243a29f4bfb8956a9c4fdab336b4a353), [`db48dfd`](https://github.com/pie-framework/pie-elements-ng/commit/db48dfd851ae4385d068a9f94cc092bdd05833d3), [`f408704`](https://github.com/pie-framework/pie-elements-ng/commit/f40870446d77da573bc46584f5ffaf497d255688), [`f6e8801`](https://github.com/pie-framework/pie-elements-ng/commit/f6e880189215966f224b93da5072cfa1e8d1b839), [`e897594`](https://github.com/pie-framework/pie-elements-ng/commit/e89759405ee4a88a5727bd4049e933145f7cfac4), [`54a0a3d`](https://github.com/pie-framework/pie-elements-ng/commit/54a0a3df9c61c78a09765f8dc9304e2b3ff695fe), [`1f718fa`](https://github.com/pie-framework/pie-elements-ng/commit/1f718fa515ff1efb6f4fc6a920071b298cdf32f2), [`358b96e`](https://github.com/pie-framework/pie-elements-ng/commit/358b96e396a55e00376733625580295905295820), [`da63c87`](https://github.com/pie-framework/pie-elements-ng/commit/da63c8779b774fd3a78d390760f802cb9ed9db66), [`82a155d`](https://github.com/pie-framework/pie-elements-ng/commit/82a155d26339a2830b706e154cc11360955f8c77), [`4689dfa`](https://github.com/pie-framework/pie-elements-ng/commit/4689dfac1e9d83296c77ef001eabfac58ef62d16), [`1e9670e`](https://github.com/pie-framework/pie-elements-ng/commit/1e9670e69e6e171c102beaa1c0b84d7b9234d002), [`d895fde`](https://github.com/pie-framework/pie-elements-ng/commit/d895fdeb39499be8bfff64d7e6f26e647959e948), [`9072e7c`](https://github.com/pie-framework/pie-elements-ng/commit/9072e7cca26f08246c8f85984651f5b3cbad1a93), [`38838ba`](https://github.com/pie-framework/pie-elements-ng/commit/38838bae2b474a1cb629b6d47022c4b64b740850), [`0fcf803`](https://github.com/pie-framework/pie-elements-ng/commit/0fcf8036fc88c44d4cb7b38181e99f7e21e0d2a2), [`56eea8b`](https://github.com/pie-framework/pie-elements-ng/commit/56eea8b4f97b0063cf00f3ae455c2851016aac0a)]:
  - @pie-element/shared-controller-utils@0.1.5
  - @pie-lib/config-ui@14.0.8
  - @pie-lib/editable-html-tip-tap@3.1.3
  - @pie-element/shared-i18n@0.1.3
  - @pie-lib/correct-answer-toggle@5.0.8
  - @pie-lib/render-ui@8.0.8
  - @pie-lib/math-input-mathlive@2.0.1
  - @pie-element/shared-utils@0.1.7
  - @pie-lib/math-toolbar@4.0.8
  - @pie-framework/math-validation@2.0.0
  - @pie-element/shared-math-rendering-mathjax@0.1.9
  - @pie-element/shared-player-events@0.2.2
  - @pie-element/shared-lodash@0.1.4
  - @pie-element/shared-types@0.2.4
  - @pie-element/shared-configure-events@0.1.3
  - @pie-element/shared-feedback@0.1.4

## 13.0.7

### Patch Changes

- [#539](https://github.com/pie-framework/pie-elements-ng/pull/539) [`eda6ba3`](https://github.com/pie-framework/pie-elements-ng/commit/eda6ba328b2140d1d1ed08c13454c334219bf5cc) Thanks [@chillenious](https://github.com/chillenious)! - Name native authoring inputs and associate settings dropdowns with their visible
  labels. Name rich-text prompts, instructions, templates, choices, passages and
  rubric fields, including repeated row, column, passage, trait and scale context.
  Preserve configured labels and formatted choice-rationale labels.

- [#488](https://github.com/pie-framework/pie-elements-ng/pull/488) [`0ba9ea6`](https://github.com/pie-framework/pie-elements-ng/commit/0ba9ea6749282c158380ae378d94f4b5407c9d4e) Thanks [@chillenious](https://github.com/chillenious)! - These five elements stop stamping `lang="en"` over items that declare no
  language — on production that is most items, Spanish ones included, and the
  claim makes a screen reader take English voice rules for content that names no
  language (WCAG 3.1.2). An element now asserts the language the item declares,
  canonicalized (`es_MX` stamps `es-MX`) with its direction, and removes the
  stamp when the item declares none or declares a non-tag such as `Spanish` —
  the rule `multiple-choice` and the shared `stampElementLanguage` already
  follow. math-inline's `.player-container` stamp (PD-2483) applies the same
  declared-only rule.

- [#501](https://github.com/pie-framework/pie-elements-ng/pull/501) [`6bf1082`](https://github.com/pie-framework/pie-elements-ng/commit/6bf1082d7732ff9c28a010d0344c1749852c43d3) Thanks [@dependabot](https://github.com/apps/dependabot)! - chore(deps)(deps-dev): bump vite from 8.1.5 to 8.3.4

- [#507](https://github.com/pie-framework/pie-elements-ng/pull/507) [`851b0f5`](https://github.com/pie-framework/pie-elements-ng/commit/851b0f5206c8e87ae154ffbfc335f4f1500724e2) Thanks [@chillenious](https://github.com/chillenious)! - Stop using the React APIs that React 19 removes — `findDOMNode`, `ReactDOM.render`, legacy
  context and `defaultProps` on function components — while staying on React 18. `UiLayout` and
  `ConfigLayout` take a `containerRef` for their root element; the elements that measured or
  rendered math into that element through `findDOMNode` got the extraCSSRules `<style>` node
  instead whenever rules were set. `@pie-lib/editable-html-tip-tap` drops its unused `react-jss`
  dependency.
- Updated dependencies [[`eda6ba3`](https://github.com/pie-framework/pie-elements-ng/commit/eda6ba328b2140d1d1ed08c13454c334219bf5cc), [`7f58819`](https://github.com/pie-framework/pie-elements-ng/commit/7f588193b24a703c5df31a315334d2de83c96848), [`5566524`](https://github.com/pie-framework/pie-elements-ng/commit/55665241c2ab33e8e7b659801d36edb7b78aa62b), [`83fb0b5`](https://github.com/pie-framework/pie-elements-ng/commit/83fb0b5d16b566175871f0c3731073e66bd27c56), [`5566524`](https://github.com/pie-framework/pie-elements-ng/commit/55665241c2ab33e8e7b659801d36edb7b78aa62b), [`b0ec80f`](https://github.com/pie-framework/pie-elements-ng/commit/b0ec80f12fd27eb84f8622ed31edd5a5b09712a5), [`d154a28`](https://github.com/pie-framework/pie-elements-ng/commit/d154a2806a4bb7036e8e4089b6d799107cc32a26), [`1398db7`](https://github.com/pie-framework/pie-elements-ng/commit/1398db7e02995a0734729529529011d1b4003e19), [`ee562c9`](https://github.com/pie-framework/pie-elements-ng/commit/ee562c9523b1c064879670ecca94cbef7fc0f0c5), [`cb133b3`](https://github.com/pie-framework/pie-elements-ng/commit/cb133b324791060747a3cb422bcb8ad203e9bbfe), [`64c3b79`](https://github.com/pie-framework/pie-elements-ng/commit/64c3b7916239a7f913d4624d3622e891459df42b), [`a6f3cb6`](https://github.com/pie-framework/pie-elements-ng/commit/a6f3cb617a20f6365052c4d435433c16cec91328), [`be09f67`](https://github.com/pie-framework/pie-elements-ng/commit/be09f672d003e4a2ab598e0700b1767aa9ff2083), [`79d8b17`](https://github.com/pie-framework/pie-elements-ng/commit/79d8b17e6925cd8256a9b76caf99efbcfa53567f), [`0a16eb5`](https://github.com/pie-framework/pie-elements-ng/commit/0a16eb585bd48633b5ec7d81a8cc502a8002d3a9), [`feb4d06`](https://github.com/pie-framework/pie-elements-ng/commit/feb4d060bc1a867bbe524cdf597fb903b0f771ac), [`0c12aca`](https://github.com/pie-framework/pie-elements-ng/commit/0c12aca126763c30cdc6fcec2d87aa8167e486a8), [`4e73bb7`](https://github.com/pie-framework/pie-elements-ng/commit/4e73bb760a728f4268050efc822a6161ad8cc2a2), [`cb30a68`](https://github.com/pie-framework/pie-elements-ng/commit/cb30a68fa78dff12c84a661ad529a49137b64d73), [`3f3a33e`](https://github.com/pie-framework/pie-elements-ng/commit/3f3a33ef90964281a31d486be8b1fc2ccdc982c5), [`851b0f5`](https://github.com/pie-framework/pie-elements-ng/commit/851b0f5206c8e87ae154ffbfc335f4f1500724e2), [`ef4b002`](https://github.com/pie-framework/pie-elements-ng/commit/ef4b00285962728589f521e2eb8cc01834a7c04a), [`675bcae`](https://github.com/pie-framework/pie-elements-ng/commit/675bcae8cf9cc5b37530c85b61944d481b07d11b)]:
  - @pie-lib/config-ui@14.0.7
  - @pie-lib/render-ui@8.0.7
  - @pie-lib/correct-answer-toggle@5.0.7
  - @pie-element/shared-i18n@0.1.2
  - @pie-element/shared-utils@0.1.6
  - @pie-lib/editable-html-tip-tap@3.1.2
  - @pie-element/shared-math-rendering-mathjax@0.1.8
  - @pie-lib/translator@5.0.2
  - @pie-element/shared-configure-events@0.1.2
  - @pie-element/shared-feedback@0.1.3
  - @pie-element/shared-lodash@0.1.3
  - @pie-element/shared-player-events@0.2.1
  - @pie-element/shared-types@0.2.3
  - @pie-lib/math-input@9.0.7
  - @pie-lib/math-toolbar@4.0.7

## 13.0.6

### Patch Changes

- [#475](https://github.com/pie-framework/pie-elements-ng/pull/475) [`d6b12ad`](https://github.com/pie-framework/pie-elements-ng/commit/d6b12ad98e8c9417588803b1cfaaed60dcebd18d) Thanks [@chillenious](https://github.com/chillenious)! - The IIFE ships English only for the libraries that render from their own catalogs, `@pie-lib/render-ui` and `@pie-lib/correct-answer-toggle` so far; a host serves another locale through `registerMessages`.
- Updated dependencies [[`306f0fd`](https://github.com/pie-framework/pie-elements-ng/commit/306f0fd281436a318a3c7b7d051e8bb65249b293), [`d6b12ad`](https://github.com/pie-framework/pie-elements-ng/commit/d6b12ad98e8c9417588803b1cfaaed60dcebd18d), [`4d6379c`](https://github.com/pie-framework/pie-elements-ng/commit/4d6379cf5c32a6e89ba923cf167f125307d027e3), [`311d768`](https://github.com/pie-framework/pie-elements-ng/commit/311d768af33682ddbaf0e4e856a5ea026423f551), [`b6644b7`](https://github.com/pie-framework/pie-elements-ng/commit/b6644b7af119bb2bc38a8608d9e2695d9ece6640), [`0ecc727`](https://github.com/pie-framework/pie-elements-ng/commit/0ecc727bcc895e989126c8f0fba4471eb41c0648)]:
  - @pie-element/shared-utils@0.1.5
  - @pie-lib/render-ui@8.0.6
  - @pie-lib/correct-answer-toggle@5.0.6
  - @pie-element/shared-types@0.2.2
  - @pie-element/shared-math-rendering-mathjax@0.1.7
  - @pie-lib/config-ui@14.0.6
  - @pie-lib/editable-html-tip-tap@3.1.1
  - @pie-lib/math-input@9.0.6
  - @pie-lib/math-toolbar@4.0.6

## 13.0.5

### Patch Changes

- [#462](https://github.com/pie-framework/pie-elements-ng/pull/462) [`444c24c`](https://github.com/pie-framework/pie-elements-ng/commit/444c24cc4443d6f5a570278a9473cfdf70ee4dfb) Thanks [@chillenious](https://github.com/chillenious)! - Every `./browser/*` module exports `piePackage`, a frozen `{ name, version }` naming the package it was built from, so a host that bundles the module registers it with `registerPreloadedElements` without restating the package and version it installed.
- Updated dependencies [[`ee6c6a3`](https://github.com/pie-framework/pie-elements-ng/commit/ee6c6a37ca728f6842339c5e8c78ae1370a4c0e6), [`fba9a4a`](https://github.com/pie-framework/pie-elements-ng/commit/fba9a4a54cc58a44691931b2df78f3bc7041f716), [`026d10e`](https://github.com/pie-framework/pie-elements-ng/commit/026d10ed3f16b1e016f8ad2d25facce600080857), [`6119567`](https://github.com/pie-framework/pie-elements-ng/commit/61195673dd2c1eec5c0eb1dbc92e0132ad0d216a), [`cf587a2`](https://github.com/pie-framework/pie-elements-ng/commit/cf587a2502b8707a71708c58e0b6c610306ed198), [`e9fef46`](https://github.com/pie-framework/pie-elements-ng/commit/e9fef46f9bc652603fac3732f2ae92a680b3d86b), [`61787ab`](https://github.com/pie-framework/pie-elements-ng/commit/61787ab9e601cb7e119ea90258fce530db05d9fc), [`6db1c21`](https://github.com/pie-framework/pie-elements-ng/commit/6db1c2148d603b26b2ad57b4a471b0184ac1c422), [`d487690`](https://github.com/pie-framework/pie-elements-ng/commit/d4876907c31e3be17a8d19de2a722a120ddb63ea)]:
  - @pie-lib/render-ui@8.0.5
  - @pie-lib/editable-html-tip-tap@3.1.0
  - @pie-element/shared-player-events@0.2.0
  - @pie-element/shared-math-rendering-mathjax@0.1.6
  - @pie-lib/config-ui@14.0.5
  - @pie-lib/correct-answer-toggle@5.0.5
  - @pie-lib/math-input@9.0.5
  - @pie-lib/math-toolbar@4.0.5

## 13.0.4

### Patch Changes

- [#429](https://github.com/pie-framework/pie-elements-ng/pull/429) [`7ca6fe6`](https://github.com/pie-framework/pie-elements-ng/commit/7ca6fe6735c2b9b95209b39221c6484ac282bbdf) Thanks [@chillenious](https://github.com/chillenious)! - Each element publishes JSON Schemas for its model and session, and for its authoring configuration when it has one, at `@pie-element/<name>/schemas/<kind>.schema.json`. The root entry exports the `<Name>Model`, `<Name>Session` and `<Name>Configuration` types they are generated from. `@pie-element/shared-types` adds the authoring building blocks those types share.
  
  `docs:generate` in `@pie-element/cli` documents each property from the element's schemas, with its defaults alongside. `@pie-element/shared-types` drops `PieDocsPropertyMetadata`, `PieDocsViewMetadata` and the `description` and `metadata` fields of `PieDocsViewContract`, which no element set.

- [#431](https://github.com/pie-framework/pie-elements-ng/pull/431) [`20c1c98`](https://github.com/pie-framework/pie-elements-ng/commit/20c1c98ba8e0891a3a97705f9c583bbc228bdae6) Thanks [@chillenious](https://github.com/chillenious)! - fix: declare renderUi before the interop fallbacks that read it
- Updated dependencies [[`7ca6fe6`](https://github.com/pie-framework/pie-elements-ng/commit/7ca6fe6735c2b9b95209b39221c6484ac282bbdf), [`f600063`](https://github.com/pie-framework/pie-elements-ng/commit/f6000632b8ca95914198b3a0ebdf773b8892090b), [`1c65ab1`](https://github.com/pie-framework/pie-elements-ng/commit/1c65ab17d87e71d8fb5c46d776f26e44f5a2053b)]:
  - @pie-element/shared-types@0.2.1
  - @pie-lib/config-ui@14.0.4
  - @pie-element/shared-math-rendering-mathjax@0.1.5
  - @pie-lib/correct-answer-toggle@5.0.4
  - @pie-element/shared-utils@0.1.4
  - @pie-lib/editable-html-tip-tap@3.0.4
  - @pie-lib/render-ui@8.0.4
  - @pie-lib/math-input@9.0.4
  - @pie-lib/math-toolbar@4.0.4

## 13.0.3

### Patch Changes

- [#407](https://github.com/pie-framework/pie-elements-ng/pull/407) [`60271e2`](https://github.com/pie-framework/pie-elements-ng/commit/60271e22666b2ad42361657175dec9ac87f56666) Thanks [@chillenious](https://github.com/chillenious)! - fix(math-inline): drop the unnamed tab stop around the answer fields
- Updated dependencies [[`b0fd8ee`](https://github.com/pie-framework/pie-elements-ng/commit/b0fd8ee4fd76fd3c3bd4c02276673e05965a5184), [`57a3019`](https://github.com/pie-framework/pie-elements-ng/commit/57a30197da6afc8188887a818f9d59e351ef650e), [`d73581c`](https://github.com/pie-framework/pie-elements-ng/commit/d73581cc64bf4e90f85347d9b43d129bca546ae4), [`df25564`](https://github.com/pie-framework/pie-elements-ng/commit/df25564aa0a53f3f47b23a620a5fe4ab91c3f9f5), [`80fd457`](https://github.com/pie-framework/pie-elements-ng/commit/80fd457cf60e576ab8567904649aacd3c7a2243f), [`1ca4060`](https://github.com/pie-framework/pie-elements-ng/commit/1ca406079d309580f266033a9c9de7e2627c6a09)]:
  - @pie-element/shared-utils@0.1.3
  - @pie-lib/render-ui@8.0.3
  - @pie-element/shared-math-rendering-mathjax@0.1.4
  - @pie-lib/editable-html-tip-tap@3.0.3
  - @pie-lib/config-ui@14.0.3
  - @pie-lib/correct-answer-toggle@5.0.3
  - @pie-lib/math-input@9.0.3
  - @pie-lib/math-toolbar@4.0.3

## 13.0.2

### Patch Changes

- [#392](https://github.com/pie-framework/pie-elements-ng/pull/392) [`600bb62`](https://github.com/pie-framework/pie-elements-ng/commit/600bb62bb6913a232361372b84352e7623b08102) Thanks [@chillenious](https://github.com/chillenious)! - fix: sanitize element model HTML before it reaches the DOM
- Updated dependencies [[`e06ec61`](https://github.com/pie-framework/pie-elements-ng/commit/e06ec6184b64e0355763dcdb6256d77cc7cc1351), [`336223e`](https://github.com/pie-framework/pie-elements-ng/commit/336223e9efda67723a644b007cf5aad7dd72e221), [`7fc3257`](https://github.com/pie-framework/pie-elements-ng/commit/7fc32575d09e7ed3aa6252ad0a0bc21a4b7f6437), [`dbcfb0a`](https://github.com/pie-framework/pie-elements-ng/commit/dbcfb0a07ae275e865d035961c7ebfe176f26ad1), [`0804268`](https://github.com/pie-framework/pie-elements-ng/commit/080426876dda8057c150dd4b2e08f5e0f00c45ec)]:
  - @pie-lib/render-ui@8.0.2
  - @pie-element/shared-math-rendering-mathjax@0.1.3
  - @pie-element/shared-utils@0.1.2
  - @pie-lib/editable-html-tip-tap@3.0.2
  - @pie-lib/config-ui@14.0.2
  - @pie-lib/correct-answer-toggle@5.0.2
  - @pie-lib/math-input@9.0.2
  - @pie-lib/math-toolbar@4.0.2

## 13.0.1

### Patch Changes

- [#330](https://github.com/pie-framework/pie-elements-ng/pull/330) [`8170ce7`](https://github.com/pie-framework/pie-elements-ng/commit/8170ce7efe7a13675b914e8d187df23022bff8ab) Thanks [@chillenious](https://github.com/chillenious)! - Region names, screen-reader headings, the teacher instructions, rationale and rubric toggles, the drawing-response tool names, the inline dropdown names, the math keypad instructions, the editor toolbar buttons and the chart and graph key legends follow the item language, in English and Spanish, and follow a language change after the first render. A two-part question also labels its parts in the item language. The drawing-response background image is decorative, so screen readers skip it.

- [#380](https://github.com/pie-framework/pie-elements-ng/pull/380) [`f9cfed6`](https://github.com/pie-framework/pie-elements-ng/commit/f9cfed6062b8cf78a9da91e7821c13232793717f) Thanks [@PatriciaRomaniuc](https://github.com/PatriciaRomaniuc)! - The math-inline and math-templated authoring Correct Answer card follows the theme: its fill is `--pie-background` and its text, labels and select read `--pie-text`, so under a dark preset the card darkens with the page instead of staying white behind the dark editor and keypad. With no theme the card stays white. Its validation messages take `--pie-incorrect-icon` instead of MUI's fixed red, which fell below 4.5:1 on dark backgrounds. The math-toolbar Done check now takes the theme's correct-icon colour (`--pie-correct-icon`) and clears 3:1 (WCAG 1.4.11) on the card and on the editable-html toolbar fill under every preset and colour scheme.

- [#268](https://github.com/pie-framework/pie-elements-ng/pull/268) [`cf1ccc0`](https://github.com/pie-framework/pie-elements-ng/commit/cf1ccc0d25c0c136dc01dab014c68a083ed595ed) Thanks [@chillenious](https://github.com/chillenious)! - chore: remove upstream sync tooling (PIE-1144)

- [#303](https://github.com/pie-framework/pie-elements-ng/pull/303) [`78f05ca`](https://github.com/pie-framework/pie-elements-ng/commit/78f05ca7479e27cb42e5b3ec182a5141e55e131c) Thanks [@chillenious](https://github.com/chillenious)! - fix(math-input): name each response field's textarea in the item language

- [#318](https://github.com/pie-framework/pie-elements-ng/pull/318) [`7bbe5ef`](https://github.com/pie-framework/pie-elements-ng/commit/7bbe5eff1c9915e0c44f47830ede0ee9da53450a) Thanks [@chillenious](https://github.com/chillenious)! - fix(render-ui): create page-unique ids for delivery components

- [#325](https://github.com/pie-framework/pie-elements-ng/pull/325) [`56a9e32`](https://github.com/pie-framework/pie-elements-ng/commit/56a9e32e5852cc23929369da487ee250084c2d89) Thanks [@chillenious](https://github.com/chillenious)! - fix: take the remaining element DOM ids from the shared unique-id helper
- Updated dependencies [[`a7f1bd9`](https://github.com/pie-framework/pie-elements-ng/commit/a7f1bd98f8d9e8ee018aa4b9441158650dd6c2b6), [`89241c4`](https://github.com/pie-framework/pie-elements-ng/commit/89241c4bfbc91b4d53ec9c6652990d046350bbf7), [`8ed81f0`](https://github.com/pie-framework/pie-elements-ng/commit/8ed81f087285f51ac4e4ebbc9a1e14d6cd26233a), [`022488e`](https://github.com/pie-framework/pie-elements-ng/commit/022488e4766ef96ffdfdb73840235d6acc5a439f), [`eccf20a`](https://github.com/pie-framework/pie-elements-ng/commit/eccf20af3fd0b5b63830ac0ab3b89ee2cecbfaa5), [`199ae92`](https://github.com/pie-framework/pie-elements-ng/commit/199ae92c9ca6fda549936306a82036dd770f619a), [`cbe9fc0`](https://github.com/pie-framework/pie-elements-ng/commit/cbe9fc064c206d098af6f4151d5cf30288b1736f), [`2405ee9`](https://github.com/pie-framework/pie-elements-ng/commit/2405ee9b4c97246caf8c8df342b7639fe789de5c), [`38284bc`](https://github.com/pie-framework/pie-elements-ng/commit/38284bc1aecd6fd6cc88a01226840887c0d27975), [`f7646b3`](https://github.com/pie-framework/pie-elements-ng/commit/f7646b345e9bda9918a94c7baf26fa9ef18b168d), [`260da48`](https://github.com/pie-framework/pie-elements-ng/commit/260da48c8db25fa0da4380d5bf8f26875c5da87b), [`8170ce7`](https://github.com/pie-framework/pie-elements-ng/commit/8170ce7efe7a13675b914e8d187df23022bff8ab), [`338861f`](https://github.com/pie-framework/pie-elements-ng/commit/338861f5ff91ec4d46b567cf0c3ecafa8b2ac467), [`aa5e733`](https://github.com/pie-framework/pie-elements-ng/commit/aa5e73381ee663671154b113d4cdd2b17f0fb06e), [`f9cfed6`](https://github.com/pie-framework/pie-elements-ng/commit/f9cfed6062b8cf78a9da91e7821c13232793717f), [`852dfe3`](https://github.com/pie-framework/pie-elements-ng/commit/852dfe3d20c85c32996b986b6b20b0347896ee6e), [`5b59ed8`](https://github.com/pie-framework/pie-elements-ng/commit/5b59ed851bef7689a172cbb9ac2df6661e5950fc), [`4386fb2`](https://github.com/pie-framework/pie-elements-ng/commit/4386fb25129ab02d1b75aa97c7ede9ee06b758c4), [`b7ddb94`](https://github.com/pie-framework/pie-elements-ng/commit/b7ddb943f1b3191e1c42e138b7e4b25a1423f4ef), [`204385a`](https://github.com/pie-framework/pie-elements-ng/commit/204385af8ff6ca3511a06b0011c9917f615c9cec), [`fa8466c`](https://github.com/pie-framework/pie-elements-ng/commit/fa8466cae6f9b8aa91cfae36dc37ebb5a1c5684b), [`3294b83`](https://github.com/pie-framework/pie-elements-ng/commit/3294b83b6893501c0ca16fd27e6995845fa2fb73), [`c9e4781`](https://github.com/pie-framework/pie-elements-ng/commit/c9e47812260dfba8e0b4b0538eab78efad4e86ef), [`cffcecc`](https://github.com/pie-framework/pie-elements-ng/commit/cffcecccd7d2b33c31bf14ea1c90ba6688ccd13d), [`8b9c697`](https://github.com/pie-framework/pie-elements-ng/commit/8b9c697b36265441141c130c20ed2b71cd502990), [`2cdbdcb`](https://github.com/pie-framework/pie-elements-ng/commit/2cdbdcb2317c8fa81d9935674765d69941894c54), [`7c077c7`](https://github.com/pie-framework/pie-elements-ng/commit/7c077c76a684118cc2b6b9e2482974bab9078b07), [`d79762a`](https://github.com/pie-framework/pie-elements-ng/commit/d79762aacec2694e537e37eabfc6aa20983a6ae3), [`178c397`](https://github.com/pie-framework/pie-elements-ng/commit/178c397756c98fad9f9f49d216bed6eadd4a32e9), [`7dfa941`](https://github.com/pie-framework/pie-elements-ng/commit/7dfa941f4d8ef46c8625157739f72ae0d6d33983), [`2aa9344`](https://github.com/pie-framework/pie-elements-ng/commit/2aa9344a5de85cd2909c35f6d5d3218342662278), [`4d24c81`](https://github.com/pie-framework/pie-elements-ng/commit/4d24c81f2d1d6438e71960c8df5b5eb10489c2c0), [`2e5cb09`](https://github.com/pie-framework/pie-elements-ng/commit/2e5cb09a131875b67cb7b845b141a52ff6597164), [`216ac0f`](https://github.com/pie-framework/pie-elements-ng/commit/216ac0f5591417cd7d1a83fbde0b4b724a97eb44), [`0848bf3`](https://github.com/pie-framework/pie-elements-ng/commit/0848bf3d5de0489c0a46eb04e87dcb9c94889b45), [`ef170b1`](https://github.com/pie-framework/pie-elements-ng/commit/ef170b15a1248bec85bb28ef343f8645d04f2d7d), [`c0d98a0`](https://github.com/pie-framework/pie-elements-ng/commit/c0d98a0cb2bf1d8c5e6237d8861aa7c9615b5c01), [`a55702d`](https://github.com/pie-framework/pie-elements-ng/commit/a55702db7c90c59539050699b3799f1e1feac929), [`32b1c5b`](https://github.com/pie-framework/pie-elements-ng/commit/32b1c5b5997002eb7c7909c22f21bdaf67a268db), [`22b651b`](https://github.com/pie-framework/pie-elements-ng/commit/22b651b8147af690ffa77019665d93048f25b225), [`212b424`](https://github.com/pie-framework/pie-elements-ng/commit/212b424194719fbba2e5652f59d80d6aa45da4ec), [`ebab8a6`](https://github.com/pie-framework/pie-elements-ng/commit/ebab8a69c0d3cea39f83f5d7dcc4818ffc2981e7), [`ee44175`](https://github.com/pie-framework/pie-elements-ng/commit/ee44175c4c019c6320bf3611a6bcd48c78d036a0), [`39d0980`](https://github.com/pie-framework/pie-elements-ng/commit/39d098078ba330bc71c76f453a3b526d3cfab86c), [`bb4dd44`](https://github.com/pie-framework/pie-elements-ng/commit/bb4dd449ad943440cb869a868534edce8dc1e402), [`15c6bf5`](https://github.com/pie-framework/pie-elements-ng/commit/15c6bf5fbb1bbfc6c663ec71bc96d90d2d1813b5), [`2f66905`](https://github.com/pie-framework/pie-elements-ng/commit/2f6690526248104b3ffe83fe77b61c723f35ca9d)]:
  - @pie-lib/editable-html-tip-tap@3.0.1
  - @pie-element/shared-math-rendering-mathjax@0.1.2
  - @pie-lib/translator@5.0.1
  - @pie-lib/config-ui@14.0.1
  - @pie-lib/render-ui@8.0.1
  - @pie-lib/math-input@9.0.1
  - @pie-lib/math-toolbar@4.0.1
  - @pie-element/shared-lodash@0.1.2
  - @pie-lib/correct-answer-toggle@5.0.1
  - @pie-element/shared-feedback@0.1.2

## 13.0.0

### Major Changes

- [#261](https://github.com/pie-framework/pie-elements-ng/pull/261) [`29d19da`](https://github.com/pie-framework/pie-elements-ng/commit/29d19daf732eb4cff629084534cdbf0d27f0acb1) Thanks [@CarlaCostea](https://github.com/CarlaCostea)! - First stable release built from pie-elements-ng, which replaces the pie-elements and pie-lib builds of this package.
  
  It is a new major version, above every version those repositories published, so existing `^` ranges on the earlier line keep resolving the earlier builds. Moving to this version is opt-in.

### Patch Changes

- [#35](https://github.com/pie-framework/pie-elements-ng/pull/35) [`b82e87c`](https://github.com/pie-framework/pie-elements-ng/commit/b82e87c1bd6c138b3d88bdb69b12731795ba9297) Thanks [@chillenious](https://github.com/chillenious)! - Prepare all PIE element packages for the next prerelease patch wave

- [#59](https://github.com/pie-framework/pie-elements-ng/pull/59) [`fbf3695`](https://github.com/pie-framework/pie-elements-ng/commit/fbf3695636c20afa6a31655c5f1a1d6ed130a374) Thanks [@CarlaCostea](https://github.com/CarlaCostea)! - Trigger the next prerelease patch for all PIE element packages.

- [#59](https://github.com/pie-framework/pie-elements-ng/pull/59) [`d0f8d8e`](https://github.com/pie-framework/pie-elements-ng/commit/d0f8d8ead911f8c6256a4898a2f6b6863b7538ac) Thanks [@CarlaCostea](https://github.com/CarlaCostea)! - Trigger another prerelease patch for all PIE element packages.

- [#88](https://github.com/pie-framework/pie-elements-ng/pull/88) [`d6e12a5`](https://github.com/pie-framework/pie-elements-ng/commit/d6e12a5e47e15a93507d7ef5a9eeeee02f230229) Thanks [@chillenious](https://github.com/chillenious)! - React element colours drawn from MUI's grey palette now follow the active colour scheme.
  
  `theme.palette.grey[N]` does not track `--pie-*`, so every one of these borders, fills
  and glyphs held a single hex under all ten schemes. Measured against each scheme's own
  `--pie-background`, the worst case per site ran between 1.01:1 and 1.72:1 — the
  answer-choice separator in `multiple-choice` that George reported was the visible end of
  it, not an isolated defect. Each site now reads the token matching its role, and the
  worst case across every scheme is at least 3.17:1.
  
  Strokes, dividers and connectors take `--pie-border`; the heavier card outlines in
  `math-inline` and `math-templated` take `--pie-border-dark`. Fills take
  `--pie-background-dark`, and selected or pressed fills `--pie-dropdown-background`. Text
  and interactive icons take `--pie-text` — no neutral token clears 4.5:1 in every scheme,
  so the `likert` column header that measured 1.88:1 on plain white gains contrast rather
  than keeping its tint. De-emphasised glyphs take `--pie-border-gray`, disabled
  affordances `--pie-disabled`.
  
  Four surfaces move with their strokes, because a scheme's border colour on a permanently
  white card is worse than the grey it replaced: under white-on-black `--pie-border` is
  `#ffffff`. The two `extended-text-entry` annotation popovers, the `inline-dropdown` menu
  item and the `config-ui` settings panel now paint `--pie-white`, which inverts with the
  scheme as `palette.common.white` never did.
  
  `@pie-lib/render-ui` gains `color.buttonFocusOutline()` for `--pie-button-focus-outline`,
  used by the two editor toolbar focus rings that were drawing themselves in `grey[700]` —
  1.28:1 on yellow-on-navy.
  
  Visible change in the default light theme: strokes that were `#e0e0e0` or `#bdbdbd` are
  now `--pie-border`, which resolves to `#8f8f8f`. That is deliberate; the previous values
  were below the 3:1 non-text minimum before any scheme was applied.

- [#95](https://github.com/pie-framework/pie-elements-ng/pull/95) [`a644ec3`](https://github.com/pie-framework/pie-elements-ng/commit/a644ec3877219c3f9220483640ce031993441580) Thanks [@CarlaCostea](https://github.com/CarlaCostea)! - Declare react and react-dom as installable dependencies pinned to the browser ESM shared version (18.2.0), not peer-only. Legacy webpack bundlers install dependencies and never peers, so peer-only React left node_modules/react absent and every @mui/@emotion/@dnd-kit peer failed to resolve. Bundle output is unchanged - React stays external in every build.

- [#120](https://github.com/pie-framework/pie-elements-ng/pull/120) [`9f6033c`](https://github.com/pie-framework/pie-elements-ng/commit/9f6033c036503e667f21ee90399a7fc53fa6a3d8) Thanks [@CarlaCostea](https://github.com/CarlaCostea)! - Restore the legacy print bundle (module/print.js) so print works with the current @pie-framework/pie-print client loader

- [#147](https://github.com/pie-framework/pie-elements-ng/pull/147) [`285c07c`](https://github.com/pie-framework/pie-elements-ng/commit/285c07c8e426d64c63e0719f3046246068edae21) Thanks [@chillenious](https://github.com/chillenious)! - A coalesced `session-changed` is no longer dropped when the element is torn down inside its own debounce window (PIE-1058).
  
  `@pie-element/shared-player-events` gains `createSessionNotifier`, which registers each deferred notification against its host element. One `flushSessionNotifiers(this)` call in `disconnectedCallback` commits everything the element owns, and the helper installs `commitPendingSession()` for a player to call before discarding the element — while it is still attached, so the event still reaches a `document`-level host listener. The install wraps an element-declared method of the same name, and disposing the last notifier removes it again, so a player never counts an element as committed while a pending dispatch is dropped. A dispatch that throws is reported through `onDispatchError`, defaulting to `console.warn`.
  
  All five elements that coalesced their session write adopt it. `extended-text-entry` and `explicit-constructed-response` also move their debounce off the value path onto the dispatch, so `.session` holds the response as soon as the editor commits it. No debounce delay changes.

- [#265](https://github.com/pie-framework/pie-elements-ng/pull/265) [`82406bf`](https://github.com/pie-framework/pie-elements-ng/commit/82406bf47738f81d020706b639f5f22748bcd5d0) Thanks [@CarlaCostea](https://github.com/CarlaCostea)! - Merge pull request [#175](https://github.com/pie-framework/pie-elements-ng/issues/175) from pie-framework/fix/author-shim-cross-element-bundles

- [#195](https://github.com/pie-framework/pie-elements-ng/pull/195) [`473da8e`](https://github.com/pie-framework/pie-elements-ng/commit/473da8e7c62e0ffd80001673c2df4fab79d2ec4d) Thanks [@chillenious](https://github.com/chillenious)! - Browser ESM and legacy print bundles install the stylesheets they import, MathQuill's among them, so math fields render styled in the player and in hosts that bundle the elements with Vite or webpack. MathQuill's font ships as a WOFF2 file beside the bundle.

- [#198](https://github.com/pie-framework/pie-elements-ng/pull/198) [`7abcbd2`](https://github.com/pie-framework/pie-elements-ng/commit/7abcbd20a631a99df3c58158eaee953596615633) Thanks [@chillenious](https://github.com/chillenious)! - Element packages export `./package.json` and accept React 18.2 or 19 as peers, and the React libraries they use accept React 19. `@emotion/style` and `@pie-lib/test-utils` are gone from runtime dependencies. Multiple choice dispatches `session-changed` when the student answers and no longer when its session is set, and EBSR's session holds a part's answer as soon as the part records it. MathJax initializes once per page, and `PieUpdateSession` types the `updateSession(id, element, properties)` call controllers make.

- [#265](https://github.com/pie-framework/pie-elements-ng/pull/265) [`7f5b63d`](https://github.com/pie-framework/pie-elements-ng/commit/7f5b63d4207ab434d313295a9cf582fc612e14ba) Thanks [@CarlaCostea](https://github.com/CarlaCostea)! - Merge pull request [#131](https://github.com/pie-framework/pie-elements-ng/issues/131) from pie-framework/dependabot/bun/vitejs/plugin-react-6.1.1

- [#199](https://github.com/pie-framework/pie-elements-ng/pull/199) [`c4e2ba3`](https://github.com/pie-framework/pie-elements-ng/commit/c4e2ba313d3137c90af800715606e3f372e4beac) Thanks [@chillenious](https://github.com/chillenious)! - Add `@pie-element/shared-editor-runtime`, one browser ESM build of the tiptap editor engine, and an editor-runtime variant of each browser view of the elements that bundle the engine, declared in `pie.browserEditorRuntime`, which `pie-cli` sync now writes. `./browser/*` and the IIFE builds are unchanged.

- [#205](https://github.com/pie-framework/pie-elements-ng/pull/205) [`6ed08c4`](https://github.com/pie-framework/pie-elements-ng/commit/6ed08c43bbfd26b6bcc34f50e0e6760ec02fe704) Thanks [@chillenious](https://github.com/chillenious)! - Where no player renderer is installed on the page, as under `strategy="esm"`, elements load MathJax 4.1.3 (`tex-mml-chtml.js` on jsDelivr unless `srcUrl` overrides it) once per page, on the first render, and typeset just the element they render once MathJax has started; host page text is no longer typeset, and a MathJax the page loads itself is used as the page configured it. As under IIFE, single `$…$` stays text unless the page sets `window['@pie-lib/math-rendering@2'] = { opts: { useSingleDollar: true } }`, `\abs` is defined, and math carries hidden MathML for screen readers with no tab stops and no generated speech. No speech worker starts, so no `worker-src blob:` CSP entry is needed.

- [#208](https://github.com/pie-framework/pie-elements-ng/pull/208) [`80e386a`](https://github.com/pie-framework/pie-elements-ng/commit/80e386ac213e0ed6e19168fa12d9e9e08e64c0b6) Thanks [@chillenious](https://github.com/chillenious)! - MathJax starts loading on the first render whatever the element holds, so math that appears later does not wait on the download. Renders without math return without waiting on it.

- [#204](https://github.com/pie-framework/pie-elements-ng/pull/204) [`f64aeac`](https://github.com/pie-framework/pie-elements-ng/commit/f64aeac84eef164000a855e6ac2842d0067e26aa) Thanks [@chillenious](https://github.com/chillenious)! - The `./browser/*` exports declare `types`, pointing at the declarations of the matching `./delivery`, `./author`, `./controller` and `./print` entries.

- [#217](https://github.com/pie-framework/pie-elements-ng/pull/217) [`269257a`](https://github.com/pie-framework/pie-elements-ng/commit/269257a68d5aa5c5211b0e119b2f83927bfcde50) Thanks [@chillenious](https://github.com/chillenious)! - Elements declare React and React DOM as dependencies only. The React peer they also declared let pnpm and yarn bind an element to the host's React; each element now runs on the React 18 it installs.

- [#225](https://github.com/pie-framework/pie-elements-ng/pull/225) [`54541e0`](https://github.com/pie-framework/pie-elements-ng/commit/54541e041f18eeb625b517d95387e05102ce3e02) Thanks [@chillenious](https://github.com/chillenious)! - Keep MathJax 4 output intact on pages that also run MathJax 3: typeset output carries no `data-latex` attributes, and the MathJax the adapter loads writes its styles to `<style id="PIE-MJX-CHTML-styles">`. Such pages remain unsupported; the adapter logs one `console.error` naming the conflict and dispatches `pie-mathjax-version-conflict` on `window` for each condition it detects (exported as `MATHJAX_CONFLICT_EVENT`).

- [#209](https://github.com/pie-framework/pie-elements-ng/pull/209) [`76a2592`](https://github.com/pie-framework/pie-elements-ng/commit/76a2592d4e46392e148c6e31b7559dfec3a95296) Thanks [@chillenious](https://github.com/chillenious)! - Fix `dist/index.iife.js`, which threw on load (`Cannot read properties of null (reading 'isRequired')`) and never defined its global or element. The `prop-types` and `debug` stand-ins in the IIFE build now match the real packages' production behaviour.

- [#232](https://github.com/pie-framework/pie-elements-ng/pull/232) [`b6ef8b1`](https://github.com/pie-framework/pie-elements-ng/commit/b6ef8b1c432787df49293b9271b4bace5cd60d50) Thanks [@chillenious](https://github.com/chillenious)! - Element math rendered through a player's MathJax 3 renderer, as on `iife` pages, no longer logs an unsupported-page `console.error` or dispatches `pie-mathjax-version-conflict`. The adapter still reports MathJax 4 meeting MathJax 3.

- [#248](https://github.com/pie-framework/pie-elements-ng/pull/248) [`3bad6b6`](https://github.com/pie-framework/pie-elements-ng/commit/3bad6b6d27789a9c7d165d465f4846ce6d97d651) Thanks [@chillenious](https://github.com/chillenious)! - Print modules rendered by the `@pie-framework/pie-print` print player typeset their math through that player's renderer, waiting up to 10 seconds while the player imports it. Math previously stayed untypeset there, because the element's MathJax 4 does not start on a page that already holds the player's MathJax 3.

- [#251](https://github.com/pie-framework/pie-elements-ng/pull/251) [`cd1f4f9`](https://github.com/pie-framework/pie-elements-ng/commit/cd1f4f9c26d72be0a486ab17d8d56ba529056755) Thanks [@chillenious](https://github.com/chillenious)! - When a page installs the adapter's own `renderMath` as its math renderer, at `window['@pie-lib/math-rendering']` or, for elements inside `<pie-print>`, at `window.renderMath`, the adapter now typesets with its own MathJax. It previously called itself without end, which overflowed the stack or hung the page.

- [#226](https://github.com/pie-framework/pie-elements-ng/pull/226) [`307d489`](https://github.com/pie-framework/pie-elements-ng/commit/307d489ef910e9e1754a31a12d683407d75dbcce) Thanks [@chillenious](https://github.com/chillenious)! - Removing an element no longer leaves it holding an unmounted React root, so a
  later model or session write, or reinserting the element, no longer throws React
  error [#409](https://github.com/pie-framework/pie-elements-ng/issues/409). A render still pending from before removal is cancelled, and a
  reinserted element renders again.

- [#142](https://github.com/pie-framework/pie-elements-ng/pull/142) [`8d69fb5`](https://github.com/pie-framework/pie-elements-ng/commit/8d69fb58ff9b482b46d74a9165ac4a4da700b8c9) Thanks [@chillenious](https://github.com/chillenious)! - Publish a root `print.js` shim from print-bearing elements, and resolve bundler entry
  subpaths from what a package declares.
  
  An alias-based IIFE builder resolves `@pie-element/<element>/print` as a filesystem path
  and never reads the exports map, so print needs the same root shim `controller.js` and
  `configure.js` already provide. Without it the subpath resolved only from TypeScript
  sources, so print worked in a workspace build and failed every build against published
  tarballs — taking the whole bundle with it rather than just the print view.
- Updated dependencies [[`29d19da`](https://github.com/pie-framework/pie-elements-ng/commit/29d19daf732eb4cff629084534cdbf0d27f0acb1), [`b34750c`](https://github.com/pie-framework/pie-elements-ng/commit/b34750cda5fb9ba30b844a8fe646bb0f91f1f50a), [`e6ef621`](https://github.com/pie-framework/pie-elements-ng/commit/e6ef621171a160d8bbcbf6972a454f68e155548a), [`0e9882f`](https://github.com/pie-framework/pie-elements-ng/commit/0e9882f4e6eafae3e6fe39ffe40406422144e47f), [`d6e12a5`](https://github.com/pie-framework/pie-elements-ng/commit/d6e12a5e47e15a93507d7ef5a9eeeee02f230229), [`991b31a`](https://github.com/pie-framework/pie-elements-ng/commit/991b31ac954c87c5064f757277edcf8804c072fb), [`425feaf`](https://github.com/pie-framework/pie-elements-ng/commit/425feaf875af977834d3b15b82bd970133191db8), [`7cae8f9`](https://github.com/pie-framework/pie-elements-ng/commit/7cae8f985f8932ee3b6b1df8addec177405ad0c3), [`2f26122`](https://github.com/pie-framework/pie-elements-ng/commit/2f261228e302c3d8289d8f45232083e6fc73c5ae), [`285c07c`](https://github.com/pie-framework/pie-elements-ng/commit/285c07c8e426d64c63e0719f3046246068edae21), [`f3f1abb`](https://github.com/pie-framework/pie-elements-ng/commit/f3f1abb33aaa1f61ecc028e903a5e2d8135e22f6), [`0f1b96e`](https://github.com/pie-framework/pie-elements-ng/commit/0f1b96e33ead1c1f47a87b291692880991c53a3e), [`b2d3248`](https://github.com/pie-framework/pie-elements-ng/commit/b2d3248a488d850e6afd3f6fa1263eb8d1779ba2), [`a0ee0d5`](https://github.com/pie-framework/pie-elements-ng/commit/a0ee0d51370f2f412501957f8ddf0fd108810a3e), [`2bb02ad`](https://github.com/pie-framework/pie-elements-ng/commit/2bb02ad58032658871f6456960a25346a13ccb66), [`d22cfb1`](https://github.com/pie-framework/pie-elements-ng/commit/d22cfb1980fb6ddf444e62e4a67d7e10cfe14e60), [`4fe8ce6`](https://github.com/pie-framework/pie-elements-ng/commit/4fe8ce6735adf3b7923a657bca2d94883f374111), [`4fe8ce6`](https://github.com/pie-framework/pie-elements-ng/commit/4fe8ce6735adf3b7923a657bca2d94883f374111), [`dad31dc`](https://github.com/pie-framework/pie-elements-ng/commit/dad31dcc718bf7f5438ac1ee1fb2e2cae89c650b), [`d242e4c`](https://github.com/pie-framework/pie-elements-ng/commit/d242e4cbf8f1194c5ae67689f2e3e21d5c783339), [`7abcbd2`](https://github.com/pie-framework/pie-elements-ng/commit/7abcbd20a631a99df3c58158eaee953596615633), [`7f5b63d`](https://github.com/pie-framework/pie-elements-ng/commit/7f5b63d4207ab434d313295a9cf582fc612e14ba), [`303496f`](https://github.com/pie-framework/pie-elements-ng/commit/303496f4da5b06cdf479ee4f184b07200bf34b53), [`6ed08c4`](https://github.com/pie-framework/pie-elements-ng/commit/6ed08c43bbfd26b6bcc34f50e0e6760ec02fe704), [`80e386a`](https://github.com/pie-framework/pie-elements-ng/commit/80e386ac213e0ed6e19168fa12d9e9e08e64c0b6), [`3e7bed4`](https://github.com/pie-framework/pie-elements-ng/commit/3e7bed4be9c77e42f044547304dd67852b873209), [`54541e0`](https://github.com/pie-framework/pie-elements-ng/commit/54541e041f18eeb625b517d95387e05102ce3e02), [`60ec99e`](https://github.com/pie-framework/pie-elements-ng/commit/60ec99e38d3b08ae8fd6a2760caad7dfe4c42175), [`619ea67`](https://github.com/pie-framework/pie-elements-ng/commit/619ea67e7e5668408b1f3a1d6a3abb2dd06af1cd), [`8c16787`](https://github.com/pie-framework/pie-elements-ng/commit/8c167879921c21939d2f93561d462a27d77b2b27), [`41deafb`](https://github.com/pie-framework/pie-elements-ng/commit/41deafbd79f9b06c930278a13cca26fcefd14635), [`b6ef8b1`](https://github.com/pie-framework/pie-elements-ng/commit/b6ef8b1c432787df49293b9271b4bace5cd60d50), [`a39cbb6`](https://github.com/pie-framework/pie-elements-ng/commit/a39cbb6a101ee221547480ef3084b7d8bbd986b2), [`3bad6b6`](https://github.com/pie-framework/pie-elements-ng/commit/3bad6b6d27789a9c7d165d465f4846ce6d97d651), [`23ae7d3`](https://github.com/pie-framework/pie-elements-ng/commit/23ae7d3cc42c48fb0acf9ea51ab25efc58d74468), [`cd1f4f9`](https://github.com/pie-framework/pie-elements-ng/commit/cd1f4f9c26d72be0a486ab17d8d56ba529056755), [`83c260d`](https://github.com/pie-framework/pie-elements-ng/commit/83c260df429821faaf3ea6a0de218985998b3094), [`ed2cbd6`](https://github.com/pie-framework/pie-elements-ng/commit/ed2cbd602546d5baf3c3181d318ae8c7b04bd608), [`c96fae3`](https://github.com/pie-framework/pie-elements-ng/commit/c96fae3a1d7ce9c94eada8d1ec7659e50bb26ec3), [`a4c6279`](https://github.com/pie-framework/pie-elements-ng/commit/a4c6279fa4175905f52c0696ae92eb53b21a6ce4)]:
  - @pie-lib/render-ui@8.0.0
  - @pie-lib/config-ui@14.0.0
  - @pie-lib/correct-answer-toggle@5.0.0
  - @pie-lib/editable-html-tip-tap@3.0.0
  - @pie-lib/math-input@9.0.0
  - @pie-lib/math-toolbar@4.0.0
  - @pie-lib/translator@5.0.0
  - @pie-element/shared-math-rendering-mathjax@0.1.1
  - @pie-element/shared-lodash@0.1.1
  - @pie-element/shared-player-events@0.1.1
  - @pie-element/shared-configure-events@0.1.1
  - @pie-element/shared-feedback@0.1.1

## 12.1.1-next.44

### Patch Changes

- cd1f4f9: When a page installs the adapter's own `renderMath` as its math renderer, at `window['@pie-lib/math-rendering']` or, for elements inside `<pie-print>`, at `window.renderMath`, the adapter now typesets with its own MathJax. It previously called itself without end, which overflowed the stack or hung the page.
- Updated dependencies [cd1f4f9]
- Updated dependencies
  - @pie-element/shared-math-rendering-mathjax@0.1.1-next.8
  - @pie-lib/editable-html-tip-tap@3.0.0-next.50
  - @pie-lib/render-ui@6.2.0-next.53
  - @pie-lib/config-ui@14.0.0-next.50
  - @pie-lib/correct-answer-toggle@5.0.0-next.56
  - @pie-lib/math-input@9.0.0-next.19
  - @pie-lib/math-toolbar@4.0.0-next.55

## 12.1.1-next.43

### Patch Changes

- 3bad6b6: Print modules rendered by the `@pie-framework/pie-print` print player typeset their math through that player's renderer, waiting up to 10 seconds while the player imports it. Math previously stayed untypeset there, because the element's MathJax 4 does not start on a page that already holds the player's MathJax 3.
- Updated dependencies [3bad6b6]
  - @pie-element/shared-math-rendering-mathjax@0.1.1-next.7
  - @pie-lib/editable-html-tip-tap@3.0.0-next.49
  - @pie-lib/render-ui@6.2.0-next.52
  - @pie-lib/config-ui@14.0.0-next.49
  - @pie-lib/correct-answer-toggle@5.0.0-next.55
  - @pie-lib/math-input@9.0.0-next.18
  - @pie-lib/math-toolbar@4.0.0-next.54

## 12.1.1-next.42

### Patch Changes

- Updated dependencies
- Updated dependencies [c96fae3]
  - @pie-lib/editable-html-tip-tap@3.0.0-next.48
  - @pie-lib/render-ui@6.2.0-next.51
  - @pie-lib/config-ui@14.0.0-next.48
  - @pie-lib/correct-answer-toggle@5.0.0-next.54
  - @pie-lib/math-input@9.0.0-next.17
  - @pie-lib/math-toolbar@4.0.0-next.53

## 12.1.1-next.41

### Patch Changes

- Updated dependencies
  - @pie-lib/editable-html-tip-tap@3.0.0-next.47
  - @pie-lib/math-toolbar@4.0.0-next.52
  - @pie-lib/config-ui@14.0.0-next.47

## 12.1.1-next.40

### Patch Changes

- Prepare all PIE element packages for the next prerelease patch wave
- Trigger the next prerelease patch for all PIE element packages.
- Trigger another prerelease patch for all PIE element packages.
- React element colours drawn from MUI's grey palette now follow the active colour scheme.
  
  `theme.palette.grey[N]` does not track `--pie-*`, so every one of these borders, fills
  and glyphs held a single hex under all ten schemes. Measured against each scheme's own
  `--pie-background`, the worst case per site ran between 1.01:1 and 1.72:1 — the
  answer-choice separator in `multiple-choice` that George reported was the visible end of
  it, not an isolated defect. Each site now reads the token matching its role, and the
  worst case across every scheme is at least 3.17:1.
  
  Strokes, dividers and connectors take `--pie-border`; the heavier card outlines in
  `math-inline` and `math-templated` take `--pie-border-dark`. Fills take
  `--pie-background-dark`, and selected or pressed fills `--pie-dropdown-background`. Text
  and interactive icons take `--pie-text` — no neutral token clears 4.5:1 in every scheme,
  so the `likert` column header that measured 1.88:1 on plain white gains contrast rather
  than keeping its tint. De-emphasised glyphs take `--pie-border-gray`, disabled
  affordances `--pie-disabled`.
  
  Four surfaces move with their strokes, because a scheme's border colour on a permanently
  white card is worse than the grey it replaced: under white-on-black `--pie-border` is
  `#ffffff`. The two `extended-text-entry` annotation popovers, the `inline-dropdown` menu
  item and the `config-ui` settings panel now paint `--pie-white`, which inverts with the
  scheme as `palette.common.white` never did.
  
  `@pie-lib/render-ui` gains `color.buttonFocusOutline()` for `--pie-button-focus-outline`,
  used by the two editor toolbar focus rings that were drawing themselves in `grey[700]` —
  1.28:1 on yellow-on-navy.
  
  Visible change in the default light theme: strokes that were `#e0e0e0` or `#bdbdbd` are
  now `--pie-border`, which resolves to `#8f8f8f`. That is deliberate; the previous values
  were below the 3:1 non-text minimum before any scheme was applied.
- Declare react and react-dom as installable dependencies pinned to the browser ESM shared version (18.2.0), not peer-only. Legacy webpack bundlers install dependencies and never peers, so peer-only React left node_modules/react absent and every @mui/@emotion/@dnd-kit peer failed to resolve. Bundle output is unchanged - React stays external in every build.
- Restore the legacy print bundle (module/print.js) so print works with the current @pie-framework/pie-print client loader
- A coalesced `session-changed` is no longer dropped when the element is torn down inside its own debounce window (PIE-1058).
  
  `@pie-element/shared-player-events` gains `createSessionNotifier`, which registers each deferred notification against its host element. One `flushSessionNotifiers(this)` call in `disconnectedCallback` commits everything the element owns, and the helper installs `commitPendingSession()` for a player to call before discarding the element — while it is still attached, so the event still reaches a `document`-level host listener. The install wraps an element-declared method of the same name, and disposing the last notifier removes it again, so a player never counts an element as committed while a pending dispatch is dropped. A dispatch that throws is reported through `onDispatchError`, defaulting to `console.warn`.
  
  All five elements that coalesced their session write adopt it. `extended-text-entry` and `explicit-constructed-response` also move their debounce off the value path onto the dispatch, so `.session` holds the response as soon as the editor commits it. No debounce delay changes.
- Merge pull request #175 from pie-framework/fix/author-shim-cross-element-bundles
- Browser ESM and legacy print bundles install the stylesheets they import, MathQuill's among them, so math fields render styled in the player and in hosts that bundle the elements with Vite or webpack. MathQuill's font ships as a WOFF2 file beside the bundle.
- Element packages export `./package.json` and accept React 18.2 or 19 as peers, and the React libraries they use accept React 19. `@emotion/style` and `@pie-lib/test-utils` are gone from runtime dependencies. Multiple choice dispatches `session-changed` when the student answers and no longer when its session is set, and EBSR's session holds a part's answer as soon as the part records it. MathJax initializes once per page, and `PieUpdateSession` types the `updateSession(id, element, properties)` call controllers make.
- Merge pull request #131 from pie-framework/dependabot/bun/vitejs/plugin-react-6.1.1
- Add `@pie-element/shared-editor-runtime`, one browser ESM build of the tiptap editor engine, and an editor-runtime variant of each browser view of the elements that bundle the engine, declared in `pie.browserEditorRuntime`, which `pie-cli` sync now writes. `./browser/*` and the IIFE builds are unchanged.
- Where no player renderer is installed on the page, as under `strategy="esm"`, elements load MathJax 4.1.3 (`tex-mml-chtml.js` on jsDelivr unless `srcUrl` overrides it) once per page, on the first render, and typeset just the element they render once MathJax has started; host page text is no longer typeset, and a MathJax the page loads itself is used as the page configured it. As under IIFE, single `$…$` stays text unless the page sets `window['@pie-lib/math-rendering@2'] = { opts: { useSingleDollar: true } }`, `\abs` is defined, and math carries hidden MathML for screen readers with no tab stops and no generated speech. No speech worker starts, so no `worker-src blob:` CSP entry is needed.
- MathJax starts loading on the first render whatever the element holds, so math that appears later does not wait on the download. Renders without math return without waiting on it.
- The `./browser/*` exports declare `types`, pointing at the declarations of the matching `./delivery`, `./author`, `./controller` and `./print` entries.
- Elements declare React and React DOM as dependencies only. The React peer they also declared let pnpm and yarn bind an element to the host's React; each element now runs on the React 18 it installs.
- Keep MathJax 4 output intact on pages that also run MathJax 3: typeset output carries no `data-latex` attributes, and the MathJax the adapter loads writes its styles to `<style id="PIE-MJX-CHTML-styles">`. Such pages remain unsupported; the adapter logs one `console.error` naming the conflict and dispatches `pie-mathjax-version-conflict` on `window` for each condition it detects (exported as `MATHJAX_CONFLICT_EVENT`).
- Fix `dist/index.iife.js`, which threw on load (`Cannot read properties of null (reading 'isRequired')`) and never defined its global or element. The `prop-types` and `debug` stand-ins in the IIFE build now match the real packages' production behaviour.
- b6ef8b1: Element math rendered through a player's MathJax 3 renderer, as on `iife` pages, no longer logs an unsupported-page `console.error` or dispatches `pie-mathjax-version-conflict`. The adapter still reports MathJax 4 meeting MathJax 3.
- 307d489: Removing an element no longer leaves it holding an unmounted React root, so a
  later model or session write, or reinserting the element, no longer throws React
  error #409. A render still pending from before removal is cancelled, and a
  reinserted element renders again.
- Publish a root `print.js` shim from print-bearing elements, and resolve bundler entry
  subpaths from what a package declares.
  
  An alias-based IIFE builder resolves `@pie-element/<element>/print` as a filesystem path
  and never reads the exports map, so print needs the same root shim `controller.js` and
  `configure.js` already provide. Without it the subpath resolved only from TypeScript
  sources, so print worked in a workspace build and failed every build against published
  tarballs — taking the whole bundle with it rather than just the print view.
- Updated dependencies
- Updated dependencies
- Updated dependencies
- Updated dependencies
- Updated dependencies
- Updated dependencies
- Updated dependencies
- Updated dependencies
- Updated dependencies
- Updated dependencies
- Updated dependencies
- Updated dependencies
- Updated dependencies
- Updated dependencies
- Updated dependencies
- Updated dependencies
- Updated dependencies
- Updated dependencies
- Updated dependencies
- Updated dependencies
- Updated dependencies
- Updated dependencies
- Updated dependencies
- Updated dependencies
- Updated dependencies
- Updated dependencies
- Updated dependencies
- Updated dependencies
- Updated dependencies
- Updated dependencies [41deafb]
- Updated dependencies [b6ef8b1]
- Updated dependencies
- Updated dependencies
  - @pie-lib/config-ui@14.0.0-next.46
  - @pie-lib/correct-answer-toggle@5.0.0-next.53
  - @pie-lib/editable-html-tip-tap@3.0.0-next.46
  - @pie-lib/math-input@9.0.0-next.16
  - @pie-lib/math-toolbar@4.0.0-next.51
  - @pie-lib/render-ui@6.2.0-next.50
  - @pie-lib/translator@5.0.0-next.7
  - @pie-element/shared-math-rendering-mathjax@0.1.1-next.6
  - @pie-element/shared-lodash@0.1.1-next.3
  - @pie-element/shared-player-events@0.1.1-next.3
  - @pie-element/shared-configure-events@0.1.1-next.1
  - @pie-element/shared-feedback@0.1.1-next.1

## 12.1.1-next.38

### Patch Changes

- 54541e0: Keep MathJax 4 output intact on pages that also run MathJax 3: typeset output carries no `data-latex` attributes, and the MathJax the adapter loads writes its styles to `<style id="PIE-MJX-CHTML-styles">`. Such pages remain unsupported; the adapter logs one `console.error` naming the conflict and dispatches `pie-mathjax-version-conflict` on `window` for each condition it detects (exported as `MATHJAX_CONFLICT_EVENT`).
- Updated dependencies [54541e0]
  - @pie-element/shared-math-rendering-mathjax@0.1.1-next.5
  - @pie-lib/editable-html-tip-tap@3.0.0-next.45
  - @pie-lib/render-ui@6.2.0-next.49
  - @pie-lib/config-ui@14.0.0-next.45
  - @pie-lib/correct-answer-toggle@5.0.0-next.52
  - @pie-lib/math-input@9.0.0-next.15
  - @pie-lib/math-toolbar@4.0.0-next.50

## 12.1.1-next.37

### Patch Changes

- Updated dependencies [60ec99e]
  - @pie-lib/editable-html-tip-tap@3.0.0-next.44
  - @pie-lib/config-ui@14.0.0-next.44

## 12.1.1-next.36

### Patch Changes

- 269257a: Elements declare React and React DOM as dependencies only. The React peer they also declared let pnpm and yarn bind an element to the host's React; each element now runs on the React 18 it installs.

## 12.1.1-next.35

### Patch Changes

- Updated dependencies
  - @pie-lib/editable-html-tip-tap@3.0.0-next.43
  - @pie-lib/math-input@9.0.0-next.14
  - @pie-lib/config-ui@14.0.0-next.43
  - @pie-lib/math-toolbar@4.0.0-next.49

## 12.1.1-next.34

### Patch Changes

- 76a2592: Fix `dist/index.iife.js`, which threw on load (`Cannot read properties of null (reading 'isRequired')`) and never defined its global or element. The `prop-types` and `debug` stand-ins in the IIFE build now match the real packages' production behaviour.
- Updated dependencies [619ea67]
  - @pie-lib/translator@5.0.0-next.6
  - @pie-lib/correct-answer-toggle@5.0.0-next.51

## 12.1.1-next.33

### Patch Changes

- 80e386a: MathJax starts loading on the first render whatever the element holds, so math that appears later does not wait on the download. Renders without math return without waiting on it.
- Updated dependencies [80e386a]
  - @pie-element/shared-math-rendering-mathjax@0.1.1-next.4
  - @pie-lib/editable-html-tip-tap@3.0.0-next.42
  - @pie-lib/render-ui@6.2.0-next.48
  - @pie-lib/config-ui@14.0.0-next.42
  - @pie-lib/correct-answer-toggle@5.0.0-next.50
  - @pie-lib/math-input@9.0.0-next.13
  - @pie-lib/math-toolbar@4.0.0-next.48

## 12.1.1-next.32

### Patch Changes

- 6ed08c4: Where no player renderer is installed on the page, as under `strategy="esm"`, elements load MathJax 4.1.3 (`tex-mml-chtml.js` on jsDelivr unless `srcUrl` overrides it) once per page, only for content that holds math, and typeset just the element they render once MathJax has started; host page text is no longer typeset, and a MathJax the page loads itself is used as the page configured it. As under IIFE, single `$…$` stays text unless the page sets `window['@pie-lib/math-rendering@2'] = { opts: { useSingleDollar: true } }`, `\abs` is defined, and math carries hidden MathML for screen readers with no tab stops and no generated speech. No speech worker starts, so no `worker-src blob:` CSP entry is needed.
- f64aeac: The `./browser/*` exports declare `types`, pointing at the declarations of the matching `./delivery`, `./author`, `./controller` and `./print` entries.
- Updated dependencies [6ed08c4]
- Updated dependencies
  - @pie-element/shared-math-rendering-mathjax@0.1.1-next.3
  - @pie-element/shared-player-events@0.1.1-next.2
  - @pie-lib/editable-html-tip-tap@3.0.0-next.41
  - @pie-lib/render-ui@6.2.0-next.47
  - @pie-lib/config-ui@14.0.0-next.41
  - @pie-lib/correct-answer-toggle@5.0.0-next.49
  - @pie-lib/math-input@9.0.0-next.12
  - @pie-lib/math-toolbar@4.0.0-next.47

## 12.1.1-next.31

### Patch Changes

- c4e2ba3: Add `@pie-element/shared-editor-runtime`, one browser ESM build of the tiptap editor engine, and an editor-runtime variant of each browser view of the elements that bundle the engine, declared in `pie.browserEditorRuntime`, which `pie-cli` sync now writes. `./browser/*` and the IIFE builds are unchanged.

## 12.1.1-next.30

### Patch Changes

- 473da8e: Browser ESM and legacy print bundles install the stylesheets they import, MathQuill's among them, so math fields render styled in the player and in hosts that bundle the elements with Vite or webpack. MathQuill's font ships as a WOFF2 file beside the bundle.
- 7abcbd2: Element packages export `./package.json` and accept React 18.2 or 19 as peers, and the React libraries they use accept React 19. `@emotion/style` and `@pie-lib/test-utils` are gone from runtime dependencies. Multiple choice dispatches `session-changed` when the student answers and no longer when its session is set, and EBSR's session holds a part's answer as soon as the part records it. MathJax initializes once per page, and `PieUpdateSession` types the `updateSession(id, element, properties)` call controllers make.
- Updated dependencies [7abcbd2]
  - @pie-element/shared-math-rendering-mathjax@0.1.1-next.2
  - @pie-lib/config-ui@14.0.0-next.40
  - @pie-lib/correct-answer-toggle@5.0.0-next.48
  - @pie-lib/editable-html-tip-tap@3.0.0-next.40
  - @pie-lib/math-input@9.0.0-next.11
  - @pie-lib/math-toolbar@4.0.0-next.46
  - @pie-lib/render-ui@6.2.0-next.46

## 12.1.1-next.28

### Patch Changes

- Updated dependencies
  - @pie-element/shared-configure-events@0.1.1-next.0
  - @pie-element/shared-feedback@0.1.1-next.0
  - @pie-element/shared-math-rendering-mathjax@0.1.1-next.1
  - @pie-element/shared-player-events@0.1.1-next.1
  - @pie-lib/editable-html-tip-tap@3.0.0-next.39
  - @pie-lib/render-ui@6.2.0-next.45
  - @pie-lib/config-ui@14.0.0-next.39
  - @pie-lib/correct-answer-toggle@5.0.0-next.47
  - @pie-lib/math-input@9.0.0-next.10
  - @pie-lib/math-toolbar@4.0.0-next.45

## 12.1.1-next.27

### Patch Changes

- Updated dependencies [d242e4c]
  - @pie-element/shared-lodash@0.1.1-next.2
  - @pie-lib/config-ui@14.0.0-next.38
  - @pie-lib/correct-answer-toggle@5.0.0-next.46
  - @pie-lib/editable-html-tip-tap@3.0.0-next.38
  - @pie-lib/math-input@9.0.0-next.9
  - @pie-lib/math-toolbar@4.0.0-next.44
  - @pie-lib/render-ui@6.2.0-next.44

## 12.1.1-next.26

### Patch Changes

- Merge pull request #131 from pie-framework/dependabot/bun/vitejs/plugin-react-6.1.1
- Updated dependencies
  - @pie-lib/config-ui@14.0.0-next.37
  - @pie-lib/correct-answer-toggle@5.0.0-next.45
  - @pie-lib/editable-html-tip-tap@3.0.0-next.37
  - @pie-lib/math-input@9.0.0-next.8
  - @pie-lib/math-toolbar@4.0.0-next.43
  - @pie-lib/render-ui@6.2.0-next.43

## 12.1.1-next.25

### Patch Changes

- Updated dependencies [dad31dc]
  - @pie-lib/translator@5.0.0-next.5
  - @pie-lib/correct-answer-toggle@5.0.0-next.44

## 12.1.1-next.24

### Patch Changes

- Merge pull request #175 from pie-framework/fix/author-shim-cross-element-bundles
- Updated dependencies [0f1b96e]
- Updated dependencies [b2d3248]
- Updated dependencies [a0ee0d5]
- Updated dependencies [2bb02ad]
  - @pie-lib/translator@5.0.0-next.4
  - @pie-lib/correct-answer-toggle@5.0.0-next.43

## 12.1.1-next.23

### Patch Changes

- Updated dependencies [2f26122]
- Updated dependencies [f3f1abb]
- Updated dependencies [d22cfb1]
- Updated dependencies [4fe8ce6]
- Updated dependencies [4fe8ce6]
  - @pie-lib/render-ui@6.2.0-next.42
  - @pie-lib/editable-html-tip-tap@3.0.0-next.36
  - @pie-lib/config-ui@14.0.0-next.36
  - @pie-lib/correct-answer-toggle@5.0.0-next.42
  - @pie-lib/math-input@9.0.0-next.7
  - @pie-lib/math-toolbar@4.0.0-next.42

## 12.1.1-next.22

### Patch Changes

- 285c07c: A coalesced `session-changed` is no longer dropped when the element is torn down inside its own debounce window (PIE-1058).

  `@pie-element/shared-player-events` gains `createSessionNotifier`, which registers each deferred notification against its host element. One `flushSessionNotifiers(this)` call in `disconnectedCallback` commits everything the element owns, and the helper installs `commitPendingSession()` for a player to call before discarding the element — while it is still attached, so the event still reaches a `document`-level host listener. The install wraps an element-declared method of the same name, and disposing the last notifier removes it again, so a player never counts an element as committed while a pending dispatch is dropped. A dispatch that throws is reported through `onDispatchError`, defaulting to `console.warn`.

  All five elements that coalesced their session write adopt it. `extended-text-entry` and `explicit-constructed-response` also move their debounce off the value path onto the dispatch, so `.session` holds the response as soon as the editor commits it. No debounce delay changes.

- Updated dependencies [285c07c]
  - @pie-element/shared-player-events@0.1.1-next.0

## 12.1.1-next.21

### Patch Changes

- Updated dependencies [ed2cbd6]
  - @pie-lib/config-ui@14.0.0-next.35
  - @pie-lib/correct-answer-toggle@5.0.0-next.41
  - @pie-lib/editable-html-tip-tap@3.0.0-next.35
  - @pie-lib/math-input@9.0.0-next.6
  - @pie-lib/math-toolbar@4.0.0-next.41
  - @pie-lib/translator@5.0.0-next.3
  - @pie-lib/render-ui@6.2.0-next.41

## 12.1.1-next.20

### Patch Changes

- 8d69fb5: Publish a root `print.js` shim from print-bearing elements, and resolve bundler entry
  subpaths from what a package declares.

  An alias-based IIFE builder resolves `@pie-element/<element>/print` as a filesystem path
  and never reads the exports map, so print needs the same root shim `controller.js` and
  `configure.js` already provide. Without it the subpath resolved only from TypeScript
  sources, so print worked in a workspace build and failed every build against published
  tarballs — taking the whole bundle with it rather than just the print view.

## 12.1.1-next.19

### Patch Changes

- 9f6033c: Restore the legacy print bundle (module/print.js) so print works with the current @pie-framework/pie-print client loader
- Updated dependencies [7cae8f9]
  - @pie-lib/render-ui@6.2.0-next.40
  - @pie-lib/editable-html-tip-tap@2.1.2-next.34
  - @pie-lib/config-ui@13.0.4-next.34
  - @pie-lib/correct-answer-toggle@4.0.3-next.40
  - @pie-lib/math-input@8.1.1-next.5
  - @pie-lib/math-toolbar@3.0.3-next.40

## 12.1.1-next.18

### Patch Changes

- Updated dependencies [425feaf]
  - @pie-lib/editable-html-tip-tap@2.1.2-next.33
  - @pie-lib/config-ui@13.0.4-next.33

## 12.1.1-next.17

### Patch Changes

- a644ec3: Declare react and react-dom as installable dependencies pinned to the browser ESM shared version (18.2.0), not peer-only. Legacy webpack bundlers install dependencies and never peers, so peer-only React left node_modules/react absent and every @mui/@emotion/@dnd-kit peer failed to resolve. Bundle output is unchanged - React stays external in every build.

## 12.1.1-next.16

### Patch Changes

- d6e12a5: React element colours drawn from MUI's grey palette now follow the active colour scheme.

  `theme.palette.grey[N]` does not track `--pie-*`, so every one of these borders, fills
  and glyphs held a single hex under all ten schemes. Measured against each scheme's own
  `--pie-background`, the worst case per site ran between 1.01:1 and 1.72:1 — the
  answer-choice separator in `multiple-choice` that George reported was the visible end of
  it, not an isolated defect. Each site now reads the token matching its role, and the
  worst case across every scheme is at least 3.17:1.

  Strokes, dividers and connectors take `--pie-border`; the heavier card outlines in
  `math-inline` and `math-templated` take `--pie-border-dark`. Fills take
  `--pie-background-dark`, and selected or pressed fills `--pie-dropdown-background`. Text
  and interactive icons take `--pie-text` — no neutral token clears 4.5:1 in every scheme,
  so the `likert` column header that measured 1.88:1 on plain white gains contrast rather
  than keeping its tint. De-emphasised glyphs take `--pie-border-gray`, disabled
  affordances `--pie-disabled`.

  Four surfaces move with their strokes, because a scheme's border colour on a permanently
  white card is worse than the grey it replaced: under white-on-black `--pie-border` is
  `#ffffff`. The two `extended-text-entry` annotation popovers, the `inline-dropdown` menu
  item and the `config-ui` settings panel now paint `--pie-white`, which inverts with the
  scheme as `palette.common.white` never did.

  `@pie-lib/render-ui` gains `color.buttonFocusOutline()` for `--pie-button-focus-outline`,
  used by the two editor toolbar focus rings that were drawing themselves in `grey[700]` —
  1.28:1 on yellow-on-navy.

  Visible change in the default light theme: strokes that were `#e0e0e0` or `#bdbdbd` are
  now `--pie-border`, which resolves to `#8f8f8f`. That is deliberate; the previous values
  were below the 3:1 non-text minimum before any scheme was applied.

- Updated dependencies [d6e12a5]
- Updated dependencies [991b31a]
  - @pie-lib/config-ui@13.0.4-next.32
  - @pie-lib/editable-html-tip-tap@2.1.2-next.32
  - @pie-lib/math-toolbar@3.0.3-next.39
  - @pie-lib/render-ui@6.1.1-next.39
  - @pie-lib/translator@4.0.3-next.2
  - @pie-lib/correct-answer-toggle@4.0.3-next.39
  - @pie-lib/math-input@8.1.1-next.4

## 12.1.1-next.15

### Patch Changes

- Updated dependencies
  - @pie-element/shared-lodash@0.1.1-next.1
  - @pie-lib/config-ui@13.0.4-next.31
  - @pie-lib/correct-answer-toggle@4.0.3-next.38
  - @pie-lib/editable-html-tip-tap@2.1.2-next.31
  - @pie-lib/math-input@8.1.1-next.3
  - @pie-lib/math-toolbar@3.0.3-next.38
  - @pie-lib/render-ui@6.1.1-next.38
  - @pie-lib/translator@4.0.3-next.1

## 12.1.1-next.14

### Patch Changes

- Trigger another prerelease patch for all PIE element packages.

## 12.1.1-next.13

### Patch Changes

- Trigger the next prerelease patch for all PIE element packages.

## 12.1.1-next.12

### Patch Changes

- Updated dependencies
  - @pie-element/shared-math-rendering-mathjax@0.1.1-next.0
  - @pie-lib/editable-html-tip-tap@2.1.2-next.30
  - @pie-lib/math-input@8.1.1-next.2
  - @pie-lib/render-ui@6.1.1-next.37
  - @pie-lib/config-ui@13.0.4-next.30
  - @pie-lib/math-toolbar@3.0.3-next.37
  - @pie-lib/correct-answer-toggle@4.0.3-next.37

## 12.1.1-next.0

### Patch Changes

- Prepare all PIE element packages for the next prerelease patch wave
- Updated dependencies [a4c6279]
  - @pie-element/shared-lodash@0.1.1-next.0
  - @pie-lib/config-ui@13.0.4-next.0
  - @pie-lib/correct-answer-toggle@4.0.3-next.0
  - @pie-lib/editable-html-tip-tap@2.1.2-next.0
  - @pie-lib/math-input@0.1.1-next.1
  - @pie-lib/math-toolbar@3.0.3-next.0
  - @pie-lib/render-ui@6.1.1-next.0
  - @pie-lib/translator@4.0.3-next.0
