# @pie-lib/mask-markup

## 4.2.4

### Patch Changes

- [#809](https://github.com/pie-framework/pie-elements-ng/pull/809) [`c2fb9ec`](https://github.com/pie-framework/pie-elements-ng/commit/c2fb9ec078a1583b092dc375e297ebc29d9a50d3) Thanks [@arimieandreea](https://github.com/arimieandreea)! - VoiceOver in Safari now says what the drag elements announce: that a choice is selected, which drop area it is over, and what a drop did (PIE-1023). The shared live region empties itself 100 ms after each message, which was before VoiceOver in Safari came to read it, so these messages were never said there. In Safari and other WebKit browsers (every browser on iOS and iPadOS) each message now stays 1.5 seconds before the region empties, still too short for a screen reader reading down the page to find it there later. Other browsers keep 100 ms, as before. In categorize, after a keyboard drop the answer choice that landed now takes focus 150 ms later in WebKit: given it at once, VoiceOver there often stayed on the choice that had gone and said nothing of the drop. VoiceOver may say "web content" just before the result. Other browsers move focus at once, as before. `@pie-lib/drag` exports the check as `isWebKit`, with `announcementClearMs` and `WEBKIT_ANNOUNCEMENT_CLEAR_MS`.

- [#817](https://github.com/pie-framework/pie-elements-ng/pull/817) [`881d7dc`](https://github.com/pie-framework/pie-elements-ng/commit/881d7dc8912e62e1a7d6d6bf03a0a6852f84b6c9) Thanks [@chillenious](https://github.com/chillenious)! - Drag in the blank, categorize, image cloze association and match list declare the AfA PNP 3.0 `answer-masking` support (`static pieSupports`) and supply their choices through `pieSupportTargets('answer-masking')`, so a PIE toolkit offers them the answer eliminator (PIE-1814). A host that places the eliminator gets it on these elements too; `tools.providers.answerEliminator.elements` limits it to the elements the host lists, such as `["multiple-choice"]`. As in Learnosity's Response Masking, the learner masks choices in the pool, and while the eliminator's masking mode is on nothing can be dragged, placed or moved, placed answers included. An eliminated choice can be neither dragged nor selected until it is restored; a selected choice that is blocked is put down, and the learner is told, and a drag already under way when its choice is blocked drops nothing. A pool choice's target id is its choice's id; image cloze association's choices have none, so it uses the choice's position in the model. `@pie-lib/drag` exports `answerMaskingTargets`, `placedAnswerMaskingId` and the `data-answer-masking-id`, `data-answer-masking-placed` and `data-answer-masking-content` attributes it reads, and `@pie-lib/mask-markup`'s `DragInTheBlank` takes `eliminatedChoices`. `draggableAttributes` no longer describes a disabled draggable by the instructions for picking it up.

- [#817](https://github.com/pie-framework/pie-elements-ng/pull/817) [`c2e3154`](https://github.com/pie-framework/pie-elements-ng/commit/c2e31544c1a71deae9f0068a61ff25d87a9c07f1) Thanks [@chillenious](https://github.com/chillenious)! - Drag in the blank, categorize, image cloze association and match list name a masked choice's tile with the answer eliminator's wording for its state, such as "(masked)", as a masked multiple-choice option is named (PIE-1822). Each answer-masking target takes the wording through `setEliminatedText`; a tile named by its content takes it as hidden text. While the eliminator's masking mode is on, which it tells the element through `pieSupportMode('answer-masking', active)`, an empty blank, category or response area reports `aria-disabled`. Both need an eliminator that calls them; with an earlier one a masked tile is named as before. `@pie-lib/drag`'s `answerMaskingTargets` takes `eliminatedText` and it exports `withEliminatedText` and `EliminatedText`; `@pie-lib/mask-markup`'s `DragInTheBlank` takes `eliminatedText` and `maskingMode`.

- [#835](https://github.com/pie-framework/pie-elements-ng/pull/835) [`26f9685`](https://github.com/pie-framework/pie-elements-ng/commit/26f9685d7009682d119ac9cea80b444d55ddff7c) Thanks [@dependabot](https://github.com/apps/dependabot)! - chore(deps)(deps-dev): bump vite from 8.4.1 to 8.4.2

- [#841](https://github.com/pie-framework/pie-elements-ng/pull/841) [`65822b6`](https://github.com/pie-framework/pie-elements-ng/commit/65822b644f6664f68b35f84acbe9bc66ec272809) Thanks [@PatriciaRomaniuc](https://github.com/PatriciaRomaniuc)! - fix(mask-markup): skip a drag-in-the-blank image choice without alt text and name it by its position (PIE-1800)

- [#850](https://github.com/pie-framework/pie-elements-ng/pull/850) [`321859b`](https://github.com/pie-framework/pie-elements-ng/commit/321859bab1219570640c32e751ed43b4f9f5ea9e) Thanks [@PatriciaRomaniuc](https://github.com/PatriciaRomaniuc)! - fix(render-ui, mask-markup): let table cells keep the alignment their table or row sets (PIE-1847)
- Updated dependencies [[`c2fb9ec`](https://github.com/pie-framework/pie-elements-ng/commit/c2fb9ec078a1583b092dc375e297ebc29d9a50d3), [`881d7dc`](https://github.com/pie-framework/pie-elements-ng/commit/881d7dc8912e62e1a7d6d6bf03a0a6852f84b6c9), [`c2e3154`](https://github.com/pie-framework/pie-elements-ng/commit/c2e31544c1a71deae9f0068a61ff25d87a9c07f1), [`cd89359`](https://github.com/pie-framework/pie-elements-ng/commit/cd8935934e73f31f095f81eceb59c8ef78844399), [`a55c24f`](https://github.com/pie-framework/pie-elements-ng/commit/a55c24ffd72c3aa7833ec0faaf3616423789808b), [`eccaacc`](https://github.com/pie-framework/pie-elements-ng/commit/eccaacc198076bdcf207c515a9411598a4db7b5c), [`6280717`](https://github.com/pie-framework/pie-elements-ng/commit/6280717892096c93d6799abfead04c00e5eeaaec), [`2244e5e`](https://github.com/pie-framework/pie-elements-ng/commit/2244e5e0310b038058ee03cee692d9c1801dfb1b), [`56837d1`](https://github.com/pie-framework/pie-elements-ng/commit/56837d1ca4f946904041d97dcf5889b36af14454), [`578f698`](https://github.com/pie-framework/pie-elements-ng/commit/578f69881b8b5f8d7d217f4c61408cd81caeb208), [`0857e62`](https://github.com/pie-framework/pie-elements-ng/commit/0857e62c30633323c5b12de9950b08fbfc411921), [`323fd89`](https://github.com/pie-framework/pie-elements-ng/commit/323fd89b79b02baef84cfb342ac7bdab998038dd)]:
  - @pie-lib/drag@5.0.14
  - @pie-element/shared-math-rendering-mathjax@0.1.14
  - @pie-lib/editable-html-tip-tap@3.2.3
  - @pie-lib/render-ui@8.1.3
  - @pie-element/shared-i18n@0.2.2
  - @pie-element/shared-lodash@0.1.8
  - @pie-element/shared-utils@0.1.13

## 4.2.3

### Patch Changes

- [#808](https://github.com/pie-framework/pie-elements-ng/pull/808) [`caf652a`](https://github.com/pie-framework/pie-elements-ng/commit/caf652a908a5f1252fd2f7dfa0ca86a3b9eacb1c) Thanks [@PatriciaRomaniuc](https://github.com/PatriciaRomaniuc)! - fix(theming,config-ui): set --pie-white to the page colour and --pie-black to the ink in the presets (PIE-1570)

- [#812](https://github.com/pie-framework/pie-elements-ng/pull/812) [`bfd2f99`](https://github.com/pie-framework/pie-elements-ng/commit/bfd2f99128f30dc944fabc4b97dc80aff0be9c99) Thanks [@PatriciaRomaniuc](https://github.com/PatriciaRomaniuc)! - fix(mask-markup): keep a response area's size when a choice is first held over it after rendering hidden (PIE-1790)
- Updated dependencies [[`7894535`](https://github.com/pie-framework/pie-elements-ng/commit/78945354827de1d6ea32ab572aa9526246214f95), [`a3d2e87`](https://github.com/pie-framework/pie-elements-ng/commit/a3d2e87497443f43e065859020066898ba4a64ae)]:
  - @pie-lib/drag@5.0.13
  - @pie-element/shared-utils@0.1.12
  - @pie-lib/render-ui@8.1.2
  - @pie-lib/editable-html-tip-tap@3.2.2

## 4.2.2

### Patch Changes

- [#787](https://github.com/pie-framework/pie-elements-ng/pull/787) [`d33cca8`](https://github.com/pie-framework/pie-elements-ng/commit/d33cca81ceaa1305eae7f77c1a17acd13c1304cf) Thanks [@lakatosandrei](https://github.com/lakatosandrei)! - On a touch device, a swipe that starts in the gaps of the choices pool in match-list, drag-in-the-blank and image-cloze-association scrolls the page, and a pinch over the pool zooms it (PIE-1422). `@pie-lib/drag`'s choices board no longer sets `touch-action: none` on the whole pool. The choices in it still claim the touch, so a one-finger drag of a choice places it without scrolling the page: match-list's answers already set `touch-action: none`, and drag-in-the-blank's and image-cloze-association's choices now set it themselves while they can be dragged (image-cloze-association's tiles also still prevent the touch's default). A disabled match-list answer, which cannot be dragged, now leaves the touch to the page too.

- [#788](https://github.com/pie-framework/pie-elements-ng/pull/788) [`7228c97`](https://github.com/pie-framework/pie-elements-ng/commit/7228c978694585e87028d91b8b4cb534e7f484aa) Thanks [@chillenious](https://github.com/chillenious)! - chore(deps): replace or drop small, rarely-changing dependencies PIE-1706

- [#789](https://github.com/pie-framework/pie-elements-ng/pull/789) [`550082d`](https://github.com/pie-framework/pie-elements-ng/commit/550082d34b66a640923ae14d47588fb99ead57b4) Thanks [@PatriciaRomaniuc](https://github.com/PatriciaRomaniuc)! - fix(react-elements): read colours through the color helpers, not MUI's fixed palette (PIE-1569)

- [#795](https://github.com/pie-framework/pie-elements-ng/pull/795) [`b348c14`](https://github.com/pie-framework/pie-elements-ng/commit/b348c1475174935ce8e1b508df5becf6dd7208bc) Thanks [@dependabot](https://github.com/apps/dependabot)! - chore(deps)(deps-dev): bump @vitejs/plugin-react from 6.3.0 to 6.3.1

- [#802](https://github.com/pie-framework/pie-elements-ng/pull/802) [`4694f9b`](https://github.com/pie-framework/pie-elements-ng/commit/4694f9bec25264ee74df11c604c3dea7ae4b8bff) Thanks [@chillenious](https://github.com/chillenious)! - fix(mask-markup): wrap drag-in-the-blank's side choices onto their own line in a narrow column (PIE-1773)
- Updated dependencies [[`d33cca8`](https://github.com/pie-framework/pie-elements-ng/commit/d33cca81ceaa1305eae7f77c1a17acd13c1304cf), [`f24e492`](https://github.com/pie-framework/pie-elements-ng/commit/f24e492aa90741fb1796a1e230bf1efb5c8e61db), [`d339f63`](https://github.com/pie-framework/pie-elements-ng/commit/d339f6314f4f885b5b90acd5418700a7d4f99dca), [`6c06b39`](https://github.com/pie-framework/pie-elements-ng/commit/6c06b392c77aee13c957ff2374b916355ddffbb0), [`ff6db22`](https://github.com/pie-framework/pie-elements-ng/commit/ff6db2279ac11d44fd8b5a701677879d252a7705), [`a76eef9`](https://github.com/pie-framework/pie-elements-ng/commit/a76eef9382b6bfc0ac9a3419047c4fccc6821415), [`928d805`](https://github.com/pie-framework/pie-elements-ng/commit/928d805a7d23eb5eec2b3b03e87aed3d5f0bfee8)]:
  - @pie-lib/drag@5.0.12
  - @pie-element/shared-utils@0.1.11
  - @pie-lib/editable-html-tip-tap@3.2.1
  - @pie-lib/render-ui@8.1.1
  - @pie-element/shared-math-rendering-mathjax@0.1.13
  - @pie-element/shared-i18n@0.2.1

## 4.2.1

### Patch Changes

- [#776](https://github.com/pie-framework/pie-elements-ng/pull/776) [`9b2d275`](https://github.com/pie-framework/pie-elements-ng/commit/9b2d2750878d15c9b019e2fc910930a2556455b9) Thanks [@arimieandreea](https://github.com/arimieandreea)! - Elements keep the content language and the interface language apart.
  
  Multiple choice, math inline, explicit constructed response, extended text entry, inline dropdown and passage name their region through `aria-labelledby`. It points at a hidden label marked with the interface language's `lang` and `dir`, in place of an `aria-label` on a host that carries the content language. `@pie-element/shared-i18n` adds `chromeLabelId` and `nameByChromeLabel` for this. `chromeLanguageAttributes` now always returns the served locale, `en-US` when nothing usable is requested, so chrome never inherits a content language from its host. The same marking now covers each element's hidden screen-reader heading. In multiple choice it also covers the answer-choices legend and the selection-limit messages; in math inline, the keypad instructions and the default note; in explicit constructed response, the default note; and in passage, numbered tab labels.
  
  These elements and video stimulus stamp their host's `lang` and `dir` from a new view-model field, `contentLanguage`: the item's declared language, else the player's `env.locale`. The chrome still falls back to the declared language alone, so a host that sets no interface locale renders the same text as before. That includes the editors: `@pie-lib/editable-html-tip-tap` takes an optional `chromeLanguage`, which its toolbar follows when no interface locale is published, ahead of `language`, the content language. Extended text entry passes it to the response and comment editors, and the mask's constructed-response blanks pass their interface language, so under `env.locale` alone the toolbars stay in the declared language, else `en-US`. An editor given no `chromeLanguage` labels its toolbar as before.
  
  Video stimulus reads the declared language as every element does: an item saved with `es_ES` now marks its host `es-ES`, where it marked nothing before. Video stimulus also marks `dir` beside `lang` on its stimulus root and caption, and a new video stimulus item no longer declares `language: 'en'`.

- [#760](https://github.com/pie-framework/pie-elements-ng/pull/760) [`c216707`](https://github.com/pie-framework/pie-elements-ng/commit/c216707c763cffb637f925e9e6f2d8477b41da26) Thanks [@dependabot](https://github.com/apps/dependabot)! - chore(deps)(deps-dev): bump the test-dependencies group across 1 directory with 2 updates

- [#768](https://github.com/pie-framework/pie-elements-ng/pull/768) [`4b4f178`](https://github.com/pie-framework/pie-elements-ng/commit/4b4f178222f9a5084a730a0eb3e62d0ca0ed7ede) Thanks [@dependabot](https://github.com/apps/dependabot)! - chore(deps)(deps-dev): bump vite from 8.3.8 to 8.4.0

- [#780](https://github.com/pie-framework/pie-elements-ng/pull/780) [`d347446`](https://github.com/pie-framework/pie-elements-ng/commit/d347446c5984af96a3007bacdef66adca7c72ffb) Thanks [@PatriciaRomaniuc](https://github.com/PatriciaRomaniuc)! - feat(render-ui,config-ui): give the React elements one MUI theme driven by the --pie-* tokens (PIE-1568)
- Updated dependencies [[`ef6b26b`](https://github.com/pie-framework/pie-elements-ng/commit/ef6b26bb83e82546b681c726d13dcb5f17a9684f), [`9b2d275`](https://github.com/pie-framework/pie-elements-ng/commit/9b2d2750878d15c9b019e2fc910930a2556455b9), [`56f39bd`](https://github.com/pie-framework/pie-elements-ng/commit/56f39bd47f69727607b3a5325118d3a2400d0f9e), [`56c963d`](https://github.com/pie-framework/pie-elements-ng/commit/56c963d145d353528852cb819c21ede17b7f9842), [`51dba27`](https://github.com/pie-framework/pie-elements-ng/commit/51dba27ebfde842d63f1260117f95676c3e94bbe), [`73e9b1f`](https://github.com/pie-framework/pie-elements-ng/commit/73e9b1fead4bbec7281e974347ce48ff2eab54c2), [`a864e68`](https://github.com/pie-framework/pie-elements-ng/commit/a864e68b6dc6f247e8f467058332b90d07dedddf), [`b10f82c`](https://github.com/pie-framework/pie-elements-ng/commit/b10f82c621fcef62c3c141178d5d3b5ff53c6c55)]:
  - @pie-element/shared-i18n@0.2.0
  - @pie-lib/render-ui@8.1.0
  - @pie-lib/editable-html-tip-tap@3.2.0
  - @pie-element/shared-lodash@0.1.7
  - @pie-element/shared-math-rendering-mathjax@0.1.12
  - @pie-element/shared-utils@0.1.10
  - @pie-lib/drag@5.0.11

## 4.2.0

### Minor Changes

- [#715](https://github.com/pie-framework/pie-elements-ng/pull/715) [`5c94c97`](https://github.com/pie-framework/pie-elements-ng/commit/5c94c97c149550649413443fe97e8abbce41ea16) Thanks [@andreeimiron](https://github.com/andreeimiron)! - Screen reader announcements follow the PIE-1022 drag-in-the-blank spec. After the prompt, a hidden intro gives the number of blanks and answer choices, whether choices can be reused, the keys to use and how many blanks are filled; each blank is read as empty or as holding its answer choice, and the available answer choices are counted after the template. A focused answer choice is named for the choice, and for the blank it sits in, in place of dnd-kit's "draggable". While a choice is selected, each blank and the pool is announced with what ENTER will do there, and a drop, move, removal or cancel is announced with how many blanks are filled and how many answer choices remain. An answer choice with math is read as spoken math ("pi r squared") and an image by its alt text, in its name, in a blank and in every announcement.

### Patch Changes

- [#752](https://github.com/pie-framework/pie-elements-ng/pull/752) [`779a169`](https://github.com/pie-framework/pie-elements-ng/commit/779a169d5e24f7401bb421ad49754d0a2886405f) Thanks [@PatriciaRomaniuc](https://github.com/PatriciaRomaniuc)! - Response areas written with nothing between them, such as drop zones that spell a word one letter each, sit close together, as in Learnosity (PIE-1558). Every response area took a 0.75em spacer on each side, so two that touched in the markup stood 1.5em apart. They are now 0.25em apart, which keeps their borders distinct, and a run of them is still spaced from the text around it. Response areas the markup separates with a space keep their spacing.

- [#749](https://github.com/pie-framework/pie-elements-ng/pull/749) [`bf6f9cf`](https://github.com/pie-framework/pie-elements-ng/commit/bf6f9cf1e51673a9ef0b9d95b8b13fcec9b61163) Thanks [@PatriciaRomaniuc](https://github.com/PatriciaRomaniuc)! - The answer choices come after the text in the DOM when they show below or right of it, and before it when they show above or left of it (PIE-1553). They showed below or right through a reversed flex direction, so they still came first in the DOM, and so first in the tab path, the reading order and text-to-speech, which read the choices before the sentence they complete. The flex direction is no longer reversed, and the layout on screen is unchanged.

- [#745](https://github.com/pie-framework/pie-elements-ng/pull/745) [`439e2da`](https://github.com/pie-framework/pie-elements-ng/commit/439e2da5879a62c457a904dbc4eb4e33d6292934) Thanks [@PatriciaRomaniuc](https://github.com/PatriciaRomaniuc)! - A dragged answer choice keeps its size and its text stays on one line while it is dragged (PIE-1550). The preview under the pointer had 8px less room than the choice, so it wrapped onto two lines and stood taller than the choices left in the pool. The choice left in place could wrap too: the drag held it at its size rounded to the nearest pixel, which could round down, and selecting it thickened its border. A selected choice now keeps its 1px border and draws the second pixel of its ring as an outline inside it, so selecting it by click also no longer shifts the choices beside it.
  
  A response area shows a choice held over it in full and centred, where the choice lands once placed. It showed only the first 60px, about one word, at the area's left. A choice too long for the area ends in an ellipsis, since the area keeps its size until the choice is dropped.
  
  The model schema now declares `emptyResponseAreaWidth` and `emptyResponseAreaHeight`, which the element already reads to size its response areas, so content that sets them validates.

- [#723](https://github.com/pie-framework/pie-elements-ng/pull/723) [`e17ac76`](https://github.com/pie-framework/pie-elements-ng/commit/e17ac762c36499874f200be5b2316e59536c9227) Thanks [@andreeimiron](https://github.com/andreeimiron)! - fix(drag,mask-markup,placement-ordering,match-list,categorize,image-cloze-association): tidy screen reader announcements (PIE-1547)

- [#725](https://github.com/pie-framework/pie-elements-ng/pull/725) [`0179f77`](https://github.com/pie-framework/pie-elements-ng/commit/0179f77af5f5ff71c98cf990ebdca043a64b2000) Thanks [@dependabot](https://github.com/apps/dependabot)! - chore(deps)(deps): bump the test-dependencies group across 1 directory with 3 updates

- [#731](https://github.com/pie-framework/pie-elements-ng/pull/731) [`a6fdb77`](https://github.com/pie-framework/pie-elements-ng/commit/a6fdb77fbccdf1f16e0edd988323767982cb86a6) Thanks [@dependabot](https://github.com/apps/dependabot)! - chore(deps)(deps): bump @testing-library/jest-dom from 7.0.1 to 8.0.0

- [#742](https://github.com/pie-framework/pie-elements-ng/pull/742) [`79420fb`](https://github.com/pie-framework/pie-elements-ng/commit/79420fb2f3b4c5f9fdae40fba909b1d8e9cb8acb) Thanks [@chillenious](https://github.com/chillenious)! - Dragged choices drop without animating when the reader's system asks for reduced motion (PIE-1563): every drag overlay takes its drop animation from `motionSafeDropAnimation` in `@pie-lib/drag`. The graphing circle's drawing outline rests at its pulse's peak opacity when the pulse stops.
- Updated dependencies [[`758ed46`](https://github.com/pie-framework/pie-elements-ng/commit/758ed4698ec9866774a08e2a650a2c79f1713b7b), [`bca8766`](https://github.com/pie-framework/pie-elements-ng/commit/bca8766bb7d3d64ea323b3d8a8dc4e643f8e723f), [`b374f1d`](https://github.com/pie-framework/pie-elements-ng/commit/b374f1d429e17ffa530d9a3c42f30c6f04357d7a), [`9d45dff`](https://github.com/pie-framework/pie-elements-ng/commit/9d45dff4b2af6b91295df3afa9f5d476701a4d50), [`c70c18f`](https://github.com/pie-framework/pie-elements-ng/commit/c70c18fbc6db7cbe47cf30b944cd27166fa0cad8), [`4cd6edd`](https://github.com/pie-framework/pie-elements-ng/commit/4cd6edd6c287992d1154d9247417e5498d2ea821), [`28d3d30`](https://github.com/pie-framework/pie-elements-ng/commit/28d3d3073a92041963b7b9a49574922c02f56bd8), [`a974a6f`](https://github.com/pie-framework/pie-elements-ng/commit/a974a6fb251d69dd309623cd5479b26669c411b0), [`79420fb`](https://github.com/pie-framework/pie-elements-ng/commit/79420fb2f3b4c5f9fdae40fba909b1d8e9cb8acb)]:
  - @pie-element/shared-utils@0.1.9
  - @pie-lib/drag@5.0.10
  - @pie-element/shared-i18n@0.1.5
  - @pie-element/shared-lodash@0.1.6
  - @pie-element/shared-math-rendering-mathjax@0.1.11
  - @pie-lib/editable-html-tip-tap@3.1.5
  - @pie-lib/render-ui@8.0.10

## 4.1.4

### Patch Changes

- [#718](https://github.com/pie-framework/pie-elements-ng/pull/718) [`32d8334`](https://github.com/pie-framework/pie-elements-ng/commit/32d83340a0939d588bea7ab6297964ac68665821) Thanks [@chillenious](https://github.com/chillenious)! - chore: bump Kit, DaisyUI and Vite, share the IIFE and resolver configs, fix the dev:demo port lock
- Updated dependencies [[`5d5d6ab`](https://github.com/pie-framework/pie-elements-ng/commit/5d5d6abcdf7d12a03700d47d6744b404bd6187d3)]:
  - @pie-element/shared-i18n@0.1.4
  - @pie-element/shared-lodash@0.1.5
  - @pie-element/shared-math-rendering-mathjax@0.1.10
  - @pie-element/shared-utils@0.1.8
  - @pie-lib/drag@5.0.9
  - @pie-lib/editable-html-tip-tap@3.1.4
  - @pie-lib/render-ui@8.0.9

## 4.1.3

### Patch Changes

- [#630](https://github.com/pie-framework/pie-elements-ng/pull/630) [`6cde23a`](https://github.com/pie-framework/pie-elements-ng/commit/6cde23a3a85ba83eb17c0ea4b7d8b710e884a192) Thanks [@chillenious](https://github.com/chillenious)! - The response, blank and dropdown names, the selectable-text group and its markings, and the graph and chart names, descriptions, toolbars, legends and label inputs now ship in fourteen interface languages and still follow the item's `language`. A language whose catalog has not loaded yet shows English for one frame, then switches. Numbers in graph and chart descriptions are written in the language's own format.

- [#635](https://github.com/pie-framework/pie-elements-ng/pull/635) [`dda73a6`](https://github.com/pie-framework/pie-elements-ng/commit/dda73a6124deccb371b9b93ab9c515495e1e7f35) Thanks [@chillenious](https://github.com/chillenious)! - complex-rubric passes the item's `language` to its embedded rubric unless that rubric declares its own. `@pie-element/shared-i18n` exports `authoredOrDefault`, which the alternates notes now share; a stored default with non-breaking spaces also counts as no note. `ConstructedResponse` in `@pie-lib/mask-markup` names its blanks in `language` and marks their text in the new `contentLanguage`, so explicit-constructed-response's blank names follow the interface locale. `@pie-lib/editable-html-tip-tap` labels its toolbar in the published interface locale, else its `language`.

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
- Updated dependencies [[`7ef03df`](https://github.com/pie-framework/pie-elements-ng/commit/7ef03dff834d80f56305af5f8e09c153af32b62b), [`83ca35e`](https://github.com/pie-framework/pie-elements-ng/commit/83ca35e55d19a15920960c6cc3dd8eebbbd718d4), [`ef6f5d9`](https://github.com/pie-framework/pie-elements-ng/commit/ef6f5d9c3ae4733ff70e4f056f1b524e62553f87), [`c6d745b`](https://github.com/pie-framework/pie-elements-ng/commit/c6d745b2e3216502c4488bd1504771f04a095206), [`dda73a6`](https://github.com/pie-framework/pie-elements-ng/commit/dda73a6124deccb371b9b93ab9c515495e1e7f35), [`c16bda2`](https://github.com/pie-framework/pie-elements-ng/commit/c16bda219ae96974e60e6e747809b1481c01bee8), [`c9ddebe`](https://github.com/pie-framework/pie-elements-ng/commit/c9ddebe12ab58d1d1c98a27f09aeca7005464253), [`b93d1e1`](https://github.com/pie-framework/pie-elements-ng/commit/b93d1e1d4d775938abc5d51df0529d6f7fd88aa3), [`8f90c30`](https://github.com/pie-framework/pie-elements-ng/commit/8f90c30d2149d0070c660208729d0cb506ebdc26), [`8574fb0`](https://github.com/pie-framework/pie-elements-ng/commit/8574fb0be686830c9e67c15931dd114d349cd357), [`5be734a`](https://github.com/pie-framework/pie-elements-ng/commit/5be734ab5041b69fe3b2b0f984fcb7ea00ebb428), [`3d364e6`](https://github.com/pie-framework/pie-elements-ng/commit/3d364e651386bd5ec5c03c0cbac9800dbed51ea8), [`6ac2b66`](https://github.com/pie-framework/pie-elements-ng/commit/6ac2b6616b4c49333cf0aee02d08d89b453a73cd), [`5479c19`](https://github.com/pie-framework/pie-elements-ng/commit/5479c19523118e69286e8dc8d142eb183edbdf2b), [`2a1c76f`](https://github.com/pie-framework/pie-elements-ng/commit/2a1c76f514ca7f96448032b5a9a05a3363f7aab6), [`b0cf3ee`](https://github.com/pie-framework/pie-elements-ng/commit/b0cf3ee97bb6bce681b4aa080e5e613d49b0d9b5), [`2867c08`](https://github.com/pie-framework/pie-elements-ng/commit/2867c082419e42a211067959be12d8e310403e2e), [`56815e9`](https://github.com/pie-framework/pie-elements-ng/commit/56815e989a915ee488f53127558eb3c2f2cdff55), [`d72e661`](https://github.com/pie-framework/pie-elements-ng/commit/d72e6613edc3bccfa6a08fca9fa4e1131bed1c3d), [`85b7459`](https://github.com/pie-framework/pie-elements-ng/commit/85b7459adb3f4cd4a16dea431e125564836897de), [`d1b289a`](https://github.com/pie-framework/pie-elements-ng/commit/d1b289aab510f096acd4c4e72d6295e47e4ae6dd), [`dad2ab7`](https://github.com/pie-framework/pie-elements-ng/commit/dad2ab753822922fd39bcd1dccc0ec260666892f), [`8c2f4b2`](https://github.com/pie-framework/pie-elements-ng/commit/8c2f4b2d2dc6c0565da0d78b27d76d3c2091217f), [`c7c7bd4`](https://github.com/pie-framework/pie-elements-ng/commit/c7c7bd4b475feca995456ecb80ad3d1f4df80fc1), [`ba356b8`](https://github.com/pie-framework/pie-elements-ng/commit/ba356b834b71ac81b5d54d856f3af35b4c5dd3e9), [`1a8c0d5`](https://github.com/pie-framework/pie-elements-ng/commit/1a8c0d547e56ab4078f7a399c8667325d3db1dcd), [`23ff76a`](https://github.com/pie-framework/pie-elements-ng/commit/23ff76ae0604fe93b4b4f0f2929238a1d7d3774e), [`a9c801f`](https://github.com/pie-framework/pie-elements-ng/commit/a9c801f65bd099524f6f8da9612e334967e70b4b), [`ba9faca`](https://github.com/pie-framework/pie-elements-ng/commit/ba9facaa40cce2266b5357e137f83108101f346d), [`f953c48`](https://github.com/pie-framework/pie-elements-ng/commit/f953c485c93a9ecdedc7f2fa42a01b9a4af0b72f), [`1f9a93f`](https://github.com/pie-framework/pie-elements-ng/commit/1f9a93f3e43c01c1c30fc811152b87a601888fa3), [`5314efa`](https://github.com/pie-framework/pie-elements-ng/commit/5314efacd01cac72358aceaaf157ed60d7c511f0), [`37be6b8`](https://github.com/pie-framework/pie-elements-ng/commit/37be6b84f1a50dcf53f6df9dccce05fd58d54c60), [`d18d9e7`](https://github.com/pie-framework/pie-elements-ng/commit/d18d9e72bb88dc5911cbbd3dab7d314682536961), [`3317723`](https://github.com/pie-framework/pie-elements-ng/commit/33177237243a29f4bfb8956a9c4fdab336b4a353), [`db48dfd`](https://github.com/pie-framework/pie-elements-ng/commit/db48dfd851ae4385d068a9f94cc092bdd05833d3), [`f408704`](https://github.com/pie-framework/pie-elements-ng/commit/f40870446d77da573bc46584f5ffaf497d255688), [`f6e8801`](https://github.com/pie-framework/pie-elements-ng/commit/f6e880189215966f224b93da5072cfa1e8d1b839), [`3655244`](https://github.com/pie-framework/pie-elements-ng/commit/3655244341e0d5f1f8cb96d67199c8682cada01e), [`e897594`](https://github.com/pie-framework/pie-elements-ng/commit/e89759405ee4a88a5727bd4049e933145f7cfac4), [`1f718fa`](https://github.com/pie-framework/pie-elements-ng/commit/1f718fa515ff1efb6f4fc6a920071b298cdf32f2), [`358b96e`](https://github.com/pie-framework/pie-elements-ng/commit/358b96e396a55e00376733625580295905295820), [`da63c87`](https://github.com/pie-framework/pie-elements-ng/commit/da63c8779b774fd3a78d390760f802cb9ed9db66), [`82a155d`](https://github.com/pie-framework/pie-elements-ng/commit/82a155d26339a2830b706e154cc11360955f8c77), [`4689dfa`](https://github.com/pie-framework/pie-elements-ng/commit/4689dfac1e9d83296c77ef001eabfac58ef62d16), [`1e9670e`](https://github.com/pie-framework/pie-elements-ng/commit/1e9670e69e6e171c102beaa1c0b84d7b9234d002), [`d895fde`](https://github.com/pie-framework/pie-elements-ng/commit/d895fdeb39499be8bfff64d7e6f26e647959e948), [`38838ba`](https://github.com/pie-framework/pie-elements-ng/commit/38838bae2b474a1cb629b6d47022c4b64b740850), [`0fcf803`](https://github.com/pie-framework/pie-elements-ng/commit/0fcf8036fc88c44d4cb7b38181e99f7e21e0d2a2), [`56eea8b`](https://github.com/pie-framework/pie-elements-ng/commit/56eea8b4f97b0063cf00f3ae455c2851016aac0a)]:
  - @pie-lib/editable-html-tip-tap@3.1.3
  - @pie-element/shared-i18n@0.1.3
  - @pie-lib/render-ui@8.0.8
  - @pie-element/shared-utils@0.1.7
  - @pie-element/shared-math-rendering-mathjax@0.1.9
  - @pie-element/shared-lodash@0.1.4
  - @pie-lib/drag@5.0.8

## 4.1.2

### Patch Changes

- [#536](https://github.com/pie-framework/pie-elements-ng/pull/536) [`aefca75`](https://github.com/pie-framework/pie-elements-ng/commit/aefca75b216aa00d02a216b9a2d5e82680fef207) Thanks [@chillenious](https://github.com/chillenious)! - A drag-in-the-blank blank sits on the middle of its line, so filled and empty blanks share one
  centre line, and dropping an answer into a blank at least as tall as the answer no longer pushes
  the other blanks and the answer pool down (PIE-1339).

- [#501](https://github.com/pie-framework/pie-elements-ng/pull/501) [`6bf1082`](https://github.com/pie-framework/pie-elements-ng/commit/6bf1082d7732ff9c28a010d0344c1749852c43d3) Thanks [@dependabot](https://github.com/apps/dependabot)! - chore(deps)(deps-dev): bump vite from 8.1.5 to 8.3.4

- [#504](https://github.com/pie-framework/pie-elements-ng/pull/504) [`59e9c07`](https://github.com/pie-framework/pie-elements-ng/commit/59e9c07e4dd4c9e8cd4d08724f6a421c5a1632df) Thanks [@andreeimiron](https://github.com/andreeimiron)! - fix(mask-markup): drop paragraph margins inside drag-in-the-blank choices PIE-1099

- [#507](https://github.com/pie-framework/pie-elements-ng/pull/507) [`851b0f5`](https://github.com/pie-framework/pie-elements-ng/commit/851b0f5206c8e87ae154ffbfc335f4f1500724e2) Thanks [@chillenious](https://github.com/chillenious)! - Stop using the React APIs that React 19 removes — `findDOMNode`, `ReactDOM.render`, legacy
  context and `defaultProps` on function components — while staying on React 18. `UiLayout` and
  `ConfigLayout` take a `containerRef` for their root element; the elements that measured or
  rendered math into that element through `findDOMNode` got the extraCSSRules `<style>` node
  instead whenever rules were set. `@pie-lib/editable-html-tip-tap` drops its unused `react-jss`
  dependency.
- Updated dependencies [[`7f58819`](https://github.com/pie-framework/pie-elements-ng/commit/7f588193b24a703c5df31a315334d2de83c96848), [`b0ec80f`](https://github.com/pie-framework/pie-elements-ng/commit/b0ec80f12fd27eb84f8622ed31edd5a5b09712a5), [`d154a28`](https://github.com/pie-framework/pie-elements-ng/commit/d154a2806a4bb7036e8e4089b6d799107cc32a26), [`1398db7`](https://github.com/pie-framework/pie-elements-ng/commit/1398db7e02995a0734729529529011d1b4003e19), [`ee562c9`](https://github.com/pie-framework/pie-elements-ng/commit/ee562c9523b1c064879670ecca94cbef7fc0f0c5), [`64c3b79`](https://github.com/pie-framework/pie-elements-ng/commit/64c3b7916239a7f913d4624d3622e891459df42b), [`a6f3cb6`](https://github.com/pie-framework/pie-elements-ng/commit/a6f3cb617a20f6365052c4d435433c16cec91328), [`be09f67`](https://github.com/pie-framework/pie-elements-ng/commit/be09f672d003e4a2ab598e0700b1767aa9ff2083), [`79d8b17`](https://github.com/pie-framework/pie-elements-ng/commit/79d8b17e6925cd8256a9b76caf99efbcfa53567f), [`0a16eb5`](https://github.com/pie-framework/pie-elements-ng/commit/0a16eb585bd48633b5ec7d81a8cc502a8002d3a9), [`feb4d06`](https://github.com/pie-framework/pie-elements-ng/commit/feb4d060bc1a867bbe524cdf597fb903b0f771ac), [`0c12aca`](https://github.com/pie-framework/pie-elements-ng/commit/0c12aca126763c30cdc6fcec2d87aa8167e486a8), [`46d022d`](https://github.com/pie-framework/pie-elements-ng/commit/46d022d74dcd1ef1bf073d837138c0c4143bcfe4), [`4e73bb7`](https://github.com/pie-framework/pie-elements-ng/commit/4e73bb760a728f4268050efc822a6161ad8cc2a2), [`cb30a68`](https://github.com/pie-framework/pie-elements-ng/commit/cb30a68fa78dff12c84a661ad529a49137b64d73), [`851b0f5`](https://github.com/pie-framework/pie-elements-ng/commit/851b0f5206c8e87ae154ffbfc335f4f1500724e2), [`ef4b002`](https://github.com/pie-framework/pie-elements-ng/commit/ef4b00285962728589f521e2eb8cc01834a7c04a), [`675bcae`](https://github.com/pie-framework/pie-elements-ng/commit/675bcae8cf9cc5b37530c85b61944d481b07d11b)]:
  - @pie-lib/render-ui@8.0.7
  - @pie-element/shared-utils@0.1.6
  - @pie-lib/editable-html-tip-tap@3.1.2
  - @pie-element/shared-math-rendering-mathjax@0.1.8
  - @pie-lib/translator@5.0.2
  - @pie-element/shared-lodash@0.1.3
  - @pie-lib/drag@5.0.7

## 4.1.1

### Patch Changes

- [#466](https://github.com/pie-framework/pie-elements-ng/pull/466) [`5436a2b`](https://github.com/pie-framework/pie-elements-ng/commit/5436a2b1a42eaba43a4fefed83650e57722572e4) Thanks [@PatriciaRomaniuc](https://github.com/PatriciaRomaniuc)! - The open dropdown menu now has a border, matching the trigger button. Its surface resolves to the page background (`--pie-background`), so without a border the menu blended into the item content in dark themes.

- [#473](https://github.com/pie-framework/pie-elements-ng/pull/473) [`0768a1e`](https://github.com/pie-framework/pie-elements-ng/commit/0768a1e45954c62ec613166594e6f62ae4eed7cc) Thanks [@andreeimiron](https://github.com/andreeimiron)! - fix(drag-in-the-blank): rank any touched blank ahead of the choice po…
- Updated dependencies [[`306f0fd`](https://github.com/pie-framework/pie-elements-ng/commit/306f0fd281436a318a3c7b7d051e8bb65249b293), [`d6b12ad`](https://github.com/pie-framework/pie-elements-ng/commit/d6b12ad98e8c9417588803b1cfaaed60dcebd18d), [`311d768`](https://github.com/pie-framework/pie-elements-ng/commit/311d768af33682ddbaf0e4e856a5ea026423f551), [`b6644b7`](https://github.com/pie-framework/pie-elements-ng/commit/b6644b7af119bb2bc38a8608d9e2695d9ece6640), [`0ecc727`](https://github.com/pie-framework/pie-elements-ng/commit/0ecc727bcc895e989126c8f0fba4471eb41c0648)]:
  - @pie-element/shared-utils@0.1.5
  - @pie-lib/render-ui@8.0.6
  - @pie-element/shared-math-rendering-mathjax@0.1.7
  - @pie-lib/drag@5.0.6
  - @pie-lib/editable-html-tip-tap@3.1.1

## 4.1.0

### Minor Changes

- [#442](https://github.com/pie-framework/pie-elements-ng/pull/442) [`026d10e`](https://github.com/pie-framework/pie-elements-ng/commit/026d10ed3f16b1e016f8ad2d25facce600080857) Thanks [@lakatosandrei](https://github.com/lakatosandrei)! - Extended text entry and explicit constructed response save the student's response once the student stops typing for the player's idle-save delay, not only when the editor loses focus. The player sets the delay through `sessionCommitContext` from `@pie-players/pie-context` (`idleSaveDelayMs`); without a provider, or with the field left out, the delay is 1500 ms, and `0` saves on blur only. `@pie-element/shared-player-events` exports `subscribeIdleSaveDelay`, `resolveIdleSaveDelay` and `DEFAULT_IDLE_SAVE_DELAY_MS` for this. `ConstructedResponse` in `@pie-lib/mask-markup` passes a new `idleSaveDelay` prop on to each blank's editor. Its `onChange` also gets the changed blank's id as a second argument, which explicit constructed response uses so a blank's save no longer overwrites another blank's answer. A player's `commitPendingSession()` now also sends a save still waiting in the response editor, so the session it commits holds what the student typed in the last delay.

### Patch Changes

- Updated dependencies [[`ee6c6a3`](https://github.com/pie-framework/pie-elements-ng/commit/ee6c6a37ca728f6842339c5e8c78ae1370a4c0e6), [`fba9a4a`](https://github.com/pie-framework/pie-elements-ng/commit/fba9a4a54cc58a44691931b2df78f3bc7041f716), [`6119567`](https://github.com/pie-framework/pie-elements-ng/commit/61195673dd2c1eec5c0eb1dbc92e0132ad0d216a), [`cf587a2`](https://github.com/pie-framework/pie-elements-ng/commit/cf587a2502b8707a71708c58e0b6c610306ed198), [`e9fef46`](https://github.com/pie-framework/pie-elements-ng/commit/e9fef46f9bc652603fac3732f2ae92a680b3d86b), [`61787ab`](https://github.com/pie-framework/pie-elements-ng/commit/61787ab9e601cb7e119ea90258fce530db05d9fc), [`6db1c21`](https://github.com/pie-framework/pie-elements-ng/commit/6db1c2148d603b26b2ad57b4a471b0184ac1c422), [`d487690`](https://github.com/pie-framework/pie-elements-ng/commit/d4876907c31e3be17a8d19de2a722a120ddb63ea)]:
  - @pie-lib/render-ui@8.0.5
  - @pie-lib/editable-html-tip-tap@3.1.0
  - @pie-element/shared-math-rendering-mathjax@0.1.6
  - @pie-lib/drag@5.0.5

## 4.0.4

### Patch Changes

- [#431](https://github.com/pie-framework/pie-elements-ng/pull/431) [`20c1c98`](https://github.com/pie-framework/pie-elements-ng/commit/20c1c98ba8e0891a3a97705f9c583bbc228bdae6) Thanks [@chillenious](https://github.com/chillenious)! - fix: declare renderUi before the interop fallbacks that read it
- Updated dependencies [[`f600063`](https://github.com/pie-framework/pie-elements-ng/commit/f6000632b8ca95914198b3a0ebdf773b8892090b)]:
  - @pie-element/shared-math-rendering-mathjax@0.1.5
  - @pie-element/shared-utils@0.1.4
  - @pie-lib/drag@5.0.4
  - @pie-lib/editable-html-tip-tap@3.0.4
  - @pie-lib/render-ui@8.0.4

## 4.0.3

### Patch Changes

- [#402](https://github.com/pie-framework/pie-elements-ng/pull/402) [`add92b7`](https://github.com/pie-framework/pie-elements-ng/commit/add92b764fdc3776bb2fd75487a7af12a7408ea9) Thanks [@chillenious](https://github.com/chillenious)! - feat(render-ui): name math-only controls from their MathML (PIE-1153)

- [#404](https://github.com/pie-framework/pie-elements-ng/pull/404) [`d1250d8`](https://github.com/pie-framework/pie-elements-ng/commit/d1250d87125a003405eaed70cb606d88a9b98f20) Thanks [@chillenious](https://github.com/chillenious)! - feat(math-rendering): label math in controls as it is typeset (PIE-1153)
- Updated dependencies [[`b0fd8ee`](https://github.com/pie-framework/pie-elements-ng/commit/b0fd8ee4fd76fd3c3bd4c02276673e05965a5184), [`57a3019`](https://github.com/pie-framework/pie-elements-ng/commit/57a30197da6afc8188887a818f9d59e351ef650e), [`d73581c`](https://github.com/pie-framework/pie-elements-ng/commit/d73581cc64bf4e90f85347d9b43d129bca546ae4), [`df25564`](https://github.com/pie-framework/pie-elements-ng/commit/df25564aa0a53f3f47b23a620a5fe4ab91c3f9f5), [`80fd457`](https://github.com/pie-framework/pie-elements-ng/commit/80fd457cf60e576ab8567904649aacd3c7a2243f), [`1ca4060`](https://github.com/pie-framework/pie-elements-ng/commit/1ca406079d309580f266033a9c9de7e2627c6a09)]:
  - @pie-element/shared-utils@0.1.3
  - @pie-lib/render-ui@8.0.3
  - @pie-element/shared-math-rendering-mathjax@0.1.4
  - @pie-lib/drag@5.0.3
  - @pie-lib/editable-html-tip-tap@3.0.3

## 4.0.2

### Patch Changes

- [#388](https://github.com/pie-framework/pie-elements-ng/pull/388) [`2cb9d7a`](https://github.com/pie-framework/pie-elements-ng/commit/2cb9d7ab7fe2cae03bc2188c8f5ca5985a549b15) Thanks [@chillenious](https://github.com/chillenious)! - Choice tiles and filled blanks take the line height they inherit again, as the legacy chips did: MUI 7's 1.5 made text tiles taller, and the blanks sized from them.

- [#386](https://github.com/pie-framework/pie-elements-ng/pull/386) [`f43a89c`](https://github.com/pie-framework/pie-elements-ng/commit/f43a89cf643881faed4673fb41b8727c210324a6) Thanks [@chillenious](https://github.com/chillenious)! - A blank inside a table cell no longer gets the `.75em` spacers before and after it, restoring the cell spacing from PD-4704. In items that lay out one tile per cell, the spacers widened every cell, the table grew past the legacy layout, and the token tray shifted further when a tile was dropped.

- [#392](https://github.com/pie-framework/pie-elements-ng/pull/392) [`600bb62`](https://github.com/pie-framework/pie-elements-ng/commit/600bb62bb6913a232361372b84352e7623b08102) Thanks [@chillenious](https://github.com/chillenious)! - fix: sanitize element model HTML before it reaches the DOM
- Updated dependencies [[`bead077`](https://github.com/pie-framework/pie-elements-ng/commit/bead077eb36ca57a584248c3f7817fe4fc850785), [`e06ec61`](https://github.com/pie-framework/pie-elements-ng/commit/e06ec6184b64e0355763dcdb6256d77cc7cc1351), [`336223e`](https://github.com/pie-framework/pie-elements-ng/commit/336223e9efda67723a644b007cf5aad7dd72e221), [`7fc3257`](https://github.com/pie-framework/pie-elements-ng/commit/7fc32575d09e7ed3aa6252ad0a0bc21a4b7f6437), [`dbcfb0a`](https://github.com/pie-framework/pie-elements-ng/commit/dbcfb0a07ae275e865d035961c7ebfe176f26ad1), [`0804268`](https://github.com/pie-framework/pie-elements-ng/commit/080426876dda8057c150dd4b2e08f5e0f00c45ec)]:
  - @pie-lib/drag@5.0.2
  - @pie-lib/render-ui@8.0.2
  - @pie-element/shared-math-rendering-mathjax@0.1.3
  - @pie-element/shared-utils@0.1.2
  - @pie-lib/editable-html-tip-tap@3.0.2

## 4.0.1

### Patch Changes

- [#308](https://github.com/pie-framework/pie-elements-ng/pull/308) [`eccf20a`](https://github.com/pie-framework/pie-elements-ng/commit/eccf20af3fd0b5b63830ac0ab3b89ee2cecbfaa5) Thanks [@chillenious](https://github.com/chillenious)! - A blank is named by its position, such as "Blank 2", in the item's language, and a blank that holds an answer or cannot take one is a group of that name. Empty blanks had no name, so screen readers announced them only as buttons, and a keyboard placement left focus on an element with no name or role.

- [#330](https://github.com/pie-framework/pie-elements-ng/pull/330) [`8170ce7`](https://github.com/pie-framework/pie-elements-ng/commit/8170ce7efe7a13675b914e8d187df23022bff8ab) Thanks [@chillenious](https://github.com/chillenious)! - Region names, screen-reader headings, the teacher instructions, rationale and rubric toggles, the drawing-response tool names, the inline dropdown names, the math keypad instructions, the editor toolbar buttons and the chart and graph key legends follow the item language, in English and Spanish, and follow a language change after the first render. A two-part question also labels its parts in the item language. The drawing-response background image is decorative, so screen readers skip it.

- [#268](https://github.com/pie-framework/pie-elements-ng/pull/268) [`cf1ccc0`](https://github.com/pie-framework/pie-elements-ng/commit/cf1ccc0d25c0c136dc01dab014c68a083ed595ed) Thanks [@chillenious](https://github.com/chillenious)! - chore: remove upstream sync tooling (PIE-1144)

- [#291](https://github.com/pie-framework/pie-elements-ng/pull/291) [`15e1da5`](https://github.com/pie-framework/pie-elements-ng/commit/15e1da5aebea0226668bdc1490180d02bf2ab658) Thanks [@chillenious](https://github.com/chillenious)! - fix(mask-markup): size each blank's named target to its chip

- [#302](https://github.com/pie-framework/pie-elements-ng/pull/302) [`93845e5`](https://github.com/pie-framework/pie-elements-ng/commit/93845e5b308b97e5ac6b634ccfbfd065e540d87c) Thanks [@chillenious](https://github.com/chillenious)! - fix(inline-dropdown): keep aria-expanded on the closed combobox

- [#304](https://github.com/pie-framework/pie-elements-ng/pull/304) [`9fb74e3`](https://github.com/pie-framework/pie-elements-ng/commit/9fb74e35c92368732712f5752be4af7cd62525ec) Thanks [@chillenious](https://github.com/chillenious)! - fix(editable-html-tip-tap): name the text box in explicit-constructed-response and extended-text-entry

- [#316](https://github.com/pie-framework/pie-elements-ng/pull/316) [`c1ce388`](https://github.com/pie-framework/pie-elements-ng/commit/c1ce388d0736ba88302157936f7808783d6f0ced) Thanks [@chillenious](https://github.com/chillenious)! - fix(theming): follow the theme background on answer slots, legends and media buttons

- [#317](https://github.com/pie-framework/pie-elements-ng/pull/317) [`69f45cd`](https://github.com/pie-framework/pie-elements-ng/commit/69f45cd6e1b08ca92164583b03ffdc150ca8dedc) Thanks [@chillenious](https://github.com/chillenious)! - fix(editable-html-tip-tap): make the toolbar a named toolbar, inert while hidden

- [#318](https://github.com/pie-framework/pie-elements-ng/pull/318) [`7bbe5ef`](https://github.com/pie-framework/pie-elements-ng/commit/7bbe5eff1c9915e0c44f47830ede0ee9da53450a) Thanks [@chillenious](https://github.com/chillenious)! - fix(render-ui): create page-unique ids for delivery components

- [#319](https://github.com/pie-framework/pie-elements-ng/pull/319) [`0e7a91d`](https://github.com/pie-framework/pie-elements-ng/commit/0e7a91d0799e8cc2e8329377c40941bc88123578) Thanks [@chillenious](https://github.com/chillenious)! - fix(mask-markup): name the inline-dropdown combobox by its query and value

- [#345](https://github.com/pie-framework/pie-elements-ng/pull/345) [`e679a57`](https://github.com/pie-framework/pie-elements-ng/commit/e679a57cc73983bf258eb7a9eca96ea534841b2c) Thanks [@andreeimiron](https://github.com/andreeimiron)! - fix(mask-markup): only the dnd-kit drop target shows receptive during…

- [#376](https://github.com/pie-framework/pie-elements-ng/pull/376) [`dbaf591`](https://github.com/pie-framework/pie-elements-ng/commit/dbaf5918e41c3aec101037e521972de636a74251) Thanks [@chillenious](https://github.com/chillenious)! - fix: theme the focus rings on choices, the inline dropdown, the math keypad and the MathJax explorer
- Updated dependencies [[`a7f1bd9`](https://github.com/pie-framework/pie-elements-ng/commit/a7f1bd98f8d9e8ee018aa4b9441158650dd6c2b6), [`89241c4`](https://github.com/pie-framework/pie-elements-ng/commit/89241c4bfbc91b4d53ec9c6652990d046350bbf7), [`8ed81f0`](https://github.com/pie-framework/pie-elements-ng/commit/8ed81f087285f51ac4e4ebbc9a1e14d6cd26233a), [`022488e`](https://github.com/pie-framework/pie-elements-ng/commit/022488e4766ef96ffdfdb73840235d6acc5a439f), [`eccf20a`](https://github.com/pie-framework/pie-elements-ng/commit/eccf20af3fd0b5b63830ac0ab3b89ee2cecbfaa5), [`cbe9fc0`](https://github.com/pie-framework/pie-elements-ng/commit/cbe9fc064c206d098af6f4151d5cf30288b1736f), [`2405ee9`](https://github.com/pie-framework/pie-elements-ng/commit/2405ee9b4c97246caf8c8df342b7639fe789de5c), [`38284bc`](https://github.com/pie-framework/pie-elements-ng/commit/38284bc1aecd6fd6cc88a01226840887c0d27975), [`f7646b3`](https://github.com/pie-framework/pie-elements-ng/commit/f7646b345e9bda9918a94c7baf26fa9ef18b168d), [`260da48`](https://github.com/pie-framework/pie-elements-ng/commit/260da48c8db25fa0da4380d5bf8f26875c5da87b), [`8170ce7`](https://github.com/pie-framework/pie-elements-ng/commit/8170ce7efe7a13675b914e8d187df23022bff8ab), [`aa5e733`](https://github.com/pie-framework/pie-elements-ng/commit/aa5e73381ee663671154b113d4cdd2b17f0fb06e), [`852dfe3`](https://github.com/pie-framework/pie-elements-ng/commit/852dfe3d20c85c32996b986b6b20b0347896ee6e), [`5b59ed8`](https://github.com/pie-framework/pie-elements-ng/commit/5b59ed851bef7689a172cbb9ac2df6661e5950fc), [`4386fb2`](https://github.com/pie-framework/pie-elements-ng/commit/4386fb25129ab02d1b75aa97c7ede9ee06b758c4), [`b7ddb94`](https://github.com/pie-framework/pie-elements-ng/commit/b7ddb943f1b3191e1c42e138b7e4b25a1423f4ef), [`204385a`](https://github.com/pie-framework/pie-elements-ng/commit/204385af8ff6ca3511a06b0011c9917f615c9cec), [`fa8466c`](https://github.com/pie-framework/pie-elements-ng/commit/fa8466cae6f9b8aa91cfae36dc37ebb5a1c5684b), [`3294b83`](https://github.com/pie-framework/pie-elements-ng/commit/3294b83b6893501c0ca16fd27e6995845fa2fb73), [`c9e4781`](https://github.com/pie-framework/pie-elements-ng/commit/c9e47812260dfba8e0b4b0538eab78efad4e86ef), [`83a538d`](https://github.com/pie-framework/pie-elements-ng/commit/83a538dfa4cd03eb086d03648561a8cc1a6d7325), [`cffcecc`](https://github.com/pie-framework/pie-elements-ng/commit/cffcecccd7d2b33c31bf14ea1c90ba6688ccd13d), [`8b9c697`](https://github.com/pie-framework/pie-elements-ng/commit/8b9c697b36265441141c130c20ed2b71cd502990), [`2cdbdcb`](https://github.com/pie-framework/pie-elements-ng/commit/2cdbdcb2317c8fa81d9935674765d69941894c54), [`7c077c7`](https://github.com/pie-framework/pie-elements-ng/commit/7c077c76a684118cc2b6b9e2482974bab9078b07), [`d79762a`](https://github.com/pie-framework/pie-elements-ng/commit/d79762aacec2694e537e37eabfc6aa20983a6ae3), [`178c397`](https://github.com/pie-framework/pie-elements-ng/commit/178c397756c98fad9f9f49d216bed6eadd4a32e9), [`7dfa941`](https://github.com/pie-framework/pie-elements-ng/commit/7dfa941f4d8ef46c8625157739f72ae0d6d33983), [`2aa9344`](https://github.com/pie-framework/pie-elements-ng/commit/2aa9344a5de85cd2909c35f6d5d3218342662278), [`4d24c81`](https://github.com/pie-framework/pie-elements-ng/commit/4d24c81f2d1d6438e71960c8df5b5eb10489c2c0), [`2e5cb09`](https://github.com/pie-framework/pie-elements-ng/commit/2e5cb09a131875b67cb7b845b141a52ff6597164), [`216ac0f`](https://github.com/pie-framework/pie-elements-ng/commit/216ac0f5591417cd7d1a83fbde0b4b724a97eb44), [`0848bf3`](https://github.com/pie-framework/pie-elements-ng/commit/0848bf3d5de0489c0a46eb04e87dcb9c94889b45), [`c0d98a0`](https://github.com/pie-framework/pie-elements-ng/commit/c0d98a0cb2bf1d8c5e6237d8861aa7c9615b5c01), [`a55702d`](https://github.com/pie-framework/pie-elements-ng/commit/a55702db7c90c59539050699b3799f1e1feac929), [`22b651b`](https://github.com/pie-framework/pie-elements-ng/commit/22b651b8147af690ffa77019665d93048f25b225), [`ebab8a6`](https://github.com/pie-framework/pie-elements-ng/commit/ebab8a69c0d3cea39f83f5d7dcc4818ffc2981e7), [`6728dc6`](https://github.com/pie-framework/pie-elements-ng/commit/6728dc6c6489f85e6185451f8ded583508e72acb), [`ee44175`](https://github.com/pie-framework/pie-elements-ng/commit/ee44175c4c019c6320bf3611a6bcd48c78d036a0), [`39d0980`](https://github.com/pie-framework/pie-elements-ng/commit/39d098078ba330bc71c76f453a3b526d3cfab86c), [`bb4dd44`](https://github.com/pie-framework/pie-elements-ng/commit/bb4dd449ad943440cb869a868534edce8dc1e402), [`15c6bf5`](https://github.com/pie-framework/pie-elements-ng/commit/15c6bf5fbb1bbfc6c663ec71bc96d90d2d1813b5), [`2f66905`](https://github.com/pie-framework/pie-elements-ng/commit/2f6690526248104b3ffe83fe77b61c723f35ca9d)]:
  - @pie-lib/editable-html-tip-tap@3.0.1
  - @pie-element/shared-math-rendering-mathjax@0.1.2
  - @pie-lib/translator@5.0.1
  - @pie-lib/render-ui@8.0.1
  - @pie-element/shared-lodash@0.1.2
  - @pie-lib/drag@5.0.1

## 4.0.0

### Major Changes

- [#145](https://github.com/pie-framework/pie-elements-ng/pull/145) [`ed2cbd6`](https://github.com/pie-framework/pie-elements-ng/commit/ed2cbd602546d5baf3c3181d318ae8c7b04bd608) Thanks [@CarlaCostea](https://github.com/CarlaCostea)! - Move the `@pie-lib` packages onto version bases the legacy pie-lib lineage does not publish into, so a bump can no longer land on a version number npm already holds (PIE-1041).
  
  Both repos publish these names and both increment the same `<base>-next.N` series, with legacy's counter far ahead of this repo's. When a bump lands on a number legacy already published, npm refuses the overwrite, the package is never published from here, and every element that pins it silently resolves the legacy build instead — which is how `next.9` shipped elements linked against June 2026 lib code, failed 25 of 172 bundle combinations, and left the inline-dropdown, keyboard-placement, selected-choice, drag-placeholder and graphing-palette fixes out of the bundles despite them being on develop.
  
  A major takes each package to a base legacy has never used, which removes both the collision on publish and the caret eviction that follows it: legacy packages stop entering the dependency graph, so their `^` ranges — which exclude this repo's prereleases and resolve to legacy stables — stop being consulted at all. This is a version-coordination change only; no runtime behaviour changes.

### Patch Changes

- [#122](https://github.com/pie-framework/pie-elements-ng/pull/122) [`f568994`](https://github.com/pie-framework/pie-elements-ng/commit/f56899482c1fe31020dad0a4c4b9c5d96cd06295) Thanks [@CarlaCostea](https://github.com/CarlaCostea)! - Keep the inline-dropdown menu opaque when the host sets no --pie-background (PIE-1008)

- [#123](https://github.com/pie-framework/pie-elements-ng/pull/123) [`7cae8f9`](https://github.com/pie-framework/pie-elements-ng/commit/7cae8f985f8932ee3b6b1df8addec177405ad0c3) Thanks [@CarlaCostea](https://github.com/CarlaCostea)! - Fix keyboard placement: center the dragged item on its target instead of top-aligning it there, which let the item bleed into a neighbouring target and register the wrong drop; and correct the placement-ordering Tab cycle (PIE-803, PIE-963, PIE-964)

- [#198](https://github.com/pie-framework/pie-elements-ng/pull/198) [`7abcbd2`](https://github.com/pie-framework/pie-elements-ng/commit/7abcbd20a631a99df3c58158eaee953596615633) Thanks [@chillenious](https://github.com/chillenious)! - Element packages export `./package.json` and accept React 18.2 or 19 as peers, and the React libraries they use accept React 19. `@emotion/style` and `@pie-lib/test-utils` are gone from runtime dependencies. Multiple choice dispatches `session-changed` when the student answers and no longer when its session is set, and EBSR's session holds a part's answer as soon as the part records it. MathJax initializes once per page, and `PieUpdateSession` types the `updateSession(id, element, properties)` call controllers make.

- [#265](https://github.com/pie-framework/pie-elements-ng/pull/265) [`7f5b63d`](https://github.com/pie-framework/pie-elements-ng/commit/7f5b63d4207ab434d313295a9cf582fc612e14ba) Thanks [@CarlaCostea](https://github.com/CarlaCostea)! - Merge pull request [#131](https://github.com/pie-framework/pie-elements-ng/issues/131) from pie-framework/dependabot/bun/vitejs/plugin-react-6.1.1

- [#265](https://github.com/pie-framework/pie-elements-ng/pull/265) [`8c16787`](https://github.com/pie-framework/pie-elements-ng/commit/8c167879921c21939d2f93561d462a27d77b2b27) Thanks [@CarlaCostea](https://github.com/CarlaCostea)! - Merge pull request [#219](https://github.com/pie-framework/pie-elements-ng/issues/219) from pie-framework/chore/remove-unused-code

- [#35](https://github.com/pie-framework/pie-elements-ng/pull/35) [`a4c6279`](https://github.com/pie-framework/pie-elements-ng/commit/a4c6279fa4175905f52c0696ae92eb53b21a6ce4) Thanks [@chillenious](https://github.com/chillenious)! - Vendor the lodash helper surface through `@pie-element/shared-lodash` so browser ESM output no longer depends on runtime lodash or lodash-es resolution.
  
  Replace `@pie-lib/config-ui`'s tiny `mathjs` fraction-to-number usage with a generated local helper, while keeping `mathjs@^15.2.0` for packages such as `@pie-element/number-line` that use the broader math surface.
- Updated dependencies [[`29d19da`](https://github.com/pie-framework/pie-elements-ng/commit/29d19daf732eb4cff629084534cdbf0d27f0acb1), [`b34750c`](https://github.com/pie-framework/pie-elements-ng/commit/b34750cda5fb9ba30b844a8fe646bb0f91f1f50a), [`e6ef621`](https://github.com/pie-framework/pie-elements-ng/commit/e6ef621171a160d8bbcbf6972a454f68e155548a), [`0e9882f`](https://github.com/pie-framework/pie-elements-ng/commit/0e9882f4e6eafae3e6fe39ffe40406422144e47f), [`d6e12a5`](https://github.com/pie-framework/pie-elements-ng/commit/d6e12a5e47e15a93507d7ef5a9eeeee02f230229), [`425feaf`](https://github.com/pie-framework/pie-elements-ng/commit/425feaf875af977834d3b15b82bd970133191db8), [`7cae8f9`](https://github.com/pie-framework/pie-elements-ng/commit/7cae8f985f8932ee3b6b1df8addec177405ad0c3), [`2f26122`](https://github.com/pie-framework/pie-elements-ng/commit/2f261228e302c3d8289d8f45232083e6fc73c5ae), [`f3f1abb`](https://github.com/pie-framework/pie-elements-ng/commit/f3f1abb33aaa1f61ecc028e903a5e2d8135e22f6), [`d22cfb1`](https://github.com/pie-framework/pie-elements-ng/commit/d22cfb1980fb6ddf444e62e4a67d7e10cfe14e60), [`4fe8ce6`](https://github.com/pie-framework/pie-elements-ng/commit/4fe8ce6735adf3b7923a657bca2d94883f374111), [`4fe8ce6`](https://github.com/pie-framework/pie-elements-ng/commit/4fe8ce6735adf3b7923a657bca2d94883f374111), [`4fe8ce6`](https://github.com/pie-framework/pie-elements-ng/commit/4fe8ce6735adf3b7923a657bca2d94883f374111), [`d242e4c`](https://github.com/pie-framework/pie-elements-ng/commit/d242e4cbf8f1194c5ae67689f2e3e21d5c783339), [`7abcbd2`](https://github.com/pie-framework/pie-elements-ng/commit/7abcbd20a631a99df3c58158eaee953596615633), [`7f5b63d`](https://github.com/pie-framework/pie-elements-ng/commit/7f5b63d4207ab434d313295a9cf582fc612e14ba), [`303496f`](https://github.com/pie-framework/pie-elements-ng/commit/303496f4da5b06cdf479ee4f184b07200bf34b53), [`6ed08c4`](https://github.com/pie-framework/pie-elements-ng/commit/6ed08c43bbfd26b6bcc34f50e0e6760ec02fe704), [`80e386a`](https://github.com/pie-framework/pie-elements-ng/commit/80e386ac213e0ed6e19168fa12d9e9e08e64c0b6), [`54541e0`](https://github.com/pie-framework/pie-elements-ng/commit/54541e041f18eeb625b517d95387e05102ce3e02), [`60ec99e`](https://github.com/pie-framework/pie-elements-ng/commit/60ec99e38d3b08ae8fd6a2760caad7dfe4c42175), [`8c16787`](https://github.com/pie-framework/pie-elements-ng/commit/8c167879921c21939d2f93561d462a27d77b2b27), [`41deafb`](https://github.com/pie-framework/pie-elements-ng/commit/41deafbd79f9b06c930278a13cca26fcefd14635), [`b6ef8b1`](https://github.com/pie-framework/pie-elements-ng/commit/b6ef8b1c432787df49293b9271b4bace5cd60d50), [`a39cbb6`](https://github.com/pie-framework/pie-elements-ng/commit/a39cbb6a101ee221547480ef3084b7d8bbd986b2), [`3bad6b6`](https://github.com/pie-framework/pie-elements-ng/commit/3bad6b6d27789a9c7d165d465f4846ce6d97d651), [`23ae7d3`](https://github.com/pie-framework/pie-elements-ng/commit/23ae7d3cc42c48fb0acf9ea51ab25efc58d74468), [`cd1f4f9`](https://github.com/pie-framework/pie-elements-ng/commit/cd1f4f9c26d72be0a486ab17d8d56ba529056755), [`83c260d`](https://github.com/pie-framework/pie-elements-ng/commit/83c260df429821faaf3ea6a0de218985998b3094), [`ed2cbd6`](https://github.com/pie-framework/pie-elements-ng/commit/ed2cbd602546d5baf3c3181d318ae8c7b04bd608), [`c96fae3`](https://github.com/pie-framework/pie-elements-ng/commit/c96fae3a1d7ce9c94eada8d1ec7659e50bb26ec3), [`a4c6279`](https://github.com/pie-framework/pie-elements-ng/commit/a4c6279fa4175905f52c0696ae92eb53b21a6ce4)]:
  - @pie-lib/drag@5.0.0
  - @pie-lib/render-ui@8.0.0
  - @pie-lib/editable-html-tip-tap@3.0.0
  - @pie-element/shared-math-rendering-mathjax@0.1.1
  - @pie-element/shared-lodash@0.1.1

## 4.0.0-next.52

### Patch Changes

- Updated dependencies [cd1f4f9]
- Updated dependencies
  - @pie-element/shared-math-rendering-mathjax@0.1.1-next.8
  - @pie-lib/editable-html-tip-tap@3.0.0-next.50
  - @pie-lib/drag@4.1.0-next.54
  - @pie-lib/render-ui@6.2.0-next.53

## 4.0.0-next.51

### Patch Changes

- Updated dependencies [3bad6b6]
  - @pie-element/shared-math-rendering-mathjax@0.1.1-next.7
  - @pie-lib/drag@4.1.0-next.53
  - @pie-lib/editable-html-tip-tap@3.0.0-next.49
  - @pie-lib/render-ui@6.2.0-next.52

## 4.0.0-next.50

### Patch Changes

- Updated dependencies
- Updated dependencies [c96fae3]
  - @pie-lib/editable-html-tip-tap@3.0.0-next.48
  - @pie-lib/render-ui@6.2.0-next.51
  - @pie-lib/drag@4.1.0-next.52

## 4.0.0-next.49

### Patch Changes

- Updated dependencies
  - @pie-lib/editable-html-tip-tap@3.0.0-next.47

## 4.0.0-next.48

### Major Changes

- Move the `@pie-lib` packages onto version bases the legacy pie-lib lineage does not publish into, so a bump can no longer land on a version number npm already holds (PIE-1041).
  
  Both repos publish these names and both increment the same `<base>-next.N` series, with legacy's counter far ahead of this repo's. When a bump lands on a number legacy already published, npm refuses the overwrite, the package is never published from here, and every element that pins it silently resolves the legacy build instead — which is how `next.9` shipped elements linked against June 2026 lib code, failed 25 of 172 bundle combinations, and left the inline-dropdown, keyboard-placement, selected-choice, drag-placeholder and graphing-palette fixes out of the bundles despite them being on develop.
  
  A major takes each package to a base legacy has never used, which removes both the collision on publish and the caret eviction that follows it: legacy packages stop entering the dependency graph, so their `^` ranges — which exclude this repo's prereleases and resolve to legacy stables — stop being consulted at all. This is a version-coordination change only; no runtime behaviour changes.

### Patch Changes

- Keep the inline-dropdown menu opaque when the host sets no --pie-background (PIE-1008)
- Fix keyboard placement: center the dragged item on its target instead of top-aligning it there, which let the item bleed into a neighbouring target and register the wrong drop; and correct the placement-ordering Tab cycle (PIE-803, PIE-963, PIE-964)
- Element packages export `./package.json` and accept React 18.2 or 19 as peers, and the React libraries they use accept React 19. `@emotion/style` and `@pie-lib/test-utils` are gone from runtime dependencies. Multiple choice dispatches `session-changed` when the student answers and no longer when its session is set, and EBSR's session holds a part's answer as soon as the part records it. MathJax initializes once per page, and `PieUpdateSession` types the `updateSession(id, element, properties)` call controllers make.
- Merge pull request #131 from pie-framework/dependabot/bun/vitejs/plugin-react-6.1.1
- Merge pull request #219 from pie-framework/chore/remove-unused-code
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
- Updated dependencies [41deafb]
- Updated dependencies [b6ef8b1]
- Updated dependencies
- Updated dependencies
  - @pie-lib/drag@4.1.0-next.51
  - @pie-lib/editable-html-tip-tap@3.0.0-next.46
  - @pie-lib/render-ui@6.2.0-next.50
  - @pie-element/shared-math-rendering-mathjax@0.1.1-next.6
  - @pie-element/shared-lodash@0.1.1-next.3

## 4.0.0-next.47

### Patch Changes

- Updated dependencies [54541e0]
  - @pie-element/shared-math-rendering-mathjax@0.1.1-next.5
  - @pie-lib/drag@4.1.0-next.50
  - @pie-lib/editable-html-tip-tap@3.0.0-next.45
  - @pie-lib/render-ui@6.2.0-next.49

## 4.0.0-next.46

### Patch Changes

- Updated dependencies [60ec99e]
  - @pie-lib/editable-html-tip-tap@3.0.0-next.44

## 4.0.0-next.45

### Patch Changes

- Merge pull request #219 from pie-framework/chore/remove-unused-code
- Updated dependencies
  - @pie-lib/drag@4.1.0-next.49
  - @pie-lib/editable-html-tip-tap@3.0.0-next.43

## 4.0.0-next.44

### Patch Changes

- Updated dependencies [80e386a]
  - @pie-element/shared-math-rendering-mathjax@0.1.1-next.4
  - @pie-lib/drag@4.1.0-next.48
  - @pie-lib/editable-html-tip-tap@3.0.0-next.42
  - @pie-lib/render-ui@6.2.0-next.48

## 4.0.0-next.43

### Patch Changes

- Updated dependencies [6ed08c4]
  - @pie-element/shared-math-rendering-mathjax@0.1.1-next.3
  - @pie-lib/drag@4.1.0-next.47
  - @pie-lib/editable-html-tip-tap@3.0.0-next.41
  - @pie-lib/render-ui@6.2.0-next.47

## 4.0.0-next.42

### Patch Changes

- 7abcbd2: Element packages export `./package.json` and accept React 18.2 or 19 as peers, and the React libraries they use accept React 19. `@emotion/style` and `@pie-lib/test-utils` are gone from runtime dependencies. Multiple choice dispatches `session-changed` when the student answers and no longer when its session is set, and EBSR's session holds a part's answer as soon as the part records it. MathJax initializes once per page, and `PieUpdateSession` types the `updateSession(id, element, properties)` call controllers make.
- Updated dependencies [7abcbd2]
  - @pie-element/shared-math-rendering-mathjax@0.1.1-next.2
  - @pie-lib/drag@4.1.0-next.46
  - @pie-lib/editable-html-tip-tap@3.0.0-next.40
  - @pie-lib/render-ui@6.2.0-next.46

## 4.0.0-next.41

### Patch Changes

- Updated dependencies
  - @pie-element/shared-math-rendering-mathjax@0.1.1-next.1
  - @pie-lib/drag@4.1.0-next.45
  - @pie-lib/editable-html-tip-tap@3.0.0-next.39
  - @pie-lib/render-ui@6.2.0-next.45

## 4.0.0-next.40

### Patch Changes

- Updated dependencies [d242e4c]
  - @pie-element/shared-lodash@0.1.1-next.2
  - @pie-lib/drag@4.1.0-next.44
  - @pie-lib/editable-html-tip-tap@3.0.0-next.38
  - @pie-lib/render-ui@6.2.0-next.44

## 4.0.0-next.39

### Patch Changes

- Merge pull request #131 from pie-framework/dependabot/bun/vitejs/plugin-react-6.1.1
- Updated dependencies
  - @pie-lib/drag@4.1.0-next.43
  - @pie-lib/editable-html-tip-tap@3.0.0-next.37
  - @pie-lib/render-ui@6.2.0-next.43

## 4.0.0-next.38

### Patch Changes

- Updated dependencies [2f26122]
- Updated dependencies [f3f1abb]
- Updated dependencies [d22cfb1]
- Updated dependencies [4fe8ce6]
- Updated dependencies [4fe8ce6]
- Updated dependencies [4fe8ce6]
  - @pie-lib/render-ui@6.2.0-next.42
  - @pie-lib/editable-html-tip-tap@3.0.0-next.36
  - @pie-lib/drag@4.1.0-next.42

## 4.0.0-next.37

### Major Changes

- ed2cbd6: Move the `@pie-lib` packages onto version bases the legacy pie-lib lineage does not publish into, so a bump can no longer land on a version number npm already holds (PIE-1041).

  Both repos publish these names and both increment the same `<base>-next.N` series, with legacy's counter far ahead of this repo's. When a bump lands on a number legacy already published, npm refuses the overwrite, the package is never published from here, and every element that pins it silently resolves the legacy build instead — which is how `next.9` shipped elements linked against June 2026 lib code, failed 25 of 172 bundle combinations, and left the inline-dropdown, keyboard-placement, selected-choice, drag-placeholder and graphing-palette fixes out of the bundles despite them being on develop.

  A major takes each package to a base legacy has never used, which removes both the collision on publish and the caret eviction that follows it: legacy packages stop entering the dependency graph, so their `^` ranges — which exclude this repo's prereleases and resolve to legacy stables — stop being consulted at all. This is a version-coordination change only; no runtime behaviour changes.

### Patch Changes

- Updated dependencies [ed2cbd6]
  - @pie-lib/editable-html-tip-tap@3.0.0-next.35
  - @pie-lib/render-ui@6.2.0-next.41
  - @pie-lib/drag@4.1.0-next.41

## 3.0.4-next.36

### Patch Changes

- f568994: Keep the inline-dropdown menu opaque when the host sets no --pie-background (PIE-1008)
- 7cae8f9: Fix keyboard placement: center the dragged item on its target instead of top-aligning it there, which let the item bleed into a neighbouring target and register the wrong drop; and correct the placement-ordering Tab cycle (PIE-803, PIE-963, PIE-964)
- Updated dependencies [7cae8f9]
  - @pie-lib/drag@4.1.0-next.40
  - @pie-lib/render-ui@6.2.0-next.40
  - @pie-lib/editable-html-tip-tap@2.1.2-next.34

## 3.0.4-next.35

### Patch Changes

- Updated dependencies [425feaf]
  - @pie-lib/editable-html-tip-tap@2.1.2-next.33

## 3.0.4-next.34

### Patch Changes

- Updated dependencies [d6e12a5]
  - @pie-lib/editable-html-tip-tap@2.1.2-next.32
  - @pie-lib/render-ui@6.1.1-next.39
  - @pie-lib/drag@4.0.3-next.39

## 3.0.4-next.33

### Patch Changes

- Updated dependencies
  - @pie-element/shared-lodash@0.1.1-next.1
  - @pie-lib/drag@4.0.3-next.38
  - @pie-lib/editable-html-tip-tap@2.1.2-next.31
  - @pie-lib/render-ui@6.1.1-next.38

## 3.0.4-next.32

### Patch Changes

- Updated dependencies
  - @pie-element/shared-math-rendering-mathjax@0.1.1-next.0
  - @pie-lib/drag@4.0.3-next.37
  - @pie-lib/editable-html-tip-tap@2.1.2-next.30
  - @pie-lib/render-ui@6.1.1-next.37

## 3.0.4-next.0

### Patch Changes

- a4c6279: Vendor the lodash helper surface through `@pie-element/shared-lodash` so browser ESM output no longer depends on runtime lodash or lodash-es resolution.

  Replace `@pie-lib/config-ui`'s tiny `mathjs` fraction-to-number usage with a generated local helper, while keeping `mathjs@^15.2.0` for packages such as `@pie-element/number-line` that use the broader math surface.

- Updated dependencies [a4c6279]
  - @pie-element/shared-lodash@0.1.1-next.0
  - @pie-lib/drag@4.0.3-next.0
  - @pie-lib/editable-html-tip-tap@2.1.2-next.0
  - @pie-lib/render-ui@6.1.1-next.0

## 3.0.4-next.0

### Patch Changes

- Updated dependencies [b34750c]
  - @pie-lib/drag@4.0.3-next.0
  - @pie-lib/editable-html-tip-tap@2.1.2-next.0
  - @pie-lib/math-rendering@0.1.1-next.0
  - @pie-lib/render-ui@6.1.1-next.0
