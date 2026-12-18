# @pie-element/match-list

## 8.1.6

### Patch Changes

- [#809](https://github.com/pie-framework/pie-elements-ng/pull/809) [`c2fb9ec`](https://github.com/pie-framework/pie-elements-ng/commit/c2fb9ec078a1583b092dc375e297ebc29d9a50d3) Thanks [@arimieandreea](https://github.com/arimieandreea)! - VoiceOver in Safari now says what the drag elements announce: that a choice is selected, which drop area it is over, and what a drop did (PIE-1023). The shared live region empties itself 100 ms after each message, which was before VoiceOver in Safari came to read it, so these messages were never said there. In Safari and other WebKit browsers (every browser on iOS and iPadOS) each message now stays 1.5 seconds before the region empties, still too short for a screen reader reading down the page to find it there later. Other browsers keep 100 ms, as before. In categorize, after a keyboard drop the answer choice that landed now takes focus 150 ms later in WebKit: given it at once, VoiceOver there often stayed on the choice that had gone and said nothing of the drop. VoiceOver may say "web content" just before the result. Other browsers move focus at once, as before. `@pie-lib/drag` exports the check as `isWebKit`, with `announcementClearMs` and `WEBKIT_ANNOUNCEMENT_CLEAR_MS`.

- [#817](https://github.com/pie-framework/pie-elements-ng/pull/817) [`881d7dc`](https://github.com/pie-framework/pie-elements-ng/commit/881d7dc8912e62e1a7d6d6bf03a0a6852f84b6c9) Thanks [@chillenious](https://github.com/chillenious)! - Drag in the blank, categorize, image cloze association and match list declare the AfA PNP 3.0 `answer-masking` support (`static pieSupports`) and supply their choices through `pieSupportTargets('answer-masking')`, so a PIE toolkit offers them the answer eliminator (PIE-1814). A host that places the eliminator gets it on these elements too; `tools.providers.answerEliminator.elements` limits it to the elements the host lists, such as `["multiple-choice"]`. As in Learnosity's Response Masking, the learner masks choices in the pool, and while the eliminator's masking mode is on nothing can be dragged, placed or moved, placed answers included. An eliminated choice can be neither dragged nor selected until it is restored; a selected choice that is blocked is put down, and the learner is told, and a drag already under way when its choice is blocked drops nothing. A pool choice's target id is its choice's id; image cloze association's choices have none, so it uses the choice's position in the model. `@pie-lib/drag` exports `answerMaskingTargets`, `placedAnswerMaskingId` and the `data-answer-masking-id`, `data-answer-masking-placed` and `data-answer-masking-content` attributes it reads, and `@pie-lib/mask-markup`'s `DragInTheBlank` takes `eliminatedChoices`. `draggableAttributes` no longer describes a disabled draggable by the instructions for picking it up.

- [#817](https://github.com/pie-framework/pie-elements-ng/pull/817) [`c2e3154`](https://github.com/pie-framework/pie-elements-ng/commit/c2e31544c1a71deae9f0068a61ff25d87a9c07f1) Thanks [@chillenious](https://github.com/chillenious)! - Drag in the blank, categorize, image cloze association and match list name a masked choice's tile with the answer eliminator's wording for its state, such as "(masked)", as a masked multiple-choice option is named (PIE-1822). Each answer-masking target takes the wording through `setEliminatedText`; a tile named by its content takes it as hidden text. While the eliminator's masking mode is on, which it tells the element through `pieSupportMode('answer-masking', active)`, an empty blank, category or response area reports `aria-disabled`. Both need an eliminator that calls them; with an earlier one a masked tile is named as before. `@pie-lib/drag`'s `answerMaskingTargets` takes `eliminatedText` and it exports `withEliminatedText` and `EliminatedText`; `@pie-lib/mask-markup`'s `DragInTheBlank` takes `eliminatedText` and `maskingMode`.

- [#835](https://github.com/pie-framework/pie-elements-ng/pull/835) [`26f9685`](https://github.com/pie-framework/pie-elements-ng/commit/26f9685d7009682d119ac9cea80b444d55ddff7c) Thanks [@dependabot](https://github.com/apps/dependabot)! - chore(deps)(deps-dev): bump vite from 8.4.1 to 8.4.2
- Updated dependencies [[`c2fb9ec`](https://github.com/pie-framework/pie-elements-ng/commit/c2fb9ec078a1583b092dc375e297ebc29d9a50d3), [`881d7dc`](https://github.com/pie-framework/pie-elements-ng/commit/881d7dc8912e62e1a7d6d6bf03a0a6852f84b6c9), [`c2e3154`](https://github.com/pie-framework/pie-elements-ng/commit/c2e31544c1a71deae9f0068a61ff25d87a9c07f1), [`cd89359`](https://github.com/pie-framework/pie-elements-ng/commit/cd8935934e73f31f095f81eceb59c8ef78844399), [`a55c24f`](https://github.com/pie-framework/pie-elements-ng/commit/a55c24ffd72c3aa7833ec0faaf3616423789808b), [`eccaacc`](https://github.com/pie-framework/pie-elements-ng/commit/eccaacc198076bdcf207c515a9411598a4db7b5c), [`2244e5e`](https://github.com/pie-framework/pie-elements-ng/commit/2244e5e0310b038058ee03cee692d9c1801dfb1b), [`578f698`](https://github.com/pie-framework/pie-elements-ng/commit/578f69881b8b5f8d7d217f4c61408cd81caeb208), [`0857e62`](https://github.com/pie-framework/pie-elements-ng/commit/0857e62c30633323c5b12de9950b08fbfc411921), [`323fd89`](https://github.com/pie-framework/pie-elements-ng/commit/323fd89b79b02baef84cfb342ac7bdab998038dd), [`9b22772`](https://github.com/pie-framework/pie-elements-ng/commit/9b227720060f4ecfdc97b7b10caafd9e62fbf393)]:
  - @pie-lib/drag@5.0.14
  - @pie-element/shared-math-rendering-mathjax@0.1.14
  - @pie-lib/render-ui@8.1.3
  - @pie-lib/correct-answer-toggle@5.0.14
  - @pie-element/shared-i18n@0.2.2
  - @pie-element/shared-player-events@0.2.7
  - @pie-element/shared-controller-utils@0.2.1
  - @pie-element/shared-feedback@0.1.8
  - @pie-element/shared-lodash@0.1.8
  - @pie-element/shared-types@0.2.8
  - @pie-element/shared-utils@0.1.13

## 8.1.5

### Patch Changes

- [#808](https://github.com/pie-framework/pie-elements-ng/pull/808) [`caf652a`](https://github.com/pie-framework/pie-elements-ng/commit/caf652a908a5f1252fd2f7dfa0ca86a3b9eacb1c) Thanks [@PatriciaRomaniuc](https://github.com/PatriciaRomaniuc)! - fix(theming,config-ui): set --pie-white to the page colour and --pie-black to the ink in the presets (PIE-1570)
- Updated dependencies [[`7894535`](https://github.com/pie-framework/pie-elements-ng/commit/78945354827de1d6ea32ab572aa9526246214f95), [`a3d2e87`](https://github.com/pie-framework/pie-elements-ng/commit/a3d2e87497443f43e065859020066898ba4a64ae)]:
  - @pie-lib/drag@5.0.13
  - @pie-element/shared-utils@0.1.12
  - @pie-lib/render-ui@8.1.2
  - @pie-lib/correct-answer-toggle@5.0.13

## 8.1.4

### Patch Changes

- [#787](https://github.com/pie-framework/pie-elements-ng/pull/787) [`d33cca8`](https://github.com/pie-framework/pie-elements-ng/commit/d33cca81ceaa1305eae7f77c1a17acd13c1304cf) Thanks [@lakatosandrei](https://github.com/lakatosandrei)! - On a touch device, a swipe that starts in the gaps of the choices pool in match-list, drag-in-the-blank and image-cloze-association scrolls the page, and a pinch over the pool zooms it (PIE-1422). `@pie-lib/drag`'s choices board no longer sets `touch-action: none` on the whole pool. The choices in it still claim the touch, so a one-finger drag of a choice places it without scrolling the page: match-list's answers already set `touch-action: none`, and drag-in-the-blank's and image-cloze-association's choices now set it themselves while they can be dragged (image-cloze-association's tiles also still prevent the touch's default). A disabled match-list answer, which cannot be dragged, now leaves the touch to the page too.

- [#788](https://github.com/pie-framework/pie-elements-ng/pull/788) [`7228c97`](https://github.com/pie-framework/pie-elements-ng/commit/7228c978694585e87028d91b8b4cb534e7f484aa) Thanks [@chillenious](https://github.com/chillenious)! - chore(deps): replace or drop small, rarely-changing dependencies PIE-1706

- [#795](https://github.com/pie-framework/pie-elements-ng/pull/795) [`b348c14`](https://github.com/pie-framework/pie-elements-ng/commit/b348c1475174935ce8e1b508df5becf6dd7208bc) Thanks [@dependabot](https://github.com/apps/dependabot)! - chore(deps)(deps-dev): bump @vitejs/plugin-react from 6.3.0 to 6.3.1
- Updated dependencies [[`d33cca8`](https://github.com/pie-framework/pie-elements-ng/commit/d33cca81ceaa1305eae7f77c1a17acd13c1304cf), [`f24e492`](https://github.com/pie-framework/pie-elements-ng/commit/f24e492aa90741fb1796a1e230bf1efb5c8e61db), [`d339f63`](https://github.com/pie-framework/pie-elements-ng/commit/d339f6314f4f885b5b90acd5418700a7d4f99dca), [`6c06b39`](https://github.com/pie-framework/pie-elements-ng/commit/6c06b392c77aee13c957ff2374b916355ddffbb0), [`ff6db22`](https://github.com/pie-framework/pie-elements-ng/commit/ff6db2279ac11d44fd8b5a701677879d252a7705), [`a76eef9`](https://github.com/pie-framework/pie-elements-ng/commit/a76eef9382b6bfc0ac9a3419047c4fccc6821415), [`928d805`](https://github.com/pie-framework/pie-elements-ng/commit/928d805a7d23eb5eec2b3b03e87aed3d5f0bfee8)]:
  - @pie-lib/drag@5.0.12
  - @pie-element/shared-utils@0.1.11
  - @pie-lib/correct-answer-toggle@5.0.12
  - @pie-lib/render-ui@8.1.1
  - @pie-element/shared-math-rendering-mathjax@0.1.13
  - @pie-element/shared-i18n@0.2.1
  - @pie-element/shared-player-events@0.2.6

## 8.1.3

### Patch Changes

- [#760](https://github.com/pie-framework/pie-elements-ng/pull/760) [`c216707`](https://github.com/pie-framework/pie-elements-ng/commit/c216707c763cffb637f925e9e6f2d8477b41da26) Thanks [@dependabot](https://github.com/apps/dependabot)! - chore(deps)(deps-dev): bump the test-dependencies group across 1 directory with 2 updates

- [#768](https://github.com/pie-framework/pie-elements-ng/pull/768) [`4b4f178`](https://github.com/pie-framework/pie-elements-ng/commit/4b4f178222f9a5084a730a0eb3e62d0ca0ed7ede) Thanks [@dependabot](https://github.com/apps/dependabot)! - chore(deps)(deps-dev): bump vite from 8.3.8 to 8.4.0

- [#780](https://github.com/pie-framework/pie-elements-ng/pull/780) [`d347446`](https://github.com/pie-framework/pie-elements-ng/commit/d347446c5984af96a3007bacdef66adca7c72ffb) Thanks [@PatriciaRomaniuc](https://github.com/PatriciaRomaniuc)! - feat(render-ui,config-ui): give the React elements one MUI theme driven by the --pie-* tokens (PIE-1568)
- Updated dependencies [[`ef6b26b`](https://github.com/pie-framework/pie-elements-ng/commit/ef6b26bb83e82546b681c726d13dcb5f17a9684f), [`9b2d275`](https://github.com/pie-framework/pie-elements-ng/commit/9b2d2750878d15c9b019e2fc910930a2556455b9), [`56f39bd`](https://github.com/pie-framework/pie-elements-ng/commit/56f39bd47f69727607b3a5325118d3a2400d0f9e), [`56c963d`](https://github.com/pie-framework/pie-elements-ng/commit/56c963d145d353528852cb819c21ede17b7f9842), [`51dba27`](https://github.com/pie-framework/pie-elements-ng/commit/51dba27ebfde842d63f1260117f95676c3e94bbe), [`a864e68`](https://github.com/pie-framework/pie-elements-ng/commit/a864e68b6dc6f247e8f467058332b90d07dedddf), [`545cc1e`](https://github.com/pie-framework/pie-elements-ng/commit/545cc1e8e706ff7cc5ae02dbf0d3a7702c833bee), [`b10f82c`](https://github.com/pie-framework/pie-elements-ng/commit/b10f82c621fcef62c3c141178d5d3b5ff53c6c55)]:
  - @pie-element/shared-controller-utils@0.2.0
  - @pie-element/shared-i18n@0.2.0
  - @pie-lib/render-ui@8.1.0
  - @pie-element/shared-feedback@0.1.7
  - @pie-element/shared-lodash@0.1.7
  - @pie-element/shared-math-rendering-mathjax@0.1.12
  - @pie-element/shared-player-events@0.2.5
  - @pie-element/shared-types@0.2.7
  - @pie-element/shared-utils@0.1.10
  - @pie-lib/drag@5.0.11
  - @pie-lib/correct-answer-toggle@5.0.11

## 8.1.2

### Patch Changes

- [#735](https://github.com/pie-framework/pie-elements-ng/pull/735) [`f9f2521`](https://github.com/pie-framework/pie-elements-ng/commit/f9f2521210fc6b1a18a3fc870480e2a261a88400) Thanks [@andreeimiron](https://github.com/andreeimiron)! - Fixes from accessibility review of the match-list screen reader announcements (PIE-836). Selecting an answer choice now reads row 8 ("Selected answer choice … Use TAB to choose a drop area") instead of the row 12 text dnd-kit's initial "over" event used to put in its place; row 12 is read only once focus comes back to the pool. Cancelling with ESC reads row 9 ("Use TAB to move to an answer choice"), a new `cancelledA11y` key in every locale. All announcements now go through a single assertive live region, so they cut each other off instead of queueing and no longer compete in JAWS.

- [#723](https://github.com/pie-framework/pie-elements-ng/pull/723) [`e17ac76`](https://github.com/pie-framework/pie-elements-ng/commit/e17ac762c36499874f200be5b2316e59536c9227) Thanks [@andreeimiron](https://github.com/andreeimiron)! - fix(drag,mask-markup,placement-ordering,match-list,categorize,image-cloze-association): tidy screen reader announcements (PIE-1547)

- [#725](https://github.com/pie-framework/pie-elements-ng/pull/725) [`0179f77`](https://github.com/pie-framework/pie-elements-ng/commit/0179f77af5f5ff71c98cf990ebdca043a64b2000) Thanks [@dependabot](https://github.com/apps/dependabot)! - chore(deps)(deps): bump the test-dependencies group across 1 directory with 3 updates

- [#731](https://github.com/pie-framework/pie-elements-ng/pull/731) [`a6fdb77`](https://github.com/pie-framework/pie-elements-ng/commit/a6fdb77fbccdf1f16e0edd988323767982cb86a6) Thanks [@dependabot](https://github.com/apps/dependabot)! - chore(deps)(deps): bump @testing-library/jest-dom from 7.0.1 to 8.0.0

- [#742](https://github.com/pie-framework/pie-elements-ng/pull/742) [`79420fb`](https://github.com/pie-framework/pie-elements-ng/commit/79420fb2f3b4c5f9fdae40fba909b1d8e9cb8acb) Thanks [@chillenious](https://github.com/chillenious)! - Dragged choices drop without animating when the reader's system asks for reduced motion (PIE-1563): every drag overlay takes its drop animation from `motionSafeDropAnimation` in `@pie-lib/drag`. The graphing circle's drawing outline rests at its pulse's peak opacity when the pulse stops.
- Updated dependencies [[`758ed46`](https://github.com/pie-framework/pie-elements-ng/commit/758ed4698ec9866774a08e2a650a2c79f1713b7b), [`bca8766`](https://github.com/pie-framework/pie-elements-ng/commit/bca8766bb7d3d64ea323b3d8a8dc4e643f8e723f), [`b374f1d`](https://github.com/pie-framework/pie-elements-ng/commit/b374f1d429e17ffa530d9a3c42f30c6f04357d7a), [`c70c18f`](https://github.com/pie-framework/pie-elements-ng/commit/c70c18fbc6db7cbe47cf30b944cd27166fa0cad8), [`4cd6edd`](https://github.com/pie-framework/pie-elements-ng/commit/4cd6edd6c287992d1154d9247417e5498d2ea821), [`a974a6f`](https://github.com/pie-framework/pie-elements-ng/commit/a974a6fb251d69dd309623cd5479b26669c411b0), [`79420fb`](https://github.com/pie-framework/pie-elements-ng/commit/79420fb2f3b4c5f9fdae40fba909b1d8e9cb8acb)]:
  - @pie-element/shared-utils@0.1.9
  - @pie-lib/drag@5.0.10
  - @pie-element/shared-controller-utils@0.1.7
  - @pie-element/shared-feedback@0.1.6
  - @pie-element/shared-i18n@0.1.5
  - @pie-element/shared-lodash@0.1.6
  - @pie-element/shared-math-rendering-mathjax@0.1.11
  - @pie-element/shared-player-events@0.2.4
  - @pie-element/shared-types@0.2.6
  - @pie-lib/correct-answer-toggle@5.0.10
  - @pie-lib/render-ui@8.0.10

## 8.1.1

### Patch Changes

- [#718](https://github.com/pie-framework/pie-elements-ng/pull/718) [`32d8334`](https://github.com/pie-framework/pie-elements-ng/commit/32d83340a0939d588bea7ab6297964ac68665821) Thanks [@chillenious](https://github.com/chillenious)! - chore: bump Kit, DaisyUI and Vite, share the IIFE and resolver configs, fix the dev:demo port lock
- Updated dependencies [[`5d5d6ab`](https://github.com/pie-framework/pie-elements-ng/commit/5d5d6abcdf7d12a03700d47d6744b404bd6187d3)]:
  - @pie-element/shared-controller-utils@0.1.6
  - @pie-element/shared-feedback@0.1.5
  - @pie-element/shared-i18n@0.1.4
  - @pie-element/shared-lodash@0.1.5
  - @pie-element/shared-math-rendering-mathjax@0.1.10
  - @pie-element/shared-player-events@0.2.3
  - @pie-element/shared-types@0.2.5
  - @pie-element/shared-utils@0.1.8
  - @pie-lib/correct-answer-toggle@5.0.9
  - @pie-lib/drag@5.0.9
  - @pie-lib/render-ui@8.0.9

## 8.1.0

### Minor Changes

- [#703](https://github.com/pie-framework/pie-elements-ng/pull/703) [`9672844`](https://github.com/pie-framework/pie-elements-ng/commit/96728443c1fc4ea0a6a76cb2b115a5e31277e4bc) Thanks [@andreeimiron](https://github.com/andreeimiron)! - Screen reader announcements follow the PIE-836 match-list spec. Before the objects, a hidden intro gives the object count, whether answer choices can be reused, the keys to use and how many drop areas are filled; each object is read with its drop area's state, and the available answer choices are listed after the last one. A focused answer choice is named for the choice, and for the object it sits in, in place of dnd-kit's "draggable". While a choice is selected, each drop area and the pool is announced with what ENTER will do there, and a drop, move, removal or cancel is announced with how many drop areas are filled and how many answer choices remain.

### Patch Changes

- [#634](https://github.com/pie-framework/pie-elements-ng/pull/634) [`8bb21c8`](https://github.com/pie-framework/pie-elements-ng/commit/8bb21c80b1918df21706defe389b23d18ff01868) Thanks [@chillenious](https://github.com/chillenious)! - These elements' interface text follows the interface locale a player publishes, else the item's `language`, in fourteen languages, and an element stamps `lang` and `dir` only when the item declares a language. Text that rendered in English whatever the language now translates: match-list's screen-reader names, drag instructions and drag announcements, multi-trait-rubric's table headers, score labels, half-point note and print notice, fraction-model's configuration labels and warning dialog, and graphing-solution-set's warning dialogs. number-line's point-limit message uses the singular for a single point. math-templated's alternates note shows in the interface locale unless the item carries an authored note; a stored copy of the default note counts as no note.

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

- [#706](https://github.com/pie-framework/pie-elements-ng/pull/706) [`2d41f2f`](https://github.com/pie-framework/pie-elements-ng/commit/2d41f2fab23ff5748feee8dde3ba8f90dfe0b1a8) Thanks [@andreeimiron](https://github.com/andreeimiron)! - fix(match-list): address review of screen reader announcements (PIE-836)

- [#655](https://github.com/pie-framework/pie-elements-ng/pull/655) [`38838ba`](https://github.com/pie-framework/pie-elements-ng/commit/38838bae2b474a1cb629b6d47022c4b64b740850) Thanks [@chillenious](https://github.com/chillenious)! - Ship the license and NOTICE texts of every bundled third-party package in `THIRD_PARTY_LICENSES.txt` files beside the build output that bundles it.
- Updated dependencies [[`0a4b2fc`](https://github.com/pie-framework/pie-elements-ng/commit/0a4b2fc8b89bf4929e582824ad196a82561aa1f0), [`37648bb`](https://github.com/pie-framework/pie-elements-ng/commit/37648bbd3f84acb84b61cc8df5cc32c41bd7f719), [`dda73a6`](https://github.com/pie-framework/pie-elements-ng/commit/dda73a6124deccb371b9b93ab9c515495e1e7f35), [`c16bda2`](https://github.com/pie-framework/pie-elements-ng/commit/c16bda219ae96974e60e6e747809b1481c01bee8), [`c9ddebe`](https://github.com/pie-framework/pie-elements-ng/commit/c9ddebe12ab58d1d1c98a27f09aeca7005464253), [`b93d1e1`](https://github.com/pie-framework/pie-elements-ng/commit/b93d1e1d4d775938abc5d51df0529d6f7fd88aa3), [`8f90c30`](https://github.com/pie-framework/pie-elements-ng/commit/8f90c30d2149d0070c660208729d0cb506ebdc26), [`8574fb0`](https://github.com/pie-framework/pie-elements-ng/commit/8574fb0be686830c9e67c15931dd114d349cd357), [`5be734a`](https://github.com/pie-framework/pie-elements-ng/commit/5be734ab5041b69fe3b2b0f984fcb7ea00ebb428), [`3d364e6`](https://github.com/pie-framework/pie-elements-ng/commit/3d364e651386bd5ec5c03c0cbac9800dbed51ea8), [`6ac2b66`](https://github.com/pie-framework/pie-elements-ng/commit/6ac2b6616b4c49333cf0aee02d08d89b453a73cd), [`5479c19`](https://github.com/pie-framework/pie-elements-ng/commit/5479c19523118e69286e8dc8d142eb183edbdf2b), [`b0cf3ee`](https://github.com/pie-framework/pie-elements-ng/commit/b0cf3ee97bb6bce681b4aa080e5e613d49b0d9b5), [`2867c08`](https://github.com/pie-framework/pie-elements-ng/commit/2867c082419e42a211067959be12d8e310403e2e), [`56815e9`](https://github.com/pie-framework/pie-elements-ng/commit/56815e989a915ee488f53127558eb3c2f2cdff55), [`ba356b8`](https://github.com/pie-framework/pie-elements-ng/commit/ba356b834b71ac81b5d54d856f3af35b4c5dd3e9), [`23ff76a`](https://github.com/pie-framework/pie-elements-ng/commit/23ff76ae0604fe93b4b4f0f2929238a1d7d3774e), [`ba9faca`](https://github.com/pie-framework/pie-elements-ng/commit/ba9facaa40cce2266b5357e137f83108101f346d), [`1f9a93f`](https://github.com/pie-framework/pie-elements-ng/commit/1f9a93f3e43c01c1c30fc811152b87a601888fa3), [`811b988`](https://github.com/pie-framework/pie-elements-ng/commit/811b988459b787adc5efaf9fb020055e67c6dbad), [`5314efa`](https://github.com/pie-framework/pie-elements-ng/commit/5314efacd01cac72358aceaaf157ed60d7c511f0), [`37be6b8`](https://github.com/pie-framework/pie-elements-ng/commit/37be6b84f1a50dcf53f6df9dccce05fd58d54c60), [`d18d9e7`](https://github.com/pie-framework/pie-elements-ng/commit/d18d9e72bb88dc5911cbbd3dab7d314682536961), [`3317723`](https://github.com/pie-framework/pie-elements-ng/commit/33177237243a29f4bfb8956a9c4fdab336b4a353), [`db48dfd`](https://github.com/pie-framework/pie-elements-ng/commit/db48dfd851ae4385d068a9f94cc092bdd05833d3), [`f408704`](https://github.com/pie-framework/pie-elements-ng/commit/f40870446d77da573bc46584f5ffaf497d255688), [`f6e8801`](https://github.com/pie-framework/pie-elements-ng/commit/f6e880189215966f224b93da5072cfa1e8d1b839), [`3655244`](https://github.com/pie-framework/pie-elements-ng/commit/3655244341e0d5f1f8cb96d67199c8682cada01e), [`358b96e`](https://github.com/pie-framework/pie-elements-ng/commit/358b96e396a55e00376733625580295905295820), [`82a155d`](https://github.com/pie-framework/pie-elements-ng/commit/82a155d26339a2830b706e154cc11360955f8c77), [`4689dfa`](https://github.com/pie-framework/pie-elements-ng/commit/4689dfac1e9d83296c77ef001eabfac58ef62d16), [`d895fde`](https://github.com/pie-framework/pie-elements-ng/commit/d895fdeb39499be8bfff64d7e6f26e647959e948), [`9072e7c`](https://github.com/pie-framework/pie-elements-ng/commit/9072e7cca26f08246c8f85984651f5b3cbad1a93), [`38838ba`](https://github.com/pie-framework/pie-elements-ng/commit/38838bae2b474a1cb629b6d47022c4b64b740850), [`0fcf803`](https://github.com/pie-framework/pie-elements-ng/commit/0fcf8036fc88c44d4cb7b38181e99f7e21e0d2a2)]:
  - @pie-element/shared-controller-utils@0.1.5
  - @pie-element/shared-i18n@0.1.3
  - @pie-lib/correct-answer-toggle@5.0.8
  - @pie-lib/render-ui@8.0.8
  - @pie-element/shared-utils@0.1.7
  - @pie-element/shared-math-rendering-mathjax@0.1.9
  - @pie-element/shared-player-events@0.2.2
  - @pie-element/shared-lodash@0.1.4
  - @pie-element/shared-types@0.2.4
  - @pie-element/shared-feedback@0.1.4
  - @pie-lib/drag@5.0.8

## 8.0.7

### Patch Changes

- [#501](https://github.com/pie-framework/pie-elements-ng/pull/501) [`6bf1082`](https://github.com/pie-framework/pie-elements-ng/commit/6bf1082d7732ff9c28a010d0344c1749852c43d3) Thanks [@dependabot](https://github.com/apps/dependabot)! - chore(deps)(deps-dev): bump vite from 8.1.5 to 8.3.4
- Updated dependencies [[`7f58819`](https://github.com/pie-framework/pie-elements-ng/commit/7f588193b24a703c5df31a315334d2de83c96848), [`5566524`](https://github.com/pie-framework/pie-elements-ng/commit/55665241c2ab33e8e7b659801d36edb7b78aa62b), [`b0ec80f`](https://github.com/pie-framework/pie-elements-ng/commit/b0ec80f12fd27eb84f8622ed31edd5a5b09712a5), [`1398db7`](https://github.com/pie-framework/pie-elements-ng/commit/1398db7e02995a0734729529529011d1b4003e19), [`ee562c9`](https://github.com/pie-framework/pie-elements-ng/commit/ee562c9523b1c064879670ecca94cbef7fc0f0c5), [`64c3b79`](https://github.com/pie-framework/pie-elements-ng/commit/64c3b7916239a7f913d4624d3622e891459df42b), [`79d8b17`](https://github.com/pie-framework/pie-elements-ng/commit/79d8b17e6925cd8256a9b76caf99efbcfa53567f), [`0a16eb5`](https://github.com/pie-framework/pie-elements-ng/commit/0a16eb585bd48633b5ec7d81a8cc502a8002d3a9), [`feb4d06`](https://github.com/pie-framework/pie-elements-ng/commit/feb4d060bc1a867bbe524cdf597fb903b0f771ac), [`46d022d`](https://github.com/pie-framework/pie-elements-ng/commit/46d022d74dcd1ef1bf073d837138c0c4143bcfe4), [`cb30a68`](https://github.com/pie-framework/pie-elements-ng/commit/cb30a68fa78dff12c84a661ad529a49137b64d73), [`851b0f5`](https://github.com/pie-framework/pie-elements-ng/commit/851b0f5206c8e87ae154ffbfc335f4f1500724e2), [`ef4b002`](https://github.com/pie-framework/pie-elements-ng/commit/ef4b00285962728589f521e2eb8cc01834a7c04a)]:
  - @pie-lib/render-ui@8.0.7
  - @pie-lib/correct-answer-toggle@5.0.7
  - @pie-element/shared-utils@0.1.6
  - @pie-element/shared-math-rendering-mathjax@0.1.8
  - @pie-element/shared-controller-utils@0.1.4
  - @pie-element/shared-feedback@0.1.3
  - @pie-element/shared-lodash@0.1.3
  - @pie-element/shared-player-events@0.2.1
  - @pie-element/shared-types@0.2.3
  - @pie-lib/drag@5.0.7

## 8.0.6

### Patch Changes

- [#475](https://github.com/pie-framework/pie-elements-ng/pull/475) [`d6b12ad`](https://github.com/pie-framework/pie-elements-ng/commit/d6b12ad98e8c9417588803b1cfaaed60dcebd18d) Thanks [@chillenious](https://github.com/chillenious)! - The IIFE ships English only for the libraries that render from their own catalogs, `@pie-lib/render-ui` and `@pie-lib/correct-answer-toggle` so far; a host serves another locale through `registerMessages`.
- Updated dependencies [[`306f0fd`](https://github.com/pie-framework/pie-elements-ng/commit/306f0fd281436a318a3c7b7d051e8bb65249b293), [`d6b12ad`](https://github.com/pie-framework/pie-elements-ng/commit/d6b12ad98e8c9417588803b1cfaaed60dcebd18d), [`4d6379c`](https://github.com/pie-framework/pie-elements-ng/commit/4d6379cf5c32a6e89ba923cf167f125307d027e3), [`311d768`](https://github.com/pie-framework/pie-elements-ng/commit/311d768af33682ddbaf0e4e856a5ea026423f551), [`b6644b7`](https://github.com/pie-framework/pie-elements-ng/commit/b6644b7af119bb2bc38a8608d9e2695d9ece6640), [`0ecc727`](https://github.com/pie-framework/pie-elements-ng/commit/0ecc727bcc895e989126c8f0fba4471eb41c0648)]:
  - @pie-element/shared-utils@0.1.5
  - @pie-lib/render-ui@8.0.6
  - @pie-lib/correct-answer-toggle@5.0.6
  - @pie-element/shared-types@0.2.2
  - @pie-element/shared-math-rendering-mathjax@0.1.7
  - @pie-lib/drag@5.0.6
  - @pie-element/shared-controller-utils@0.1.3

## 8.0.5

### Patch Changes

- [#462](https://github.com/pie-framework/pie-elements-ng/pull/462) [`444c24c`](https://github.com/pie-framework/pie-elements-ng/commit/444c24cc4443d6f5a570278a9473cfdf70ee4dfb) Thanks [@chillenious](https://github.com/chillenious)! - Every `./browser/*` module exports `piePackage`, a frozen `{ name, version }` naming the package it was built from, so a host that bundles the module registers it with `registerPreloadedElements` without restating the package and version it installed.
- Updated dependencies [[`ee6c6a3`](https://github.com/pie-framework/pie-elements-ng/commit/ee6c6a37ca728f6842339c5e8c78ae1370a4c0e6), [`026d10e`](https://github.com/pie-framework/pie-elements-ng/commit/026d10ed3f16b1e016f8ad2d25facce600080857), [`6119567`](https://github.com/pie-framework/pie-elements-ng/commit/61195673dd2c1eec5c0eb1dbc92e0132ad0d216a), [`61787ab`](https://github.com/pie-framework/pie-elements-ng/commit/61787ab9e601cb7e119ea90258fce530db05d9fc), [`d487690`](https://github.com/pie-framework/pie-elements-ng/commit/d4876907c31e3be17a8d19de2a722a120ddb63ea)]:
  - @pie-lib/render-ui@8.0.5
  - @pie-element/shared-player-events@0.2.0
  - @pie-element/shared-math-rendering-mathjax@0.1.6
  - @pie-lib/correct-answer-toggle@5.0.5
  - @pie-lib/drag@5.0.5

## 8.0.4

### Patch Changes

- [#429](https://github.com/pie-framework/pie-elements-ng/pull/429) [`7ca6fe6`](https://github.com/pie-framework/pie-elements-ng/commit/7ca6fe6735c2b9b95209b39221c6484ac282bbdf) Thanks [@chillenious](https://github.com/chillenious)! - Each element publishes JSON Schemas for its model and session, and for its authoring configuration when it has one, at `@pie-element/<name>/schemas/<kind>.schema.json`. The root entry exports the `<Name>Model`, `<Name>Session` and `<Name>Configuration` types they are generated from. `@pie-element/shared-types` adds the authoring building blocks those types share.
  
  `docs:generate` in `@pie-element/cli` documents each property from the element's schemas, with its defaults alongside. `@pie-element/shared-types` drops `PieDocsPropertyMetadata`, `PieDocsViewMetadata` and the `description` and `metadata` fields of `PieDocsViewContract`, which no element set.

- [#431](https://github.com/pie-framework/pie-elements-ng/pull/431) [`20c1c98`](https://github.com/pie-framework/pie-elements-ng/commit/20c1c98ba8e0891a3a97705f9c583bbc228bdae6) Thanks [@chillenious](https://github.com/chillenious)! - fix: declare renderUi before the interop fallbacks that read it
- Updated dependencies [[`7ca6fe6`](https://github.com/pie-framework/pie-elements-ng/commit/7ca6fe6735c2b9b95209b39221c6484ac282bbdf), [`f600063`](https://github.com/pie-framework/pie-elements-ng/commit/f6000632b8ca95914198b3a0ebdf773b8892090b), [`1c65ab1`](https://github.com/pie-framework/pie-elements-ng/commit/1c65ab17d87e71d8fb5c46d776f26e44f5a2053b)]:
  - @pie-element/shared-types@0.2.1
  - @pie-element/shared-math-rendering-mathjax@0.1.5
  - @pie-lib/correct-answer-toggle@5.0.4
  - @pie-element/shared-controller-utils@0.1.2
  - @pie-element/shared-utils@0.1.4
  - @pie-lib/drag@5.0.4
  - @pie-lib/render-ui@8.0.4

## 8.0.3

### Patch Changes

- [#398](https://github.com/pie-framework/pie-elements-ng/pull/398) [`af2cd54`](https://github.com/pie-framework/pie-elements-ng/commit/af2cd5411bbd34d20a089779d75c1d2ea3a357ae) Thanks [@andreeimiron](https://github.com/andreeimiron)! - fix(categorize): rank any touched category ahead of the choice pool s…

- [#402](https://github.com/pie-framework/pie-elements-ng/pull/402) [`add92b7`](https://github.com/pie-framework/pie-elements-ng/commit/add92b764fdc3776bb2fd75487a7af12a7408ea9) Thanks [@chillenious](https://github.com/chillenious)! - feat(render-ui): name math-only controls from their MathML (PIE-1153)

- [#404](https://github.com/pie-framework/pie-elements-ng/pull/404) [`d1250d8`](https://github.com/pie-framework/pie-elements-ng/commit/d1250d87125a003405eaed70cb606d88a9b98f20) Thanks [@chillenious](https://github.com/chillenious)! - feat(math-rendering): label math in controls as it is typeset (PIE-1153)
- Updated dependencies [[`b0fd8ee`](https://github.com/pie-framework/pie-elements-ng/commit/b0fd8ee4fd76fd3c3bd4c02276673e05965a5184), [`57a3019`](https://github.com/pie-framework/pie-elements-ng/commit/57a30197da6afc8188887a818f9d59e351ef650e), [`d73581c`](https://github.com/pie-framework/pie-elements-ng/commit/d73581cc64bf4e90f85347d9b43d129bca546ae4), [`df25564`](https://github.com/pie-framework/pie-elements-ng/commit/df25564aa0a53f3f47b23a620a5fe4ab91c3f9f5), [`80fd457`](https://github.com/pie-framework/pie-elements-ng/commit/80fd457cf60e576ab8567904649aacd3c7a2243f)]:
  - @pie-element/shared-utils@0.1.3
  - @pie-lib/render-ui@8.0.3
  - @pie-element/shared-math-rendering-mathjax@0.1.4
  - @pie-lib/drag@5.0.3
  - @pie-lib/correct-answer-toggle@5.0.3

## 8.0.2

### Patch Changes

- [#392](https://github.com/pie-framework/pie-elements-ng/pull/392) [`600bb62`](https://github.com/pie-framework/pie-elements-ng/commit/600bb62bb6913a232361372b84352e7623b08102) Thanks [@chillenious](https://github.com/chillenious)! - fix: sanitize element model HTML before it reaches the DOM
- Updated dependencies [[`bead077`](https://github.com/pie-framework/pie-elements-ng/commit/bead077eb36ca57a584248c3f7817fe4fc850785), [`e06ec61`](https://github.com/pie-framework/pie-elements-ng/commit/e06ec6184b64e0355763dcdb6256d77cc7cc1351), [`336223e`](https://github.com/pie-framework/pie-elements-ng/commit/336223e9efda67723a644b007cf5aad7dd72e221), [`7fc3257`](https://github.com/pie-framework/pie-elements-ng/commit/7fc32575d09e7ed3aa6252ad0a0bc21a4b7f6437), [`dbcfb0a`](https://github.com/pie-framework/pie-elements-ng/commit/dbcfb0a07ae275e865d035961c7ebfe176f26ad1), [`0804268`](https://github.com/pie-framework/pie-elements-ng/commit/080426876dda8057c150dd4b2e08f5e0f00c45ec)]:
  - @pie-lib/drag@5.0.2
  - @pie-lib/render-ui@8.0.2
  - @pie-element/shared-math-rendering-mathjax@0.1.3
  - @pie-element/shared-utils@0.1.2
  - @pie-lib/correct-answer-toggle@5.0.2

## 8.0.1

### Patch Changes

- [#308](https://github.com/pie-framework/pie-elements-ng/pull/308) [`eccf20a`](https://github.com/pie-framework/pie-elements-ng/commit/eccf20af3fd0b5b63830ac0ab3b89ee2cecbfaa5) Thanks [@chillenious](https://github.com/chillenious)! - Response areas are groups named by their prompt, and an empty area becomes a button named by its prompt while a selected answer can be placed in it. As buttons they had no name, and a placed answer was nested inside one. Placed answers no longer announce drag instructions while the item cannot be changed, and with two versions of match-list on one page, keyboard focus after a placement stays in the element being answered.

- [#268](https://github.com/pie-framework/pie-elements-ng/pull/268) [`cf1ccc0`](https://github.com/pie-framework/pie-elements-ng/commit/cf1ccc0d25c0c136dc01dab014c68a083ed595ed) Thanks [@chillenious](https://github.com/chillenious)! - chore: remove upstream sync tooling (PIE-1144)

- [#316](https://github.com/pie-framework/pie-elements-ng/pull/316) [`c1ce388`](https://github.com/pie-framework/pie-elements-ng/commit/c1ce388d0736ba88302157936f7808783d6f0ced) Thanks [@chillenious](https://github.com/chillenious)! - fix(theming): follow the theme background on answer slots, legends and media buttons

- [#325](https://github.com/pie-framework/pie-elements-ng/pull/325) [`56a9e32`](https://github.com/pie-framework/pie-elements-ng/commit/56a9e32e5852cc23929369da487ee250084c2d89) Thanks [@chillenious](https://github.com/chillenious)! - fix: take the remaining element DOM ids from the shared unique-id helper

- [#357](https://github.com/pie-framework/pie-elements-ng/pull/357) [`77151b1`](https://github.com/pie-framework/pie-elements-ng/commit/77151b1e927df26bd5ed974538c9d30aff13f742) Thanks [@chillenious](https://github.com/chillenious)! - fix(match-list): scroll the Tab target into view during a keyboard drag (PIE-1210)

- [#374](https://github.com/pie-framework/pie-elements-ng/pull/374) [`c71aac6`](https://github.com/pie-framework/pie-elements-ng/commit/c71aac64875677926e30a7c4271c33b2ded5606f) Thanks [@chillenious](https://github.com/chillenious)! - fix(render-ui, theming): make feedback and correctness colours readable under every scheme
- Updated dependencies [[`89241c4`](https://github.com/pie-framework/pie-elements-ng/commit/89241c4bfbc91b4d53ec9c6652990d046350bbf7), [`022488e`](https://github.com/pie-framework/pie-elements-ng/commit/022488e4766ef96ffdfdb73840235d6acc5a439f), [`cbe9fc0`](https://github.com/pie-framework/pie-elements-ng/commit/cbe9fc064c206d098af6f4151d5cf30288b1736f), [`38284bc`](https://github.com/pie-framework/pie-elements-ng/commit/38284bc1aecd6fd6cc88a01226840887c0d27975), [`f7646b3`](https://github.com/pie-framework/pie-elements-ng/commit/f7646b345e9bda9918a94c7baf26fa9ef18b168d), [`8170ce7`](https://github.com/pie-framework/pie-elements-ng/commit/8170ce7efe7a13675b914e8d187df23022bff8ab), [`aa5e733`](https://github.com/pie-framework/pie-elements-ng/commit/aa5e73381ee663671154b113d4cdd2b17f0fb06e), [`852dfe3`](https://github.com/pie-framework/pie-elements-ng/commit/852dfe3d20c85c32996b986b6b20b0347896ee6e), [`5b59ed8`](https://github.com/pie-framework/pie-elements-ng/commit/5b59ed851bef7689a172cbb9ac2df6661e5950fc), [`4386fb2`](https://github.com/pie-framework/pie-elements-ng/commit/4386fb25129ab02d1b75aa97c7ede9ee06b758c4), [`b7ddb94`](https://github.com/pie-framework/pie-elements-ng/commit/b7ddb943f1b3191e1c42e138b7e4b25a1423f4ef), [`204385a`](https://github.com/pie-framework/pie-elements-ng/commit/204385af8ff6ca3511a06b0011c9917f615c9cec), [`c9e4781`](https://github.com/pie-framework/pie-elements-ng/commit/c9e47812260dfba8e0b4b0538eab78efad4e86ef), [`83a538d`](https://github.com/pie-framework/pie-elements-ng/commit/83a538dfa4cd03eb086d03648561a8cc1a6d7325), [`7dfa941`](https://github.com/pie-framework/pie-elements-ng/commit/7dfa941f4d8ef46c8625157739f72ae0d6d33983), [`4d24c81`](https://github.com/pie-framework/pie-elements-ng/commit/4d24c81f2d1d6438e71960c8df5b5eb10489c2c0), [`216ac0f`](https://github.com/pie-framework/pie-elements-ng/commit/216ac0f5591417cd7d1a83fbde0b4b724a97eb44), [`c0d98a0`](https://github.com/pie-framework/pie-elements-ng/commit/c0d98a0cb2bf1d8c5e6237d8861aa7c9615b5c01), [`212b424`](https://github.com/pie-framework/pie-elements-ng/commit/212b424194719fbba2e5652f59d80d6aa45da4ec), [`ebab8a6`](https://github.com/pie-framework/pie-elements-ng/commit/ebab8a69c0d3cea39f83f5d7dcc4818ffc2981e7), [`6728dc6`](https://github.com/pie-framework/pie-elements-ng/commit/6728dc6c6489f85e6185451f8ded583508e72acb), [`39d0980`](https://github.com/pie-framework/pie-elements-ng/commit/39d098078ba330bc71c76f453a3b526d3cfab86c), [`15c6bf5`](https://github.com/pie-framework/pie-elements-ng/commit/15c6bf5fbb1bbfc6c663ec71bc96d90d2d1813b5), [`2f66905`](https://github.com/pie-framework/pie-elements-ng/commit/2f6690526248104b3ffe83fe77b61c723f35ca9d)]:
  - @pie-element/shared-math-rendering-mathjax@0.1.2
  - @pie-lib/render-ui@8.0.1
  - @pie-element/shared-lodash@0.1.2
  - @pie-lib/correct-answer-toggle@5.0.1
  - @pie-lib/drag@5.0.1
  - @pie-element/shared-feedback@0.1.2

## 8.0.0

### Major Changes

- [#261](https://github.com/pie-framework/pie-elements-ng/pull/261) [`29d19da`](https://github.com/pie-framework/pie-elements-ng/commit/29d19daf732eb4cff629084534cdbf0d27f0acb1) Thanks [@CarlaCostea](https://github.com/CarlaCostea)! - First stable release built from pie-elements-ng, which replaces the pie-elements and pie-lib builds of this package.
  
  It is a new major version, above every version those repositories published, so existing `^` ranges on the earlier line keep resolving the earlier builds. Moving to this version is opt-in.

### Patch Changes

- [#33](https://github.com/pie-framework/pie-elements-ng/pull/33) [`33d27e0`](https://github.com/pie-framework/pie-elements-ng/commit/33d27e0e13954e986a4a7e8a45e7508f1628712b) Thanks [@chillenious](https://github.com/chillenious)! - define and enforce packaging contracts PIE-626

- [#59](https://github.com/pie-framework/pie-elements-ng/pull/59) [`0bcd6d8`](https://github.com/pie-framework/pie-elements-ng/commit/0bcd6d84612ba583d6248041d395ab753ab946de) Thanks [@CarlaCostea](https://github.com/CarlaCostea)! - Publish corrected React element next prereleases from stable npm baselines.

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

- [#118](https://github.com/pie-framework/pie-elements-ng/pull/118) [`425feaf`](https://github.com/pie-framework/pie-elements-ng/commit/425feaf875af977834d3b15b82bd970133191db8) Thanks [@CarlaCostea](https://github.com/CarlaCostea)! - Sync upstream drag fixes, visx v4, tiptap and number-line math changes

- [#123](https://github.com/pie-framework/pie-elements-ng/pull/123) [`7cae8f9`](https://github.com/pie-framework/pie-elements-ng/commit/7cae8f985f8932ee3b6b1df8addec177405ad0c3) Thanks [@CarlaCostea](https://github.com/CarlaCostea)! - Fix keyboard placement: center the dragged item on its target instead of top-aligning it there, which let the item bleed into a neighbouring target and register the wrong drop; and correct the placement-ordering Tab cycle (PIE-803, PIE-963, PIE-964)

- [#163](https://github.com/pie-framework/pie-elements-ng/pull/163) [`4fe8ce6`](https://github.com/pie-framework/pie-elements-ng/commit/4fe8ce6735adf3b7923a657bca2d94883f374111) Thanks [@CarlaCostea](https://github.com/CarlaCostea)! - Skip empty response areas in the native Tab order, and move focus to the destination tile after a move (PIE-996)

- [#198](https://github.com/pie-framework/pie-elements-ng/pull/198) [`7abcbd2`](https://github.com/pie-framework/pie-elements-ng/commit/7abcbd20a631a99df3c58158eaee953596615633) Thanks [@chillenious](https://github.com/chillenious)! - Element packages export `./package.json` and accept React 18.2 or 19 as peers, and the React libraries they use accept React 19. `@emotion/style` and `@pie-lib/test-utils` are gone from runtime dependencies. Multiple choice dispatches `session-changed` when the student answers and no longer when its session is set, and EBSR's session holds a part's answer as soon as the part records it. MathJax initializes once per page, and `PieUpdateSession` types the `updateSession(id, element, properties)` call controllers make.

- [#265](https://github.com/pie-framework/pie-elements-ng/pull/265) [`7f5b63d`](https://github.com/pie-framework/pie-elements-ng/commit/7f5b63d4207ab434d313295a9cf582fc612e14ba) Thanks [@CarlaCostea](https://github.com/CarlaCostea)! - Merge pull request [#131](https://github.com/pie-framework/pie-elements-ng/issues/131) from pie-framework/dependabot/bun/vitejs/plugin-react-6.1.1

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

- [#35](https://github.com/pie-framework/pie-elements-ng/pull/35) [`a4c6279`](https://github.com/pie-framework/pie-elements-ng/commit/a4c6279fa4175905f52c0696ae92eb53b21a6ce4) Thanks [@chillenious](https://github.com/chillenious)! - Vendor the lodash helper surface through `@pie-element/shared-lodash` so browser ESM output no longer depends on runtime lodash or lodash-es resolution.
  
  Replace `@pie-lib/config-ui`'s tiny `mathjs` fraction-to-number usage with a generated local helper, while keeping `mathjs@^15.2.0` for packages such as `@pie-element/number-line` that use the broader math surface.
- Updated dependencies [[`29d19da`](https://github.com/pie-framework/pie-elements-ng/commit/29d19daf732eb4cff629084534cdbf0d27f0acb1), [`509caf6`](https://github.com/pie-framework/pie-elements-ng/commit/509caf638617921bb62037b4e0d5d69b5bdca37d), [`5ca8ec1`](https://github.com/pie-framework/pie-elements-ng/commit/5ca8ec140ac4b115c8d11cb783d856be42f3de7b), [`b34750c`](https://github.com/pie-framework/pie-elements-ng/commit/b34750cda5fb9ba30b844a8fe646bb0f91f1f50a), [`e6ef621`](https://github.com/pie-framework/pie-elements-ng/commit/e6ef621171a160d8bbcbf6972a454f68e155548a), [`0e9882f`](https://github.com/pie-framework/pie-elements-ng/commit/0e9882f4e6eafae3e6fe39ffe40406422144e47f), [`d6e12a5`](https://github.com/pie-framework/pie-elements-ng/commit/d6e12a5e47e15a93507d7ef5a9eeeee02f230229), [`7cae8f9`](https://github.com/pie-framework/pie-elements-ng/commit/7cae8f985f8932ee3b6b1df8addec177405ad0c3), [`2f26122`](https://github.com/pie-framework/pie-elements-ng/commit/2f261228e302c3d8289d8f45232083e6fc73c5ae), [`285c07c`](https://github.com/pie-framework/pie-elements-ng/commit/285c07c8e426d64c63e0719f3046246068edae21), [`4fe8ce6`](https://github.com/pie-framework/pie-elements-ng/commit/4fe8ce6735adf3b7923a657bca2d94883f374111), [`4fe8ce6`](https://github.com/pie-framework/pie-elements-ng/commit/4fe8ce6735adf3b7923a657bca2d94883f374111), [`d242e4c`](https://github.com/pie-framework/pie-elements-ng/commit/d242e4cbf8f1194c5ae67689f2e3e21d5c783339), [`7abcbd2`](https://github.com/pie-framework/pie-elements-ng/commit/7abcbd20a631a99df3c58158eaee953596615633), [`7f5b63d`](https://github.com/pie-framework/pie-elements-ng/commit/7f5b63d4207ab434d313295a9cf582fc612e14ba), [`303496f`](https://github.com/pie-framework/pie-elements-ng/commit/303496f4da5b06cdf479ee4f184b07200bf34b53), [`6ed08c4`](https://github.com/pie-framework/pie-elements-ng/commit/6ed08c43bbfd26b6bcc34f50e0e6760ec02fe704), [`80e386a`](https://github.com/pie-framework/pie-elements-ng/commit/80e386ac213e0ed6e19168fa12d9e9e08e64c0b6), [`1ecdcf5`](https://github.com/pie-framework/pie-elements-ng/commit/1ecdcf5e66d6f87e4bdfeea54b1228c00bd01ac9), [`24caee6`](https://github.com/pie-framework/pie-elements-ng/commit/24caee65b3f6bc3ae0c0682da71b1ee01f160fb4), [`24caee6`](https://github.com/pie-framework/pie-elements-ng/commit/24caee65b3f6bc3ae0c0682da71b1ee01f160fb4), [`3e7bed4`](https://github.com/pie-framework/pie-elements-ng/commit/3e7bed4be9c77e42f044547304dd67852b873209), [`54541e0`](https://github.com/pie-framework/pie-elements-ng/commit/54541e041f18eeb625b517d95387e05102ce3e02), [`8c16787`](https://github.com/pie-framework/pie-elements-ng/commit/8c167879921c21939d2f93561d462a27d77b2b27), [`b6ef8b1`](https://github.com/pie-framework/pie-elements-ng/commit/b6ef8b1c432787df49293b9271b4bace5cd60d50), [`3bad6b6`](https://github.com/pie-framework/pie-elements-ng/commit/3bad6b6d27789a9c7d165d465f4846ce6d97d651), [`cd1f4f9`](https://github.com/pie-framework/pie-elements-ng/commit/cd1f4f9c26d72be0a486ab17d8d56ba529056755), [`ed2cbd6`](https://github.com/pie-framework/pie-elements-ng/commit/ed2cbd602546d5baf3c3181d318ae8c7b04bd608), [`c96fae3`](https://github.com/pie-framework/pie-elements-ng/commit/c96fae3a1d7ce9c94eada8d1ec7659e50bb26ec3), [`a4c6279`](https://github.com/pie-framework/pie-elements-ng/commit/a4c6279fa4175905f52c0696ae92eb53b21a6ce4)]:
  - @pie-lib/drag@5.0.0
  - @pie-lib/render-ui@8.0.0
  - @pie-element/shared-controller-utils@0.1.1
  - @pie-lib/correct-answer-toggle@5.0.0
  - @pie-element/shared-math-rendering-mathjax@0.1.1
  - @pie-element/shared-lodash@0.1.1
  - @pie-element/shared-player-events@0.1.1
  - @pie-element/shared-feedback@0.1.1

## 7.1.2-next.31

### Patch Changes

- @pie-element/shared-controller-utils@0.1.1-next.8

## 7.1.2-next.30

### Patch Changes

- cd1f4f9: When a page installs the adapter's own `renderMath` as its math renderer, at `window['@pie-lib/math-rendering']` or, for elements inside `<pie-print>`, at `window.renderMath`, the adapter now typesets with its own MathJax. It previously called itself without end, which overflowed the stack or hung the page.
- Updated dependencies [cd1f4f9]
  - @pie-element/shared-math-rendering-mathjax@0.1.1-next.8
  - @pie-lib/drag@4.1.0-next.54
  - @pie-lib/render-ui@6.2.0-next.53
  - @pie-lib/correct-answer-toggle@5.0.0-next.56

## 7.1.2-next.29

### Patch Changes

- 3bad6b6: Print modules rendered by the `@pie-framework/pie-print` print player typeset their math through that player's renderer, waiting up to 10 seconds while the player imports it. Math previously stayed untypeset there, because the element's MathJax 4 does not start on a page that already holds the player's MathJax 3.
- Updated dependencies [3bad6b6]
  - @pie-element/shared-math-rendering-mathjax@0.1.1-next.7
  - @pie-lib/drag@4.1.0-next.53
  - @pie-lib/render-ui@6.2.0-next.52
  - @pie-lib/correct-answer-toggle@5.0.0-next.55

## 7.1.2-next.28

### Patch Changes

- Updated dependencies [c96fae3]
  - @pie-lib/render-ui@6.2.0-next.51
  - @pie-lib/correct-answer-toggle@5.0.0-next.54
  - @pie-lib/drag@4.1.0-next.52

## 7.1.2-next.27

### Patch Changes

- @pie-element/shared-controller-utils@0.1.1-next.7

## 7.1.2-next.26

### Patch Changes

- define and enforce packaging contracts PIE-626
- Publish corrected React element next prereleases from stable npm baselines.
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
- Sync upstream drag fixes, visx v4, tiptap and number-line math changes
- Fix keyboard placement: center the dragged item on its target instead of top-aligning it there, which let the item bleed into a neighbouring target and register the wrong drop; and correct the placement-ordering Tab cycle (PIE-803, PIE-963, PIE-964)
- Skip empty response areas in the native Tab order, and move focus to the destination tile after a move (PIE-996)
- Element packages export `./package.json` and accept React 18.2 or 19 as peers, and the React libraries they use accept React 19. `@emotion/style` and `@pie-lib/test-utils` are gone from runtime dependencies. Multiple choice dispatches `session-changed` when the student answers and no longer when its session is set, and EBSR's session holds a part's answer as soon as the part records it. MathJax initializes once per page, and `PieUpdateSession` types the `updateSession(id, element, properties)` call controllers make.
- Merge pull request #131 from pie-framework/dependabot/bun/vitejs/plugin-react-6.1.1
- Where no player renderer is installed on the page, as under `strategy="esm"`, elements load MathJax 4.1.3 (`tex-mml-chtml.js` on jsDelivr unless `srcUrl` overrides it) once per page, on the first render, and typeset just the element they render once MathJax has started; host page text is no longer typeset, and a MathJax the page loads itself is used as the page configured it. As under IIFE, single `$…$` stays text unless the page sets `window['@pie-lib/math-rendering@2'] = { opts: { useSingleDollar: true } }`, `\abs` is defined, and math carries hidden MathML for screen readers with no tab stops and no generated speech. No speech worker starts, so no `worker-src blob:` CSP entry is needed.
- MathJax starts loading on the first render whatever the element holds, so math that appears later does not wait on the download. Renders without math return without waiting on it.
- The instructor role no longer locks the choice order, as in pie-elements: an instructor sees the order stored in the session, and a session with none gets a new shuffle, saved as for a student. inline-dropdown still shows an instructor the authored order in view and evaluate mode while choice rationales are enabled. A host that wants the authored order sets `env['@pie-element'].lockChoiceOrder`. (PIE-714)
- The shuffled choice order is saved through `updateSession`, so the next render shows the same order. These elements shuffle each part separately and never saved the result, so every render shuffled again.
- The `./browser/*` exports declare `types`, pointing at the declarations of the matching `./delivery`, `./author`, `./controller` and `./print` entries.
- Elements declare React and React DOM as dependencies only. The React peer they also declared let pnpm and yarn bind an element to the host's React; each element now runs on the React 18 it installs.
- Keep MathJax 4 output intact on pages that also run MathJax 3: typeset output carries no `data-latex` attributes, and the MathJax the adapter loads writes its styles to `<style id="PIE-MJX-CHTML-styles">`. Such pages remain unsupported; the adapter logs one `console.error` naming the conflict and dispatches `pie-mathjax-version-conflict` on `window` for each condition it detects (exported as `MATHJAX_CONFLICT_EVENT`).
- Fix `dist/index.iife.js`, which threw on load (`Cannot read properties of null (reading 'isRequired')`) and never defined its global or element. The `prop-types` and `debug` stand-ins in the IIFE build now match the real packages' production behaviour.
- b6ef8b1: Element math rendered through a player's MathJax 3 renderer, as on `iife` pages, no longer logs an unsupported-page `console.error` or dispatches `pie-mathjax-version-conflict`. The adapter still reports MathJax 4 meeting MathJax 3.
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
- Updated dependencies [b6ef8b1]
- Updated dependencies
- Updated dependencies
  - @pie-element/shared-controller-utils@0.1.1-next.6
  - @pie-lib/correct-answer-toggle@5.0.0-next.53
  - @pie-lib/drag@4.1.0-next.51
  - @pie-lib/render-ui@6.2.0-next.50
  - @pie-element/shared-math-rendering-mathjax@0.1.1-next.6
  - @pie-element/shared-lodash@0.1.1-next.3
  - @pie-element/shared-player-events@0.1.1-next.3
  - @pie-element/shared-feedback@0.1.1-next.1

## 7.1.2-next.25

### Patch Changes

- 54541e0: Keep MathJax 4 output intact on pages that also run MathJax 3: typeset output carries no `data-latex` attributes, and the MathJax the adapter loads writes its styles to `<style id="PIE-MJX-CHTML-styles">`. Such pages remain unsupported; the adapter logs one `console.error` naming the conflict and dispatches `pie-mathjax-version-conflict` on `window` for each condition it detects (exported as `MATHJAX_CONFLICT_EVENT`).
- Updated dependencies [54541e0]
  - @pie-element/shared-math-rendering-mathjax@0.1.1-next.5
  - @pie-lib/drag@4.1.0-next.50
  - @pie-lib/render-ui@6.2.0-next.49
  - @pie-lib/correct-answer-toggle@5.0.0-next.52

## 7.1.2-next.24

### Patch Changes

- 269257a: Elements declare React and React DOM as dependencies only. The React peer they also declared let pnpm and yarn bind an element to the host's React; each element now runs on the React 18 it installs.

## 7.1.2-next.23

### Patch Changes

- Updated dependencies
  - @pie-lib/drag@4.1.0-next.49

## 7.1.2-next.22

### Patch Changes

- 76a2592: Fix `dist/index.iife.js`, which threw on load (`Cannot read properties of null (reading 'isRequired')`) and never defined its global or element. The `prop-types` and `debug` stand-ins in the IIFE build now match the real packages' production behaviour.
  - @pie-lib/correct-answer-toggle@5.0.0-next.51

## 7.1.2-next.21

### Patch Changes

- 80e386a: MathJax starts loading on the first render whatever the element holds, so math that appears later does not wait on the download. Renders without math return without waiting on it.
- Updated dependencies [80e386a]
  - @pie-element/shared-math-rendering-mathjax@0.1.1-next.4
  - @pie-lib/drag@4.1.0-next.48
  - @pie-lib/render-ui@6.2.0-next.48
  - @pie-lib/correct-answer-toggle@5.0.0-next.50

## 7.1.2-next.20

### Patch Changes

- 1ecdcf5: The instructor role no longer locks the choice order, as in pie-elements: an instructor sees the order stored in the session, and a session with none gets a new shuffle, saved as for a student. inline-dropdown still shows an instructor the authored order in view and evaluate mode while choice rationales are enabled. A host that wants the authored order sets `env['@pie-element'].lockChoiceOrder`. (PIE-714)
- 24caee6: The shuffled choice order is saved through `updateSession`, so the next render shows the same order. These elements shuffle each part separately and never saved the result, so every render shuffled again.
- Updated dependencies [1ecdcf5]
- Updated dependencies [24caee6]
- Updated dependencies [24caee6]
  - @pie-element/shared-controller-utils@0.1.1-next.5

## 7.1.2-next.19

### Patch Changes

- 6ed08c4: Where no player renderer is installed on the page, as under `strategy="esm"`, elements load MathJax 4.1.3 (`tex-mml-chtml.js` on jsDelivr unless `srcUrl` overrides it) once per page, only for content that holds math, and typeset just the element they render once MathJax has started; host page text is no longer typeset, and a MathJax the page loads itself is used as the page configured it. As under IIFE, single `$…$` stays text unless the page sets `window['@pie-lib/math-rendering@2'] = { opts: { useSingleDollar: true } }`, `\abs` is defined, and math carries hidden MathML for screen readers with no tab stops and no generated speech. No speech worker starts, so no `worker-src blob:` CSP entry is needed.
- f64aeac: The `./browser/*` exports declare `types`, pointing at the declarations of the matching `./delivery`, `./author`, `./controller` and `./print` entries.
- Updated dependencies [6ed08c4]
- Updated dependencies
  - @pie-element/shared-math-rendering-mathjax@0.1.1-next.3
  - @pie-element/shared-player-events@0.1.1-next.2
  - @pie-lib/drag@4.1.0-next.47
  - @pie-lib/render-ui@6.2.0-next.47
  - @pie-element/shared-controller-utils@0.1.1-next.4
  - @pie-lib/correct-answer-toggle@5.0.0-next.49

## 7.1.2-next.18

### Patch Changes

- 7abcbd2: Element packages export `./package.json` and accept React 18.2 or 19 as peers, and the React libraries they use accept React 19. `@emotion/style` and `@pie-lib/test-utils` are gone from runtime dependencies. Multiple choice dispatches `session-changed` when the student answers and no longer when its session is set, and EBSR's session holds a part's answer as soon as the part records it. MathJax initializes once per page, and `PieUpdateSession` types the `updateSession(id, element, properties)` call controllers make.
- Updated dependencies [7abcbd2]
  - @pie-element/shared-controller-utils@0.1.1-next.3
  - @pie-element/shared-math-rendering-mathjax@0.1.1-next.2
  - @pie-lib/correct-answer-toggle@5.0.0-next.48
  - @pie-lib/drag@4.1.0-next.46
  - @pie-lib/render-ui@6.2.0-next.46

## 7.1.2-next.17

### Patch Changes

- Updated dependencies
  - @pie-element/shared-feedback@0.1.1-next.0
  - @pie-element/shared-math-rendering-mathjax@0.1.1-next.1
  - @pie-element/shared-player-events@0.1.1-next.1
  - @pie-lib/drag@4.1.0-next.45
  - @pie-lib/render-ui@6.2.0-next.45
  - @pie-lib/correct-answer-toggle@5.0.0-next.47

## 7.1.2-next.16

### Patch Changes

- Updated dependencies [d242e4c]
  - @pie-element/shared-lodash@0.1.1-next.2
  - @pie-lib/correct-answer-toggle@5.0.0-next.46
  - @pie-lib/drag@4.1.0-next.44
  - @pie-lib/render-ui@6.2.0-next.44

## 7.1.2-next.15

### Patch Changes

- Merge pull request #131 from pie-framework/dependabot/bun/vitejs/plugin-react-6.1.1
- Updated dependencies
  - @pie-lib/correct-answer-toggle@5.0.0-next.45
  - @pie-lib/drag@4.1.0-next.43
  - @pie-lib/render-ui@6.2.0-next.43

## 7.1.2-next.14

### Patch Changes

- @pie-lib/correct-answer-toggle@5.0.0-next.44

## 7.1.2-next.13

### Patch Changes

- @pie-lib/correct-answer-toggle@5.0.0-next.43

## 7.1.2-next.12

### Patch Changes

- 4fe8ce6: Skip empty response areas in the native Tab order, and move focus to the destination tile after a move (PIE-996)
- Updated dependencies [2f26122]
- Updated dependencies [4fe8ce6]
- Updated dependencies [4fe8ce6]
  - @pie-lib/render-ui@6.2.0-next.42
  - @pie-lib/drag@4.1.0-next.42
  - @pie-lib/correct-answer-toggle@5.0.0-next.42

## 7.1.2-next.11

### Patch Changes

- Updated dependencies [285c07c]
  - @pie-element/shared-player-events@0.1.1-next.0

## 7.1.2-next.10

### Patch Changes

- Updated dependencies [ed2cbd6]
  - @pie-lib/correct-answer-toggle@5.0.0-next.41
  - @pie-lib/render-ui@6.2.0-next.41
  - @pie-lib/drag@4.1.0-next.41

## 7.1.2-next.9

### Patch Changes

- 7cae8f9: Fix keyboard placement: center the dragged item on its target instead of top-aligning it there, which let the item bleed into a neighbouring target and register the wrong drop; and correct the placement-ordering Tab cycle (PIE-803, PIE-963, PIE-964)
- Updated dependencies [7cae8f9]
  - @pie-lib/drag@4.1.0-next.40
  - @pie-lib/render-ui@6.2.0-next.40
  - @pie-lib/correct-answer-toggle@4.0.3-next.40

## 7.1.2-next.8

### Patch Changes

- 425feaf: Sync upstream drag fixes, visx v4, tiptap and number-line math changes

## 7.1.2-next.7

### Patch Changes

- a644ec3: Declare react and react-dom as installable dependencies pinned to the browser ESM shared version (18.2.0), not peer-only. Legacy webpack bundlers install dependencies and never peers, so peer-only React left node_modules/react absent and every @mui/@emotion/@dnd-kit peer failed to resolve. Bundle output is unchanged - React stays external in every build.

## 7.1.2-next.6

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
  - @pie-lib/render-ui@6.1.1-next.39
  - @pie-element/shared-controller-utils@0.1.1-next.2
  - @pie-lib/correct-answer-toggle@4.0.3-next.39
  - @pie-lib/drag@4.0.3-next.39

## 7.1.2-next.5

### Patch Changes

- Updated dependencies
  - @pie-element/shared-lodash@0.1.1-next.1
  - @pie-lib/correct-answer-toggle@4.0.3-next.38
  - @pie-lib/drag@4.0.3-next.38
  - @pie-lib/render-ui@6.1.1-next.38

## 7.1.2-next.4

### Patch Changes

- Trigger another prerelease patch for all PIE element packages.

## 7.1.2-next.3

### Patch Changes

- Trigger the next prerelease patch for all PIE element packages.

## 7.1.2-next.2

### Patch Changes

- Updated dependencies
  - @pie-element/shared-math-rendering-mathjax@0.1.1-next.0
  - @pie-lib/drag@4.0.3-next.37
  - @pie-lib/render-ui@6.1.1-next.37
  - @pie-lib/correct-answer-toggle@4.0.3-next.37

## 7.1.2-next.1

### Patch Changes

- Prepare all PIE element packages for the next prerelease patch wave
- a4c6279: Vendor the lodash helper surface through `@pie-element/shared-lodash` so browser ESM output no longer depends on runtime lodash or lodash-es resolution.

  Replace `@pie-lib/config-ui`'s tiny `mathjs` fraction-to-number usage with a generated local helper, while keeping `mathjs@^15.2.0` for packages such as `@pie-element/number-line` that use the broader math surface.

- Updated dependencies [a4c6279]
  - @pie-element/shared-lodash@0.1.1-next.0
  - @pie-lib/correct-answer-toggle@4.0.3-next.0
  - @pie-lib/drag@4.0.3-next.0
  - @pie-lib/render-ui@6.1.1-next.0

## 7.1.2-next.0

### Patch Changes

- Publish corrected React element next prereleases from stable npm baselines.

## 7.1.1-next.0

### Patch Changes

- 33d27e0: define and enforce packaging contracts PIE-626

## 7.1.1-next.0

### Patch Changes

- Updated dependencies [b34750c]
  - @pie-lib/correct-answer-toggle@4.0.3-next.0
  - @pie-lib/drag@4.0.3-next.0
  - @pie-lib/render-ui@6.1.1-next.0

## 7.1.1-next.1

### Patch Changes

- Updated dependencies [5ca8ec1]
  - @pie-element/shared-controller-utils@0.1.1-next.1

## 7.1.1-next.0

### Patch Changes

- Updated dependencies [509caf6]
  - @pie-element/shared-controller-utils@0.1.1-next.0
