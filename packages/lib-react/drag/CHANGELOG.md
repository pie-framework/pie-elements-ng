# @pie-lib/drag

## 5.0.14

### Patch Changes

- [#809](https://github.com/pie-framework/pie-elements-ng/pull/809) [`c2fb9ec`](https://github.com/pie-framework/pie-elements-ng/commit/c2fb9ec078a1583b092dc375e297ebc29d9a50d3) Thanks [@arimieandreea](https://github.com/arimieandreea)! - VoiceOver in Safari now says what the drag elements announce: that a choice is selected, which drop area it is over, and what a drop did (PIE-1023). The shared live region empties itself 100 ms after each message, which was before VoiceOver in Safari came to read it, so these messages were never said there. In Safari and other WebKit browsers (every browser on iOS and iPadOS) each message now stays 1.5 seconds before the region empties, still too short for a screen reader reading down the page to find it there later. Other browsers keep 100 ms, as before. In categorize, after a keyboard drop the answer choice that landed now takes focus 150 ms later in WebKit: given it at once, VoiceOver there often stayed on the choice that had gone and said nothing of the drop. VoiceOver may say "web content" just before the result. Other browsers move focus at once, as before. `@pie-lib/drag` exports the check as `isWebKit`, with `announcementClearMs` and `WEBKIT_ANNOUNCEMENT_CLEAR_MS`.

- [#817](https://github.com/pie-framework/pie-elements-ng/pull/817) [`881d7dc`](https://github.com/pie-framework/pie-elements-ng/commit/881d7dc8912e62e1a7d6d6bf03a0a6852f84b6c9) Thanks [@chillenious](https://github.com/chillenious)! - Drag in the blank, categorize, image cloze association and match list declare the AfA PNP 3.0 `answer-masking` support (`static pieSupports`) and supply their choices through `pieSupportTargets('answer-masking')`, so a PIE toolkit offers them the answer eliminator (PIE-1814). A host that places the eliminator gets it on these elements too; `tools.providers.answerEliminator.elements` limits it to the elements the host lists, such as `["multiple-choice"]`. As in Learnosity's Response Masking, the learner masks choices in the pool, and while the eliminator's masking mode is on nothing can be dragged, placed or moved, placed answers included. An eliminated choice can be neither dragged nor selected until it is restored; a selected choice that is blocked is put down, and the learner is told, and a drag already under way when its choice is blocked drops nothing. A pool choice's target id is its choice's id; image cloze association's choices have none, so it uses the choice's position in the model. `@pie-lib/drag` exports `answerMaskingTargets`, `placedAnswerMaskingId` and the `data-answer-masking-id`, `data-answer-masking-placed` and `data-answer-masking-content` attributes it reads, and `@pie-lib/mask-markup`'s `DragInTheBlank` takes `eliminatedChoices`. `draggableAttributes` no longer describes a disabled draggable by the instructions for picking it up.

- [#817](https://github.com/pie-framework/pie-elements-ng/pull/817) [`c2e3154`](https://github.com/pie-framework/pie-elements-ng/commit/c2e31544c1a71deae9f0068a61ff25d87a9c07f1) Thanks [@chillenious](https://github.com/chillenious)! - Drag in the blank, categorize, image cloze association and match list name a masked choice's tile with the answer eliminator's wording for its state, such as "(masked)", as a masked multiple-choice option is named (PIE-1822). Each answer-masking target takes the wording through `setEliminatedText`; a tile named by its content takes it as hidden text. While the eliminator's masking mode is on, which it tells the element through `pieSupportMode('answer-masking', active)`, an empty blank, category or response area reports `aria-disabled`. Both need an eliminator that calls them; with an earlier one a masked tile is named as before. `@pie-lib/drag`'s `answerMaskingTargets` takes `eliminatedText` and it exports `withEliminatedText` and `EliminatedText`; `@pie-lib/mask-markup`'s `DragInTheBlank` takes `eliminatedText` and `maskingMode`.

- [#835](https://github.com/pie-framework/pie-elements-ng/pull/835) [`26f9685`](https://github.com/pie-framework/pie-elements-ng/commit/26f9685d7009682d119ac9cea80b444d55ddff7c) Thanks [@dependabot](https://github.com/apps/dependabot)! - chore(deps)(deps-dev): bump vite from 8.4.1 to 8.4.2
- Updated dependencies [[`cd89359`](https://github.com/pie-framework/pie-elements-ng/commit/cd8935934e73f31f095f81eceb59c8ef78844399), [`a55c24f`](https://github.com/pie-framework/pie-elements-ng/commit/a55c24ffd72c3aa7833ec0faaf3616423789808b), [`eccaacc`](https://github.com/pie-framework/pie-elements-ng/commit/eccaacc198076bdcf207c515a9411598a4db7b5c), [`2244e5e`](https://github.com/pie-framework/pie-elements-ng/commit/2244e5e0310b038058ee03cee692d9c1801dfb1b), [`0857e62`](https://github.com/pie-framework/pie-elements-ng/commit/0857e62c30633323c5b12de9950b08fbfc411921), [`323fd89`](https://github.com/pie-framework/pie-elements-ng/commit/323fd89b79b02baef84cfb342ac7bdab998038dd)]:
  - @pie-element/shared-math-rendering-mathjax@0.1.14
  - @pie-lib/render-ui@8.1.3
  - @pie-element/shared-lodash@0.1.8

## 5.0.13

### Patch Changes

- [#808](https://github.com/pie-framework/pie-elements-ng/pull/808) [`caf652a`](https://github.com/pie-framework/pie-elements-ng/commit/caf652a908a5f1252fd2f7dfa0ca86a3b9eacb1c) Thanks [@PatriciaRomaniuc](https://github.com/PatriciaRomaniuc)! - fix(theming,config-ui): set --pie-white to the page colour and --pie-black to the ink in the presets (PIE-1570)
- Updated dependencies [[`a3d2e87`](https://github.com/pie-framework/pie-elements-ng/commit/a3d2e87497443f43e065859020066898ba4a64ae)]:
  - @pie-lib/render-ui@8.1.2

## 5.0.12

### Patch Changes

- [#787](https://github.com/pie-framework/pie-elements-ng/pull/787) [`d33cca8`](https://github.com/pie-framework/pie-elements-ng/commit/d33cca81ceaa1305eae7f77c1a17acd13c1304cf) Thanks [@lakatosandrei](https://github.com/lakatosandrei)! - On a touch device, a swipe that starts in the gaps of the choices pool in match-list, drag-in-the-blank and image-cloze-association scrolls the page, and a pinch over the pool zooms it (PIE-1422). `@pie-lib/drag`'s choices board no longer sets `touch-action: none` on the whole pool. The choices in it still claim the touch, so a one-finger drag of a choice places it without scrolling the page: match-list's answers already set `touch-action: none`, and drag-in-the-blank's and image-cloze-association's choices now set it themselves while they can be dragged (image-cloze-association's tiles also still prevent the touch's default). A disabled match-list answer, which cannot be dragged, now leaves the touch to the page too.

- [#788](https://github.com/pie-framework/pie-elements-ng/pull/788) [`7228c97`](https://github.com/pie-framework/pie-elements-ng/commit/7228c978694585e87028d91b8b4cb534e7f484aa) Thanks [@chillenious](https://github.com/chillenious)! - chore(deps): replace or drop small, rarely-changing dependencies PIE-1706

- [#789](https://github.com/pie-framework/pie-elements-ng/pull/789) [`550082d`](https://github.com/pie-framework/pie-elements-ng/commit/550082d34b66a640923ae14d47588fb99ead57b4) Thanks [@PatriciaRomaniuc](https://github.com/PatriciaRomaniuc)! - fix(react-elements): read colours through the color helpers, not MUI's fixed palette (PIE-1569)

- [#795](https://github.com/pie-framework/pie-elements-ng/pull/795) [`b348c14`](https://github.com/pie-framework/pie-elements-ng/commit/b348c1475174935ce8e1b508df5becf6dd7208bc) Thanks [@dependabot](https://github.com/apps/dependabot)! - chore(deps)(deps-dev): bump @vitejs/plugin-react from 6.3.0 to 6.3.1
- Updated dependencies [[`f24e492`](https://github.com/pie-framework/pie-elements-ng/commit/f24e492aa90741fb1796a1e230bf1efb5c8e61db), [`d339f63`](https://github.com/pie-framework/pie-elements-ng/commit/d339f6314f4f885b5b90acd5418700a7d4f99dca), [`6c06b39`](https://github.com/pie-framework/pie-elements-ng/commit/6c06b392c77aee13c957ff2374b916355ddffbb0), [`a76eef9`](https://github.com/pie-framework/pie-elements-ng/commit/a76eef9382b6bfc0ac9a3419047c4fccc6821415), [`928d805`](https://github.com/pie-framework/pie-elements-ng/commit/928d805a7d23eb5eec2b3b03e87aed3d5f0bfee8)]:
  - @pie-lib/render-ui@8.1.1
  - @pie-element/shared-math-rendering-mathjax@0.1.13

## 5.0.11

### Patch Changes

- [#760](https://github.com/pie-framework/pie-elements-ng/pull/760) [`c216707`](https://github.com/pie-framework/pie-elements-ng/commit/c216707c763cffb637f925e9e6f2d8477b41da26) Thanks [@dependabot](https://github.com/apps/dependabot)! - chore(deps)(deps-dev): bump the test-dependencies group across 1 directory with 2 updates

- [#768](https://github.com/pie-framework/pie-elements-ng/pull/768) [`4b4f178`](https://github.com/pie-framework/pie-elements-ng/commit/4b4f178222f9a5084a730a0eb3e62d0ca0ed7ede) Thanks [@dependabot](https://github.com/apps/dependabot)! - chore(deps)(deps-dev): bump vite from 8.3.8 to 8.4.0
- Updated dependencies [[`ef6b26b`](https://github.com/pie-framework/pie-elements-ng/commit/ef6b26bb83e82546b681c726d13dcb5f17a9684f), [`56f39bd`](https://github.com/pie-framework/pie-elements-ng/commit/56f39bd47f69727607b3a5325118d3a2400d0f9e), [`56c963d`](https://github.com/pie-framework/pie-elements-ng/commit/56c963d145d353528852cb819c21ede17b7f9842), [`51dba27`](https://github.com/pie-framework/pie-elements-ng/commit/51dba27ebfde842d63f1260117f95676c3e94bbe), [`a864e68`](https://github.com/pie-framework/pie-elements-ng/commit/a864e68b6dc6f247e8f467058332b90d07dedddf), [`b10f82c`](https://github.com/pie-framework/pie-elements-ng/commit/b10f82c621fcef62c3c141178d5d3b5ff53c6c55)]:
  - @pie-lib/render-ui@8.1.0
  - @pie-element/shared-lodash@0.1.7
  - @pie-element/shared-math-rendering-mathjax@0.1.12

## 5.0.10

### Patch Changes

- [#723](https://github.com/pie-framework/pie-elements-ng/pull/723) [`e17ac76`](https://github.com/pie-framework/pie-elements-ng/commit/e17ac762c36499874f200be5b2316e59536c9227) Thanks [@andreeimiron](https://github.com/andreeimiron)! - fix(drag,mask-markup,placement-ordering,match-list,categorize,image-cloze-association): tidy screen reader announcements (PIE-1547)

- [#725](https://github.com/pie-framework/pie-elements-ng/pull/725) [`0179f77`](https://github.com/pie-framework/pie-elements-ng/commit/0179f77af5f5ff71c98cf990ebdca043a64b2000) Thanks [@dependabot](https://github.com/apps/dependabot)! - chore(deps)(deps): bump the test-dependencies group across 1 directory with 3 updates

- [#731](https://github.com/pie-framework/pie-elements-ng/pull/731) [`a6fdb77`](https://github.com/pie-framework/pie-elements-ng/commit/a6fdb77fbccdf1f16e0edd988323767982cb86a6) Thanks [@dependabot](https://github.com/apps/dependabot)! - chore(deps)(deps): bump @testing-library/jest-dom from 7.0.1 to 8.0.0

- [#754](https://github.com/pie-framework/pie-elements-ng/pull/754) [`99c50b9`](https://github.com/pie-framework/pie-elements-ng/commit/99c50b9448cf314b8e3af0b597f1ef7c0df3ca8a) Thanks [@lakatosandrei](https://github.com/lakatosandrei)! - fix(categorize,drag): let a finger on the choices pool scroll and zoom the page [PIE-1423]

- [#742](https://github.com/pie-framework/pie-elements-ng/pull/742) [`79420fb`](https://github.com/pie-framework/pie-elements-ng/commit/79420fb2f3b4c5f9fdae40fba909b1d8e9cb8acb) Thanks [@chillenious](https://github.com/chillenious)! - Dragged choices drop without animating when the reader's system asks for reduced motion (PIE-1563): every drag overlay takes its drop animation from `motionSafeDropAnimation` in `@pie-lib/drag`. The graphing circle's drawing outline rests at its pulse's peak opacity when the pulse stops.
- Updated dependencies [[`b374f1d`](https://github.com/pie-framework/pie-elements-ng/commit/b374f1d429e17ffa530d9a3c42f30c6f04357d7a)]:
  - @pie-element/shared-lodash@0.1.6
  - @pie-element/shared-math-rendering-mathjax@0.1.11
  - @pie-lib/render-ui@8.0.10

## 5.0.9

### Patch Changes

- [#718](https://github.com/pie-framework/pie-elements-ng/pull/718) [`32d8334`](https://github.com/pie-framework/pie-elements-ng/commit/32d83340a0939d588bea7ab6297964ac68665821) Thanks [@chillenious](https://github.com/chillenious)! - chore: bump Kit, DaisyUI and Vite, share the IIFE and resolver configs, fix the dev:demo port lock
- Updated dependencies [[`5d5d6ab`](https://github.com/pie-framework/pie-elements-ng/commit/5d5d6abcdf7d12a03700d47d6744b404bd6187d3)]:
  - @pie-element/shared-lodash@0.1.5
  - @pie-element/shared-math-rendering-mathjax@0.1.10
  - @pie-lib/render-ui@8.0.9

## 5.0.8

### Patch Changes

- [#559](https://github.com/pie-framework/pie-elements-ng/pull/559) [`efc633c`](https://github.com/pie-framework/pie-elements-ng/commit/efc633cb4a3b7870f2237d374d43bcd6d1b18d8c) Thanks [@dependabot](https://github.com/apps/dependabot)! - chore(deps)(deps-dev): bump vite from 8.3.4 to 8.3.5

- [#566](https://github.com/pie-framework/pie-elements-ng/pull/566) [`a760d62`](https://github.com/pie-framework/pie-elements-ng/commit/a760d62cbe133327784d57dd1719292c44452f5e) Thanks [@dependabot](https://github.com/apps/dependabot)! - chore(deps)(deps-dev): bump @vitejs/plugin-react from 6.1.1 to 6.1.2

- [#570](https://github.com/pie-framework/pie-elements-ng/pull/570) [`0585bc2`](https://github.com/pie-framework/pie-elements-ng/commit/0585bc20bf7669c380e6a30e6f8816152063d514) Thanks [@dependabot](https://github.com/apps/dependabot)! - chore(deps)(deps-dev): bump vitest from 4.1.11 to 5.0.5

- [#572](https://github.com/pie-framework/pie-elements-ng/pull/572) [`2f210d0`](https://github.com/pie-framework/pie-elements-ng/commit/2f210d0d36ae63fa953153c5354e26e1cadeb76a) Thanks [@dependabot](https://github.com/apps/dependabot)! - chore(deps)(deps-dev): bump happy-dom from 20.14.5 to 21.0.4

- [#615](https://github.com/pie-framework/pie-elements-ng/pull/615) [`ca4e017`](https://github.com/pie-framework/pie-elements-ng/commit/ca4e01737d08875caa6b334f0f596332a31be45e) Thanks [@chillenious](https://github.com/chillenious)! - chore: declare the MIT licence in every published manifest

- [#641](https://github.com/pie-framework/pie-elements-ng/pull/641) [`6b3a398`](https://github.com/pie-framework/pie-elements-ng/commit/6b3a3987fe0b11cc885d75168622ccbfa85d5e44) Thanks [@dependabot](https://github.com/apps/dependabot)! - chore(deps)(deps-dev): bump the test-dependencies group across 1 directory with 2 updates

- [#643](https://github.com/pie-framework/pie-elements-ng/pull/643) [`9db0a48`](https://github.com/pie-framework/pie-elements-ng/commit/9db0a48bd03a2d31bdb805d45258700317b6d8b7) Thanks [@dependabot](https://github.com/apps/dependabot)! - chore(deps)(deps-dev): bump @vitejs/plugin-react from 6.1.2 to 6.2.1

- [#647](https://github.com/pie-framework/pie-elements-ng/pull/647) [`7d3a323`](https://github.com/pie-framework/pie-elements-ng/commit/7d3a32301eb3393937961919256da39e57e8104f) Thanks [@dependabot](https://github.com/apps/dependabot)! - chore(deps)(deps-dev): bump vite from 8.3.5 to 8.3.6

- [#656](https://github.com/pie-framework/pie-elements-ng/pull/656) [`ab1c731`](https://github.com/pie-framework/pie-elements-ng/commit/ab1c7310a6129afbbcfff49d9055ad726e2b9356) Thanks [@chillenious](https://github.com/chillenious)! - fix(packaging): ship the MIT LICENSE in every publishable package

- [#659](https://github.com/pie-framework/pie-elements-ng/pull/659) [`d6abb69`](https://github.com/pie-framework/pie-elements-ng/commit/d6abb697945c06841ac3fc32daf41bf8368087cd) Thanks [@chillenious](https://github.com/chillenious)! - chore(categorize): move the authoring limit alert to its catalog and remove @pie-lib/translator

- [#684](https://github.com/pie-framework/pie-elements-ng/pull/684) [`e729ead`](https://github.com/pie-framework/pie-elements-ng/commit/e729eadca70c1057ca896f84e5033d72a1fbdcff) Thanks [@dependabot](https://github.com/apps/dependabot)! - chore(deps)(deps-dev): bump @vitejs/plugin-react from 6.2.1 to 6.3.0

- [#655](https://github.com/pie-framework/pie-elements-ng/pull/655) [`38838ba`](https://github.com/pie-framework/pie-elements-ng/commit/38838bae2b474a1cb629b6d47022c4b64b740850) Thanks [@chillenious](https://github.com/chillenious)! - Ship the license and NOTICE texts of every bundled third-party package in `THIRD_PARTY_LICENSES.txt` files beside the build output that bundles it.
- Updated dependencies [[`b93d1e1`](https://github.com/pie-framework/pie-elements-ng/commit/b93d1e1d4d775938abc5d51df0529d6f7fd88aa3), [`8574fb0`](https://github.com/pie-framework/pie-elements-ng/commit/8574fb0be686830c9e67c15931dd114d349cd357), [`5be734a`](https://github.com/pie-framework/pie-elements-ng/commit/5be734ab5041b69fe3b2b0f984fcb7ea00ebb428), [`6ac2b66`](https://github.com/pie-framework/pie-elements-ng/commit/6ac2b6616b4c49333cf0aee02d08d89b453a73cd), [`5479c19`](https://github.com/pie-framework/pie-elements-ng/commit/5479c19523118e69286e8dc8d142eb183edbdf2b), [`b0cf3ee`](https://github.com/pie-framework/pie-elements-ng/commit/b0cf3ee97bb6bce681b4aa080e5e613d49b0d9b5), [`2867c08`](https://github.com/pie-framework/pie-elements-ng/commit/2867c082419e42a211067959be12d8e310403e2e), [`ba356b8`](https://github.com/pie-framework/pie-elements-ng/commit/ba356b834b71ac81b5d54d856f3af35b4c5dd3e9), [`23ff76a`](https://github.com/pie-framework/pie-elements-ng/commit/23ff76ae0604fe93b4b4f0f2929238a1d7d3774e), [`1f9a93f`](https://github.com/pie-framework/pie-elements-ng/commit/1f9a93f3e43c01c1c30fc811152b87a601888fa3), [`d18d9e7`](https://github.com/pie-framework/pie-elements-ng/commit/d18d9e72bb88dc5911cbbd3dab7d314682536961), [`3317723`](https://github.com/pie-framework/pie-elements-ng/commit/33177237243a29f4bfb8956a9c4fdab336b4a353), [`db48dfd`](https://github.com/pie-framework/pie-elements-ng/commit/db48dfd851ae4385d068a9f94cc092bdd05833d3), [`f408704`](https://github.com/pie-framework/pie-elements-ng/commit/f40870446d77da573bc46584f5ffaf497d255688), [`f6e8801`](https://github.com/pie-framework/pie-elements-ng/commit/f6e880189215966f224b93da5072cfa1e8d1b839), [`358b96e`](https://github.com/pie-framework/pie-elements-ng/commit/358b96e396a55e00376733625580295905295820), [`82a155d`](https://github.com/pie-framework/pie-elements-ng/commit/82a155d26339a2830b706e154cc11360955f8c77), [`38838ba`](https://github.com/pie-framework/pie-elements-ng/commit/38838bae2b474a1cb629b6d47022c4b64b740850)]:
  - @pie-lib/render-ui@8.0.8
  - @pie-element/shared-math-rendering-mathjax@0.1.9
  - @pie-element/shared-lodash@0.1.4

## 5.0.7

### Patch Changes

- [#501](https://github.com/pie-framework/pie-elements-ng/pull/501) [`6bf1082`](https://github.com/pie-framework/pie-elements-ng/commit/6bf1082d7732ff9c28a010d0344c1749852c43d3) Thanks [@dependabot](https://github.com/apps/dependabot)! - chore(deps)(deps-dev): bump vite from 8.1.5 to 8.3.4

- [#529](https://github.com/pie-framework/pie-elements-ng/pull/529) [`c7b27f3`](https://github.com/pie-framework/pie-elements-ng/commit/c7b27f380933573f2749c1908a623296e4fe4faf) Thanks [@andreeimiron](https://github.com/andreeimiron)! - fix(placement-ordering): receive drags by the slot a choice can actually go to (PIE-1102)
- Updated dependencies [[`7f58819`](https://github.com/pie-framework/pie-elements-ng/commit/7f588193b24a703c5df31a315334d2de83c96848), [`1398db7`](https://github.com/pie-framework/pie-elements-ng/commit/1398db7e02995a0734729529529011d1b4003e19), [`ee562c9`](https://github.com/pie-framework/pie-elements-ng/commit/ee562c9523b1c064879670ecca94cbef7fc0f0c5), [`64c3b79`](https://github.com/pie-framework/pie-elements-ng/commit/64c3b7916239a7f913d4624d3622e891459df42b), [`0a16eb5`](https://github.com/pie-framework/pie-elements-ng/commit/0a16eb585bd48633b5ec7d81a8cc502a8002d3a9), [`feb4d06`](https://github.com/pie-framework/pie-elements-ng/commit/feb4d060bc1a867bbe524cdf597fb903b0f771ac), [`cb30a68`](https://github.com/pie-framework/pie-elements-ng/commit/cb30a68fa78dff12c84a661ad529a49137b64d73), [`851b0f5`](https://github.com/pie-framework/pie-elements-ng/commit/851b0f5206c8e87ae154ffbfc335f4f1500724e2), [`ef4b002`](https://github.com/pie-framework/pie-elements-ng/commit/ef4b00285962728589f521e2eb8cc01834a7c04a)]:
  - @pie-lib/render-ui@8.0.7
  - @pie-element/shared-math-rendering-mathjax@0.1.8
  - @pie-element/shared-lodash@0.1.3

## 5.0.6

### Patch Changes

- Updated dependencies [[`306f0fd`](https://github.com/pie-framework/pie-elements-ng/commit/306f0fd281436a318a3c7b7d051e8bb65249b293), [`d6b12ad`](https://github.com/pie-framework/pie-elements-ng/commit/d6b12ad98e8c9417588803b1cfaaed60dcebd18d), [`311d768`](https://github.com/pie-framework/pie-elements-ng/commit/311d768af33682ddbaf0e4e856a5ea026423f551), [`b6644b7`](https://github.com/pie-framework/pie-elements-ng/commit/b6644b7af119bb2bc38a8608d9e2695d9ece6640)]:
  - @pie-lib/render-ui@8.0.6
  - @pie-element/shared-math-rendering-mathjax@0.1.7

## 5.0.5

### Patch Changes

- Updated dependencies [[`ee6c6a3`](https://github.com/pie-framework/pie-elements-ng/commit/ee6c6a37ca728f6842339c5e8c78ae1370a4c0e6), [`6119567`](https://github.com/pie-framework/pie-elements-ng/commit/61195673dd2c1eec5c0eb1dbc92e0132ad0d216a), [`61787ab`](https://github.com/pie-framework/pie-elements-ng/commit/61787ab9e601cb7e119ea90258fce530db05d9fc), [`d487690`](https://github.com/pie-framework/pie-elements-ng/commit/d4876907c31e3be17a8d19de2a722a120ddb63ea)]:
  - @pie-lib/render-ui@8.0.5
  - @pie-element/shared-math-rendering-mathjax@0.1.6

## 5.0.4

### Patch Changes

- Updated dependencies [[`f600063`](https://github.com/pie-framework/pie-elements-ng/commit/f6000632b8ca95914198b3a0ebdf773b8892090b)]:
  - @pie-element/shared-math-rendering-mathjax@0.1.5
  - @pie-lib/render-ui@8.0.4

## 5.0.3

### Patch Changes

- [#402](https://github.com/pie-framework/pie-elements-ng/pull/402) [`add92b7`](https://github.com/pie-framework/pie-elements-ng/commit/add92b764fdc3776bb2fd75487a7af12a7408ea9) Thanks [@chillenious](https://github.com/chillenious)! - feat(render-ui): name math-only controls from their MathML (PIE-1153)

- [#404](https://github.com/pie-framework/pie-elements-ng/pull/404) [`d1250d8`](https://github.com/pie-framework/pie-elements-ng/commit/d1250d87125a003405eaed70cb606d88a9b98f20) Thanks [@chillenious](https://github.com/chillenious)! - feat(math-rendering): label math in controls as it is typeset (PIE-1153)
- Updated dependencies [[`57a3019`](https://github.com/pie-framework/pie-elements-ng/commit/57a30197da6afc8188887a818f9d59e351ef650e), [`d73581c`](https://github.com/pie-framework/pie-elements-ng/commit/d73581cc64bf4e90f85347d9b43d129bca546ae4), [`80fd457`](https://github.com/pie-framework/pie-elements-ng/commit/80fd457cf60e576ab8567904649aacd3c7a2243f)]:
  - @pie-lib/render-ui@8.0.3
  - @pie-element/shared-math-rendering-mathjax@0.1.4

## 5.0.2

### Patch Changes

- [#387](https://github.com/pie-framework/pie-elements-ng/pull/387) [`bead077`](https://github.com/pie-framework/pie-elements-ng/commit/bead077eb36ca57a584248c3f7817fe4fc850785) Thanks [@chillenious](https://github.com/chillenious)! - The drag-in-the-blank choice board no longer runs 16px past its column, which shifted the tiles right of where the legacy tray put them.
- Updated dependencies [[`e06ec61`](https://github.com/pie-framework/pie-elements-ng/commit/e06ec6184b64e0355763dcdb6256d77cc7cc1351), [`336223e`](https://github.com/pie-framework/pie-elements-ng/commit/336223e9efda67723a644b007cf5aad7dd72e221), [`7fc3257`](https://github.com/pie-framework/pie-elements-ng/commit/7fc32575d09e7ed3aa6252ad0a0bc21a4b7f6437), [`dbcfb0a`](https://github.com/pie-framework/pie-elements-ng/commit/dbcfb0a07ae275e865d035961c7ebfe176f26ad1)]:
  - @pie-lib/render-ui@8.0.2
  - @pie-element/shared-math-rendering-mathjax@0.1.3

## 5.0.1

### Patch Changes

- [#268](https://github.com/pie-framework/pie-elements-ng/pull/268) [`cf1ccc0`](https://github.com/pie-framework/pie-elements-ng/commit/cf1ccc0d25c0c136dc01dab014c68a083ed595ed) Thanks [@chillenious](https://github.com/chillenious)! - chore: remove upstream sync tooling (PIE-1144)

- [#293](https://github.com/pie-framework/pie-elements-ng/pull/293) [`4400768`](https://github.com/pie-framework/pie-elements-ng/commit/4400768e4f3419aa60a7dfa107e62b9762abda88) Thanks [@chillenious](https://github.com/chillenious)! - feat(drag): add a draggable and a drop target that own role, tab stop and name

- [#316](https://github.com/pie-framework/pie-elements-ng/pull/316) [`c1ce388`](https://github.com/pie-framework/pie-elements-ng/commit/c1ce388d0736ba88302157936f7808783d6f0ced) Thanks [@chillenious](https://github.com/chillenious)! - fix(theming): follow the theme background on answer slots, legends and media buttons

- [#318](https://github.com/pie-framework/pie-elements-ng/pull/318) [`7bbe5ef`](https://github.com/pie-framework/pie-elements-ng/commit/7bbe5eff1c9915e0c44f47830ede0ee9da53450a) Thanks [@chillenious](https://github.com/chillenious)! - fix(render-ui): create page-unique ids for delivery components

- [#344](https://github.com/pie-framework/pie-elements-ng/pull/344) [`925bef9`](https://github.com/pie-framework/pie-elements-ng/commit/925bef92b459dbb0a9932501e1ddfb7cb07f2cca) Thanks [@andreeimiron](https://github.com/andreeimiron)! - fix(render-ui): update color-contrast especially for placement-ordering PIE-821

- [#358](https://github.com/pie-framework/pie-elements-ng/pull/358) [`a5cd642`](https://github.com/pie-framework/pie-elements-ng/commit/a5cd642ddfe1e282cf26b61c266e2d8d2d2c3293) Thanks [@chillenious](https://github.com/chillenious)! - fix(categorize): remove a placed choice released outside the region (PIE-1211)
- Updated dependencies [[`89241c4`](https://github.com/pie-framework/pie-elements-ng/commit/89241c4bfbc91b4d53ec9c6652990d046350bbf7), [`022488e`](https://github.com/pie-framework/pie-elements-ng/commit/022488e4766ef96ffdfdb73840235d6acc5a439f), [`cbe9fc0`](https://github.com/pie-framework/pie-elements-ng/commit/cbe9fc064c206d098af6f4151d5cf30288b1736f), [`38284bc`](https://github.com/pie-framework/pie-elements-ng/commit/38284bc1aecd6fd6cc88a01226840887c0d27975), [`f7646b3`](https://github.com/pie-framework/pie-elements-ng/commit/f7646b345e9bda9918a94c7baf26fa9ef18b168d), [`8170ce7`](https://github.com/pie-framework/pie-elements-ng/commit/8170ce7efe7a13675b914e8d187df23022bff8ab), [`aa5e733`](https://github.com/pie-framework/pie-elements-ng/commit/aa5e73381ee663671154b113d4cdd2b17f0fb06e), [`852dfe3`](https://github.com/pie-framework/pie-elements-ng/commit/852dfe3d20c85c32996b986b6b20b0347896ee6e), [`5b59ed8`](https://github.com/pie-framework/pie-elements-ng/commit/5b59ed851bef7689a172cbb9ac2df6661e5950fc), [`4386fb2`](https://github.com/pie-framework/pie-elements-ng/commit/4386fb25129ab02d1b75aa97c7ede9ee06b758c4), [`b7ddb94`](https://github.com/pie-framework/pie-elements-ng/commit/b7ddb943f1b3191e1c42e138b7e4b25a1423f4ef), [`204385a`](https://github.com/pie-framework/pie-elements-ng/commit/204385af8ff6ca3511a06b0011c9917f615c9cec), [`c9e4781`](https://github.com/pie-framework/pie-elements-ng/commit/c9e47812260dfba8e0b4b0538eab78efad4e86ef), [`7dfa941`](https://github.com/pie-framework/pie-elements-ng/commit/7dfa941f4d8ef46c8625157739f72ae0d6d33983), [`216ac0f`](https://github.com/pie-framework/pie-elements-ng/commit/216ac0f5591417cd7d1a83fbde0b4b724a97eb44), [`c0d98a0`](https://github.com/pie-framework/pie-elements-ng/commit/c0d98a0cb2bf1d8c5e6237d8861aa7c9615b5c01), [`ebab8a6`](https://github.com/pie-framework/pie-elements-ng/commit/ebab8a69c0d3cea39f83f5d7dcc4818ffc2981e7), [`39d0980`](https://github.com/pie-framework/pie-elements-ng/commit/39d098078ba330bc71c76f453a3b526d3cfab86c), [`15c6bf5`](https://github.com/pie-framework/pie-elements-ng/commit/15c6bf5fbb1bbfc6c663ec71bc96d90d2d1813b5), [`2f66905`](https://github.com/pie-framework/pie-elements-ng/commit/2f6690526248104b3ffe83fe77b61c723f35ca9d)]:
  - @pie-element/shared-math-rendering-mathjax@0.1.2
  - @pie-lib/render-ui@8.0.1
  - @pie-element/shared-lodash@0.1.2

## 5.0.0

### Major Changes

- [#261](https://github.com/pie-framework/pie-elements-ng/pull/261) [`29d19da`](https://github.com/pie-framework/pie-elements-ng/commit/29d19daf732eb4cff629084534cdbf0d27f0acb1) Thanks [@CarlaCostea](https://github.com/CarlaCostea)! - First stable release built from pie-elements-ng, which replaces the pie-elements and pie-lib builds of this package.
  
  It is a new major version, above every version those repositories published, so existing `^` ranges on the earlier line keep resolving the earlier builds. Moving to this version is opt-in.

### Minor Changes

- [#123](https://github.com/pie-framework/pie-elements-ng/pull/123) [`7cae8f9`](https://github.com/pie-framework/pie-elements-ng/commit/7cae8f985f8932ee3b6b1df8addec177405ad0c3) Thanks [@CarlaCostea](https://github.com/CarlaCostea)! - Add a surface theming token and use it for drag placeholders, so placeholder fills come from the theme instead of hard-coded greys (PIE-865, PIE-870, PIE-874, PIE-878)

### Patch Changes

- [#31](https://github.com/pie-framework/pie-elements-ng/pull/31) [`b34750c`](https://github.com/pie-framework/pie-elements-ng/commit/b34750cda5fb9ba30b844a8fe646bb0f91f1f50a) Thanks [@CarlaCostea](https://github.com/CarlaCostea)! - Publish ng ESM builds for PIE lib packages

- [#163](https://github.com/pie-framework/pie-elements-ng/pull/163) [`4fe8ce6`](https://github.com/pie-framework/pie-elements-ng/commit/4fe8ce6735adf3b7923a657bca2d94883f374111) Thanks [@CarlaCostea](https://github.com/CarlaCostea)! - Paint the empty choice slot on the surface token, so placement-ordering's empty slots follow the theme (PIE-872)

- [#198](https://github.com/pie-framework/pie-elements-ng/pull/198) [`7abcbd2`](https://github.com/pie-framework/pie-elements-ng/commit/7abcbd20a631a99df3c58158eaee953596615633) Thanks [@chillenious](https://github.com/chillenious)! - Element packages export `./package.json` and accept React 18.2 or 19 as peers, and the React libraries they use accept React 19. `@emotion/style` and `@pie-lib/test-utils` are gone from runtime dependencies. Multiple choice dispatches `session-changed` when the student answers and no longer when its session is set, and EBSR's session holds a part's answer as soon as the part records it. MathJax initializes once per page, and `PieUpdateSession` types the `updateSession(id, element, properties)` call controllers make.

- [#265](https://github.com/pie-framework/pie-elements-ng/pull/265) [`7f5b63d`](https://github.com/pie-framework/pie-elements-ng/commit/7f5b63d4207ab434d313295a9cf582fc612e14ba) Thanks [@CarlaCostea](https://github.com/CarlaCostea)! - Merge pull request [#131](https://github.com/pie-framework/pie-elements-ng/issues/131) from pie-framework/dependabot/bun/vitejs/plugin-react-6.1.1

- [#265](https://github.com/pie-framework/pie-elements-ng/pull/265) [`8c16787`](https://github.com/pie-framework/pie-elements-ng/commit/8c167879921c21939d2f93561d462a27d77b2b27) Thanks [@CarlaCostea](https://github.com/CarlaCostea)! - Merge pull request [#219](https://github.com/pie-framework/pie-elements-ng/issues/219) from pie-framework/chore/remove-unused-code

- [#35](https://github.com/pie-framework/pie-elements-ng/pull/35) [`a4c6279`](https://github.com/pie-framework/pie-elements-ng/commit/a4c6279fa4175905f52c0696ae92eb53b21a6ce4) Thanks [@chillenious](https://github.com/chillenious)! - Vendor the lodash helper surface through `@pie-element/shared-lodash` so browser ESM output no longer depends on runtime lodash or lodash-es resolution.
  
  Replace `@pie-lib/config-ui`'s tiny `mathjs` fraction-to-number usage with a generated local helper, while keeping `mathjs@^15.2.0` for packages such as `@pie-element/number-line` that use the broader math surface.
- Updated dependencies [[`29d19da`](https://github.com/pie-framework/pie-elements-ng/commit/29d19daf732eb4cff629084534cdbf0d27f0acb1), [`b34750c`](https://github.com/pie-framework/pie-elements-ng/commit/b34750cda5fb9ba30b844a8fe646bb0f91f1f50a), [`e6ef621`](https://github.com/pie-framework/pie-elements-ng/commit/e6ef621171a160d8bbcbf6972a454f68e155548a), [`0e9882f`](https://github.com/pie-framework/pie-elements-ng/commit/0e9882f4e6eafae3e6fe39ffe40406422144e47f), [`d6e12a5`](https://github.com/pie-framework/pie-elements-ng/commit/d6e12a5e47e15a93507d7ef5a9eeeee02f230229), [`7cae8f9`](https://github.com/pie-framework/pie-elements-ng/commit/7cae8f985f8932ee3b6b1df8addec177405ad0c3), [`2f26122`](https://github.com/pie-framework/pie-elements-ng/commit/2f261228e302c3d8289d8f45232083e6fc73c5ae), [`4fe8ce6`](https://github.com/pie-framework/pie-elements-ng/commit/4fe8ce6735adf3b7923a657bca2d94883f374111), [`d242e4c`](https://github.com/pie-framework/pie-elements-ng/commit/d242e4cbf8f1194c5ae67689f2e3e21d5c783339), [`7abcbd2`](https://github.com/pie-framework/pie-elements-ng/commit/7abcbd20a631a99df3c58158eaee953596615633), [`7f5b63d`](https://github.com/pie-framework/pie-elements-ng/commit/7f5b63d4207ab434d313295a9cf582fc612e14ba), [`303496f`](https://github.com/pie-framework/pie-elements-ng/commit/303496f4da5b06cdf479ee4f184b07200bf34b53), [`6ed08c4`](https://github.com/pie-framework/pie-elements-ng/commit/6ed08c43bbfd26b6bcc34f50e0e6760ec02fe704), [`80e386a`](https://github.com/pie-framework/pie-elements-ng/commit/80e386ac213e0ed6e19168fa12d9e9e08e64c0b6), [`54541e0`](https://github.com/pie-framework/pie-elements-ng/commit/54541e041f18eeb625b517d95387e05102ce3e02), [`b6ef8b1`](https://github.com/pie-framework/pie-elements-ng/commit/b6ef8b1c432787df49293b9271b4bace5cd60d50), [`3bad6b6`](https://github.com/pie-framework/pie-elements-ng/commit/3bad6b6d27789a9c7d165d465f4846ce6d97d651), [`cd1f4f9`](https://github.com/pie-framework/pie-elements-ng/commit/cd1f4f9c26d72be0a486ab17d8d56ba529056755), [`c96fae3`](https://github.com/pie-framework/pie-elements-ng/commit/c96fae3a1d7ce9c94eada8d1ec7659e50bb26ec3), [`a4c6279`](https://github.com/pie-framework/pie-elements-ng/commit/a4c6279fa4175905f52c0696ae92eb53b21a6ce4)]:
  - @pie-lib/render-ui@8.0.0
  - @pie-element/shared-math-rendering-mathjax@0.1.1
  - @pie-element/shared-lodash@0.1.1

## 4.1.0-next.54

### Patch Changes

- Updated dependencies [cd1f4f9]
  - @pie-element/shared-math-rendering-mathjax@0.1.1-next.8
  - @pie-lib/render-ui@6.2.0-next.53

## 4.1.0-next.53

### Patch Changes

- Updated dependencies [3bad6b6]
  - @pie-element/shared-math-rendering-mathjax@0.1.1-next.7
  - @pie-lib/render-ui@6.2.0-next.52

## 4.1.0-next.52

### Patch Changes

- Updated dependencies [c96fae3]
  - @pie-lib/render-ui@6.2.0-next.51

## 4.1.0-next.51

### Minor Changes

- Add a surface theming token and use it for drag placeholders, so placeholder fills come from the theme instead of hard-coded greys (PIE-865, PIE-870, PIE-874, PIE-878)

### Patch Changes

- Publish ng ESM builds for PIE lib packages
- Paint the empty choice slot on the surface token, so placement-ordering's empty slots follow the theme (PIE-872)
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
- Updated dependencies [b6ef8b1]
- Updated dependencies
  - @pie-lib/render-ui@6.2.0-next.50
  - @pie-element/shared-math-rendering-mathjax@0.1.1-next.6
  - @pie-element/shared-lodash@0.1.1-next.3

## 4.1.0-next.50

### Patch Changes

- Updated dependencies [54541e0]
  - @pie-element/shared-math-rendering-mathjax@0.1.1-next.5
  - @pie-lib/render-ui@6.2.0-next.49

## 4.1.0-next.49

### Patch Changes

- Merge pull request #219 from pie-framework/chore/remove-unused-code

## 4.1.0-next.48

### Patch Changes

- Updated dependencies [80e386a]
  - @pie-element/shared-math-rendering-mathjax@0.1.1-next.4
  - @pie-lib/render-ui@6.2.0-next.48

## 4.1.0-next.47

### Patch Changes

- Updated dependencies [6ed08c4]
  - @pie-element/shared-math-rendering-mathjax@0.1.1-next.3
  - @pie-lib/render-ui@6.2.0-next.47

## 4.1.0-next.46

### Patch Changes

- 7abcbd2: Element packages export `./package.json` and accept React 18.2 or 19 as peers, and the React libraries they use accept React 19. `@emotion/style` and `@pie-lib/test-utils` are gone from runtime dependencies. Multiple choice dispatches `session-changed` when the student answers and no longer when its session is set, and EBSR's session holds a part's answer as soon as the part records it. MathJax initializes once per page, and `PieUpdateSession` types the `updateSession(id, element, properties)` call controllers make.
- Updated dependencies [7abcbd2]
  - @pie-element/shared-math-rendering-mathjax@0.1.1-next.2
  - @pie-lib/render-ui@6.2.0-next.46

## 4.1.0-next.45

### Patch Changes

- Updated dependencies
  - @pie-element/shared-math-rendering-mathjax@0.1.1-next.1
  - @pie-lib/render-ui@6.2.0-next.45

## 4.1.0-next.44

### Patch Changes

- Updated dependencies [d242e4c]
  - @pie-element/shared-lodash@0.1.1-next.2
  - @pie-lib/render-ui@6.2.0-next.44

## 4.1.0-next.43

### Patch Changes

- Merge pull request #131 from pie-framework/dependabot/bun/vitejs/plugin-react-6.1.1
- Updated dependencies
  - @pie-lib/render-ui@6.2.0-next.43

## 4.1.0-next.42

### Patch Changes

- 4fe8ce6: Paint the empty choice slot on the surface token, so placement-ordering's empty slots follow the theme (PIE-872)
- Updated dependencies [2f26122]
- Updated dependencies [4fe8ce6]
  - @pie-lib/render-ui@6.2.0-next.42

## 4.1.0-next.41

### Patch Changes

- @pie-lib/render-ui@6.2.0-next.41

## 4.1.0-next.40

### Minor Changes

- 7cae8f9: Add a surface theming token and use it for drag placeholders, so placeholder fills come from the theme instead of hard-coded greys (PIE-865, PIE-870, PIE-874, PIE-878)

### Patch Changes

- Updated dependencies [7cae8f9]
  - @pie-lib/render-ui@6.2.0-next.40

## 4.0.3-next.39

### Patch Changes

- Updated dependencies [d6e12a5]
  - @pie-lib/render-ui@6.1.1-next.39

## 4.0.3-next.38

### Patch Changes

- Updated dependencies
  - @pie-element/shared-lodash@0.1.1-next.1
  - @pie-lib/render-ui@6.1.1-next.38

## 4.0.3-next.37

### Patch Changes

- Updated dependencies
  - @pie-element/shared-math-rendering-mathjax@0.1.1-next.0
  - @pie-lib/render-ui@6.1.1-next.37

## 4.0.3-next.0

### Patch Changes

- a4c6279: Vendor the lodash helper surface through `@pie-element/shared-lodash` so browser ESM output no longer depends on runtime lodash or lodash-es resolution.

  Replace `@pie-lib/config-ui`'s tiny `mathjs` fraction-to-number usage with a generated local helper, while keeping `mathjs@^15.2.0` for packages such as `@pie-element/number-line` that use the broader math surface.

- Updated dependencies [a4c6279]
  - @pie-element/shared-lodash@0.1.1-next.0
  - @pie-lib/render-ui@6.1.1-next.0

## 4.0.3-next.0

### Patch Changes

- b34750c: Publish ng ESM builds for PIE lib packages
- Updated dependencies [b34750c]
  - @pie-lib/math-rendering@0.1.1-next.0
  - @pie-lib/render-ui@6.1.1-next.0
