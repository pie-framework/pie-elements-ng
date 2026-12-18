# @pie-element/ebsr

## 15.1.3

### Patch Changes

- [#835](https://github.com/pie-framework/pie-elements-ng/pull/835) [`26f9685`](https://github.com/pie-framework/pie-elements-ng/commit/26f9685d7009682d119ac9cea80b444d55ddff7c) Thanks [@dependabot](https://github.com/apps/dependabot)! - chore(deps)(deps-dev): bump vite from 8.4.1 to 8.4.2

- [#820](https://github.com/pie-framework/pie-elements-ng/pull/820) [`9b22772`](https://github.com/pie-framework/pie-elements-ng/commit/9b227720060f4ecfdc97b7b10caafd9e62fbf393) Thanks [@lakatosandrei](https://github.com/lakatosandrei)! - feat: withhold the correct response in evaluate mode when the env sets `revealCorrectResponse: false`
  
  With `role: "student"`, multiple-choice, ebsr, explicit-constructed-response, inline-dropdown and math-inline mark only the student's own response, and offer no Show correct answer toggle. Their view model holds no correct response. pie-players' item session control sets the field under `feedback: "correctness"`. An env without the field, or with `role: "instructor"`, renders as before. `withholdsCorrectResponse(env)` in `@pie-element/shared-controller-utils` is the check.
- Updated dependencies [[`cd89359`](https://github.com/pie-framework/pie-elements-ng/commit/cd8935934e73f31f095f81eceb59c8ef78844399), [`a55c24f`](https://github.com/pie-framework/pie-elements-ng/commit/a55c24ffd72c3aa7833ec0faaf3616423789808b), [`eccaacc`](https://github.com/pie-framework/pie-elements-ng/commit/eccaacc198076bdcf207c515a9411598a4db7b5c), [`2244e5e`](https://github.com/pie-framework/pie-elements-ng/commit/2244e5e0310b038058ee03cee692d9c1801dfb1b), [`578f698`](https://github.com/pie-framework/pie-elements-ng/commit/578f69881b8b5f8d7d217f4c61408cd81caeb208), [`0857e62`](https://github.com/pie-framework/pie-elements-ng/commit/0857e62c30633323c5b12de9950b08fbfc411921), [`323fd89`](https://github.com/pie-framework/pie-elements-ng/commit/323fd89b79b02baef84cfb342ac7bdab998038dd), [`9b22772`](https://github.com/pie-framework/pie-elements-ng/commit/9b227720060f4ecfdc97b7b10caafd9e62fbf393)]:
  - @pie-lib/render-ui@8.1.3
  - @pie-element/multiple-choice@14.1.3
  - @pie-element/shared-i18n@0.2.2
  - @pie-element/shared-player-events@0.2.7
  - @pie-element/shared-configure-events@0.1.7
  - @pie-element/shared-controller-utils@0.2.1
  - @pie-element/shared-lodash@0.1.8
  - @pie-element/shared-types@0.2.8
  - @pie-element/shared-utils@0.1.13
  - @pie-lib/config-ui@14.0.14

## 15.1.2

### Patch Changes

- Updated dependencies [[`7894535`](https://github.com/pie-framework/pie-elements-ng/commit/78945354827de1d6ea32ab572aa9526246214f95), [`a3d2e87`](https://github.com/pie-framework/pie-elements-ng/commit/a3d2e87497443f43e065859020066898ba4a64ae)]:
  - @pie-lib/config-ui@14.0.13
  - @pie-element/shared-utils@0.1.12
  - @pie-lib/render-ui@8.1.2
  - @pie-element/multiple-choice@14.1.2

## 15.1.1

### Patch Changes

- [#788](https://github.com/pie-framework/pie-elements-ng/pull/788) [`7228c97`](https://github.com/pie-framework/pie-elements-ng/commit/7228c978694585e87028d91b8b4cb534e7f484aa) Thanks [@chillenious](https://github.com/chillenious)! - chore(deps): replace or drop small, rarely-changing dependencies PIE-1706

- [#795](https://github.com/pie-framework/pie-elements-ng/pull/795) [`b348c14`](https://github.com/pie-framework/pie-elements-ng/commit/b348c1475174935ce8e1b508df5becf6dd7208bc) Thanks [@dependabot](https://github.com/apps/dependabot)! - chore(deps)(deps-dev): bump @vitejs/plugin-react from 6.3.0 to 6.3.1
- Updated dependencies [[`f24e492`](https://github.com/pie-framework/pie-elements-ng/commit/f24e492aa90741fb1796a1e230bf1efb5c8e61db), [`d339f63`](https://github.com/pie-framework/pie-elements-ng/commit/d339f6314f4f885b5b90acd5418700a7d4f99dca), [`6c06b39`](https://github.com/pie-framework/pie-elements-ng/commit/6c06b392c77aee13c957ff2374b916355ddffbb0), [`ff6db22`](https://github.com/pie-framework/pie-elements-ng/commit/ff6db2279ac11d44fd8b5a701677879d252a7705), [`a76eef9`](https://github.com/pie-framework/pie-elements-ng/commit/a76eef9382b6bfc0ac9a3419047c4fccc6821415), [`928d805`](https://github.com/pie-framework/pie-elements-ng/commit/928d805a7d23eb5eec2b3b03e87aed3d5f0bfee8)]:
  - @pie-element/multiple-choice@14.1.1
  - @pie-element/shared-utils@0.1.11
  - @pie-lib/config-ui@14.0.12
  - @pie-lib/render-ui@8.1.1
  - @pie-element/shared-i18n@0.2.1
  - @pie-element/shared-player-events@0.2.6

## 15.1.0

### Minor Changes

- [#781](https://github.com/pie-framework/pie-elements-ng/pull/781) [`ef6b26b`](https://github.com/pie-framework/pie-elements-ng/commit/ef6b26bb83e82546b681c726d13dcb5f17a9684f) Thanks [@arimieandreea](https://github.com/arimieandreea)! - Default feedback follows the interface language, and print views mark languages as delivery does.
  
  Controllers send the default feedback's catalog key in a new `feedbackKey` field, next to the English `feedback` they have always sent. Multiple choice sends it per choice, ebsr per choice in each part, and math inline and extended text entry send it on the view model. Delivery renders the key in the chrome language: the interface locale, else the item's declared language. The rendered text is marked with that language's `lang` and `dir`. Custom feedback, and default text an author wrote (the `defaultFeedback` of multiple choice or an ebsr part, or an edited default), comes without a key and renders as sent, even when it reads "Correct". A delivery older than this release still renders the English `feedback`, and a controller older than it sends no key, so delivery renders its English.
  
  An item that declares a language, such as `es_ES`, now shows its default feedback in that language ("Correcto") under a host that sets no interface locale. Before, it showed "Correct".
  
  `@pie-element/shared-controller-utils` adds `messageKey`, and `@pie-element/shared-i18n` adds `controllerMessage`, `stampOwnLanguage` and `chromeLabelRef`. `@pie-lib/render-ui`'s `Feedback` takes optional `lang` and `dir` props.
  
  The print views of multiple choice, math inline, explicit constructed response, extended text entry, passage and mc-populated-blank now mark their host's `lang` and `dir` with the content language: the declared language, else a new optional `options.env.locale`. Their chrome follows the interface locale when a player publishes one, else the declared language, and is marked with its `lang` and `dir`. The React print views also name their region as delivery does, with `role="region"` and an `aria-labelledby` pointing at a hidden label. When nothing names a language, print leaves any `lang` and `dir` the page put on the element. Before, print hosts carried no `lang`, `dir`, role or name. Print views also render when a host sets the model before `options`, where they threw before.
  
  Multiple choice, math inline, explicit constructed response, extended text entry, inline dropdown and passage set the host's `aria-labelledby` when their region label is drawn, through a ref (`chromeLabelRef`). Before, they set it before React committed the label, so the reference briefly pointed at a node that was not there yet. Math inline also compares a stored default note against the content language, as explicit constructed response does, so the default stored by an item whose language comes only from `env.locale` renders in the chrome language.
  
  Print views fall back to the declared language when a player clears its interface locale. Multiple choice, math inline and explicit constructed response print now prepare a copy of the host's model, so switching the role from student to instructor prints the teacher instructions and rationale again.

### Patch Changes

- [#777](https://github.com/pie-framework/pie-elements-ng/pull/777) [`56f39bd`](https://github.com/pie-framework/pie-elements-ng/commit/56f39bd47f69727607b3a5325118d3a2400d0f9e) Thanks [@chillenious](https://github.com/chillenious)! - Multiple choice, ebsr through it, and mc-populated-blank paint a hovered and a selected answer from pie-theme's choice-state tokens, `--pie-choice-hover-bg`, `-color` and `-outline` and the same under `--pie-choice-selected-`: a fill, a text colour and a 2px outline, dashed for hover and solid for selected (PIE-1664). Without them the hover fills with `--pie-background-dark` and the selected answer with `--pie-text` mixed into `--pie-background`, the texts take `--pie-text` and no outline is drawn. Multiple choice now shows a selected fill in every theme, and hover shows only on an enabled, unselected answer under a hovering pointer. Content in a state takes the state's text colour and fill as its ink and page, emphasis and the annotation underline included, while images, tables and inline drawings keep the page's, and annotation highlight text there takes the page's ink. A choice token a host or a colour scheme sets wins over an item's authored hover and selected colours and over mc-populated-blank's variant colours, which apply where no theme sets the token: an authored fill with the black or white text measured against it, and an authored stroke in place of the outline. An authored or variant text colour applies only while no theme sets the fill, so a host fill alone takes the page's text colour; an authored value that is not a literal colour, a `var()` reference included, counts as unset. An authored stroke draws inside the answer box, so it no longer shifts the content. The keyboard focus ring reads `--pie-focus-keyboard-outline` first, keeps a band in the state's text colour inside it, and mc-populated-blank's radios now draw it. A scored mc-populated-blank tile keeps its correctness fill under the pointer, and in horizontal and grid layouts a click near an answer's right edge picks that answer. render-ui adds `color.choiceHoverBg()`, `choiceHoverColor()`, `choiceHoverOutline()`, `choiceSelectedBg()`, `choiceSelectedColor()` and `choiceSelectedOutline()`, each taking an optional fallback for an element's authored value.

- [#783](https://github.com/pie-framework/pie-elements-ng/pull/783) [`56c963d`](https://github.com/pie-framework/pie-elements-ng/commit/56c963d145d353528852cb819c21ede17b7f9842) Thanks [@chillenious](https://github.com/chillenious)! - The custom audio play button (`customAudioButton`) in multiple-choice, categorize, drag-in-the-blank, hotspot and image-cloze-association, and in ebsr through multiple-choice, sits on a fixed white plate with a `#e2f1fe` hover, as mc-populated-blank's Listen button does, so its artwork stays legible under dark colour schemes (PIE-1694).

- [#760](https://github.com/pie-framework/pie-elements-ng/pull/760) [`c216707`](https://github.com/pie-framework/pie-elements-ng/commit/c216707c763cffb637f925e9e6f2d8477b41da26) Thanks [@dependabot](https://github.com/apps/dependabot)! - chore(deps)(deps-dev): bump the test-dependencies group across 1 directory with 2 updates

- [#768](https://github.com/pie-framework/pie-elements-ng/pull/768) [`4b4f178`](https://github.com/pie-framework/pie-elements-ng/commit/4b4f178222f9a5084a730a0eb3e62d0ca0ed7ede) Thanks [@dependabot](https://github.com/apps/dependabot)! - chore(deps)(deps-dev): bump vite from 8.3.8 to 8.4.0
- Updated dependencies [[`c0d1d9a`](https://github.com/pie-framework/pie-elements-ng/commit/c0d1d9aee02fb8c01d4e748b2b272c1f7a47fe1a), [`ef6b26b`](https://github.com/pie-framework/pie-elements-ng/commit/ef6b26bb83e82546b681c726d13dcb5f17a9684f), [`9b2d275`](https://github.com/pie-framework/pie-elements-ng/commit/9b2d2750878d15c9b019e2fc910930a2556455b9), [`56f39bd`](https://github.com/pie-framework/pie-elements-ng/commit/56f39bd47f69727607b3a5325118d3a2400d0f9e), [`56c963d`](https://github.com/pie-framework/pie-elements-ng/commit/56c963d145d353528852cb819c21ede17b7f9842), [`51dba27`](https://github.com/pie-framework/pie-elements-ng/commit/51dba27ebfde842d63f1260117f95676c3e94bbe), [`a864e68`](https://github.com/pie-framework/pie-elements-ng/commit/a864e68b6dc6f247e8f467058332b90d07dedddf), [`b10f82c`](https://github.com/pie-framework/pie-elements-ng/commit/b10f82c621fcef62c3c141178d5d3b5ff53c6c55)]:
  - @pie-lib/config-ui@14.0.11
  - @pie-element/shared-controller-utils@0.2.0
  - @pie-element/shared-i18n@0.2.0
  - @pie-lib/render-ui@8.1.0
  - @pie-element/multiple-choice@14.1.0
  - @pie-element/shared-configure-events@0.1.6
  - @pie-element/shared-lodash@0.1.7
  - @pie-element/shared-player-events@0.2.5
  - @pie-element/shared-types@0.2.7

## 15.0.10

### Patch Changes

- [#725](https://github.com/pie-framework/pie-elements-ng/pull/725) [`0179f77`](https://github.com/pie-framework/pie-elements-ng/commit/0179f77af5f5ff71c98cf990ebdca043a64b2000) Thanks [@dependabot](https://github.com/apps/dependabot)! - chore(deps)(deps): bump the test-dependencies group across 1 directory with 3 updates

- [#731](https://github.com/pie-framework/pie-elements-ng/pull/731) [`a6fdb77`](https://github.com/pie-framework/pie-elements-ng/commit/a6fdb77fbccdf1f16e0edd988323767982cb86a6) Thanks [@dependabot](https://github.com/apps/dependabot)! - chore(deps)(deps): bump @testing-library/jest-dom from 7.0.1 to 8.0.0
- Updated dependencies [[`b374f1d`](https://github.com/pie-framework/pie-elements-ng/commit/b374f1d429e17ffa530d9a3c42f30c6f04357d7a), [`c70c18f`](https://github.com/pie-framework/pie-elements-ng/commit/c70c18fbc6db7cbe47cf30b944cd27166fa0cad8), [`1f0ad73`](https://github.com/pie-framework/pie-elements-ng/commit/1f0ad736ce04a68bd08580a629c1f5df0f16941b)]:
  - @pie-element/multiple-choice@14.0.10
  - @pie-element/shared-configure-events@0.1.5
  - @pie-element/shared-controller-utils@0.1.7
  - @pie-element/shared-i18n@0.1.5
  - @pie-element/shared-lodash@0.1.6
  - @pie-element/shared-player-events@0.2.4
  - @pie-element/shared-types@0.2.6
  - @pie-lib/config-ui@14.0.10
  - @pie-lib/render-ui@8.0.10

## 15.0.9

### Patch Changes

- [#718](https://github.com/pie-framework/pie-elements-ng/pull/718) [`32d8334`](https://github.com/pie-framework/pie-elements-ng/commit/32d83340a0939d588bea7ab6297964ac68665821) Thanks [@chillenious](https://github.com/chillenious)! - chore: bump Kit, DaisyUI and Vite, share the IIFE and resolver configs, fix the dev:demo port lock
- Updated dependencies [[`54504fc`](https://github.com/pie-framework/pie-elements-ng/commit/54504fcd9df2774ef8204734f4dc99209e83aaf5), [`5d5d6ab`](https://github.com/pie-framework/pie-elements-ng/commit/5d5d6abcdf7d12a03700d47d6744b404bd6187d3)]:
  - @pie-element/multiple-choice@14.0.9
  - @pie-element/shared-configure-events@0.1.4
  - @pie-element/shared-controller-utils@0.1.6
  - @pie-element/shared-i18n@0.1.4
  - @pie-element/shared-lodash@0.1.5
  - @pie-element/shared-player-events@0.2.3
  - @pie-element/shared-types@0.2.5
  - @pie-lib/config-ui@14.0.9
  - @pie-lib/render-ui@8.0.9

## 15.0.8

### Patch Changes

- [#632](https://github.com/pie-framework/pie-elements-ng/pull/632) [`44270c3`](https://github.com/pie-framework/pie-elements-ng/commit/44270c3fb1178fd00cd72c70f86570d9f915c20b) Thanks [@chillenious](https://github.com/chillenious)! - These elements' interface text follows the interface locale a player publishes, else the item's `language`, in fourteen languages, and an element stamps `lang` and `dir` only when the item declares a language. ebsr reads the declared language from part A when the item sets none, and both parts, including a part that declares no language, follow the same locale. Text that rendered in English whatever the language now translates: rubric's point counts and sample-answer heading, the editor's accessible name and the annotation buttons in extended-text-entry, and math-inline's note label. The alternates note in explicit-constructed-response and math-inline shows in the interface locale unless the item carries an authored note; a stored copy of the default note counts as no note, and math-inline no longer shows its note label twice.

- [#559](https://github.com/pie-framework/pie-elements-ng/pull/559) [`efc633c`](https://github.com/pie-framework/pie-elements-ng/commit/efc633cb4a3b7870f2237d374d43bcd6d1b18d8c) Thanks [@dependabot](https://github.com/apps/dependabot)! - chore(deps)(deps-dev): bump vite from 8.3.4 to 8.3.5

- [#566](https://github.com/pie-framework/pie-elements-ng/pull/566) [`a760d62`](https://github.com/pie-framework/pie-elements-ng/commit/a760d62cbe133327784d57dd1719292c44452f5e) Thanks [@dependabot](https://github.com/apps/dependabot)! - chore(deps)(deps-dev): bump @vitejs/plugin-react from 6.1.1 to 6.1.2

- [#570](https://github.com/pie-framework/pie-elements-ng/pull/570) [`0585bc2`](https://github.com/pie-framework/pie-elements-ng/commit/0585bc20bf7669c380e6a30e6f8816152063d514) Thanks [@dependabot](https://github.com/apps/dependabot)! - chore(deps)(deps-dev): bump vitest from 4.1.11 to 5.0.5

- [#572](https://github.com/pie-framework/pie-elements-ng/pull/572) [`2f210d0`](https://github.com/pie-framework/pie-elements-ng/commit/2f210d0d36ae63fa953153c5354e26e1cadeb76a) Thanks [@dependabot](https://github.com/apps/dependabot)! - chore(deps)(deps-dev): bump happy-dom from 20.14.5 to 21.0.4

- [#615](https://github.com/pie-framework/pie-elements-ng/pull/615) [`ca4e017`](https://github.com/pie-framework/pie-elements-ng/commit/ca4e01737d08875caa6b334f0f596332a31be45e) Thanks [@chillenious](https://github.com/chillenious)! - chore: declare the MIT licence in every published manifest

- [#641](https://github.com/pie-framework/pie-elements-ng/pull/641) [`6b3a398`](https://github.com/pie-framework/pie-elements-ng/commit/6b3a3987fe0b11cc885d75168622ccbfa85d5e44) Thanks [@dependabot](https://github.com/apps/dependabot)! - chore(deps)(deps-dev): bump the test-dependencies group across 1 directory with 2 updates

- [#643](https://github.com/pie-framework/pie-elements-ng/pull/643) [`9db0a48`](https://github.com/pie-framework/pie-elements-ng/commit/9db0a48bd03a2d31bdb805d45258700317b6d8b7) Thanks [@dependabot](https://github.com/apps/dependabot)! - chore(deps)(deps-dev): bump @vitejs/plugin-react from 6.1.2 to 6.2.1

- [#647](https://github.com/pie-framework/pie-elements-ng/pull/647) [`7d3a323`](https://github.com/pie-framework/pie-elements-ng/commit/7d3a32301eb3393937961919256da39e57e8104f) Thanks [@dependabot](https://github.com/apps/dependabot)! - chore(deps)(deps-dev): bump vite from 8.3.5 to 8.3.6

- [#656](https://github.com/pie-framework/pie-elements-ng/pull/656) [`ab1c731`](https://github.com/pie-framework/pie-elements-ng/commit/ab1c7310a6129afbbcfff49d9055ad726e2b9356) Thanks [@chillenious](https://github.com/chillenious)! - fix(packaging): ship the MIT LICENSE in every publishable package

- [#684](https://github.com/pie-framework/pie-elements-ng/pull/684) [`e729ead`](https://github.com/pie-framework/pie-elements-ng/commit/e729eadca70c1057ca896f84e5033d72a1fbdcff) Thanks [@dependabot](https://github.com/apps/dependabot)! - chore(deps)(deps-dev): bump @vitejs/plugin-react from 6.2.1 to 6.3.0

- [#692](https://github.com/pie-framework/pie-elements-ng/pull/692) [`8957038`](https://github.com/pie-framework/pie-elements-ng/commit/895703874913fe412c271bc26ce4c75232b4c766) Thanks [@chillenious](https://github.com/chillenious)! - Screen-reader-only text is clipped in place, where it was moved 10,000px to the left, which gave right-to-left pages a horizontal scroll that long. Multiple choice, and EBSR through it, supply the answer eliminator each choice's row as its container and the label text as its content, so the toggle ends the row and the eliminator marks the text, leaving the radio button or checkbox untouched.

- [#655](https://github.com/pie-framework/pie-elements-ng/pull/655) [`38838ba`](https://github.com/pie-framework/pie-elements-ng/commit/38838bae2b474a1cb629b6d47022c4b64b740850) Thanks [@chillenious](https://github.com/chillenious)! - Ship the license and NOTICE texts of every bundled third-party package in `THIRD_PARTY_LICENSES.txt` files beside the build output that bundles it.
- Updated dependencies [[`0a4b2fc`](https://github.com/pie-framework/pie-elements-ng/commit/0a4b2fc8b89bf4929e582824ad196a82561aa1f0), [`37648bb`](https://github.com/pie-framework/pie-elements-ng/commit/37648bbd3f84acb84b61cc8df5cc32c41bd7f719), [`08279ad`](https://github.com/pie-framework/pie-elements-ng/commit/08279adfcbc9f277cdec3e223931053385701d8a), [`dda73a6`](https://github.com/pie-framework/pie-elements-ng/commit/dda73a6124deccb371b9b93ab9c515495e1e7f35), [`c16bda2`](https://github.com/pie-framework/pie-elements-ng/commit/c16bda219ae96974e60e6e747809b1481c01bee8), [`c9ddebe`](https://github.com/pie-framework/pie-elements-ng/commit/c9ddebe12ab58d1d1c98a27f09aeca7005464253), [`b93d1e1`](https://github.com/pie-framework/pie-elements-ng/commit/b93d1e1d4d775938abc5d51df0529d6f7fd88aa3), [`8f90c30`](https://github.com/pie-framework/pie-elements-ng/commit/8f90c30d2149d0070c660208729d0cb506ebdc26), [`66e8241`](https://github.com/pie-framework/pie-elements-ng/commit/66e8241e00c71886b11c3c0a368bc2f084f33c42), [`0f475c1`](https://github.com/pie-framework/pie-elements-ng/commit/0f475c1d25a129f4460b82dbb7929200c25ca1af), [`5be734a`](https://github.com/pie-framework/pie-elements-ng/commit/5be734ab5041b69fe3b2b0f984fcb7ea00ebb428), [`40be7d3`](https://github.com/pie-framework/pie-elements-ng/commit/40be7d3bf6460362e338c31692e225ba62c94006), [`3d364e6`](https://github.com/pie-framework/pie-elements-ng/commit/3d364e651386bd5ec5c03c0cbac9800dbed51ea8), [`6ac2b66`](https://github.com/pie-framework/pie-elements-ng/commit/6ac2b6616b4c49333cf0aee02d08d89b453a73cd), [`5479c19`](https://github.com/pie-framework/pie-elements-ng/commit/5479c19523118e69286e8dc8d142eb183edbdf2b), [`b0cf3ee`](https://github.com/pie-framework/pie-elements-ng/commit/b0cf3ee97bb6bce681b4aa080e5e613d49b0d9b5), [`2867c08`](https://github.com/pie-framework/pie-elements-ng/commit/2867c082419e42a211067959be12d8e310403e2e), [`56815e9`](https://github.com/pie-framework/pie-elements-ng/commit/56815e989a915ee488f53127558eb3c2f2cdff55), [`ba356b8`](https://github.com/pie-framework/pie-elements-ng/commit/ba356b834b71ac81b5d54d856f3af35b4c5dd3e9), [`ba9faca`](https://github.com/pie-framework/pie-elements-ng/commit/ba9facaa40cce2266b5357e137f83108101f346d), [`1f9a93f`](https://github.com/pie-framework/pie-elements-ng/commit/1f9a93f3e43c01c1c30fc811152b87a601888fa3), [`811b988`](https://github.com/pie-framework/pie-elements-ng/commit/811b988459b787adc5efaf9fb020055e67c6dbad), [`52e9a1c`](https://github.com/pie-framework/pie-elements-ng/commit/52e9a1c9b0ac3cf13e88b7ba379609caa46e2d72), [`5314efa`](https://github.com/pie-framework/pie-elements-ng/commit/5314efacd01cac72358aceaaf157ed60d7c511f0), [`37be6b8`](https://github.com/pie-framework/pie-elements-ng/commit/37be6b84f1a50dcf53f6df9dccce05fd58d54c60), [`d18d9e7`](https://github.com/pie-framework/pie-elements-ng/commit/d18d9e72bb88dc5911cbbd3dab7d314682536961), [`3317723`](https://github.com/pie-framework/pie-elements-ng/commit/33177237243a29f4bfb8956a9c4fdab336b4a353), [`db48dfd`](https://github.com/pie-framework/pie-elements-ng/commit/db48dfd851ae4385d068a9f94cc092bdd05833d3), [`f408704`](https://github.com/pie-framework/pie-elements-ng/commit/f40870446d77da573bc46584f5ffaf497d255688), [`f6e8801`](https://github.com/pie-framework/pie-elements-ng/commit/f6e880189215966f224b93da5072cfa1e8d1b839), [`358b96e`](https://github.com/pie-framework/pie-elements-ng/commit/358b96e396a55e00376733625580295905295820), [`82a155d`](https://github.com/pie-framework/pie-elements-ng/commit/82a155d26339a2830b706e154cc11360955f8c77), [`4689dfa`](https://github.com/pie-framework/pie-elements-ng/commit/4689dfac1e9d83296c77ef001eabfac58ef62d16), [`db82454`](https://github.com/pie-framework/pie-elements-ng/commit/db824546f8ba8a474d550b7faa824aac1b5ca1a1), [`d895fde`](https://github.com/pie-framework/pie-elements-ng/commit/d895fdeb39499be8bfff64d7e6f26e647959e948), [`9072e7c`](https://github.com/pie-framework/pie-elements-ng/commit/9072e7cca26f08246c8f85984651f5b3cbad1a93), [`8957038`](https://github.com/pie-framework/pie-elements-ng/commit/895703874913fe412c271bc26ce4c75232b4c766), [`38838ba`](https://github.com/pie-framework/pie-elements-ng/commit/38838bae2b474a1cb629b6d47022c4b64b740850)]:
  - @pie-element/shared-controller-utils@0.1.5
  - @pie-lib/config-ui@14.0.8
  - @pie-element/multiple-choice@14.0.8
  - @pie-element/shared-i18n@0.1.3
  - @pie-lib/render-ui@8.0.8
  - @pie-element/shared-player-events@0.2.2
  - @pie-element/shared-lodash@0.1.4
  - @pie-element/shared-types@0.2.4
  - @pie-element/shared-configure-events@0.1.3

## 15.0.7

### Patch Changes

- [#501](https://github.com/pie-framework/pie-elements-ng/pull/501) [`6bf1082`](https://github.com/pie-framework/pie-elements-ng/commit/6bf1082d7732ff9c28a010d0344c1749852c43d3) Thanks [@dependabot](https://github.com/apps/dependabot)! - chore(deps)(deps-dev): bump vite from 8.1.5 to 8.3.4
- Updated dependencies [[`eda6ba3`](https://github.com/pie-framework/pie-elements-ng/commit/eda6ba328b2140d1d1ed08c13454c334219bf5cc), [`7f58819`](https://github.com/pie-framework/pie-elements-ng/commit/7f588193b24a703c5df31a315334d2de83c96848), [`d21299f`](https://github.com/pie-framework/pie-elements-ng/commit/d21299f5802515be3a900fb7c2da75c80d514a1a), [`83fb0b5`](https://github.com/pie-framework/pie-elements-ng/commit/83fb0b5d16b566175871f0c3731073e66bd27c56), [`b0ec80f`](https://github.com/pie-framework/pie-elements-ng/commit/b0ec80f12fd27eb84f8622ed31edd5a5b09712a5), [`1398db7`](https://github.com/pie-framework/pie-elements-ng/commit/1398db7e02995a0734729529529011d1b4003e19), [`64c3b79`](https://github.com/pie-framework/pie-elements-ng/commit/64c3b7916239a7f913d4624d3622e891459df42b), [`be09f67`](https://github.com/pie-framework/pie-elements-ng/commit/be09f672d003e4a2ab598e0700b1767aa9ff2083), [`0a16eb5`](https://github.com/pie-framework/pie-elements-ng/commit/0a16eb585bd48633b5ec7d81a8cc502a8002d3a9), [`feb4d06`](https://github.com/pie-framework/pie-elements-ng/commit/feb4d060bc1a867bbe524cdf597fb903b0f771ac), [`5566524`](https://github.com/pie-framework/pie-elements-ng/commit/55665241c2ab33e8e7b659801d36edb7b78aa62b), [`851b0f5`](https://github.com/pie-framework/pie-elements-ng/commit/851b0f5206c8e87ae154ffbfc335f4f1500724e2), [`ef4b002`](https://github.com/pie-framework/pie-elements-ng/commit/ef4b00285962728589f521e2eb8cc01834a7c04a)]:
  - @pie-lib/config-ui@14.0.7
  - @pie-element/multiple-choice@14.0.7
  - @pie-lib/render-ui@8.0.7
  - @pie-lib/translator@5.0.2
  - @pie-element/shared-configure-events@0.1.2
  - @pie-element/shared-controller-utils@0.1.4
  - @pie-element/shared-lodash@0.1.3
  - @pie-element/shared-player-events@0.2.1
  - @pie-element/shared-types@0.2.3

## 15.0.6

### Patch Changes

- [#476](https://github.com/pie-framework/pie-elements-ng/pull/476) [`306f0fd`](https://github.com/pie-framework/pie-elements-ng/commit/306f0fd281436a318a3c7b7d051e8bb65249b293) Thanks [@chillenious](https://github.com/chillenious)! - Prompt audio honours `autoplayAudioHeld`, which pie-players' item player writes when the host holds autoplay: the audio does not start on its own and the learner gets native controls to start it. EBSR holds both parts. The model sanitizer drops authored `autoplay`, so the model setting is the only start. Completion no longer waits on prompt audio that failed to load, has no source, or that a resumed session (`audioEndTime`) already played.

- [#475](https://github.com/pie-framework/pie-elements-ng/pull/475) [`d6b12ad`](https://github.com/pie-framework/pie-elements-ng/commit/d6b12ad98e8c9417588803b1cfaaed60dcebd18d) Thanks [@chillenious](https://github.com/chillenious)! - The IIFE ships English only for the libraries that render from their own catalogs, `@pie-lib/render-ui` and `@pie-lib/correct-answer-toggle` so far; a host serves another locale through `registerMessages`.
- Updated dependencies [[`e089540`](https://github.com/pie-framework/pie-elements-ng/commit/e089540fc1cd629fb18160bdaf236799a6008612), [`306f0fd`](https://github.com/pie-framework/pie-elements-ng/commit/306f0fd281436a318a3c7b7d051e8bb65249b293), [`d6b12ad`](https://github.com/pie-framework/pie-elements-ng/commit/d6b12ad98e8c9417588803b1cfaaed60dcebd18d), [`d6b12ad`](https://github.com/pie-framework/pie-elements-ng/commit/d6b12ad98e8c9417588803b1cfaaed60dcebd18d), [`4d6379c`](https://github.com/pie-framework/pie-elements-ng/commit/4d6379cf5c32a6e89ba923cf167f125307d027e3), [`b6644b7`](https://github.com/pie-framework/pie-elements-ng/commit/b6644b7af119bb2bc38a8608d9e2695d9ece6640)]:
  - @pie-element/multiple-choice@14.0.6
  - @pie-lib/render-ui@8.0.6
  - @pie-element/shared-types@0.2.2
  - @pie-lib/config-ui@14.0.6
  - @pie-element/shared-controller-utils@0.1.3

## 15.0.5

### Patch Changes

- [#441](https://github.com/pie-framework/pie-elements-ng/pull/441) [`ccda521`](https://github.com/pie-framework/pie-elements-ng/commit/ccda52113fbe2ecdeac33dbd731ecbd0de5e82eb) Thanks [@chillenious](https://github.com/chillenious)! - Multiple choice, EBSR and select-text declare the AfA PNP 3.0 `answer-masking` support on their class (`static pieSupports`) and supply their choices through `pieSupportTargets('answer-masking')`, so a PIE toolkit offers the answer eliminator from the declaration. An eliminated choice cannot be selected until it is restored. EBSR choice ids carry their part, `a-` or `b-`; select-text supplies its selectable tokens, by their text offsets. `TokenSelect` takes an `eliminated` flag per token, which leaves the token unavailable, and wraps each token in a span carrying its offsets.

- [#462](https://github.com/pie-framework/pie-elements-ng/pull/462) [`444c24c`](https://github.com/pie-framework/pie-elements-ng/commit/444c24cc4443d6f5a570278a9473cfdf70ee4dfb) Thanks [@chillenious](https://github.com/chillenious)! - Every `./browser/*` module exports `piePackage`, a frozen `{ name, version }` naming the package it was built from, so a host that bundles the module registers it with `registerPreloadedElements` without restating the package and version it installed.
- Updated dependencies [[`ccda521`](https://github.com/pie-framework/pie-elements-ng/commit/ccda52113fbe2ecdeac33dbd731ecbd0de5e82eb), [`ee6c6a3`](https://github.com/pie-framework/pie-elements-ng/commit/ee6c6a37ca728f6842339c5e8c78ae1370a4c0e6), [`026d10e`](https://github.com/pie-framework/pie-elements-ng/commit/026d10ed3f16b1e016f8ad2d25facce600080857), [`444c24c`](https://github.com/pie-framework/pie-elements-ng/commit/444c24cc4443d6f5a570278a9473cfdf70ee4dfb)]:
  - @pie-element/multiple-choice@14.0.5
  - @pie-lib/render-ui@8.0.5
  - @pie-element/shared-player-events@0.2.0
  - @pie-lib/config-ui@14.0.5

## 15.0.4

### Patch Changes

- [#429](https://github.com/pie-framework/pie-elements-ng/pull/429) [`7ca6fe6`](https://github.com/pie-framework/pie-elements-ng/commit/7ca6fe6735c2b9b95209b39221c6484ac282bbdf) Thanks [@chillenious](https://github.com/chillenious)! - Each element publishes JSON Schemas for its model and session, and for its authoring configuration when it has one, at `@pie-element/<name>/schemas/<kind>.schema.json`. The root entry exports the `<Name>Model`, `<Name>Session` and `<Name>Configuration` types they are generated from. `@pie-element/shared-types` adds the authoring building blocks those types share.
  
  `docs:generate` in `@pie-element/cli` documents each property from the element's schemas, with its defaults alongside. `@pie-element/shared-types` drops `PieDocsPropertyMetadata`, `PieDocsViewMetadata` and the `description` and `metadata` fields of `PieDocsViewContract`, which no element set.
- Updated dependencies [[`7ca6fe6`](https://github.com/pie-framework/pie-elements-ng/commit/7ca6fe6735c2b9b95209b39221c6484ac282bbdf), [`1c65ab1`](https://github.com/pie-framework/pie-elements-ng/commit/1c65ab17d87e71d8fb5c46d776f26e44f5a2053b)]:
  - @pie-element/multiple-choice@14.0.4
  - @pie-element/shared-types@0.2.1
  - @pie-lib/config-ui@14.0.4
  - @pie-element/shared-controller-utils@0.1.2
  - @pie-lib/render-ui@8.0.4

## 15.0.3

### Patch Changes

- Updated dependencies [[`57a3019`](https://github.com/pie-framework/pie-elements-ng/commit/57a30197da6afc8188887a818f9d59e351ef650e), [`d73581c`](https://github.com/pie-framework/pie-elements-ng/commit/d73581cc64bf4e90f85347d9b43d129bca546ae4), [`80fd457`](https://github.com/pie-framework/pie-elements-ng/commit/80fd457cf60e576ab8567904649aacd3c7a2243f)]:
  - @pie-lib/render-ui@8.0.3
  - @pie-element/multiple-choice@14.0.3
  - @pie-lib/config-ui@14.0.3

## 15.0.2

### Patch Changes

- Updated dependencies [[`e06ec61`](https://github.com/pie-framework/pie-elements-ng/commit/e06ec6184b64e0355763dcdb6256d77cc7cc1351), [`dbcfb0a`](https://github.com/pie-framework/pie-elements-ng/commit/dbcfb0a07ae275e865d035961c7ebfe176f26ad1)]:
  - @pie-lib/render-ui@8.0.2
  - @pie-element/multiple-choice@14.0.2
  - @pie-lib/config-ui@14.0.2

## 15.0.1

### Patch Changes

- [#337](https://github.com/pie-framework/pie-elements-ng/pull/337) [`f7646b3`](https://github.com/pie-framework/pie-elements-ng/commit/f7646b345e9bda9918a94c7baf26fa9ef18b168d) Thanks [@chillenious](https://github.com/chillenious)! - An item's authored `extraCSSRules` style only that item: each layout nests them under a class of its own instead of the `extraCSSRules` class every item carries. EBSR's item-level rules now apply when the model arrives after the element connects, and follow model changes.

- [#330](https://github.com/pie-framework/pie-elements-ng/pull/330) [`8170ce7`](https://github.com/pie-framework/pie-elements-ng/commit/8170ce7efe7a13675b914e8d187df23022bff8ab) Thanks [@chillenious](https://github.com/chillenious)! - Region names, screen-reader headings, the teacher instructions, rationale and rubric toggles, the drawing-response tool names, the inline dropdown names, the math keypad instructions, the editor toolbar buttons and the chart and graph key legends follow the item language, in English and Spanish, and follow a language change after the first render. A two-part question also labels its parts in the item language. The drawing-response background image is decorative, so screen readers skip it.

- [#332](https://github.com/pie-framework/pie-elements-ng/pull/332) [`338861f`](https://github.com/pie-framework/pie-elements-ng/commit/338861f5ff91ec4d46b567cf0c3ecafa8b2ac467) Thanks [@chillenious](https://github.com/chillenious)! - Two items on one page, and the two parts of an EBSR item, now render every DOM id once. The item container and the enable-audio prompt take generated ids and keep their `main-container` and `play-audio-info` classes, which the elements look them up by. EBSR marks its parts with `data-part`, math-templated marks its answer blocks with `data-answer-block`, and a categorize category carries its model id as `data-category-id`. The annotation editor, the multi-trait rubric menus, the choice feedback menu and the hotspot toolbar icons take generated ids. Authored CSS that selects `#main-container`, `#play-audio-info` or an EBSR part by `#a` or `#b` must select the class or `[data-part]` instead.

- [#268](https://github.com/pie-framework/pie-elements-ng/pull/268) [`cf1ccc0`](https://github.com/pie-framework/pie-elements-ng/commit/cf1ccc0d25c0c136dc01dab014c68a083ed595ed) Thanks [@chillenious](https://github.com/chillenious)! - chore: remove upstream sync tooling (PIE-1144)
- Updated dependencies [[`eccf20a`](https://github.com/pie-framework/pie-elements-ng/commit/eccf20af3fd0b5b63830ac0ab3b89ee2cecbfaa5), [`199ae92`](https://github.com/pie-framework/pie-elements-ng/commit/199ae92c9ca6fda549936306a82036dd770f619a), [`cbe9fc0`](https://github.com/pie-framework/pie-elements-ng/commit/cbe9fc064c206d098af6f4151d5cf30288b1736f), [`38284bc`](https://github.com/pie-framework/pie-elements-ng/commit/38284bc1aecd6fd6cc88a01226840887c0d27975), [`f7646b3`](https://github.com/pie-framework/pie-elements-ng/commit/f7646b345e9bda9918a94c7baf26fa9ef18b168d), [`260da48`](https://github.com/pie-framework/pie-elements-ng/commit/260da48c8db25fa0da4380d5bf8f26875c5da87b), [`8170ce7`](https://github.com/pie-framework/pie-elements-ng/commit/8170ce7efe7a13675b914e8d187df23022bff8ab), [`338861f`](https://github.com/pie-framework/pie-elements-ng/commit/338861f5ff91ec4d46b567cf0c3ecafa8b2ac467), [`aa5e733`](https://github.com/pie-framework/pie-elements-ng/commit/aa5e73381ee663671154b113d4cdd2b17f0fb06e), [`852dfe3`](https://github.com/pie-framework/pie-elements-ng/commit/852dfe3d20c85c32996b986b6b20b0347896ee6e), [`5b59ed8`](https://github.com/pie-framework/pie-elements-ng/commit/5b59ed851bef7689a172cbb9ac2df6661e5950fc), [`4386fb2`](https://github.com/pie-framework/pie-elements-ng/commit/4386fb25129ab02d1b75aa97c7ede9ee06b758c4), [`fa8466c`](https://github.com/pie-framework/pie-elements-ng/commit/fa8466cae6f9b8aa91cfae36dc37ebb5a1c5684b), [`3294b83`](https://github.com/pie-framework/pie-elements-ng/commit/3294b83b6893501c0ca16fd27e6995845fa2fb73), [`c9e4781`](https://github.com/pie-framework/pie-elements-ng/commit/c9e47812260dfba8e0b4b0538eab78efad4e86ef), [`cffcecc`](https://github.com/pie-framework/pie-elements-ng/commit/cffcecccd7d2b33c31bf14ea1c90ba6688ccd13d), [`8b9c697`](https://github.com/pie-framework/pie-elements-ng/commit/8b9c697b36265441141c130c20ed2b71cd502990), [`2cdbdcb`](https://github.com/pie-framework/pie-elements-ng/commit/2cdbdcb2317c8fa81d9935674765d69941894c54), [`7c077c7`](https://github.com/pie-framework/pie-elements-ng/commit/7c077c76a684118cc2b6b9e2482974bab9078b07), [`d79762a`](https://github.com/pie-framework/pie-elements-ng/commit/d79762aacec2694e537e37eabfc6aa20983a6ae3), [`178c397`](https://github.com/pie-framework/pie-elements-ng/commit/178c397756c98fad9f9f49d216bed6eadd4a32e9), [`7dfa941`](https://github.com/pie-framework/pie-elements-ng/commit/7dfa941f4d8ef46c8625157739f72ae0d6d33983), [`2aa9344`](https://github.com/pie-framework/pie-elements-ng/commit/2aa9344a5de85cd2909c35f6d5d3218342662278), [`2e5cb09`](https://github.com/pie-framework/pie-elements-ng/commit/2e5cb09a131875b67cb7b845b141a52ff6597164), [`216ac0f`](https://github.com/pie-framework/pie-elements-ng/commit/216ac0f5591417cd7d1a83fbde0b4b724a97eb44), [`0848bf3`](https://github.com/pie-framework/pie-elements-ng/commit/0848bf3d5de0489c0a46eb04e87dcb9c94889b45), [`5fd1f97`](https://github.com/pie-framework/pie-elements-ng/commit/5fd1f97e1189baab5d62970989c76865f9d29d16), [`c0d98a0`](https://github.com/pie-framework/pie-elements-ng/commit/c0d98a0cb2bf1d8c5e6237d8861aa7c9615b5c01), [`32b1c5b`](https://github.com/pie-framework/pie-elements-ng/commit/32b1c5b5997002eb7c7909c22f21bdaf67a268db), [`ebab8a6`](https://github.com/pie-framework/pie-elements-ng/commit/ebab8a69c0d3cea39f83f5d7dcc4818ffc2981e7), [`ee44175`](https://github.com/pie-framework/pie-elements-ng/commit/ee44175c4c019c6320bf3611a6bcd48c78d036a0), [`39d0980`](https://github.com/pie-framework/pie-elements-ng/commit/39d098078ba330bc71c76f453a3b526d3cfab86c), [`bb4dd44`](https://github.com/pie-framework/pie-elements-ng/commit/bb4dd449ad943440cb869a868534edce8dc1e402), [`15c6bf5`](https://github.com/pie-framework/pie-elements-ng/commit/15c6bf5fbb1bbfc6c663ec71bc96d90d2d1813b5)]:
  - @pie-lib/translator@5.0.1
  - @pie-lib/config-ui@14.0.1
  - @pie-lib/render-ui@8.0.1
  - @pie-element/multiple-choice@14.0.1
  - @pie-element/shared-lodash@0.1.2

## 15.0.0

### Major Changes

- [#261](https://github.com/pie-framework/pie-elements-ng/pull/261) [`29d19da`](https://github.com/pie-framework/pie-elements-ng/commit/29d19daf732eb4cff629084534cdbf0d27f0acb1) Thanks [@CarlaCostea](https://github.com/CarlaCostea)! - First stable release built from pie-elements-ng, which replaces the pie-elements and pie-lib builds of this package.
  
  It is a new major version, above every version those repositories published, so existing `^` ranges on the earlier line keep resolving the earlier builds. Moving to this version is opt-in.

### Patch Changes

- [#33](https://github.com/pie-framework/pie-elements-ng/pull/33) [`33d27e0`](https://github.com/pie-framework/pie-elements-ng/commit/33d27e0e13954e986a4a7e8a45e7508f1628712b) Thanks [@chillenious](https://github.com/chillenious)! - define and enforce packaging contracts PIE-626

- [#59](https://github.com/pie-framework/pie-elements-ng/pull/59) [`0bcd6d8`](https://github.com/pie-framework/pie-elements-ng/commit/0bcd6d84612ba583d6248041d395ab753ab946de) Thanks [@CarlaCostea](https://github.com/CarlaCostea)! - Publish corrected React element next prereleases from stable npm baselines.

- [#35](https://github.com/pie-framework/pie-elements-ng/pull/35) [`b82e87c`](https://github.com/pie-framework/pie-elements-ng/commit/b82e87c1bd6c138b3d88bdb69b12731795ba9297) Thanks [@chillenious](https://github.com/chillenious)! - Prepare all PIE element packages for the next prerelease patch wave

- [#59](https://github.com/pie-framework/pie-elements-ng/pull/59) [`fbf3695`](https://github.com/pie-framework/pie-elements-ng/commit/fbf3695636c20afa6a31655c5f1a1d6ed130a374) Thanks [@CarlaCostea](https://github.com/CarlaCostea)! - Trigger the next prerelease patch for all PIE element packages.

- [#59](https://github.com/pie-framework/pie-elements-ng/pull/59) [`d0f8d8e`](https://github.com/pie-framework/pie-elements-ng/commit/d0f8d8ead911f8c6256a4898a2f6b6863b7538ac) Thanks [@CarlaCostea](https://github.com/CarlaCostea)! - Trigger another prerelease patch for all PIE element packages.

- [#59](https://github.com/pie-framework/pie-elements-ng/pull/59) [`0e9882f`](https://github.com/pie-framework/pie-elements-ng/commit/0e9882f4e6eafae3e6fe39ffe40406422144e47f) Thanks [@CarlaCostea](https://github.com/CarlaCostea)! - Publish the fixed vendored lodash get helper through EBSR's authoring dependency graph.

- [#95](https://github.com/pie-framework/pie-elements-ng/pull/95) [`a644ec3`](https://github.com/pie-framework/pie-elements-ng/commit/a644ec3877219c3f9220483640ce031993441580) Thanks [@CarlaCostea](https://github.com/CarlaCostea)! - Declare react and react-dom as installable dependencies pinned to the browser ESM shared version (18.2.0), not peer-only. Legacy webpack bundlers install dependencies and never peers, so peer-only React left node_modules/react absent and every @mui/@emotion/@dnd-kit peer failed to resolve. Bundle output is unchanged - React stays external in every build.

- [#120](https://github.com/pie-framework/pie-elements-ng/pull/120) [`9f6033c`](https://github.com/pie-framework/pie-elements-ng/commit/9f6033c036503e667f21ee90399a7fc53fa6a3d8) Thanks [@CarlaCostea](https://github.com/CarlaCostea)! - Restore the legacy print bundle (module/print.js) so print works with the current @pie-framework/pie-print client loader

- [#265](https://github.com/pie-framework/pie-elements-ng/pull/265) [`82406bf`](https://github.com/pie-framework/pie-elements-ng/commit/82406bf47738f81d020706b639f5f22748bcd5d0) Thanks [@CarlaCostea](https://github.com/CarlaCostea)! - Merge pull request [#175](https://github.com/pie-framework/pie-elements-ng/issues/175) from pie-framework/fix/author-shim-cross-element-bundles

- [#195](https://github.com/pie-framework/pie-elements-ng/pull/195) [`473da8e`](https://github.com/pie-framework/pie-elements-ng/commit/473da8e7c62e0ffd80001673c2df4fab79d2ec4d) Thanks [@chillenious](https://github.com/chillenious)! - Browser ESM and legacy print bundles install the stylesheets they import, MathQuill's among them, so math fields render styled in the player and in hosts that bundle the elements with Vite or webpack. MathQuill's font ships as a WOFF2 file beside the bundle.

- [#198](https://github.com/pie-framework/pie-elements-ng/pull/198) [`7abcbd2`](https://github.com/pie-framework/pie-elements-ng/commit/7abcbd20a631a99df3c58158eaee953596615633) Thanks [@chillenious](https://github.com/chillenious)! - Element packages export `./package.json` and accept React 18.2 or 19 as peers, and the React libraries they use accept React 19. `@emotion/style` and `@pie-lib/test-utils` are gone from runtime dependencies. Multiple choice dispatches `session-changed` when the student answers and no longer when its session is set, and EBSR's session holds a part's answer as soon as the part records it. MathJax initializes once per page, and `PieUpdateSession` types the `updateSession(id, element, properties)` call controllers make.

- [#265](https://github.com/pie-framework/pie-elements-ng/pull/265) [`7f5b63d`](https://github.com/pie-framework/pie-elements-ng/commit/7f5b63d4207ab434d313295a9cf582fc612e14ba) Thanks [@CarlaCostea](https://github.com/CarlaCostea)! - Merge pull request [#131](https://github.com/pie-framework/pie-elements-ng/issues/131) from pie-framework/dependabot/bun/vitejs/plugin-react-6.1.1

- [#199](https://github.com/pie-framework/pie-elements-ng/pull/199) [`c4e2ba3`](https://github.com/pie-framework/pie-elements-ng/commit/c4e2ba313d3137c90af800715606e3f372e4beac) Thanks [@chillenious](https://github.com/chillenious)! - Add `@pie-element/shared-editor-runtime`, one browser ESM build of the tiptap editor engine, and an editor-runtime variant of each browser view of the elements that bundle the engine, declared in `pie.browserEditorRuntime`, which `pie-cli` sync now writes. `./browser/*` and the IIFE builds are unchanged.

- [#205](https://github.com/pie-framework/pie-elements-ng/pull/205) [`6ed08c4`](https://github.com/pie-framework/pie-elements-ng/commit/6ed08c43bbfd26b6bcc34f50e0e6760ec02fe704) Thanks [@chillenious](https://github.com/chillenious)! - Where no player renderer is installed on the page, as under `strategy="esm"`, elements load MathJax 4.1.3 (`tex-mml-chtml.js` on jsDelivr unless `srcUrl` overrides it) once per page, on the first render, and typeset just the element they render once MathJax has started; host page text is no longer typeset, and a MathJax the page loads itself is used as the page configured it. As under IIFE, single `$…$` stays text unless the page sets `window['@pie-lib/math-rendering@2'] = { opts: { useSingleDollar: true } }`, `\abs` is defined, and math carries hidden MathML for screen readers with no tab stops and no generated speech. No speech worker starts, so no `worker-src blob:` CSP entry is needed.

- [#208](https://github.com/pie-framework/pie-elements-ng/pull/208) [`80e386a`](https://github.com/pie-framework/pie-elements-ng/commit/80e386ac213e0ed6e19168fa12d9e9e08e64c0b6) Thanks [@chillenious](https://github.com/chillenious)! - MathJax starts loading on the first render whatever the element holds, so math that appears later does not wait on the download. Renders without math return without waiting on it.

- [#203](https://github.com/pie-framework/pie-elements-ng/pull/203) [`1ecdcf5`](https://github.com/pie-framework/pie-elements-ng/commit/1ecdcf5e66d6f87e4bdfeea54b1228c00bd01ac9) Thanks [@chillenious](https://github.com/chillenious)! - The instructor role no longer locks the choice order, as in pie-elements: an instructor sees the order stored in the session, and a session with none gets a new shuffle, saved as for a student. inline-dropdown still shows an instructor the authored order in view and evaluate mode while choice rationales are enabled. A host that wants the authored order sets `env['@pie-element'].lockChoiceOrder`. (PIE-714)

- [#203](https://github.com/pie-framework/pie-elements-ng/pull/203) [`24caee6`](https://github.com/pie-framework/pie-elements-ng/commit/24caee65b3f6bc3ae0c0682da71b1ee01f160fb4) Thanks [@chillenious](https://github.com/chillenious)! - The shuffled choice order is saved through `updateSession`, so the next render shows the same order. These elements shuffle each part separately and never saved the result, so every render shuffled again.

- [#204](https://github.com/pie-framework/pie-elements-ng/pull/204) [`f64aeac`](https://github.com/pie-framework/pie-elements-ng/commit/f64aeac84eef164000a855e6ac2842d0067e26aa) Thanks [@chillenious](https://github.com/chillenious)! - The `./browser/*` exports declare `types`, pointing at the declarations of the matching `./delivery`, `./author`, `./controller` and `./print` entries.

- [#217](https://github.com/pie-framework/pie-elements-ng/pull/217) [`269257a`](https://github.com/pie-framework/pie-elements-ng/commit/269257a68d5aa5c5211b0e119b2f83927bfcde50) Thanks [@chillenious](https://github.com/chillenious)! - Elements declare React and React DOM as dependencies only. The React peer they also declared let pnpm and yarn bind an element to the host's React; each element now runs on the React 18 it installs.

- [#225](https://github.com/pie-framework/pie-elements-ng/pull/225) [`54541e0`](https://github.com/pie-framework/pie-elements-ng/commit/54541e041f18eeb625b517d95387e05102ce3e02) Thanks [@chillenious](https://github.com/chillenious)! - Keep MathJax 4 output intact on pages that also run MathJax 3: typeset output carries no `data-latex` attributes, and the MathJax the adapter loads writes its styles to `<style id="PIE-MJX-CHTML-styles">`. Such pages remain unsupported; the adapter logs one `console.error` naming the conflict and dispatches `pie-mathjax-version-conflict` on `window` for each condition it detects (exported as `MATHJAX_CONFLICT_EVENT`).

- [#209](https://github.com/pie-framework/pie-elements-ng/pull/209) [`76a2592`](https://github.com/pie-framework/pie-elements-ng/commit/76a2592d4e46392e148c6e31b7559dfec3a95296) Thanks [@chillenious](https://github.com/chillenious)! - Fix `dist/index.iife.js`, which threw on load (`Cannot read properties of null (reading 'isRequired')`) and never defined its global or element. The `prop-types` and `debug` stand-ins in the IIFE build now match the real packages' production behaviour.

- [#232](https://github.com/pie-framework/pie-elements-ng/pull/232) [`b6ef8b1`](https://github.com/pie-framework/pie-elements-ng/commit/b6ef8b1c432787df49293b9271b4bace5cd60d50) Thanks [@chillenious](https://github.com/chillenious)! - Element math rendered through a player's MathJax 3 renderer, as on `iife` pages, no longer logs an unsupported-page `console.error` or dispatches `pie-mathjax-version-conflict`. The adapter still reports MathJax 4 meeting MathJax 3.

- [#248](https://github.com/pie-framework/pie-elements-ng/pull/248) [`3bad6b6`](https://github.com/pie-framework/pie-elements-ng/commit/3bad6b6d27789a9c7d165d465f4846ce6d97d651) Thanks [@chillenious](https://github.com/chillenious)! - Print modules rendered by the `@pie-framework/pie-print` print player typeset their math through that player's renderer, waiting up to 10 seconds while the player imports it. Math previously stayed untypeset there, because the element's MathJax 4 does not start on a page that already holds the player's MathJax 3.

- [#251](https://github.com/pie-framework/pie-elements-ng/pull/251) [`cd1f4f9`](https://github.com/pie-framework/pie-elements-ng/commit/cd1f4f9c26d72be0a486ab17d8d56ba529056755) Thanks [@chillenious](https://github.com/chillenious)! - When a page installs the adapter's own `renderMath` as its math renderer, at `window['@pie-lib/math-rendering']` or, for elements inside `<pie-print>`, at `window.renderMath`, the adapter now typesets with its own MathJax. It previously called itself without end, which overflowed the stack or hung the page.

- [#142](https://github.com/pie-framework/pie-elements-ng/pull/142) [`8d69fb5`](https://github.com/pie-framework/pie-elements-ng/commit/8d69fb58ff9b482b46d74a9165ac4a4da700b8c9) Thanks [@chillenious](https://github.com/chillenious)! - Publish a root `print.js` shim from print-bearing elements, and resolve bundler entry
  subpaths from what a package declares.
  
  An alias-based IIFE builder resolves `@pie-element/<element>/print` as a filesystem path
  and never reads the exports map, so print needs the same root shim `controller.js` and
  `configure.js` already provide. Without it the subpath resolved only from TypeScript
  sources, so print worked in a workspace build and failed every build against published
  tarballs — taking the whole bundle with it rather than just the print view.

- [#35](https://github.com/pie-framework/pie-elements-ng/pull/35) [`a4c6279`](https://github.com/pie-framework/pie-elements-ng/commit/a4c6279fa4175905f52c0696ae92eb53b21a6ce4) Thanks [@chillenious](https://github.com/chillenious)! - Vendor the lodash helper surface through `@pie-element/shared-lodash` so browser ESM output no longer depends on runtime lodash or lodash-es resolution.
  
  Replace `@pie-lib/config-ui`'s tiny `mathjs` fraction-to-number usage with a generated local helper, while keeping `mathjs@^15.2.0` for packages such as `@pie-element/number-line` that use the broader math surface.
- Updated dependencies [[`29d19da`](https://github.com/pie-framework/pie-elements-ng/commit/29d19daf732eb4cff629084534cdbf0d27f0acb1), [`259eb4d`](https://github.com/pie-framework/pie-elements-ng/commit/259eb4d33d60c0a413d608048345ce24c65d7429), [`509caf6`](https://github.com/pie-framework/pie-elements-ng/commit/509caf638617921bb62037b4e0d5d69b5bdca37d), [`5ca8ec1`](https://github.com/pie-framework/pie-elements-ng/commit/5ca8ec140ac4b115c8d11cb783d856be42f3de7b), [`42e1684`](https://github.com/pie-framework/pie-elements-ng/commit/42e1684c77b902e36f8900da92cff3cb50fc2710), [`b34750c`](https://github.com/pie-framework/pie-elements-ng/commit/b34750cda5fb9ba30b844a8fe646bb0f91f1f50a), [`33d27e0`](https://github.com/pie-framework/pie-elements-ng/commit/33d27e0e13954e986a4a7e8a45e7508f1628712b), [`0bcd6d8`](https://github.com/pie-framework/pie-elements-ng/commit/0bcd6d84612ba583d6248041d395ab753ab946de), [`b82e87c`](https://github.com/pie-framework/pie-elements-ng/commit/b82e87c1bd6c138b3d88bdb69b12731795ba9297), [`fbf3695`](https://github.com/pie-framework/pie-elements-ng/commit/fbf3695636c20afa6a31655c5f1a1d6ed130a374), [`d0f8d8e`](https://github.com/pie-framework/pie-elements-ng/commit/d0f8d8ead911f8c6256a4898a2f6b6863b7538ac), [`0e9882f`](https://github.com/pie-framework/pie-elements-ng/commit/0e9882f4e6eafae3e6fe39ffe40406422144e47f), [`d6e12a5`](https://github.com/pie-framework/pie-elements-ng/commit/d6e12a5e47e15a93507d7ef5a9eeeee02f230229), [`991b31a`](https://github.com/pie-framework/pie-elements-ng/commit/991b31ac954c87c5064f757277edcf8804c072fb), [`a644ec3`](https://github.com/pie-framework/pie-elements-ng/commit/a644ec3877219c3f9220483640ce031993441580), [`9f6033c`](https://github.com/pie-framework/pie-elements-ng/commit/9f6033c036503e667f21ee90399a7fc53fa6a3d8), [`285c07c`](https://github.com/pie-framework/pie-elements-ng/commit/285c07c8e426d64c63e0719f3046246068edae21), [`0f1b96e`](https://github.com/pie-framework/pie-elements-ng/commit/0f1b96e33ead1c1f47a87b291692880991c53a3e), [`b2d3248`](https://github.com/pie-framework/pie-elements-ng/commit/b2d3248a488d850e6afd3f6fa1263eb8d1779ba2), [`a0ee0d5`](https://github.com/pie-framework/pie-elements-ng/commit/a0ee0d51370f2f412501957f8ddf0fd108810a3e), [`2bb02ad`](https://github.com/pie-framework/pie-elements-ng/commit/2bb02ad58032658871f6456960a25346a13ccb66), [`dad31dc`](https://github.com/pie-framework/pie-elements-ng/commit/dad31dcc718bf7f5438ac1ee1fb2e2cae89c650b), [`d242e4c`](https://github.com/pie-framework/pie-elements-ng/commit/d242e4cbf8f1194c5ae67689f2e3e21d5c783339), [`82406bf`](https://github.com/pie-framework/pie-elements-ng/commit/82406bf47738f81d020706b639f5f22748bcd5d0), [`473da8e`](https://github.com/pie-framework/pie-elements-ng/commit/473da8e7c62e0ffd80001673c2df4fab79d2ec4d), [`7abcbd2`](https://github.com/pie-framework/pie-elements-ng/commit/7abcbd20a631a99df3c58158eaee953596615633), [`7f5b63d`](https://github.com/pie-framework/pie-elements-ng/commit/7f5b63d4207ab434d313295a9cf582fc612e14ba), [`303496f`](https://github.com/pie-framework/pie-elements-ng/commit/303496f4da5b06cdf479ee4f184b07200bf34b53), [`c4e2ba3`](https://github.com/pie-framework/pie-elements-ng/commit/c4e2ba313d3137c90af800715606e3f372e4beac), [`6ed08c4`](https://github.com/pie-framework/pie-elements-ng/commit/6ed08c43bbfd26b6bcc34f50e0e6760ec02fe704), [`80e386a`](https://github.com/pie-framework/pie-elements-ng/commit/80e386ac213e0ed6e19168fa12d9e9e08e64c0b6), [`1ecdcf5`](https://github.com/pie-framework/pie-elements-ng/commit/1ecdcf5e66d6f87e4bdfeea54b1228c00bd01ac9), [`24caee6`](https://github.com/pie-framework/pie-elements-ng/commit/24caee65b3f6bc3ae0c0682da71b1ee01f160fb4), [`24caee6`](https://github.com/pie-framework/pie-elements-ng/commit/24caee65b3f6bc3ae0c0682da71b1ee01f160fb4), [`f64aeac`](https://github.com/pie-framework/pie-elements-ng/commit/f64aeac84eef164000a855e6ac2842d0067e26aa), [`3e7bed4`](https://github.com/pie-framework/pie-elements-ng/commit/3e7bed4be9c77e42f044547304dd67852b873209), [`269257a`](https://github.com/pie-framework/pie-elements-ng/commit/269257a68d5aa5c5211b0e119b2f83927bfcde50), [`54541e0`](https://github.com/pie-framework/pie-elements-ng/commit/54541e041f18eeb625b517d95387e05102ce3e02), [`76a2592`](https://github.com/pie-framework/pie-elements-ng/commit/76a2592d4e46392e148c6e31b7559dfec3a95296), [`619ea67`](https://github.com/pie-framework/pie-elements-ng/commit/619ea67e7e5668408b1f3a1d6a3abb2dd06af1cd), [`b6ef8b1`](https://github.com/pie-framework/pie-elements-ng/commit/b6ef8b1c432787df49293b9271b4bace5cd60d50), [`3bad6b6`](https://github.com/pie-framework/pie-elements-ng/commit/3bad6b6d27789a9c7d165d465f4846ce6d97d651), [`cd1f4f9`](https://github.com/pie-framework/pie-elements-ng/commit/cd1f4f9c26d72be0a486ab17d8d56ba529056755), [`307d489`](https://github.com/pie-framework/pie-elements-ng/commit/307d489ef910e9e1754a31a12d683407d75dbcce), [`7bd4a51`](https://github.com/pie-framework/pie-elements-ng/commit/7bd4a5189a39cca5bb9949d76ed04ea4ff569f74), [`7077034`](https://github.com/pie-framework/pie-elements-ng/commit/7077034c1ab4fdda2e0bd844716aed79e4f02493), [`e32415a`](https://github.com/pie-framework/pie-elements-ng/commit/e32415a7d80e6b5b3f36e2c26631c856ca9a8a07), [`b083e3a`](https://github.com/pie-framework/pie-elements-ng/commit/b083e3a6675dd0be10d995937831916d4e872e55), [`ed2cbd6`](https://github.com/pie-framework/pie-elements-ng/commit/ed2cbd602546d5baf3c3181d318ae8c7b04bd608), [`8d69fb5`](https://github.com/pie-framework/pie-elements-ng/commit/8d69fb58ff9b482b46d74a9165ac4a4da700b8c9), [`a4c6279`](https://github.com/pie-framework/pie-elements-ng/commit/a4c6279fa4175905f52c0696ae92eb53b21a6ce4)]:
  - @pie-element/multiple-choice@14.0.0
  - @pie-element/shared-controller-utils@0.1.1
  - @pie-lib/config-ui@14.0.0
  - @pie-lib/translator@5.0.0
  - @pie-element/shared-lodash@0.1.1
  - @pie-element/shared-player-events@0.1.1
  - @pie-element/shared-configure-events@0.1.1

## 14.2.2-next.35

### Patch Changes

- @pie-element/shared-controller-utils@0.1.1-next.8
  - @pie-element/multiple-choice@13.4.0-next.30

## 14.2.2-next.34

### Patch Changes

- cd1f4f9: When a page installs the adapter's own `renderMath` as its math renderer, at `window['@pie-lib/math-rendering']` or, for elements inside `<pie-print>`, at `window.renderMath`, the adapter now typesets with its own MathJax. It previously called itself without end, which overflowed the stack or hung the page.
- Updated dependencies [cd1f4f9]
  - @pie-element/multiple-choice@13.4.0-next.29
  - @pie-lib/config-ui@14.0.0-next.50

## 14.2.2-next.33

### Patch Changes

- 3bad6b6: Print modules rendered by the `@pie-framework/pie-print` print player typeset their math through that player's renderer, waiting up to 10 seconds while the player imports it. Math previously stayed untypeset there, because the element's MathJax 4 does not start on a page that already holds the player's MathJax 3.
- Updated dependencies [3bad6b6]
  - @pie-element/multiple-choice@13.4.0-next.28
  - @pie-lib/config-ui@14.0.0-next.49

## 14.2.2-next.32

### Patch Changes

- @pie-element/multiple-choice@13.4.0-next.27
  - @pie-lib/config-ui@14.0.0-next.48

## 14.2.2-next.31

### Patch Changes

- @pie-element/shared-controller-utils@0.1.1-next.7
  - @pie-element/multiple-choice@13.4.0-next.26

## 14.2.2-next.30

### Patch Changes

- @pie-element/multiple-choice@13.4.0-next.25
  - @pie-lib/config-ui@14.0.0-next.47

## 14.2.2-next.29

### Patch Changes

- define and enforce packaging contracts PIE-626
- Publish corrected React element next prereleases from stable npm baselines.
- Prepare all PIE element packages for the next prerelease patch wave
- Trigger the next prerelease patch for all PIE element packages.
- Trigger another prerelease patch for all PIE element packages.
- Publish the fixed vendored lodash get helper through EBSR's authoring dependency graph.
- Declare react and react-dom as installable dependencies pinned to the browser ESM shared version (18.2.0), not peer-only. Legacy webpack bundlers install dependencies and never peers, so peer-only React left node_modules/react absent and every @mui/@emotion/@dnd-kit peer failed to resolve. Bundle output is unchanged - React stays external in every build.
- Restore the legacy print bundle (module/print.js) so print works with the current @pie-framework/pie-print client loader
- Merge pull request #175 from pie-framework/fix/author-shim-cross-element-bundles
- Browser ESM and legacy print bundles install the stylesheets they import, MathQuill's among them, so math fields render styled in the player and in hosts that bundle the elements with Vite or webpack. MathQuill's font ships as a WOFF2 file beside the bundle.
- Element packages export `./package.json` and accept React 18.2 or 19 as peers, and the React libraries they use accept React 19. `@emotion/style` and `@pie-lib/test-utils` are gone from runtime dependencies. Multiple choice dispatches `session-changed` when the student answers and no longer when its session is set, and EBSR's session holds a part's answer as soon as the part records it. MathJax initializes once per page, and `PieUpdateSession` types the `updateSession(id, element, properties)` call controllers make.
- Merge pull request #131 from pie-framework/dependabot/bun/vitejs/plugin-react-6.1.1
- Add `@pie-element/shared-editor-runtime`, one browser ESM build of the tiptap editor engine, and an editor-runtime variant of each browser view of the elements that bundle the engine, declared in `pie.browserEditorRuntime`, which `pie-cli` sync now writes. `./browser/*` and the IIFE builds are unchanged.
- Where no player renderer is installed on the page, as under `strategy="esm"`, elements load MathJax 4.1.3 (`tex-mml-chtml.js` on jsDelivr unless `srcUrl` overrides it) once per page, on the first render, and typeset just the element they render once MathJax has started; host page text is no longer typeset, and a MathJax the page loads itself is used as the page configured it. As under IIFE, single `$…$` stays text unless the page sets `window['@pie-lib/math-rendering@2'] = { opts: { useSingleDollar: true } }`, `\abs` is defined, and math carries hidden MathML for screen readers with no tab stops and no generated speech. No speech worker starts, so no `worker-src blob:` CSP entry is needed.
- MathJax starts loading on the first render whatever the element holds, so math that appears later does not wait on the download. Renders without math return without waiting on it.
- The instructor role no longer locks the choice order, as in pie-elements: an instructor sees the order stored in the session, and a session with none gets a new shuffle, saved as for a student. inline-dropdown still shows an instructor the authored order in view and evaluate mode while choice rationales are enabled. A host that wants the authored order sets `env['@pie-element'].lockChoiceOrder`. (PIE-714)
- The shuffled choice order is saved through `updateSession`, so the next render shows the same order. These elements shuffle each part separately and never saved the result, so every render shuffled again.
- The `./browser/*` exports declare `types`, pointing at the declarations of the matching `./delivery`, `./author`, `./controller` and `./print` entries.
- Elements declare React and React DOM as dependencies only. The React peer they also declared let pnpm and yarn bind an element to the host's React; each element now runs on the React 18 it installs.
- Keep MathJax 4 output intact on pages that also run MathJax 3: typeset output carries no `data-latex` attributes, and the MathJax the adapter loads writes its styles to `<style id="PIE-MJX-CHTML-styles">`. Such pages remain unsupported; the adapter logs one `console.error` naming the conflict and dispatches `pie-mathjax-version-conflict` on `window` for each condition it detects (exported as `MATHJAX_CONFLICT_EVENT`).
- Fix `dist/index.iife.js`, which threw on load (`Cannot read properties of null (reading 'isRequired')`) and never defined its global or element. The `prop-types` and `debug` stand-ins in the IIFE build now match the real packages' production behaviour.
- b6ef8b1: Element math rendered through a player's MathJax 3 renderer, as on `iife` pages, no longer logs an unsupported-page `console.error` or dispatches `pie-mathjax-version-conflict`. The adapter still reports MathJax 4 meeting MathJax 3.
- Publish a root `print.js` shim from print-bearing elements, and resolve bundler entry
  subpaths from what a package declares.
  
  An alias-based IIFE builder resolves `@pie-element/<element>/print` as a filesystem path
  and never reads the exports map, so print needs the same root shim `controller.js` and
  `configure.js` already provide. Without it the subpath resolved only from TypeScript
  sources, so print worked in a workspace build and failed every build against published
  tarballs — taking the whole bundle with it rather than just the print view.
- Vendor the lodash helper surface through `@pie-element/shared-lodash` so browser ESM output no longer depends on runtime lodash or lodash-es resolution.
  
  Replace `@pie-lib/config-ui`'s tiny `mathjs` fraction-to-number usage with a generated local helper, while keeping `mathjs@^15.2.0` for packages such as `@pie-element/number-line` that use the broader math surface.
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
- Updated dependencies [b6ef8b1]
- Updated dependencies [307d489]
- Updated dependencies
- Updated dependencies
- Updated dependencies
- Updated dependencies
- Updated dependencies
- Updated dependencies
- Updated dependencies
  - @pie-element/multiple-choice@13.4.0-next.24
  - @pie-element/shared-controller-utils@0.1.1-next.6
  - @pie-lib/config-ui@14.0.0-next.46
  - @pie-lib/translator@5.0.0-next.7
  - @pie-element/shared-lodash@0.1.1-next.3
  - @pie-element/shared-player-events@0.1.1-next.3
  - @pie-element/shared-configure-events@0.1.1-next.1

## 14.2.2-next.28

### Patch Changes

- 54541e0: Keep MathJax 4 output intact on pages that also run MathJax 3: typeset output carries no `data-latex` attributes, and the MathJax the adapter loads writes its styles to `<style id="PIE-MJX-CHTML-styles">`. Such pages remain unsupported; the adapter logs one `console.error` naming the conflict and dispatches `pie-mathjax-version-conflict` on `window` for each condition it detects (exported as `MATHJAX_CONFLICT_EVENT`).
- Updated dependencies [54541e0]
  - @pie-element/multiple-choice@13.4.0-next.23
  - @pie-lib/config-ui@14.0.0-next.45

## 14.2.2-next.27

### Patch Changes

- @pie-element/multiple-choice@13.4.0-next.22
- @pie-lib/config-ui@14.0.0-next.44

## 14.2.2-next.26

### Patch Changes

- 269257a: Elements declare React and React DOM as dependencies only. The React peer they also declared let pnpm and yarn bind an element to the host's React; each element now runs on the React 18 it installs.
- Updated dependencies [269257a]
  - @pie-element/multiple-choice@13.4.0-next.21

## 14.2.2-next.25

### Patch Changes

- @pie-element/multiple-choice@13.4.0-next.20
- @pie-lib/config-ui@14.0.0-next.43

## 14.2.2-next.24

### Patch Changes

- 76a2592: Fix `dist/index.iife.js`, which threw on load (`Cannot read properties of null (reading 'isRequired')`) and never defined its global or element. The `prop-types` and `debug` stand-ins in the IIFE build now match the real packages' production behaviour.
- Updated dependencies [76a2592]
- Updated dependencies [619ea67]
  - @pie-element/multiple-choice@13.4.0-next.19
  - @pie-lib/translator@5.0.0-next.6

## 14.2.2-next.23

### Patch Changes

- 80e386a: MathJax starts loading on the first render whatever the element holds, so math that appears later does not wait on the download. Renders without math return without waiting on it.
- Updated dependencies [80e386a]
  - @pie-element/multiple-choice@13.4.0-next.18
  - @pie-lib/config-ui@14.0.0-next.42

## 14.2.2-next.22

### Patch Changes

- 1ecdcf5: The instructor role no longer locks the choice order, as in pie-elements: an instructor sees the order stored in the session, and a session with none gets a new shuffle, saved as for a student. inline-dropdown still shows an instructor the authored order in view and evaluate mode while choice rationales are enabled. A host that wants the authored order sets `env['@pie-element'].lockChoiceOrder`. (PIE-714)
- 24caee6: The shuffled choice order is saved through `updateSession`, so the next render shows the same order. These elements shuffle each part separately and never saved the result, so every render shuffled again.
- Updated dependencies [1ecdcf5]
- Updated dependencies [24caee6]
- Updated dependencies [24caee6]
  - @pie-element/shared-controller-utils@0.1.1-next.5
  - @pie-element/multiple-choice@13.4.0-next.17

## 14.2.2-next.21

### Patch Changes

- 6ed08c4: Where no player renderer is installed on the page, as under `strategy="esm"`, elements load MathJax 4.1.3 (`tex-mml-chtml.js` on jsDelivr unless `srcUrl` overrides it) once per page, only for content that holds math, and typeset just the element they render once MathJax has started; host page text is no longer typeset, and a MathJax the page loads itself is used as the page configured it. As under IIFE, single `$…$` stays text unless the page sets `window['@pie-lib/math-rendering@2'] = { opts: { useSingleDollar: true } }`, `\abs` is defined, and math carries hidden MathML for screen readers with no tab stops and no generated speech. No speech worker starts, so no `worker-src blob:` CSP entry is needed.
- f64aeac: The `./browser/*` exports declare `types`, pointing at the declarations of the matching `./delivery`, `./author`, `./controller` and `./print` entries.
- Updated dependencies [6ed08c4]
- Updated dependencies [f64aeac]
- Updated dependencies
  - @pie-element/multiple-choice@13.4.0-next.16
  - @pie-element/shared-player-events@0.1.1-next.2
  - @pie-element/shared-controller-utils@0.1.1-next.4
  - @pie-lib/config-ui@14.0.0-next.41

## 14.2.2-next.20

### Patch Changes

- c4e2ba3: Add `@pie-element/shared-editor-runtime`, one browser ESM build of the tiptap editor engine, and an editor-runtime variant of each browser view of the elements that bundle the engine, declared in `pie.browserEditorRuntime`, which `pie-cli` sync now writes. `./browser/*` and the IIFE builds are unchanged.
- Updated dependencies [c4e2ba3]
  - @pie-element/multiple-choice@13.4.0-next.15

## 14.2.2-next.19

### Patch Changes

- 473da8e: Browser ESM and legacy print bundles install the stylesheets they import, MathQuill's among them, so math fields render styled in the player and in hosts that bundle the elements with Vite or webpack. MathQuill's font ships as a WOFF2 file beside the bundle.
- 7abcbd2: Element packages export `./package.json` and accept React 18.2 or 19 as peers, and the React libraries they use accept React 19. `@emotion/style` and `@pie-lib/test-utils` are gone from runtime dependencies. Multiple choice dispatches `session-changed` when the student answers and no longer when its session is set, and EBSR's session holds a part's answer as soon as the part records it. MathJax initializes once per page, and `PieUpdateSession` types the `updateSession(id, element, properties)` call controllers make.
- Updated dependencies [473da8e]
- Updated dependencies [7abcbd2]
  - @pie-element/multiple-choice@13.4.0-next.14
  - @pie-element/shared-controller-utils@0.1.1-next.3
  - @pie-lib/config-ui@14.0.0-next.40

## 14.2.2-next.18

### Patch Changes

- Updated dependencies
- Updated dependencies [7077034]
  - @pie-element/shared-configure-events@0.1.1-next.0
  - @pie-element/shared-player-events@0.1.1-next.1
  - @pie-element/multiple-choice@13.4.0-next.13
  - @pie-lib/config-ui@14.0.0-next.39

## 14.2.2-next.17

### Patch Changes

- Updated dependencies [d242e4c]
  - @pie-element/shared-lodash@0.1.1-next.2
  - @pie-element/multiple-choice@13.3.5-next.12
  - @pie-lib/config-ui@14.0.0-next.38

## 14.2.2-next.16

### Patch Changes

- Merge pull request #131 from pie-framework/dependabot/bun/vitejs/plugin-react-6.1.1
- Updated dependencies
  - @pie-element/multiple-choice@13.3.5-next.11
  - @pie-lib/config-ui@14.0.0-next.37

## 14.2.2-next.15

### Patch Changes

- Updated dependencies [dad31dc]
  - @pie-lib/translator@5.0.0-next.5
  - @pie-element/multiple-choice@13.3.5-next.10

## 14.2.2-next.14

### Patch Changes

- Merge pull request #175 from pie-framework/fix/author-shim-cross-element-bundles
- Updated dependencies [0f1b96e]
- Updated dependencies [b2d3248]
- Updated dependencies [a0ee0d5]
- Updated dependencies [2bb02ad]
- Updated dependencies
  - @pie-lib/translator@5.0.0-next.4
  - @pie-element/multiple-choice@13.3.5-next.9

## 14.2.2-next.13

### Patch Changes

- @pie-element/multiple-choice@13.3.5-next.8
- @pie-lib/config-ui@14.0.0-next.36

## 14.2.2-next.12

### Patch Changes

- Updated dependencies [285c07c]
  - @pie-element/shared-player-events@0.1.1-next.0
  - @pie-element/multiple-choice@13.3.5-next.7

## 14.2.2-next.11

### Patch Changes

- Updated dependencies [ed2cbd6]
  - @pie-lib/config-ui@14.0.0-next.35
  - @pie-lib/translator@5.0.0-next.3
  - @pie-element/multiple-choice@13.3.5-next.6

## 14.2.2-next.10

### Patch Changes

- 8d69fb5: Publish a root `print.js` shim from print-bearing elements, and resolve bundler entry
  subpaths from what a package declares.

  An alias-based IIFE builder resolves `@pie-element/<element>/print` as a filesystem path
  and never reads the exports map, so print needs the same root shim `controller.js` and
  `configure.js` already provide. Without it the subpath resolved only from TypeScript
  sources, so print worked in a workspace build and failed every build against published
  tarballs — taking the whole bundle with it rather than just the print view.

- Updated dependencies [8d69fb5]
  - @pie-element/multiple-choice@13.3.5-next.5

## 14.2.2-next.9

### Patch Changes

- 9f6033c: Restore the legacy print bundle (module/print.js) so print works with the current @pie-framework/pie-print client loader
- Updated dependencies [9f6033c]
  - @pie-element/multiple-choice@13.3.5-next.4
  - @pie-lib/config-ui@13.0.4-next.34

## 14.2.2-next.8

### Patch Changes

- @pie-element/multiple-choice@13.3.5-next.3
- @pie-lib/config-ui@13.0.4-next.33

## 14.2.2-next.7

### Patch Changes

- a644ec3: Declare react and react-dom as installable dependencies pinned to the browser ESM shared version (18.2.0), not peer-only. Legacy webpack bundlers install dependencies and never peers, so peer-only React left node_modules/react absent and every @mui/@emotion/@dnd-kit peer failed to resolve. Bundle output is unchanged - React stays external in every build.
- Updated dependencies [a644ec3]
  - @pie-element/multiple-choice@13.3.5-next.2

## 14.2.2-next.6

### Patch Changes

- Updated dependencies [d6e12a5]
- Updated dependencies [991b31a]
  - @pie-element/multiple-choice@13.3.5-next.1
  - @pie-lib/config-ui@13.0.4-next.32
  - @pie-lib/translator@4.0.3-next.2
  - @pie-element/shared-controller-utils@0.1.1-next.2

## 14.2.2-next.5

### Patch Changes

- Publish the fixed vendored lodash get helper through EBSR's authoring dependency graph.
- Updated dependencies
  - @pie-element/shared-lodash@0.1.1-next.1
  - @pie-lib/config-ui@13.0.4-next.31
  - @pie-element/multiple-choice@13.2.2-next.5
  - @pie-lib/translator@4.0.3-next.1

## 14.2.2-next.4

### Patch Changes

- Trigger another prerelease patch for all PIE element packages.
- Updated dependencies
  - @pie-element/multiple-choice@13.2.2-next.4

## 14.2.2-next.3

### Patch Changes

- Trigger the next prerelease patch for all PIE element packages.
- Updated dependencies
  - @pie-element/multiple-choice@13.2.2-next.3

## 14.2.2-next.2

### Patch Changes

- @pie-element/multiple-choice@13.2.2-next.2
- @pie-lib/config-ui@13.0.4-next.30

## 14.2.2-next.1

### Patch Changes

- Prepare all PIE element packages for the next prerelease patch wave
- a4c6279: Vendor the lodash helper surface through `@pie-element/shared-lodash` so browser ESM output no longer depends on runtime lodash or lodash-es resolution.

  Replace `@pie-lib/config-ui`'s tiny `mathjs` fraction-to-number usage with a generated local helper, while keeping `mathjs@^15.2.0` for packages such as `@pie-element/number-line` that use the broader math surface.

- Updated dependencies
- Updated dependencies [a4c6279]
  - @pie-element/multiple-choice@13.2.2-next.1
  - @pie-element/shared-lodash@0.1.1-next.0
  - @pie-lib/config-ui@13.0.4-next.0
  - @pie-lib/translator@4.0.3-next.0

## 14.2.2-next.0

### Patch Changes

- Publish corrected React element next prereleases from stable npm baselines.
- Updated dependencies
  - @pie-element/multiple-choice@13.2.2-next.0

## 14.2.1-next.0

### Patch Changes

- 33d27e0: define and enforce packaging contracts PIE-626
- Updated dependencies [33d27e0]
  - @pie-element/multiple-choice@13.2.1-next.0

## 14.2.1-next.0

### Patch Changes

- Updated dependencies [b34750c]
  - @pie-lib/config-ui@13.0.4-next.0
  - @pie-lib/translator@4.0.3-next.0
  - @pie-element/multiple-choice@13.2.1-next.0

## 14.2.1-next.2

### Patch Changes

- Updated dependencies [42e1684]
  - @pie-element/multiple-choice@13.2.1-next.2

## 14.2.1-next.1

### Patch Changes

- Updated dependencies [5ca8ec1]
  - @pie-element/shared-controller-utils@0.1.1-next.1
  - @pie-element/multiple-choice@13.2.1-next.1

## 14.2.1-next.0

### Patch Changes

- Updated dependencies [509caf6]
  - @pie-element/shared-controller-utils@0.1.1-next.0
  - @pie-element/multiple-choice@13.2.1-next.0

## 14.1.1-next.2

### Patch Changes

- Updated dependencies [b083e3a]
  - @pie-element/multiple-choice@13.1.1-next.0

## 14.1.1-next.1

### Patch Changes

- Updated dependencies [e32415a]
  - @pie-element/multiple-choice@13.1.1-next.1

## 14.1.1-next.0

### Patch Changes

- Updated dependencies [259eb4d]
- Updated dependencies [7bd4a51]
  - @pie-element/multiple-choice@13.1.1-next.0
