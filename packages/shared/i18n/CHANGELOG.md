# @pie-element/shared-i18n

## 0.2.2

### Patch Changes

- [#834](https://github.com/pie-framework/pie-elements-ng/pull/834) [`4f1ec97`](https://github.com/pie-framework/pie-elements-ng/commit/4f1ec97081cf4f5640fd1f68fbec3b996d915e92) Thanks [@dependabot](https://github.com/apps/dependabot)! - chore(deps)(deps): bump @pie-players/pie-context from 1.0.0-beta.12 to 1.0.0-beta.14

- [#835](https://github.com/pie-framework/pie-elements-ng/pull/835) [`26f9685`](https://github.com/pie-framework/pie-elements-ng/commit/26f9685d7009682d119ac9cea80b444d55ddff7c) Thanks [@dependabot](https://github.com/apps/dependabot)! - chore(deps)(deps-dev): bump vite from 8.4.1 to 8.4.2

## 0.2.1

### Patch Changes

- [#792](https://github.com/pie-framework/pie-elements-ng/pull/792) [`4c1c70c`](https://github.com/pie-framework/pie-elements-ng/commit/4c1c70cc506b258e49784636ed7c77de06993657) Thanks [@dependabot](https://github.com/apps/dependabot)! - chore(deps)(deps): bump @pie-players/pie-context from 1.0.0-beta.10 to 1.0.0-beta.12

## 0.2.0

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

- [#760](https://github.com/pie-framework/pie-elements-ng/pull/760) [`c216707`](https://github.com/pie-framework/pie-elements-ng/commit/c216707c763cffb637f925e9e6f2d8477b41da26) Thanks [@dependabot](https://github.com/apps/dependabot)! - chore(deps)(deps-dev): bump the test-dependencies group across 1 directory with 2 updates

- [#768](https://github.com/pie-framework/pie-elements-ng/pull/768) [`4b4f178`](https://github.com/pie-framework/pie-elements-ng/commit/4b4f178222f9a5084a730a0eb3e62d0ca0ed7ede) Thanks [@dependabot](https://github.com/apps/dependabot)! - chore(deps)(deps-dev): bump vite from 8.3.8 to 8.4.0

## 0.1.5

### Patch Changes

- [#725](https://github.com/pie-framework/pie-elements-ng/pull/725) [`0179f77`](https://github.com/pie-framework/pie-elements-ng/commit/0179f77af5f5ff71c98cf990ebdca043a64b2000) Thanks [@dependabot](https://github.com/apps/dependabot)! - chore(deps)(deps): bump the test-dependencies group across 1 directory with 3 updates

## 0.1.4

### Patch Changes

- [#718](https://github.com/pie-framework/pie-elements-ng/pull/718) [`32d8334`](https://github.com/pie-framework/pie-elements-ng/commit/32d83340a0939d588bea7ab6297964ac68665821) Thanks [@chillenious](https://github.com/chillenious)! - chore: bump Kit, DaisyUI and Vite, share the IIFE and resolver configs, fix the dev:demo port lock

## 0.1.3

### Patch Changes

- [#635](https://github.com/pie-framework/pie-elements-ng/pull/635) [`dda73a6`](https://github.com/pie-framework/pie-elements-ng/commit/dda73a6124deccb371b9b93ab9c515495e1e7f35) Thanks [@chillenious](https://github.com/chillenious)! - complex-rubric passes the item's `language` to its embedded rubric unless that rubric declares its own. `@pie-element/shared-i18n` exports `authoredOrDefault`, which the alternates notes now share; a stored default with non-breaking spaces also counts as no note. `ConstructedResponse` in `@pie-lib/mask-markup` names its blanks in `language` and marks their text in the new `contentLanguage`, so explicit-constructed-response's blank names follow the interface locale. `@pie-lib/editable-html-tip-tap` labels its toolbar in the published interface locale, else its `language`.

- [#637](https://github.com/pie-framework/pie-elements-ng/pull/637) [`c16bda2`](https://github.com/pie-framework/pie-elements-ng/commit/c16bda219ae96974e60e6e747809b1481c01bee8) Thanks [@chillenious](https://github.com/chillenious)! - A host plural override of one category no longer throws or hides the shipped categories: each category resolves through host messages and catalogs in lookup order. Host messages registered for a regional or differently-cased tag (`es-MX`, `ES`) layer over the shipped catalog the request resolves to, which still loads and gates `isLocaleReady`. The last `setLocale` call wins over a slower earlier one, and `loadLocale`, `isLocaleReady` and `forLocale` treat a non-string argument as no locale.

  A translator's `getLocale()` and `getDirection()` name the locale its strings are served in, English for a locale nothing ships or whose catalog failed, and chrome roots stamp that locale through the new `chromeLanguageAttributes`. video-stimulus stamps its content `lang` canonicalized, and math-templated follows a switch back to a locale already loaded.

- [#548](https://github.com/pie-framework/pie-elements-ng/pull/548) [`c9ddebe`](https://github.com/pie-framework/pie-elements-ng/commit/c9ddebe12ab58d1d1c98a27f09aeca7005464253) Thanks [@chillenious](https://github.com/chillenious)! - Locale resolution stays within the requested script. `zh-TW` and `zh-HK` reach a `zh-Hant` catalog, and render English when only the Simplified `zh` ships; `sr-ME` reaches `sr-Latn` and skips the Cyrillic `sr`. A request whose script matches resolves as before.

- [#564](https://github.com/pie-framework/pie-elements-ng/pull/564) [`3d364e6`](https://github.com/pie-framework/pie-elements-ng/commit/3d364e651386bd5ec5c03c0cbac9800dbed51ea8) Thanks [@chillenious](https://github.com/chillenious)! - `interfaceLocaleContext` and `InterfaceLocaleContextValue` come from `@pie-players/pie-context` 1.0.0-beta.6, which now publishes them, in place of a local copy on the same `Symbol.for` key.

- [#552](https://github.com/pie-framework/pie-elements-ng/pull/552) [`b00321c`](https://github.com/pie-framework/pie-elements-ng/commit/b00321cc5bc48b72de24f6e5db52fb446a5e9e8d) Thanks [@dependabot](https://github.com/apps/dependabot)! - chore(deps)(deps-dev): bump the dev-dependencies group across 1 directory with 3 updates

- [#559](https://github.com/pie-framework/pie-elements-ng/pull/559) [`efc633c`](https://github.com/pie-framework/pie-elements-ng/commit/efc633cb4a3b7870f2237d374d43bcd6d1b18d8c) Thanks [@dependabot](https://github.com/apps/dependabot)! - chore(deps)(deps-dev): bump vite from 8.3.4 to 8.3.5

- [#570](https://github.com/pie-framework/pie-elements-ng/pull/570) [`0585bc2`](https://github.com/pie-framework/pie-elements-ng/commit/0585bc20bf7669c380e6a30e6f8816152063d514) Thanks [@dependabot](https://github.com/apps/dependabot)! - chore(deps)(deps-dev): bump vitest from 4.1.11 to 5.0.5

- [#603](https://github.com/pie-framework/pie-elements-ng/pull/603) [`c0d40a0`](https://github.com/pie-framework/pie-elements-ng/commit/c0d40a001058f0051e7e557b1f1da8ba217233e5) Thanks [@dependabot](https://github.com/apps/dependabot)! - chore(deps)(deps): bump @pie-players/pie-context from 1.0.0-beta.6 to 1.0.0-beta.7

- [#628](https://github.com/pie-framework/pie-elements-ng/pull/628) [`70b7343`](https://github.com/pie-framework/pie-elements-ng/commit/70b7343bb8bae491e1b7219509f203b788915ff4) Thanks [@chillenious](https://github.com/chillenious)! - docs(i18n): keep the declared-language fallback for interface chrome permanently

- [#638](https://github.com/pie-framework/pie-elements-ng/pull/638) [`2d26dea`](https://github.com/pie-framework/pie-elements-ng/commit/2d26dea8459af2c542d4709885565a83d604a9d2) Thanks [@dependabot](https://github.com/apps/dependabot)! - chore(deps)(deps-dev): bump @biomejs/biome from 2.6.4 to 2.6.6 in the dev-dependencies group across 1 directory

- [#641](https://github.com/pie-framework/pie-elements-ng/pull/641) [`6b3a398`](https://github.com/pie-framework/pie-elements-ng/commit/6b3a3987fe0b11cc885d75168622ccbfa85d5e44) Thanks [@dependabot](https://github.com/apps/dependabot)! - chore(deps)(deps-dev): bump the test-dependencies group across 1 directory with 2 updates

- [#647](https://github.com/pie-framework/pie-elements-ng/pull/647) [`7d3a323`](https://github.com/pie-framework/pie-elements-ng/commit/7d3a32301eb3393937961919256da39e57e8104f) Thanks [@dependabot](https://github.com/apps/dependabot)! - chore(deps)(deps-dev): bump vite from 8.3.5 to 8.3.6

- [#656](https://github.com/pie-framework/pie-elements-ng/pull/656) [`ab1c731`](https://github.com/pie-framework/pie-elements-ng/commit/ab1c7310a6129afbbcfff49d9055ad726e2b9356) Thanks [@chillenious](https://github.com/chillenious)! - fix(packaging): ship the MIT LICENSE in every publishable package

- [#687](https://github.com/pie-framework/pie-elements-ng/pull/687) [`e0e39b7`](https://github.com/pie-framework/pie-elements-ng/commit/e0e39b73edc6cbe89afa07d222bf8db3236e1e38) Thanks [@dependabot](https://github.com/apps/dependabot)! - chore(deps)(deps): bump @pie-players/pie-context from 1.0.0-beta.7 to 1.0.0-beta.10

- [#661](https://github.com/pie-framework/pie-elements-ng/pull/661) [`d895fde`](https://github.com/pie-framework/pie-elements-ng/commit/d895fdeb39499be8bfff64d7e6f26e647959e948) Thanks [@chillenious](https://github.com/chillenious)! - The engine imports its language-tag code and the conformance spec from `@pie-players/pie-language-tags`, the package pie-players' engine uses, so a request carrying variant subtags (`de-CH-1996`) now widens only to a sibling catalog with the same variants, as pie-players does, and otherwise renders English.

- [#655](https://github.com/pie-framework/pie-elements-ng/pull/655) [`38838ba`](https://github.com/pie-framework/pie-elements-ng/commit/38838bae2b474a1cb629b6d47022c4b64b740850) Thanks [@chillenious](https://github.com/chillenious)! - Ship the license and NOTICE texts of every bundled third-party package in `THIRD_PARTY_LICENSES.txt` files beside the build output that bundles it.

## 0.1.2

### Patch Changes

- [#487](https://github.com/pie-framework/pie-elements-ng/pull/487) [`5566524`](https://github.com/pie-framework/pie-elements-ng/commit/55665241c2ab33e8e7b659801d36edb7b78aa62b) Thanks [@chillenious](https://github.com/chillenious)! - Adds the interface-locale subscriber: `subscribeInterfaceLocale(element, onLocale)` resolves
  `pie.interfaceLocale` — the composition context the item and section players answer from their
  `locale` attribute — with the document-root retry, so an element mounted before its player's
  provider connects is answered when it announces itself. With no player the callback never fires
  and the caller keeps its fallback. The key is built with pie-context's own factory on the shared
  `Symbol.for` registration; the constant becomes the package import when the pinned
  `@pie-players/pie-context` ships `interfaceLocaleContext`.

- [#491](https://github.com/pie-framework/pie-elements-ng/pull/491) [`14e6adc`](https://github.com/pie-framework/pie-elements-ng/commit/14e6adcb7caecb4d746d575927fdeaeb7c84e2f2) Thanks [@chillenious](https://github.com/chillenious)! - test(i18n): the cross-repository conformance spec

- [#501](https://github.com/pie-framework/pie-elements-ng/pull/501) [`6bf1082`](https://github.com/pie-framework/pie-elements-ng/commit/6bf1082d7732ff9c28a010d0344c1749852c43d3) Thanks [@dependabot](https://github.com/apps/dependabot)! - chore(deps)(deps-dev): bump vite from 8.1.5 to 8.3.4

## 0.1.1

### Patch Changes

- [#475](https://github.com/pie-framework/pie-elements-ng/pull/475) [`d6b12ad`](https://github.com/pie-framework/pie-elements-ng/commit/d6b12ad98e8c9417588803b1cfaaed60dcebd18d) Thanks [@chillenious](https://github.com/chillenious)! - Add `@pie-element/shared-i18n`: per-package interface-string catalogs with `en-US` bundled and every other locale loaded on demand, and `registerMessages`, through which a host renames a string or serves a locale no package ships.

- [#482](https://github.com/pie-framework/pie-elements-ng/pull/482) [`6f14e54`](https://github.com/pie-framework/pie-elements-ng/commit/6f14e54211250dd1180d4c687a0057c7a7e60a20) Thanks [@chillenious](https://github.com/chillenious)! - Numeric placeholder values now render through `Intl.NumberFormat` for the active locale, so digits and grouping follow CLDR locale defaults: `fr` groups with narrow no-break spaces, `en-US` with commas, and a regional Arabic locale such as `ar-SA` renders Arabic-Indic digits (current CLDR resolves bare `ar` to Western digits). Counts under 1,000 in Latin-script locales render exactly as before, and string values are untouched. `registerMessages` overrides are unaffected.
