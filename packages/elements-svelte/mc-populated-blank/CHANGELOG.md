# @pie-element/mc-populated-blank

## 0.4.3

### Patch Changes

- [#838](https://github.com/pie-framework/pie-elements-ng/pull/838) [`e4420d2`](https://github.com/pie-framework/pie-elements-ng/commit/e4420d2cdc877737d0f4190b3671967b85a0f652) Thanks [@chillenious](https://github.com/chillenious)! - fix(mc-populated-blank): set the blank against punctuation next to it (PIE-1824)

  In sentence layouts the blank no longer keeps a space before closing punctuation or after an opening bracket or quote, even where the template has one, and that punctuation stays on the blank's line. Templates with a space there, such as `wild {{blank}} .`, render `wild ___.` and no longer match Learnosity's cloze renderer.

- [#835](https://github.com/pie-framework/pie-elements-ng/pull/835) [`26f9685`](https://github.com/pie-framework/pie-elements-ng/commit/26f9685d7009682d119ac9cea80b444d55ddff7c) Thanks [@dependabot](https://github.com/apps/dependabot)! - chore(deps)(deps-dev): bump vite from 8.4.1 to 8.4.2
- Updated dependencies [[`578f698`](https://github.com/pie-framework/pie-elements-ng/commit/578f69881b8b5f8d7d217f4c61408cd81caeb208), [`0857e62`](https://github.com/pie-framework/pie-elements-ng/commit/0857e62c30633323c5b12de9950b08fbfc411921), [`9b22772`](https://github.com/pie-framework/pie-elements-ng/commit/9b227720060f4ecfdc97b7b10caafd9e62fbf393)]:
  - @pie-element/shared-i18n@0.2.2
  - @pie-element/shared-controller-utils@0.2.1
  - @pie-element/shared-types@0.2.8
  - @pie-element/shared-utils@0.1.13
  - @pie-lib/delivery-events-svelte@0.2.8

## 0.4.2

### Patch Changes

- [#810](https://github.com/pie-framework/pie-elements-ng/pull/810) [`401a3c9`](https://github.com/pie-framework/pie-elements-ng/commit/401a3c928384997e2438242fff98b53c409e3b36) Thanks [@chillenious](https://github.com/chillenious)! - fix: paint read-aloud highlights on bare choice-label text in iPad Safari (PIE-1784)
- Updated dependencies [[`a3d2e87`](https://github.com/pie-framework/pie-elements-ng/commit/a3d2e87497443f43e065859020066898ba4a64ae)]:
  - @pie-element/shared-utils@0.1.12

## 0.4.1

### Patch Changes

- [#803](https://github.com/pie-framework/pie-elements-ng/pull/803) [`63412ac`](https://github.com/pie-framework/pie-elements-ng/commit/63412ac44d46d84ec3666aea4c326888e9dac22b) Thanks [@chillenious](https://github.com/chillenious)! - A blank with no text to speak, empty or filled with an image, carries `data-tts-break-ms="600"`, so PIE read-aloud pauses where the answer goes instead of reading `I am going to [blank] the car.` as "I am going to the car" (PIE-1778).

- [#797](https://github.com/pie-framework/pie-elements-ng/pull/797) [`3b21f11`](https://github.com/pie-framework/pie-elements-ng/commit/3b21f112740e280128b28a56503f4d2470e41ed7) Thanks [@dependabot](https://github.com/apps/dependabot)! - chore(deps)(deps-dev): bump @sveltejs/vite-plugin-svelte from 7.3.1 to 7.3.3

- [#798](https://github.com/pie-framework/pie-elements-ng/pull/798) [`02f6cd6`](https://github.com/pie-framework/pie-elements-ng/commit/02f6cd6e67cf9bb83b85c51df6b76474874710c2) Thanks [@dependabot](https://github.com/apps/dependabot)! - chore(deps)(deps): bump svelte from 5.57.3 to 5.60.2
- Updated dependencies [[`f24e492`](https://github.com/pie-framework/pie-elements-ng/commit/f24e492aa90741fb1796a1e230bf1efb5c8e61db), [`ff6db22`](https://github.com/pie-framework/pie-elements-ng/commit/ff6db2279ac11d44fd8b5a701677879d252a7705)]:
  - @pie-element/shared-utils@0.1.11
  - @pie-element/shared-i18n@0.2.1
  - @pie-lib/delivery-events-svelte@0.2.7

## 0.4.0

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

- [#760](https://github.com/pie-framework/pie-elements-ng/pull/760) [`c216707`](https://github.com/pie-framework/pie-elements-ng/commit/c216707c763cffb637f925e9e6f2d8477b41da26) Thanks [@dependabot](https://github.com/apps/dependabot)! - chore(deps)(deps-dev): bump the test-dependencies group across 1 directory with 2 updates

- [#768](https://github.com/pie-framework/pie-elements-ng/pull/768) [`4b4f178`](https://github.com/pie-framework/pie-elements-ng/commit/4b4f178222f9a5084a730a0eb3e62d0ca0ed7ede) Thanks [@dependabot](https://github.com/apps/dependabot)! - chore(deps)(deps-dev): bump vite from 8.3.8 to 8.4.0
- Updated dependencies [[`ef6b26b`](https://github.com/pie-framework/pie-elements-ng/commit/ef6b26bb83e82546b681c726d13dcb5f17a9684f), [`9b2d275`](https://github.com/pie-framework/pie-elements-ng/commit/9b2d2750878d15c9b019e2fc910930a2556455b9), [`51dba27`](https://github.com/pie-framework/pie-elements-ng/commit/51dba27ebfde842d63f1260117f95676c3e94bbe), [`a864e68`](https://github.com/pie-framework/pie-elements-ng/commit/a864e68b6dc6f247e8f467058332b90d07dedddf)]:
  - @pie-element/shared-controller-utils@0.2.0
  - @pie-element/shared-i18n@0.2.0
  - @pie-element/shared-types@0.2.7
  - @pie-element/shared-utils@0.1.10
  - @pie-lib/delivery-events-svelte@0.2.6

## 0.3.10

### Patch Changes

- [#751](https://github.com/pie-framework/pie-elements-ng/pull/751) [`fec52d8`](https://github.com/pie-framework/pie-elements-ng/commit/fec52d85f31028af0b0cce036ff2b197af7f7bee) Thanks [@PatriciaRomaniuc](https://github.com/PatriciaRomaniuc)! - A word box drawn as a bordered table in an r1 token stem sits in line with the blank, as in Learnosity (PIE-1557). The stem kept its whitespace, so the newlines an author left around the box's table showed as an empty line and pushed the box a line below the blank; the r1 token layouts now collapse whitespace as any HTML does, and every other layout keeps it as before. The 150px box each stem token takes also reached the word inside the table, which grew the box from its authored 150px to about 200px and set the word at its bottom; a span inside a table now keeps its authored size, so the box is 150px with its word centred. Stems of 150px tokens and images lay out as before, and below 850px the stem still stacks at the left edge.

- [#725](https://github.com/pie-framework/pie-elements-ng/pull/725) [`0179f77`](https://github.com/pie-framework/pie-elements-ng/commit/0179f77af5f5ff71c98cf990ebdca043a64b2000) Thanks [@dependabot](https://github.com/apps/dependabot)! - chore(deps)(deps): bump the test-dependencies group across 1 directory with 3 updates

- [#738](https://github.com/pie-framework/pie-elements-ng/pull/738) [`7c6e5fe`](https://github.com/pie-framework/pie-elements-ng/commit/7c6e5fe2db04d38c3e4e56ad6ba61279fb022bde) Thanks [@chillenious](https://github.com/chillenious)! - fix(mc-populated-blank): theme the author placeholder panel
- Updated dependencies [[`758ed46`](https://github.com/pie-framework/pie-elements-ng/commit/758ed4698ec9866774a08e2a650a2c79f1713b7b), [`b374f1d`](https://github.com/pie-framework/pie-elements-ng/commit/b374f1d429e17ffa530d9a3c42f30c6f04357d7a), [`4cd6edd`](https://github.com/pie-framework/pie-elements-ng/commit/4cd6edd6c287992d1154d9247417e5498d2ea821)]:
  - @pie-element/shared-utils@0.1.9
  - @pie-element/shared-controller-utils@0.1.7
  - @pie-element/shared-i18n@0.1.5
  - @pie-element/shared-types@0.2.6
  - @pie-lib/delivery-events-svelte@0.2.5

## 0.3.9

### Patch Changes

- [#718](https://github.com/pie-framework/pie-elements-ng/pull/718) [`32d8334`](https://github.com/pie-framework/pie-elements-ng/commit/32d83340a0939d588bea7ab6297964ac68665821) Thanks [@chillenious](https://github.com/chillenious)! - chore: bump Kit, DaisyUI and Vite, share the IIFE and resolver configs, fix the dev:demo port lock
- Updated dependencies [[`5d5d6ab`](https://github.com/pie-framework/pie-elements-ng/commit/5d5d6abcdf7d12a03700d47d6744b404bd6187d3)]:
  - @pie-element/shared-controller-utils@0.1.6
  - @pie-element/shared-i18n@0.1.4
  - @pie-element/shared-types@0.2.5
  - @pie-element/shared-utils@0.1.8
  - @pie-lib/delivery-events-svelte@0.2.4

## 0.3.8

### Patch Changes

- [#637](https://github.com/pie-framework/pie-elements-ng/pull/637) [`c16bda2`](https://github.com/pie-framework/pie-elements-ng/commit/c16bda219ae96974e60e6e747809b1481c01bee8) Thanks [@chillenious](https://github.com/chillenious)! - A host plural override of one category no longer throws or hides the shipped categories: each category resolves through host messages and catalogs in lookup order. Host messages registered for a regional or differently-cased tag (`es-MX`, `ES`) layer over the shipped catalog the request resolves to, which still loads and gates `isLocaleReady`. The last `setLocale` call wins over a slower earlier one, and `loadLocale`, `isLocaleReady` and `forLocale` treat a non-string argument as no locale.

  A translator's `getLocale()` and `getDirection()` name the locale its strings are served in, English for a locale nothing ships or whose catalog failed, and chrome roots stamp that locale through the new `chromeLanguageAttributes`. video-stimulus stamps its content `lang` canonicalized, and math-templated follows a switch back to a locale already loaded.

- [#633](https://github.com/pie-framework/pie-elements-ng/pull/633) [`736ad4f`](https://github.com/pie-framework/pie-elements-ng/commit/736ad4fe6edf8a3fb5af17fe0adf0e936d1368ab) Thanks [@chillenious](https://github.com/chillenious)! - The Svelte elements' interface strings ship in fourteen interface languages and follow the interface locale a player publishes, else the item's declared language, else US English: the correct-answer and teacher-instructions toggles, status messages, blank and choice names, the Venn tray, region and tile names with their announcements, and the video's status messages and transcript controls. An element first renders once its language has loaded, so it shows no English frame first. The element keeps the item's declared language as its content `lang`, and stamps none for an item that declares none. A video stimulus with no declared language no longer reads as English, and its authored `uiText` overrides apply in every interface language.

- [#552](https://github.com/pie-framework/pie-elements-ng/pull/552) [`b00321c`](https://github.com/pie-framework/pie-elements-ng/commit/b00321cc5bc48b72de24f6e5db52fb446a5e9e8d) Thanks [@dependabot](https://github.com/apps/dependabot)! - chore(deps)(deps-dev): bump the dev-dependencies group across 1 directory with 3 updates

- [#559](https://github.com/pie-framework/pie-elements-ng/pull/559) [`efc633c`](https://github.com/pie-framework/pie-elements-ng/commit/efc633cb4a3b7870f2237d374d43bcd6d1b18d8c) Thanks [@dependabot](https://github.com/apps/dependabot)! - chore(deps)(deps-dev): bump vite from 8.3.4 to 8.3.5

- [#570](https://github.com/pie-framework/pie-elements-ng/pull/570) [`0585bc2`](https://github.com/pie-framework/pie-elements-ng/commit/0585bc20bf7669c380e6a30e6f8816152063d514) Thanks [@dependabot](https://github.com/apps/dependabot)! - chore(deps)(deps-dev): bump vitest from 4.1.11 to 5.0.5

- [#605](https://github.com/pie-framework/pie-elements-ng/pull/605) [`932e3d9`](https://github.com/pie-framework/pie-elements-ng/commit/932e3d92a3485296b95e1068080641f7c578858e) Thanks [@dependabot](https://github.com/apps/dependabot)! - chore(deps)(deps): bump svelte from 5.57.2 to 5.57.3

- [#615](https://github.com/pie-framework/pie-elements-ng/pull/615) [`ca4e017`](https://github.com/pie-framework/pie-elements-ng/commit/ca4e01737d08875caa6b334f0f596332a31be45e) Thanks [@chillenious](https://github.com/chillenious)! - chore: declare the MIT licence in every published manifest

- [#638](https://github.com/pie-framework/pie-elements-ng/pull/638) [`2d26dea`](https://github.com/pie-framework/pie-elements-ng/commit/2d26dea8459af2c542d4709885565a83d604a9d2) Thanks [@dependabot](https://github.com/apps/dependabot)! - chore(deps)(deps-dev): bump @biomejs/biome from 2.6.4 to 2.6.6 in the dev-dependencies group across 1 directory

- [#641](https://github.com/pie-framework/pie-elements-ng/pull/641) [`6b3a398`](https://github.com/pie-framework/pie-elements-ng/commit/6b3a3987fe0b11cc885d75168622ccbfa85d5e44) Thanks [@dependabot](https://github.com/apps/dependabot)! - chore(deps)(deps-dev): bump the test-dependencies group across 1 directory with 2 updates

- [#647](https://github.com/pie-framework/pie-elements-ng/pull/647) [`7d3a323`](https://github.com/pie-framework/pie-elements-ng/commit/7d3a32301eb3393937961919256da39e57e8104f) Thanks [@dependabot](https://github.com/apps/dependabot)! - chore(deps)(deps-dev): bump vite from 8.3.5 to 8.3.6

- [#656](https://github.com/pie-framework/pie-elements-ng/pull/656) [`ab1c731`](https://github.com/pie-framework/pie-elements-ng/commit/ab1c7310a6129afbbcfff49d9055ad726e2b9356) Thanks [@chillenious](https://github.com/chillenious)! - fix(packaging): ship the MIT LICENSE in every publishable package

- [#636](https://github.com/pie-framework/pie-elements-ng/pull/636) [`34c758a`](https://github.com/pie-framework/pie-elements-ng/commit/34c758adb5604f03fa325ef221ac1f0c65766e60) Thanks [@CarlaCostea](https://github.com/CarlaCostea)! - Declare `@pie-element/shared-i18n` as a dependency. The published type declarations import it, but it was listed only as a dev dependency.

- [#655](https://github.com/pie-framework/pie-elements-ng/pull/655) [`38838ba`](https://github.com/pie-framework/pie-elements-ng/commit/38838bae2b474a1cb629b6d47022c4b64b740850) Thanks [@chillenious](https://github.com/chillenious)! - Ship the license and NOTICE texts of every bundled third-party package in `THIRD_PARTY_LICENSES.txt` files beside the build output that bundles it.
- Updated dependencies [[`0a4b2fc`](https://github.com/pie-framework/pie-elements-ng/commit/0a4b2fc8b89bf4929e582824ad196a82561aa1f0), [`37648bb`](https://github.com/pie-framework/pie-elements-ng/commit/37648bbd3f84acb84b61cc8df5cc32c41bd7f719), [`dda73a6`](https://github.com/pie-framework/pie-elements-ng/commit/dda73a6124deccb371b9b93ab9c515495e1e7f35), [`c16bda2`](https://github.com/pie-framework/pie-elements-ng/commit/c16bda219ae96974e60e6e747809b1481c01bee8), [`c9ddebe`](https://github.com/pie-framework/pie-elements-ng/commit/c9ddebe12ab58d1d1c98a27f09aeca7005464253), [`736ad4f`](https://github.com/pie-framework/pie-elements-ng/commit/736ad4fe6edf8a3fb5af17fe0adf0e936d1368ab), [`8f90c30`](https://github.com/pie-framework/pie-elements-ng/commit/8f90c30d2149d0070c660208729d0cb506ebdc26), [`3d364e6`](https://github.com/pie-framework/pie-elements-ng/commit/3d364e651386bd5ec5c03c0cbac9800dbed51ea8), [`6ac2b66`](https://github.com/pie-framework/pie-elements-ng/commit/6ac2b6616b4c49333cf0aee02d08d89b453a73cd), [`5479c19`](https://github.com/pie-framework/pie-elements-ng/commit/5479c19523118e69286e8dc8d142eb183edbdf2b), [`2867c08`](https://github.com/pie-framework/pie-elements-ng/commit/2867c082419e42a211067959be12d8e310403e2e), [`ba9faca`](https://github.com/pie-framework/pie-elements-ng/commit/ba9facaa40cce2266b5357e137f83108101f346d), [`1f9a93f`](https://github.com/pie-framework/pie-elements-ng/commit/1f9a93f3e43c01c1c30fc811152b87a601888fa3), [`811b988`](https://github.com/pie-framework/pie-elements-ng/commit/811b988459b787adc5efaf9fb020055e67c6dbad), [`5314efa`](https://github.com/pie-framework/pie-elements-ng/commit/5314efacd01cac72358aceaaf157ed60d7c511f0), [`37be6b8`](https://github.com/pie-framework/pie-elements-ng/commit/37be6b84f1a50dcf53f6df9dccce05fd58d54c60), [`d18d9e7`](https://github.com/pie-framework/pie-elements-ng/commit/d18d9e72bb88dc5911cbbd3dab7d314682536961), [`db48dfd`](https://github.com/pie-framework/pie-elements-ng/commit/db48dfd851ae4385d068a9f94cc092bdd05833d3), [`f408704`](https://github.com/pie-framework/pie-elements-ng/commit/f40870446d77da573bc46584f5ffaf497d255688), [`f6e8801`](https://github.com/pie-framework/pie-elements-ng/commit/f6e880189215966f224b93da5072cfa1e8d1b839), [`4689dfa`](https://github.com/pie-framework/pie-elements-ng/commit/4689dfac1e9d83296c77ef001eabfac58ef62d16), [`d895fde`](https://github.com/pie-framework/pie-elements-ng/commit/d895fdeb39499be8bfff64d7e6f26e647959e948), [`9072e7c`](https://github.com/pie-framework/pie-elements-ng/commit/9072e7cca26f08246c8f85984651f5b3cbad1a93), [`38838ba`](https://github.com/pie-framework/pie-elements-ng/commit/38838bae2b474a1cb629b6d47022c4b64b740850), [`0fcf803`](https://github.com/pie-framework/pie-elements-ng/commit/0fcf8036fc88c44d4cb7b38181e99f7e21e0d2a2)]:
  - @pie-element/shared-controller-utils@0.1.5
  - @pie-element/shared-i18n@0.1.3
  - @pie-lib/delivery-events-svelte@0.2.3
  - @pie-element/shared-utils@0.1.7
  - @pie-element/shared-types@0.2.4

## 0.3.7

### Patch Changes

- [#537](https://github.com/pie-framework/pie-elements-ng/pull/537) [`b0ec80f`](https://github.com/pie-framework/pie-elements-ng/commit/b0ec80f12fd27eb84f8622ed31edd5a5b09712a5) Thanks [@chillenious](https://github.com/chillenious)! - The prompt-audio elements share one implementation of autoplay, `completeAudioEnabled` and audio
  timing from `@pie-element/shared-utils`. image-cloze-association now records `audioStartTime`,
  `audioEndTime` and `waitTime` like the others, so the session changes when its prompt audio ends
  (PIE-1340).

- [#500](https://github.com/pie-framework/pie-elements-ng/pull/500) [`51273e5`](https://github.com/pie-framework/pie-elements-ng/commit/51273e5d86c2cd0729ce19009c642c2429c63b26) Thanks [@dependabot](https://github.com/apps/dependabot)! - chore(deps)(deps-dev): bump @sveltejs/vite-plugin-svelte from 7.3.0 to 7.3.1

- [#501](https://github.com/pie-framework/pie-elements-ng/pull/501) [`6bf1082`](https://github.com/pie-framework/pie-elements-ng/commit/6bf1082d7732ff9c28a010d0344c1749852c43d3) Thanks [@dependabot](https://github.com/apps/dependabot)! - chore(deps)(deps-dev): bump vite from 8.1.5 to 8.3.4

- [#511](https://github.com/pie-framework/pie-elements-ng/pull/511) [`4328ad0`](https://github.com/pie-framework/pie-elements-ng/commit/4328ad030d6893467230860b6eae2922b15d231e) Thanks [@dependabot](https://github.com/apps/dependabot)! - chore(deps)(deps): bump svelte from 5.57.1 to 5.57.2
- Updated dependencies [[`b0ec80f`](https://github.com/pie-framework/pie-elements-ng/commit/b0ec80f12fd27eb84f8622ed31edd5a5b09712a5), [`79d8b17`](https://github.com/pie-framework/pie-elements-ng/commit/79d8b17e6925cd8256a9b76caf99efbcfa53567f), [`0a16eb5`](https://github.com/pie-framework/pie-elements-ng/commit/0a16eb585bd48633b5ec7d81a8cc502a8002d3a9)]:
  - @pie-element/shared-utils@0.1.6
  - @pie-element/shared-controller-utils@0.1.4
  - @pie-element/shared-types@0.2.3
  - @pie-lib/delivery-events-svelte@0.2.2

## 0.3.6

### Patch Changes

- [#476](https://github.com/pie-framework/pie-elements-ng/pull/476) [`306f0fd`](https://github.com/pie-framework/pie-elements-ng/commit/306f0fd281436a318a3c7b7d051e8bb65249b293) Thanks [@chillenious](https://github.com/chillenious)! - Prompt audio honours `autoplayAudioHeld`, which pie-players' item player writes when the host holds autoplay: the audio does not start on its own and the learner gets native controls to start it. EBSR holds both parts. The model sanitizer drops authored `autoplay`, so the model setting is the only start. Completion no longer waits on prompt audio that failed to load, has no source, or that a resumed session (`audioEndTime`) already played.
- Updated dependencies [[`306f0fd`](https://github.com/pie-framework/pie-elements-ng/commit/306f0fd281436a318a3c7b7d051e8bb65249b293), [`4d6379c`](https://github.com/pie-framework/pie-elements-ng/commit/4d6379cf5c32a6e89ba923cf167f125307d027e3), [`0ecc727`](https://github.com/pie-framework/pie-elements-ng/commit/0ecc727bcc895e989126c8f0fba4471eb41c0648)]:
  - @pie-element/shared-utils@0.1.5
  - @pie-element/shared-types@0.2.2
  - @pie-element/shared-controller-utils@0.1.3

## 0.3.5

### Patch Changes

- [#462](https://github.com/pie-framework/pie-elements-ng/pull/462) [`444c24c`](https://github.com/pie-framework/pie-elements-ng/commit/444c24cc4443d6f5a570278a9473cfdf70ee4dfb) Thanks [@chillenious](https://github.com/chillenious)! - Every `./browser/*` module exports `piePackage`, a frozen `{ name, version }` naming the package it was built from, so a host that bundles the module registers it with `registerPreloadedElements` without restating the package and version it installed.
- Updated dependencies []:
  - @pie-lib/delivery-events-svelte@0.2.1

## 0.3.4

### Patch Changes

- [#429](https://github.com/pie-framework/pie-elements-ng/pull/429) [`7ca6fe6`](https://github.com/pie-framework/pie-elements-ng/commit/7ca6fe6735c2b9b95209b39221c6484ac282bbdf) Thanks [@chillenious](https://github.com/chillenious)! - Each element publishes JSON Schemas for its model and session, and for its authoring configuration when it has one, at `@pie-element/<name>/schemas/<kind>.schema.json`. The root entry exports the `<Name>Model`, `<Name>Session` and `<Name>Configuration` types they are generated from. `@pie-element/shared-types` adds the authoring building blocks those types share.

  `docs:generate` in `@pie-element/cli` documents each property from the element's schemas, with its defaults alongside. `@pie-element/shared-types` drops `PieDocsPropertyMetadata`, `PieDocsViewMetadata` and the `description` and `metadata` fields of `PieDocsViewContract`, which no element set.
- Updated dependencies [[`7ca6fe6`](https://github.com/pie-framework/pie-elements-ng/commit/7ca6fe6735c2b9b95209b39221c6484ac282bbdf)]:
  - @pie-element/shared-types@0.2.1
  - @pie-element/shared-controller-utils@0.1.2
  - @pie-element/shared-utils@0.1.4

## 0.3.3

### Patch Changes

- [#405](https://github.com/pie-framework/pie-elements-ng/pull/405) [`a75c837`](https://github.com/pie-framework/pie-elements-ng/commit/a75c83724bee761c6a2776393375add83b36d613) Thanks [@chillenious](https://github.com/chillenious)! - The blank holds the size of its largest choice from the start, so filling it no longer moves the stem or the choices; inline-sentence items, whose blank had no set size, grew and shifted on every selection. Picture choices show and fit their tiles: in pie-players an SVG with no width or height of its own left its tile empty, and a 150px picture overflowed its 149px tile into a scroll bar. In the r1 variants a picture choice fills the CQT's 150px box in its tile, as it already did in the blank, where a smaller picture showed at its own size (PIE-1247).
- Updated dependencies [[`b0fd8ee`](https://github.com/pie-framework/pie-elements-ng/commit/b0fd8ee4fd76fd3c3bd4c02276673e05965a5184), [`df25564`](https://github.com/pie-framework/pie-elements-ng/commit/df25564aa0a53f3f47b23a620a5fe4ab91c3f9f5)]:
  - @pie-element/shared-utils@0.1.3

## 0.3.2

### Patch Changes

- [#392](https://github.com/pie-framework/pie-elements-ng/pull/392) [`600bb62`](https://github.com/pie-framework/pie-elements-ng/commit/600bb62bb6913a232361372b84352e7623b08102) Thanks [@chillenious](https://github.com/chillenious)! - fix: sanitize element model HTML before it reaches the DOM
- Updated dependencies [[`0804268`](https://github.com/pie-framework/pie-elements-ng/commit/080426876dda8057c150dd4b2e08f5e0f00c45ec)]:
  - @pie-element/shared-utils@0.1.2

## 0.3.1

### Patch Changes

- [#341](https://github.com/pie-framework/pie-elements-ng/pull/341) [`4f881e3`](https://github.com/pie-framework/pie-elements-ng/commit/4f881e3247d930284a790b149d01a6c766eeac40) Thanks [@chillenious](https://github.com/chillenious)! - The delivery views of mc-populated-blank, simple-cloze and venn-classification take their surfaces, ink, borders, show-correct-answer icon and feedback glyphs from the `--pie-*` theme, keeping the old colours as fallbacks. With no theme, the venn outside-region divider and tile tray border darken to #64748b and the tray's drop outline to #0284c7 to clear 3:1, and the mc-populated-blank listen button sits on a fixed white plate so its artwork stays legible on a dark page.

- [#377](https://github.com/pie-framework/pie-elements-ng/pull/377) [`60460ab`](https://github.com/pie-framework/pie-elements-ng/commit/60460ab627460c556f0333897a38916f73689456) Thanks [@chillenious](https://github.com/chillenious)! - mc-populated-blank stores the learner's pick as `value`, a one-entry array of choice ids as in multiple-choice, in place of `choiceId` (PIE-1218). Hosts that read the response from `value` now get it. Sessions holding `choiceId` still score and render, and the next pick replaces it.

- [#310](https://github.com/pie-framework/pie-elements-ng/pull/310) [`b717f8f`](https://github.com/pie-framework/pie-elements-ng/commit/b717f8f957eaebcf28238a2ceb8e9dedf21fdbbd) Thanks [@chillenious](https://github.com/chillenious)! - fix(mc-populated-blank): render the radios at 24x24

## 0.3.0

### Minor Changes

- [#75](https://github.com/pie-framework/pie-elements-ng/pull/75) [`392bfcf`](https://github.com/pie-framework/pie-elements-ng/commit/392bfcf44840c2e0f1ec012096a909ffb8665d7e) Thanks [@chillenious](https://github.com/chillenious)! - stop rendering the audio transcript in delivery; the toolkit renders it PIE-855

- [#123](https://github.com/pie-framework/pie-elements-ng/pull/123) [`7cae8f9`](https://github.com/pie-framework/pie-elements-ng/commit/7cae8f985f8932ee3b6b1df8addec177405ad0c3) Thanks [@CarlaCostea](https://github.com/CarlaCostea)! - Announce the blank's state and the options available in it to screen readers, so a blank's current value and its choices are reachable without sight (PIE-784)

- [#193](https://github.com/pie-framework/pie-elements-ng/pull/193) [`7077034`](https://github.com/pie-framework/pie-elements-ng/commit/7077034c1ab4fdda2e0bd844716aed79e4f02493) Thanks [@PatriciaRomaniuc](https://github.com/PatriciaRomaniuc)! - `completeAudioEnabled` now works on its own. With prompt audio present, the item only reports `complete: true` once the audio has played to the end, whether autoplay, the audio button or the native controls started it. Previously the setting only took effect when `autoplayAudioEnabled` was also on.

  Behaviour change for hosts that set `completeAudioEnabled` without `autoplayAudioEnabled`: those items no longer report complete right after a response; they wait for the prompt audio to finish. The "click to enable audio" overlay still only appears with autoplay on.

### Patch Changes

- [#33](https://github.com/pie-framework/pie-elements-ng/pull/33) [`33d27e0`](https://github.com/pie-framework/pie-elements-ng/commit/33d27e0e13954e986a4a7e8a45e7508f1628712b) Thanks [@chillenious](https://github.com/chillenious)! - define and enforce packaging contracts PIE-626

- [#35](https://github.com/pie-framework/pie-elements-ng/pull/35) [`b82e87c`](https://github.com/pie-framework/pie-elements-ng/commit/b82e87c1bd6c138b3d88bdb69b12731795ba9297) Thanks [@chillenious](https://github.com/chillenious)! - Prepare all PIE element packages for the next prerelease patch wave

- [#59](https://github.com/pie-framework/pie-elements-ng/pull/59) [`fbf3695`](https://github.com/pie-framework/pie-elements-ng/commit/fbf3695636c20afa6a31655c5f1a1d6ed130a374) Thanks [@CarlaCostea](https://github.com/CarlaCostea)! - Trigger the next prerelease patch for all PIE element packages.

- [#59](https://github.com/pie-framework/pie-elements-ng/pull/59) [`d0f8d8e`](https://github.com/pie-framework/pie-elements-ng/commit/d0f8d8ead911f8c6256a4898a2f6b6863b7538ac) Thanks [@CarlaCostea](https://github.com/CarlaCostea)! - Trigger another prerelease patch for all PIE element packages.

- [#86](https://github.com/pie-framework/pie-elements-ng/pull/86) [`7634975`](https://github.com/pie-framework/pie-elements-ng/commit/763497514babf6377d15b3416f7459fc0c3e5857) Thanks [@chillenious](https://github.com/chillenious)! - Fix: bring the Svelte elements' `--pie-*` reads back inside the pie-players theming contract (PIE-857)

  The `--pie-correct-answer-*` family was invented by these packages, so the
  `pie-players` token registry could not see it and no color scheme overrode it.
  The 13 names are retired; `mc-populated-blank` now reads the canonical tokens
  they indirected through (`--pie-correct-secondary`, `--pie-incorrect-icon`,
  `--pie-tertiary-light`, and so on) with the canonical defaults as fallbacks.
  Resolved colors are unchanged under a themed host.

  Focus outlines no longer hardcode a blue. `mc-populated-blank` read
  `--pie-focus`, which nothing defines, and `venn-classification` used a literal
  `#2563eb` in four places; both now chain through `--pie-focus-outline`,
  `--pie-button-focus-outline`, and `--pie-focus-checked-border`, so the outline
  follows the active color scheme.

- [#139](https://github.com/pie-framework/pie-elements-ng/pull/139) [`9eaefde`](https://github.com/pie-framework/pie-elements-ng/commit/9eaefdeb7818224f1c77be7d242cabe01e7e1920) Thanks [@chillenious](https://github.com/chillenious)! - Bottom-anchor a selected answer against the blank's underline and keep the blank out of the stem's shared baseline row, so choosing an option no longer shifts sibling stem tokens in the r1 CQT layouts, and size distractor images embedded as raw markup in labelHtml at 150x150 (CONTOOL-3159)

- [#147](https://github.com/pie-framework/pie-elements-ng/pull/147) [`ea07637`](https://github.com/pie-framework/pie-elements-ng/commit/ea0763784c4c84bc1b9a0ee7e04a461ff2b5ef76) Thanks [@chillenious](https://github.com/chillenious)! - The Svelte delivery elements write each session update into the object the player handed them, through the new `writeSessionInPlace` in `@pie-lib/delivery-events-svelte` (PIE-1058).

  A player reads the learner's response back off that object, so replacing the reference left the player's entry at its load-time value and the forwarded container normalized to `session: null` with `intent: "metadata-only"`. All three elements-svelte packages shared the defect, and `mc-populated-blank`'s audio handlers dropped `audioStartTime`/`audioEndTime` the same way.

  The elements-svelte packages do not adopt `createSessionNotifier`: they dispatch synchronously, so installing `commitPendingSession()` would tell a player they had committed when nothing was pending.

- [#168](https://github.com/pie-framework/pie-elements-ng/pull/168) [`0f1b96e`](https://github.com/pie-framework/pie-elements-ng/commit/0f1b96e33ead1c1f47a87b291692880991c53a3e) Thanks [@chillenious](https://github.com/chillenious)! - Lays itself out without the host's Tailwind, keeps its variant CSS to its own roots (per build, and inside a host's shadow root), and prints the answer key and teacher instructions for instructors only, with image choices printed as images. Instructors see teacher instructions in delivery, an item without a language is no longer marked as English, `lockChoiceOrder: false` shuffles the choices as in multiple-choice (`shuffle: true` still counts when `lockChoiceOrder` is unset), and `validate` honours its `config` and reports errors in multiple-choice's shape (`answerChoices`, `choices` by id, `correctResponse`). `alwaysShowCorrect` is gone: players show the key through `createCorrectResponseSession`. (PIE-1075)

- [#165](https://github.com/pie-framework/pie-elements-ng/pull/165) [`5afe90a`](https://github.com/pie-framework/pie-elements-ng/commit/5afe90ab66b9c620c7f5ee6b8082866ec9bbb668) Thanks [@chillenious](https://github.com/chillenious)! - Leave the session's `id` and `element` to the player, so a versioned tag survives a response (PIE-1075). Audio timing now survives the learner's next pick and `waitTime` is recorded, and a reset session clears the selection. An item missing its prompt, template or choices no longer shows demo content.

- [#168](https://github.com/pie-framework/pie-elements-ng/pull/168) [`2bb02ad`](https://github.com/pie-framework/pie-elements-ng/commit/2bb02ad58032658871f6456960a25346a13ccb66) Thanks [@chillenious](https://github.com/chillenious)! - Take learner-facing strings from `@pie-lib/translator` in the item's `language`, as the React elements do. mc-populated-blank no longer reads `uiText`, and uses `locale` when `language` is unset.

- [#179](https://github.com/pie-framework/pie-elements-ng/pull/179) [`53bed4b`](https://github.com/pie-framework/pie-elements-ng/commit/53bed4b0373ba756b545f45541a6af2d9430da52) Thanks [@chillenious](https://github.com/chillenious)! - `defineDeliveryElement` builds a Svelte delivery element from its component and an `isComplete` rule, and hands the component `onSessionChange` as a prop. `resolveDeliveryHost`, `forwardSessionChange` and `DeliveryHostElement` are removed. The three Svelte elements are built on it: `element.session` returns the player's session object after an update, and mc-populated-blank's `model-set` now reports a restored response as complete.

- [#183](https://github.com/pie-framework/pie-elements-ng/pull/183) [`7ed1380`](https://github.com/pie-framework/pie-elements-ng/commit/7ed1380dc61c0faa72d1ae33e965ea1c5cc48019) Thanks [@chillenious](https://github.com/chillenious)! - The `narrowHorizontalChoiceMaxWidthPx` layout limit is removed: it has had no effect since the choice tiles moved into their own component.

- [#178](https://github.com/pie-framework/pie-elements-ng/pull/178) [`dad31dc`](https://github.com/pie-framework/pie-elements-ng/commit/dad31dcc718bf7f5438ac1ee1fb2e2cae89c650b) Thanks [@chillenious](https://github.com/chillenious)! - Print renders the delivery component as a player shows the printout's role in `view` mode, so it takes the variant layout and inline-sentence spacing; an instructor's key fills the blank and checks the key's choice, in place of the `(key)` label, which is removed from the translator.

- [#183](https://github.com/pie-framework/pie-elements-ng/pull/183) [`2a4317f`](https://github.com/pie-framework/pie-elements-ng/commit/2a4317f9d4fcbfb0b192ff0b5587d2f7f68bd949) Thanks [@chillenious](https://github.com/chillenious)! - Hovered, selected and scored choices set their text colour along with their background, and the vic variants' red blank answer carries its white surface, so a CQT variant's fixed colours keep AA contrast under a dark colour scheme.

- [#185](https://github.com/pie-framework/pie-elements-ng/pull/185) [`0f34f86`](https://github.com/pie-framework/pie-elements-ng/commit/0f34f867b6088f0c59dc7aab99d3858dcebb36c4) Thanks [@chillenious](https://github.com/chillenious)! - An r1 item on the `inline_sentence` layout keeps its stem on one line: the 150px Learnosity token box now applies only to the r1 token layouts.

- [#149](https://github.com/pie-framework/pie-elements-ng/pull/149) [`80b5869`](https://github.com/pie-framework/pie-elements-ng/commit/80b5869903116541f6c1c95f534072678e1223d9) Thanks [@arimieandreea](https://github.com/arimieandreea)! - A text answer in a sel_r1-g_plusggg blank sits on its underline, level with the stem word, as in Learnosity; image answers keep the 156px box.

- [#180](https://github.com/pie-framework/pie-elements-ng/pull/180) [`34065a2`](https://github.com/pie-framework/pie-elements-ng/commit/34065a2fbad1edb51c145dcbdae4d80106c180ca) Thanks [@chillenious](https://github.com/chillenious)! - The package root re-exports `./delivery/index.js` instead of bundling a second copy of it, so `@pie-element/<name>` and `@pie-element/<name>/delivery` export the same element class. `dist/index.js.map` is no longer published.

- [#198](https://github.com/pie-framework/pie-elements-ng/pull/198) [`7abcbd2`](https://github.com/pie-framework/pie-elements-ng/commit/7abcbd20a631a99df3c58158eaee953596615633) Thanks [@chillenious](https://github.com/chillenious)! - Element packages export `./package.json` and accept React 18.2 or 19 as peers, and the React libraries they use accept React 19. `@emotion/style` and `@pie-lib/test-utils` are gone from runtime dependencies. Multiple choice dispatches `session-changed` when the student answers and no longer when its session is set, and EBSR's session holds a part's answer as soon as the part records it. MathJax initializes once per page, and `PieUpdateSession` types the `updateSession(id, element, properties)` call controllers make.

- [#203](https://github.com/pie-framework/pie-elements-ng/pull/203) [`59115a7`](https://github.com/pie-framework/pie-elements-ng/commit/59115a71f75b5a763bfb1f2407af440d9351ea45) Thanks [@chillenious](https://github.com/chillenious)! - A stored choice order shows only the choices it lists, as in the other elements. A choice added to the item after the order was saved is left out, where it was appended.

- [#203](https://github.com/pie-framework/pie-elements-ng/pull/203) [`1ecdcf5`](https://github.com/pie-framework/pie-elements-ng/commit/1ecdcf5e66d6f87e4bdfeea54b1228c00bd01ac9) Thanks [@chillenious](https://github.com/chillenious)! - The instructor role no longer locks the choice order, as in pie-elements: an instructor sees the order stored in the session, and a session with none gets a new shuffle, saved as for a student. inline-dropdown still shows an instructor the authored order in view and evaluate mode while choice rationales are enabled. A host that wants the authored order sets `env['@pie-element'].lockChoiceOrder`. (PIE-714)

- [#204](https://github.com/pie-framework/pie-elements-ng/pull/204) [`f64aeac`](https://github.com/pie-framework/pie-elements-ng/commit/f64aeac84eef164000a855e6ac2842d0067e26aa) Thanks [@chillenious](https://github.com/chillenious)! - The `./browser/*` exports declare `types`, pointing at the declarations of the matching `./delivery`, `./author`, `./controller` and `./print` entries.

- [#209](https://github.com/pie-framework/pie-elements-ng/pull/209) [`8bd4fe2`](https://github.com/pie-framework/pie-elements-ng/commit/8bd4fe251a62a4a1b7a33b45b22e4fab6d3fb1b1) Thanks [@chillenious](https://github.com/chillenious)! - Shipped type declarations resolve for a client that installs only the package: `@pie-lib/delivery-events-svelte`, which the delivery types reference, is now a dependency, and relative declaration imports carry their `.js` extension for `moduleResolution: node16`.

- [#265](https://github.com/pie-framework/pie-elements-ng/pull/265) [`ce67393`](https://github.com/pie-framework/pie-elements-ng/commit/ce67393e5fefd8736fca96e7c92a36a129b068f3) Thanks [@CarlaCostea](https://github.com/CarlaCostea)! - Merge pull request [#210](https://github.com/pie-framework/pie-elements-ng/issues/210) from pie-framework/dependabot/github_actions/actions/cache-6

- [#237](https://github.com/pie-framework/pie-elements-ng/pull/237) [`bde7249`](https://github.com/pie-framework/pie-elements-ng/commit/bde7249cb7a6248ff71fa47667e4a0a6252a20a8) Thanks [@chillenious](https://github.com/chillenious)! - The show-correct-answer toggle and teacher instructions render above the stem on the grid layouts, together with the prompt in one `pie-header` block; before, they fell below the answer choices.

- [#238](https://github.com/pie-framework/pie-elements-ng/pull/238) [`7180cd3`](https://github.com/pie-framework/pie-elements-ng/commit/7180cd300172528481352ef76a2824b46f57e059) Thanks [@chillenious](https://github.com/chillenious)! - The bundled audio button icons are optimized, bringing the delivery bundle back from 119 KB to about 73 KB gzipped.

- [#237](https://github.com/pie-framework/pie-elements-ng/pull/237) [`bde7249`](https://github.com/pie-framework/pie-elements-ng/commit/bde7249cb7a6248ff71fa47667e4a0a6252a20a8) Thanks [@chillenious](https://github.com/chillenious)! - A prompt now renders above the stem on the grid layouts: `inline_sentence` with the Listen button, `token_sequence` and `stimulus_image_blank`. Before, it fell below the answer choices. An `iat-align-center` block is centred. A prompt that holds no text or media renders nothing, and the choices keep their own label.

- [#231](https://github.com/pie-framework/pie-elements-ng/pull/231) [`5eaa1f7`](https://github.com/pie-framework/pie-elements-ng/commit/5eaa1f745974c11d140e78d414d49def136b03fe) Thanks [@chillenious](https://github.com/chillenious)! - Order choices with `lockChoices` and `getShuffledChoices` from `@pie-element/shared-controller-utils`, as the other elements do. A new shuffle is now saved for a session without an `id` or `element` too.

- [#236](https://github.com/pie-framework/pie-elements-ng/pull/236) [`ff302e2`](https://github.com/pie-framework/pie-elements-ng/commit/ff302e20e17b2b6ae995ad243f5877998d275cf9) Thanks [@JimArgeropoulos](https://github.com/JimArgeropoulos)! - Bundle the default audio play button SVGs instead of loading them from an external CDN

- [#243](https://github.com/pie-framework/pie-elements-ng/pull/243) [`869af7f`](https://github.com/pie-framework/pie-elements-ng/commit/869af7f17807b5c9de9e7a48648d4ebd6457ff92) Thanks [@chillenious](https://github.com/chillenious)! - The CQT variants' blank has no inline padding, as in Learnosity, so a placed answer image fills its 150px box again. The sel_vic and sr_vic distractor radios sit 20px from the row edge and their label, centred on it, at Learnosity's row spacing.

- [#243](https://github.com/pie-framework/pie-elements-ng/pull/243) [`c79d359`](https://github.com/pie-framework/pie-elements-ng/commit/c79d35980b36b4236d17b7b55b60744c2f13ef27) Thanks [@chillenious](https://github.com/chillenious)! - Below 850px the audio-blank, token, stimulus-image and inline-sentence-with-audio layouts stack in one column at the left edge, as the Learnosity CQT templates do: the listen button above the stem, then the stem, blank and answer tiles. Stacked tiles keep their pixel width, and the sel_r1 token stems and the sel_vic sentence follow Learnosity's narrow layout. This breakpoint was 760px.

- [#243](https://github.com/pie-framework/pie-elements-ng/pull/243) [`c8e7701`](https://github.com/pie-framework/pie-elements-ng/commit/c8e77014d35e66c7a5ca4e3e788c82907915c5c7) Thanks [@chillenious](https://github.com/chillenious)! - The sel_r1 token layouts bottom-align stem tokens and the placed answer in their 150px boxes beside a 160px blank, as Learnosity does, so the text sits just above the underline and the blank keeps one height empty and filled. The sel_vic sentence starts at the content's left edge, inset 20px from 850px up.

- [#265](https://github.com/pie-framework/pie-elements-ng/pull/265) [`986996b`](https://github.com/pie-framework/pie-elements-ng/commit/986996b9231d21dda9ce97957f2100069f46f775) Thanks [@CarlaCostea](https://github.com/CarlaCostea)! - Merge pull request [#247](https://github.com/pie-framework/pie-elements-ng/issues/247) from pie-framework/docs/mc-populated-blank-r1-token-wireframes

- [#257](https://github.com/pie-framework/pie-elements-ng/pull/257) [`3e49e88`](https://github.com/pie-framework/pie-elements-ng/commit/3e49e88b2768e706859eb54e1dfcb5223afe8b4c) Thanks [@chillenious](https://github.com/chillenious)! - The variant stylesheets drop their source comments, and the README drops the stylesheet refresh steps that relied on them.

- [#143](https://github.com/pie-framework/pie-elements-ng/pull/143) [`b59ecfe`](https://github.com/pie-framework/pie-elements-ng/commit/b59ecfeb174c333846cc2754ee8f877f12f26ac5) Thanks [@chillenious](https://github.com/chillenious)! - Republish with no `devDependencies` in the manifest, so the production bundler can install
  this element.

  `pie-api-aws` extracts each element tarball as a yarn workspace member, and yarn installs
  workspace members' devDependencies. This element's manifest pinned
  `@pie-lib/delivery-events-svelte@0.1.0`, a workspace package that is versioned but never
  published, so the install failed before webpack ran and no bundle containing this element
  could be built.

- [#142](https://github.com/pie-framework/pie-elements-ng/pull/142) [`8d69fb5`](https://github.com/pie-framework/pie-elements-ng/commit/8d69fb58ff9b482b46d74a9165ac4a4da700b8c9) Thanks [@chillenious](https://github.com/chillenious)! - Publish a root `print.js` shim from print-bearing elements, and resolve bundler entry
  subpaths from what a package declares.

  An alias-based IIFE builder resolves `@pie-element/<element>/print` as a filesystem path
  and never reads the exports map, so print needs the same root shim `controller.js` and
  `configure.js` already provide. Without it the subpath resolved only from TypeScript
  sources, so print worked in a workspace build and failed every build against published
  tarballs — taking the whole bundle with it rather than just the print view.

- [#184](https://github.com/pie-framework/pie-elements-ng/pull/184) [`76a901f`](https://github.com/pie-framework/pie-elements-ng/commit/76a901f1b32044be59e16b519e058929978c3cc1) Thanks [@chillenious](https://github.com/chillenious)! - Author elements dispatch each edit as a bubbling `model.updated` from the element itself and keep the edit as the element's `model` across a detach and re-attach. venn-classification fills missing fields from its controller defaults, and mc-populated-blank's placeholder author view declares `model` and `configuration` and reports browser-ESM authoring unsupported.
- Updated dependencies [[`509caf6`](https://github.com/pie-framework/pie-elements-ng/commit/509caf638617921bb62037b4e0d5d69b5bdca37d), [`5ca8ec1`](https://github.com/pie-framework/pie-elements-ng/commit/5ca8ec140ac4b115c8d11cb783d856be42f3de7b), [`1d74cc2`](https://github.com/pie-framework/pie-elements-ng/commit/1d74cc2527432a58a73752b62e069fbf92fa0a43), [`ea07637`](https://github.com/pie-framework/pie-elements-ng/commit/ea0763784c4c84bc1b9a0ee7e04a461ff2b5ef76), [`a84b6c5`](https://github.com/pie-framework/pie-elements-ng/commit/a84b6c5e14a67655c8e5e8ec7840032ea8ef8713), [`54d6ad4`](https://github.com/pie-framework/pie-elements-ng/commit/54d6ad4b28fe9c0c9a3e7c36d856b24da0c124a0), [`a84b6c5`](https://github.com/pie-framework/pie-elements-ng/commit/a84b6c5e14a67655c8e5e8ec7840032ea8ef8713), [`53bed4b`](https://github.com/pie-framework/pie-elements-ng/commit/53bed4b0373ba756b545f45541a6af2d9430da52), [`7abcbd2`](https://github.com/pie-framework/pie-elements-ng/commit/7abcbd20a631a99df3c58158eaee953596615633), [`1ecdcf5`](https://github.com/pie-framework/pie-elements-ng/commit/1ecdcf5e66d6f87e4bdfeea54b1228c00bd01ac9), [`24caee6`](https://github.com/pie-framework/pie-elements-ng/commit/24caee65b3f6bc3ae0c0682da71b1ee01f160fb4), [`24caee6`](https://github.com/pie-framework/pie-elements-ng/commit/24caee65b3f6bc3ae0c0682da71b1ee01f160fb4), [`e3aa4f8`](https://github.com/pie-framework/pie-elements-ng/commit/e3aa4f863fddb219b58e9cdb0ababeeb84795021), [`3e49e88`](https://github.com/pie-framework/pie-elements-ng/commit/3e49e88b2768e706859eb54e1dfcb5223afe8b4c), [`4ffda53`](https://github.com/pie-framework/pie-elements-ng/commit/4ffda53aa3441080a56847d43b43698ba9a8d735)]:
  - @pie-element/shared-controller-utils@0.1.1
  - @pie-element/shared-types@0.2.0
  - @pie-lib/delivery-events-svelte@0.2.0

## 0.3.0-next.29

### Patch Changes

- 3e49e88: The variant stylesheets drop their source comments, and the README drops the stylesheet refresh steps that relied on them.
- Updated dependencies [3e49e88]
  - @pie-element/shared-types@0.2.0-next.5
  - @pie-element/shared-controller-utils@0.1.1-next.8

## 0.3.0-next.28

### Patch Changes

- Merge pull request #247 from pie-framework/docs/mc-populated-blank-r1-token-wireframes

## 0.3.0-next.27

### Patch Changes

- 869af7f: The CQT variants' blank has no inline padding, as in Learnosity, so a placed answer image fills its 150px box again. The sel_vic and sr_vic distractor radios sit 20px from the row edge and their label, centred on it, at Learnosity's row spacing.
- c79d359: Below 850px the audio-blank, token, stimulus-image and inline-sentence-with-audio layouts stack in one column at the left edge, as the Learnosity CQT templates do: the listen button above the stem, then the stem, blank and answer tiles. Stacked tiles keep their pixel width, and the sel_r1 token stems and the sel_vic sentence follow Learnosity's narrow layout. This breakpoint was 760px.
- c8e7701: The sel_r1 token layouts bottom-align stem tokens and the placed answer in their 150px boxes beside a 160px blank, as Learnosity does, so the text sits just above the underline and the blank keeps one height empty and filled. The sel_vic sentence starts at the content's left edge, inset 20px from 850px up.

## 0.3.0-next.26

### Patch Changes

- 7180cd3: The bundled audio button icons are optimized, bringing the delivery bundle back from 119 KB to about 73 KB gzipped.

## 0.3.0-next.25

### Patch Changes

- bde7249: The show-correct-answer toggle and teacher instructions render above the stem on the grid layouts, together with the prompt in one `pie-header` block; before, they fell below the answer choices.
- bde7249: A prompt now renders above the stem on the grid layouts: `inline_sentence` with the Listen button, `token_sequence` and `stimulus_image_blank`. Before, it fell below the answer choices. An `iat-align-center` block is centred. A prompt that holds no text or media renders nothing, and the choices keep their own label.

## 0.3.0-next.24

### Patch Changes

- ff302e2: Bundle the default audio play button SVGs instead of loading them from an external CDN

## 0.3.0-next.23

### Patch Changes

- Updated dependencies [4ffda53]
  - @pie-element/shared-types@0.2.0-next.4
  - @pie-element/shared-controller-utils@0.1.1-next.7

## 0.3.0-next.22

### Minor Changes

- stop rendering the audio transcript in delivery; the toolkit renders it PIE-855
- Announce the blank's state and the options available in it to screen readers, so a blank's current value and its choices are reachable without sight (PIE-784)
- `completeAudioEnabled` now works on its own. With prompt audio present, the item only reports `complete: true` once the audio has played to the end, whether autoplay, the audio button or the native controls started it. Previously the setting only took effect when `autoplayAudioEnabled` was also on.

  Behaviour change for hosts that set `completeAudioEnabled` without `autoplayAudioEnabled`: those items no longer report complete right after a response; they wait for the prompt audio to finish. The "click to enable audio" overlay still only appears with autoplay on.

### Patch Changes

- define and enforce packaging contracts PIE-626
- Prepare all PIE element packages for the next prerelease patch wave
- Trigger the next prerelease patch for all PIE element packages.
- Trigger another prerelease patch for all PIE element packages.
- Fix: bring the Svelte elements' `--pie-*` reads back inside the pie-players theming contract (PIE-857)

  The `--pie-correct-answer-*` family was invented by these packages, so the
  `pie-players` token registry could not see it and no color scheme overrode it.
  The 13 names are retired; `mc-populated-blank` now reads the canonical tokens
  they indirected through (`--pie-correct-secondary`, `--pie-incorrect-icon`,
  `--pie-tertiary-light`, and so on) with the canonical defaults as fallbacks.
  Resolved colors are unchanged under a themed host.

  Focus outlines no longer hardcode a blue. `mc-populated-blank` read
  `--pie-focus`, which nothing defines, and `venn-classification` used a literal
  `#2563eb` in four places; both now chain through `--pie-focus-outline`,
  `--pie-button-focus-outline`, and `--pie-focus-checked-border`, so the outline
  follows the active color scheme.
- Bottom-anchor a selected answer against the blank's underline and keep the blank out of the stem's shared baseline row, so choosing an option no longer shifts sibling stem tokens in the r1 CQT layouts, and size distractor images embedded as raw markup in labelHtml at 150x150 (CONTOOL-3159)
- The Svelte delivery elements write each session update into the object the player handed them, through the new `writeSessionInPlace` in `@pie-lib/delivery-events-svelte` (PIE-1058).

  A player reads the learner's response back off that object, so replacing the reference left the player's entry at its load-time value and the forwarded container normalized to `session: null` with `intent: "metadata-only"`. All three elements-svelte packages shared the defect, and `mc-populated-blank`'s audio handlers dropped `audioStartTime`/`audioEndTime` the same way.

  The elements-svelte packages do not adopt `createSessionNotifier`: they dispatch synchronously, so installing `commitPendingSession()` would tell a player they had committed when nothing was pending.
- Lays itself out without the host's Tailwind, keeps its variant CSS to its own roots (per build, and inside a host's shadow root), and prints the answer key and teacher instructions for instructors only, with image choices printed as images. Instructors see teacher instructions in delivery, an item without a language is no longer marked as English, `lockChoiceOrder: false` shuffles the choices as in multiple-choice (`shuffle: true` still counts when `lockChoiceOrder` is unset), and `validate` honours its `config` and reports errors in multiple-choice's shape (`answerChoices`, `choices` by id, `correctResponse`). `alwaysShowCorrect` is gone: players show the key through `createCorrectResponseSession`. (PIE-1075)
- Leave the session's `id` and `element` to the player, so a versioned tag survives a response (PIE-1075). Audio timing now survives the learner's next pick and `waitTime` is recorded, and a reset session clears the selection. An item missing its prompt, template or choices no longer shows demo content.
- Take learner-facing strings from `@pie-lib/translator` in the item's `language`, as the React elements do. mc-populated-blank no longer reads `uiText`, and uses `locale` when `language` is unset.
- `defineDeliveryElement` builds a Svelte delivery element from its component and an `isComplete` rule, and hands the component `onSessionChange` as a prop. `resolveDeliveryHost`, `forwardSessionChange` and `DeliveryHostElement` are removed. The three Svelte elements are built on it: `element.session` returns the player's session object after an update, and mc-populated-blank's `model-set` now reports a restored response as complete.
- The `narrowHorizontalChoiceMaxWidthPx` layout limit is removed: it has had no effect since the choice tiles moved into their own component.
- Print renders the delivery component as a player shows the printout's role in `view` mode, so it takes the variant layout and inline-sentence spacing; an instructor's key fills the blank and checks the key's choice, in place of the `(key)` label, which is removed from the translator.
- Hovered, selected and scored choices set their text colour along with their background, and the vic variants' red blank answer carries its white surface, so a CQT variant's fixed colours keep AA contrast under a dark colour scheme.
- An r1 item on the `inline_sentence` layout keeps its stem on one line: the 150px Learnosity token box now applies only to the r1 token layouts.
- A text answer in a sel_r1-g_plusggg blank sits on its underline, level with the stem word, as in Learnosity; image answers keep the 156px box.
- The package root re-exports `./delivery/index.js` instead of bundling a second copy of it, so `@pie-element/<name>` and `@pie-element/<name>/delivery` export the same element class. `dist/index.js.map` is no longer published.
- Element packages export `./package.json` and accept React 18.2 or 19 as peers, and the React libraries they use accept React 19. `@emotion/style` and `@pie-lib/test-utils` are gone from runtime dependencies. Multiple choice dispatches `session-changed` when the student answers and no longer when its session is set, and EBSR's session holds a part's answer as soon as the part records it. MathJax initializes once per page, and `PieUpdateSession` types the `updateSession(id, element, properties)` call controllers make.
- A stored choice order shows only the choices it lists, as in the other elements. A choice added to the item after the order was saved is left out, where it was appended.
- The instructor role no longer locks the choice order, as in pie-elements: an instructor sees the order stored in the session, and a session with none gets a new shuffle, saved as for a student. inline-dropdown still shows an instructor the authored order in view and evaluate mode while choice rationales are enabled. A host that wants the authored order sets `env['@pie-element'].lockChoiceOrder`. (PIE-714)
- The `./browser/*` exports declare `types`, pointing at the declarations of the matching `./delivery`, `./author`, `./controller` and `./print` entries.
- Shipped type declarations resolve for a client that installs only the package: `@pie-lib/delivery-events-svelte`, which the delivery types reference, is now a dependency, and relative declaration imports carry their `.js` extension for `moduleResolution: node16`.
- Merge pull request #210 from pie-framework/dependabot/github_actions/actions/cache-6
- 5eaa1f7: Order choices with `lockChoices` and `getShuffledChoices` from `@pie-element/shared-controller-utils`, as the other elements do. A new shuffle is now saved for a session without an `id` or `element` too.
- Republish with no `devDependencies` in the manifest, so the production bundler can install
  this element.

  `pie-api-aws` extracts each element tarball as a yarn workspace member, and yarn installs
  workspace members' devDependencies. This element's manifest pinned
  `@pie-lib/delivery-events-svelte@0.1.0`, a workspace package that is versioned but never
  published, so the install failed before webpack ran and no bundle containing this element
  could be built.
- Publish a root `print.js` shim from print-bearing elements, and resolve bundler entry
  subpaths from what a package declares.

  An alias-based IIFE builder resolves `@pie-element/<element>/print` as a filesystem path
  and never reads the exports map, so print needs the same root shim `controller.js` and
  `configure.js` already provide. Without it the subpath resolved only from TypeScript
  sources, so print worked in a workspace build and failed every build against published
  tarballs — taking the whole bundle with it rather than just the print view.
- Author elements dispatch each edit as a bubbling `model.updated` from the element itself and keep the edit as the element's `model` across a detach and re-attach. venn-classification fills missing fields from its controller defaults, and mc-populated-blank's placeholder author view declares `model` and `configuration` and reports browser-ESM authoring unsupported.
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
  - @pie-element/shared-controller-utils@0.1.1-next.6
  - @pie-element/shared-types@0.2.0-next.3
  - @pie-lib/delivery-events-svelte@0.2.0-next.5

## 0.3.0-next.21

### Patch Changes

- Merge pull request #210 from pie-framework/dependabot/github_actions/actions/cache-6

## 0.3.0-next.20

### Patch Changes

- 8bd4fe2: Shipped type declarations resolve for a client that installs only the package: `@pie-lib/delivery-events-svelte`, which the delivery types reference, is now a dependency, and relative declaration imports carry their `.js` extension for `moduleResolution: node16`.

## 0.3.0-next.19

### Patch Changes

- 59115a7: A stored choice order shows only the choices it lists, as in the other elements. A choice added to the item after the order was saved is left out, where it was appended.
- 1ecdcf5: The instructor role no longer locks the choice order, as in pie-elements: an instructor sees the order stored in the session, and a session with none gets a new shuffle, saved as for a student. inline-dropdown still shows an instructor the authored order in view and evaluate mode while choice rationales are enabled. A host that wants the authored order sets `env['@pie-element'].lockChoiceOrder`. (PIE-714)

## 0.3.0-next.18

### Patch Changes

- f64aeac: The `./browser/*` exports declare `types`, pointing at the declarations of the matching `./delivery`, `./author`, `./controller` and `./print` entries.

## 0.3.0-next.17

### Patch Changes

- 7abcbd2: Element packages export `./package.json` and accept React 18.2 or 19 as peers, and the React libraries they use accept React 19. `@emotion/style` and `@pie-lib/test-utils` are gone from runtime dependencies. Multiple choice dispatches `session-changed` when the student answers and no longer when its session is set, and EBSR's session holds a part's answer as soon as the part records it. MathJax initializes once per page, and `PieUpdateSession` types the `updateSession(id, element, properties)` call controllers make.

## 0.3.0-next.16

### Minor Changes

- 7077034: `completeAudioEnabled` now works on its own. With prompt audio present, the item only reports `complete: true` once the audio has played to the end, whether autoplay, the audio button or the native controls started it. Previously the setting only took effect when `autoplayAudioEnabled` was also on.

  Behaviour change for hosts that set `completeAudioEnabled` without `autoplayAudioEnabled`: those items no longer report complete right after a response; they wait for the prompt audio to finish. The "click to enable audio" overlay still only appears with autoplay on.

## 0.3.0-next.15

### Patch Changes

- 76a901f: Author elements dispatch each edit as a bubbling `model.updated` from the element itself and keep the edit as the element's `model` across a detach and re-attach. venn-classification fills missing fields from its controller defaults, and mc-populated-blank's placeholder author view declares `model` and `configuration` and reports browser-ESM authoring unsupported.

## 0.3.0-next.14

### Patch Changes

- 0f34f86: An r1 item on the `inline_sentence` layout keeps its stem on one line: the 150px Learnosity token box now applies only to the r1 token layouts.

## 0.3.0-next.13

### Patch Changes

- 7ed1380: The `narrowHorizontalChoiceMaxWidthPx` layout limit is removed: it has had no effect since the choice tiles moved into their own component.
- 2a4317f: Hovered, selected and scored choices set their text colour along with their background, and the vic variants' red blank answer carries its white surface, so a CQT variant's fixed colours keep AA contrast under a dark colour scheme.

## 0.3.0-next.12

### Patch Changes

- 80b5869: A text answer in a sel_r1-g_plusggg blank sits on its underline, level with the stem word, as in Learnosity; image answers keep the 156px box.

## 0.3.0-next.11

### Patch Changes

- 53bed4b: `defineDeliveryElement` builds a Svelte delivery element from its component and an `isComplete` rule, and hands the component `onSessionChange` as a prop. `resolveDeliveryHost`, `forwardSessionChange` and `DeliveryHostElement` are removed. The three Svelte elements are built on it: `element.session` returns the player's session object after an update, and mc-populated-blank's `model-set` now reports a restored response as complete.
- dad31dc: Print renders the delivery component as a player shows the printout's role in `view` mode, so it takes the variant layout and inline-sentence spacing; an instructor's key fills the blank and checks the key's choice, in place of the `(key)` label, which is removed from the translator.
- 34065a2: The package root re-exports `./delivery/index.js` instead of bundling a second copy of it, so `@pie-element/<name>` and `@pie-element/<name>/delivery` export the same element class. `dist/index.js.map` is no longer published.

## 0.3.0-next.10

### Patch Changes

- 0f1b96e: Lays itself out without the host's Tailwind, keeps its variant CSS to its own roots (per build, and inside a host's shadow root), and prints the answer key and teacher instructions for instructors only, with image choices printed as images. Instructors see teacher instructions in delivery, an item without a language is no longer marked as English, `lockChoiceOrder: false` shuffles the choices as in multiple-choice (`shuffle: true` still counts when `lockChoiceOrder` is unset), and `validate` honours its `config` and reports errors in multiple-choice's shape (`answerChoices`, `choices` by id, `correctResponse`). `alwaysShowCorrect` is gone: players show the key through `createCorrectResponseSession`. (PIE-1075)
- 5afe90a: Leave the session's `id` and `element` to the player, so a versioned tag survives a response (PIE-1075). Audio timing now survives the learner's next pick and `waitTime` is recorded, and a reset session clears the selection. An item missing its prompt, template or choices no longer shows demo content.
- 2bb02ad: Take learner-facing strings from `@pie-lib/translator` in the item's `language`, as the React elements do. mc-populated-blank no longer reads `uiText`, and uses `locale` when `language` is unset.

## 0.3.0-next.9

### Patch Changes

- ea07637: The Svelte delivery elements write each session update into the object the player handed them, through the new `writeSessionInPlace` in `@pie-lib/delivery-events-svelte` (PIE-1058).

  A player reads the learner's response back off that object, so replacing the reference left the player's entry at its load-time value and the forwarded container normalized to `session: null` with `intent: "metadata-only"`. All three elements-svelte packages shared the defect, and `mc-populated-blank`'s audio handlers dropped `audioStartTime`/`audioEndTime` the same way.

  The elements-svelte packages do not adopt `createSessionNotifier`: they dispatch synchronously, so installing `commitPendingSession()` would tell a player they had committed when nothing was pending.

## 0.3.0-next.8

### Patch Changes

- b59ecfe: Republish with no `devDependencies` in the manifest, so the production bundler can install
  this element.

  `pie-api-aws` extracts each element tarball as a yarn workspace member, and yarn installs
  workspace members' devDependencies. This element's manifest pinned
  `@pie-lib/delivery-events-svelte@0.1.0`, a workspace package that is versioned but never
  published, so the install failed before webpack ran and no bundle containing this element
  could be built.

## 0.3.0-next.7

### Patch Changes

- 8d69fb5: Publish a root `print.js` shim from print-bearing elements, and resolve bundler entry
  subpaths from what a package declares.

  An alias-based IIFE builder resolves `@pie-element/<element>/print` as a filesystem path
  and never reads the exports map, so print needs the same root shim `controller.js` and
  `configure.js` already provide. Without it the subpath resolved only from TypeScript
  sources, so print worked in a workspace build and failed every build against published
  tarballs — taking the whole bundle with it rather than just the print view.

## 0.3.0-next.6

### Patch Changes

- 9eaefde: Bottom-anchor a selected answer against the blank's underline and keep the blank out of the stem's shared baseline row, so choosing an option no longer shifts sibling stem tokens in the r1 CQT layouts, and size distractor images embedded as raw markup in labelHtml at 150x150 (CONTOOL-3159)

## 0.3.0-next.5

### Minor Changes

- 7cae8f9: Announce the blank's state and the options available in it to screen readers, so a blank's current value and its choices are reachable without sight (PIE-784)

## 0.3.0-next.4

### Minor Changes

- 392bfcf: stop rendering the audio transcript in delivery; the toolkit renders it PIE-855

### Patch Changes

- 7634975: Fix: bring the Svelte elements' `--pie-*` reads back inside the pie-players theming contract (PIE-857)

  The `--pie-correct-answer-*` family was invented by these packages, so the
  `pie-players` token registry could not see it and no color scheme overrode it.
  The 13 names are retired; `mc-populated-blank` now reads the canonical tokens
  they indirected through (`--pie-correct-secondary`, `--pie-incorrect-icon`,
  `--pie-tertiary-light`, and so on) with the canonical defaults as fallbacks.
  Resolved colors are unchanged under a themed host.

  Focus outlines no longer hardcode a blue. `mc-populated-blank` read
  `--pie-focus`, which nothing defines, and `venn-classification` used a literal
  `#2563eb` in four places; both now chain through `--pie-focus-outline`,
  `--pie-button-focus-outline`, and `--pie-focus-checked-border`, so the outline
  follows the active color scheme.

  `@pie-lib/styling-svelte` drops `correctAnswerTokens`, `CorrectAnswerTokens`,
  and `correctAnswerTokensToCssVars`, which defined the retired family and had no
  importers.

## 0.2.13-next.3

### Patch Changes

- Trigger another prerelease patch for all PIE element packages.

## 0.2.13-next.2

### Patch Changes

- Trigger the next prerelease patch for all PIE element packages.

## 0.2.13-next.1

### Patch Changes

- Prepare all PIE element packages for the next prerelease patch wave

## 0.2.13-next.0

### Patch Changes

- 33d27e0: define and enforce packaging contracts PIE-626

## 0.2.12

### Patch Changes

- Publish a dist-only package surface so hosts can consume the Svelte element without source files, Svelte peer dependencies, or unpublished workspace runtime dependencies.

## 0.2.11

### Patch Changes

- dcd5aa2: Added parity tests between McPopulatedBlank and Learnosity CQTs. McPopulatedBlank now looks and acts much more like the CQTs. Ready for review by others.

## 0.2.10

### Patch Changes

- Prepare a patch release for mc-populated-blank

## 0.2.9

### Patch Changes

- Add published root `controller.js` shim for `pie-api-aws` alias-based controller resolution compatibility.

## 0.2.8

### Patch Changes

- Publish latest mc-populated-blank delivery and demo updates.

## 0.2.7

### Patch Changes

- Add explicit pie.controller metadata for Svelte elements so client-player bundles include controllers

## 0.2.6

### Patch Changes

- Expose controller in package entry for client-player bundles so evaluate mode computes correctness

## 0.2.5

### Patch Changes

- Align evaluate correctness contract and scorer parity for mc-populated-blank

## 0.2.4

### Patch Changes

- Publish Svelte styling under a publishable npm scope and update dependent packages to consume the published library.
- Updated dependencies
  - @pie-lib/styling-svelte@0.1.2

## 0.2.3

### Patch Changes

- Publish @pie-lib-svelte/styling and update mc-populated-blank to depend on a published styling package for external installs.
- Updated dependencies
  - @pie-lib-svelte/styling@0.1.1

## 0.2.2

### Patch Changes

- Release mc-populated-blank with unanswered evaluate correctness feedback parity and regression coverage.

## 0.2.1

### Patch Changes

- Prepare a patch release for mc-populated-blank.

## 0.2.0

### Minor Changes

- 46e30e2: Initial publish of `@pie-element/mc-populated-blank`: Svelte 5 element for multiple-choice answers that populate a `{{blank}}` slot in an HTML template, with optional audio/transcript, author UI, controller, and print surface. Synthetic demos in element-demo and pie-players item-demos.
