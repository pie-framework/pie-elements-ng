# @pie-element/shared-types

## 0.2.8

### Patch Changes

- [#835](https://github.com/pie-framework/pie-elements-ng/pull/835) [`26f9685`](https://github.com/pie-framework/pie-elements-ng/commit/26f9685d7009682d119ac9cea80b444d55ddff7c) Thanks [@dependabot](https://github.com/apps/dependabot)! - chore(deps)(deps-dev): bump vite from 8.4.1 to 8.4.2

- [#820](https://github.com/pie-framework/pie-elements-ng/pull/820) [`9b22772`](https://github.com/pie-framework/pie-elements-ng/commit/9b227720060f4ecfdc97b7b10caafd9e62fbf393) Thanks [@lakatosandrei](https://github.com/lakatosandrei)! - feat: withhold the correct response in evaluate mode when the env sets `revealCorrectResponse: false`

  With `role: "student"`, multiple-choice, ebsr, explicit-constructed-response, inline-dropdown and math-inline mark only the student's own response, and offer no Show correct answer toggle. Their view model holds no correct response. pie-players' item session control sets the field under `feedback: "correctness"`. An env without the field, or with `role: "instructor"`, renders as before. `withholdsCorrectResponse(env)` in `@pie-element/shared-controller-utils` is the check.

## 0.2.7

### Patch Changes

- [#760](https://github.com/pie-framework/pie-elements-ng/pull/760) [`c216707`](https://github.com/pie-framework/pie-elements-ng/commit/c216707c763cffb637f925e9e6f2d8477b41da26) Thanks [@dependabot](https://github.com/apps/dependabot)! - chore(deps)(deps-dev): bump the test-dependencies group across 1 directory with 2 updates

- [#768](https://github.com/pie-framework/pie-elements-ng/pull/768) [`4b4f178`](https://github.com/pie-framework/pie-elements-ng/commit/4b4f178222f9a5084a730a0eb3e62d0ca0ed7ede) Thanks [@dependabot](https://github.com/apps/dependabot)! - chore(deps)(deps-dev): bump vite from 8.3.8 to 8.4.0

## 0.2.6

### Patch Changes

- [#725](https://github.com/pie-framework/pie-elements-ng/pull/725) [`0179f77`](https://github.com/pie-framework/pie-elements-ng/commit/0179f77af5f5ff71c98cf990ebdca043a64b2000) Thanks [@dependabot](https://github.com/apps/dependabot)! - chore(deps)(deps): bump the test-dependencies group across 1 directory with 3 updates

## 0.2.5

### Patch Changes

- [#718](https://github.com/pie-framework/pie-elements-ng/pull/718) [`32d8334`](https://github.com/pie-framework/pie-elements-ng/commit/32d83340a0939d588bea7ab6297964ac68665821) Thanks [@chillenious](https://github.com/chillenious)! - chore: bump Kit, DaisyUI and Vite, share the IIFE and resolver configs, fix the dev:demo port lock

## 0.2.4

### Patch Changes

- [#552](https://github.com/pie-framework/pie-elements-ng/pull/552) [`b00321c`](https://github.com/pie-framework/pie-elements-ng/commit/b00321cc5bc48b72de24f6e5db52fb446a5e9e8d) Thanks [@dependabot](https://github.com/apps/dependabot)! - chore(deps)(deps-dev): bump the dev-dependencies group across 1 directory with 3 updates

- [#559](https://github.com/pie-framework/pie-elements-ng/pull/559) [`efc633c`](https://github.com/pie-framework/pie-elements-ng/commit/efc633cb4a3b7870f2237d374d43bcd6d1b18d8c) Thanks [@dependabot](https://github.com/apps/dependabot)! - chore(deps)(deps-dev): bump vite from 8.3.4 to 8.3.5

- [#570](https://github.com/pie-framework/pie-elements-ng/pull/570) [`0585bc2`](https://github.com/pie-framework/pie-elements-ng/commit/0585bc20bf7669c380e6a30e6f8816152063d514) Thanks [@dependabot](https://github.com/apps/dependabot)! - chore(deps)(deps-dev): bump vitest from 4.1.11 to 5.0.5

- [#641](https://github.com/pie-framework/pie-elements-ng/pull/641) [`6b3a398`](https://github.com/pie-framework/pie-elements-ng/commit/6b3a3987fe0b11cc885d75168622ccbfa85d5e44) Thanks [@dependabot](https://github.com/apps/dependabot)! - chore(deps)(deps-dev): bump the test-dependencies group across 1 directory with 2 updates

- [#647](https://github.com/pie-framework/pie-elements-ng/pull/647) [`7d3a323`](https://github.com/pie-framework/pie-elements-ng/commit/7d3a32301eb3393937961919256da39e57e8104f) Thanks [@dependabot](https://github.com/apps/dependabot)! - chore(deps)(deps-dev): bump vite from 8.3.5 to 8.3.6

- [#656](https://github.com/pie-framework/pie-elements-ng/pull/656) [`ab1c731`](https://github.com/pie-framework/pie-elements-ng/commit/ab1c7310a6129afbbcfff49d9055ad726e2b9356) Thanks [@chillenious](https://github.com/chillenious)! - fix(packaging): ship the MIT LICENSE in every publishable package

- [#547](https://github.com/pie-framework/pie-elements-ng/pull/547) [`9072e7c`](https://github.com/pie-framework/pie-elements-ng/commit/9072e7cca26f08246c8f85984651f5b3cbad1a93) Thanks [@chillenious](https://github.com/chillenious)! - Typed responses compare through a shared normalizer: digits in any Unicode digit system match their ASCII form, `٫` and `٬` read as the content language's decimal and group marks, and bidi controls, tatweel and presentation forms no longer break a match. Simple-cloze and charting labels fold Turkish and Azerbaijani İ/ı correctly. ASCII responses score as before, except in Turkish and Azerbaijani content, where `I` folds to `ı` and so no longer matches `i`. `PieEnvironment` gains an optional `locale`, the item's content language, which an element's `model.language` overrides.

## 0.2.3

### Patch Changes

- [#501](https://github.com/pie-framework/pie-elements-ng/pull/501) [`6bf1082`](https://github.com/pie-framework/pie-elements-ng/commit/6bf1082d7732ff9c28a010d0344c1749852c43d3) Thanks [@dependabot](https://github.com/apps/dependabot)! - chore(deps)(deps-dev): bump vite from 8.1.5 to 8.3.4

## 0.2.2

### Patch Changes

- [#483](https://github.com/pie-framework/pie-elements-ng/pull/483) [`4d6379c`](https://github.com/pie-framework/pie-elements-ng/commit/4d6379cf5c32a6e89ba923cf167f125307d027e3) Thanks [@chillenious](https://github.com/chillenious)! - Adds the element summary contract types (`ElementSummary`, `SummaryPart`, `SummaryOption`, `SummaryOptions`, `SummarizeFn`), which describe an item's content as data for players to list without loading the element.

## 0.2.1

### Patch Changes

- [#429](https://github.com/pie-framework/pie-elements-ng/pull/429) [`7ca6fe6`](https://github.com/pie-framework/pie-elements-ng/commit/7ca6fe6735c2b9b95209b39221c6484ac282bbdf) Thanks [@chillenious](https://github.com/chillenious)! - Each element publishes JSON Schemas for its model and session, and for its authoring configuration when it has one, at `@pie-element/<name>/schemas/<kind>.schema.json`. The root entry exports the `<Name>Model`, `<Name>Session` and `<Name>Configuration` types they are generated from. `@pie-element/shared-types` adds the authoring building blocks those types share.

  `docs:generate` in `@pie-element/cli` documents each property from the element's schemas, with its defaults alongside. `@pie-element/shared-types` drops `PieDocsPropertyMetadata`, `PieDocsViewMetadata` and the `description` and `metadata` fields of `PieDocsViewContract`, which no element set.

## 0.2.0

### Minor Changes

- [#265](https://github.com/pie-framework/pie-elements-ng/pull/265) [`1d74cc2`](https://github.com/pie-framework/pie-elements-ng/commit/1d74cc2527432a58a73752b62e069fbf92fa0a43) Thanks [@CarlaCostea](https://github.com/CarlaCostea)! - Carry sign-language cards on `CatalogCard`, the shape pie-players canonicalises (PIE-879)

  An accessibility catalog card is now a single `CatalogCard`: `catalog` (the QTI
  `support=` token, and the only discriminant), optional `language`, and exactly
  one of `content` — the string form, SSML for `spoken` — or `payload`, the
  structured form for what a string cannot express. Adds
  `SignLanguageCardPayload` (a `MediaAssetRef` with multiple sources and MIME
  types, an optional `MediaFragmentRange`, and an optional `signLang`), the
  `CatalogCardPayload` union, `MediaAssetRef`, `MediaKind`, `MediaSource`, and an
  `isSignLanguageCard` narrowing guard.

  A signing card's adaptation language belongs on the card's `language`. That is
  the only field pie-players resolves a card on — resolution runs before anything
  knows the card is a signing card, so it can only key on the generic field — and
  the player falls back to it when the payload omits `signLang`. So `signLang` is
  optional, and redundant on every card the Learnosity importer produces, which
  emits `language` alone. It stays declared for the one shape where the two differ:
  a card tagged with the item's content language, so resolution reaches it by the
  default-language rung while the payload says what the clip is signed in.
  `isSignLanguageCard` deliberately says nothing about it — it briefly required a
  non-empty `signLang`, which would have rejected every imported card.

  The previous flat `content: string` could only hold a bare URL, which cannot
  express a signing video and left malformed payloads indistinguishable from
  text.

  This replaces the `SignLanguageCatalogCard | TextCatalogCard` union that was
  staged here earlier, and with it the `signLanguage` payload key. pie-players
  owns the card shape and canonicalises one generic `payload` slot interpreted by
  `catalog`: QTI's `qti-card` has a single content slot that `@support` already
  discriminates, and a field per accommodation makes every new structured
  alternate — braille next — a breaking widening of the card type in every
  consumer that reads cards. The divergence was not academic: pie-players
  tolerated `signLanguage` as an input alias on its resolution path but not its
  enumeration path, so a card authored against the old shape rendered its signing
  video and was simultaneously reported as carrying no alternate.

  `SignLanguageCatalogCard` survives as a narrowing of `CatalogCard` for the write
  side, since an open-ended `catalog` vocabulary means the type cannot state "a
  signing card must carry a payload".

  Breaking for consumers that referenced `AccessibilityCatalogCard`,
  `TextCatalogCard`, `MediaFragment`, or `card.signLanguage`: they are
  `CatalogCard`, `CatalogCard`, `MediaFragmentRange`, and `card.payload`. No
  element in this repo reads any of them, so nothing here changes behaviour. Data
  model only — resolution, rendering, and PNP gating live in pie-players.

- [#204](https://github.com/pie-framework/pie-elements-ng/pull/204) [`e3aa4f8`](https://github.com/pie-framework/pie-elements-ng/commit/e3aa4f863fddb219b58e9cdb0ababeeb84795021) Thanks [@chillenious](https://github.com/chillenious)! - Breaking: remove `ModelSetEvent`, `SessionChangedEvent`, `ModelUpdatedEvent` and `isPieEvent`, which dispatched `pie.*` events that no player listens for. Import the event classes from `@pie-element/shared-player-events` and `@pie-element/shared-configure-events` instead.

### Patch Changes

- [#198](https://github.com/pie-framework/pie-elements-ng/pull/198) [`7abcbd2`](https://github.com/pie-framework/pie-elements-ng/commit/7abcbd20a631a99df3c58158eaee953596615633) Thanks [@chillenious](https://github.com/chillenious)! - Element packages export `./package.json` and accept React 18.2 or 19 as peers, and the React libraries they use accept React 19. `@emotion/style` and `@pie-lib/test-utils` are gone from runtime dependencies. Multiple choice dispatches `session-changed` when the student answers and no longer when its session is set, and EBSR's session holds a part's answer as soon as the part records it. MathJax initializes once per page, and `PieUpdateSession` types the `updateSession(id, element, properties)` call controllers make.

- [#257](https://github.com/pie-framework/pie-elements-ng/pull/257) [`3e49e88`](https://github.com/pie-framework/pie-elements-ng/commit/3e49e88b2768e706859eb54e1dfcb5223afe8b4c) Thanks [@chillenious](https://github.com/chillenious)! - The sign-language card doc comments name the pie-api-aws importer.

- [#169](https://github.com/pie-framework/pie-elements-ng/pull/169) [`4ffda53`](https://github.com/pie-framework/pie-elements-ng/commit/4ffda53aa3441080a56847d43b43698ba9a8d735) Thanks [@chillenious](https://github.com/chillenious)! - Add an accessible Svelte video stimulus element with authoring, captions, transcripts, localized UI, and native timed-media discovery support, plus shared Svelte media helpers and the accepted media asset type fields.

## 0.2.0-next.5

### Patch Changes

- 3e49e88: The sign-language card doc comments name the pie-api-aws importer.

## 0.2.0-next.4

### Patch Changes

- 4ffda53: Add an accessible Svelte video stimulus element with authoring, captions, transcripts, localized UI, and native timed-media discovery support, plus shared Svelte media helpers and the accepted media asset type fields.

## 0.2.0-next.3

### Minor Changes

- Carry sign-language cards on `CatalogCard`, the shape pie-players canonicalises (PIE-879)

  An accessibility catalog card is now a single `CatalogCard`: `catalog` (the QTI
  `support=` token, and the only discriminant), optional `language`, and exactly
  one of `content` — the string form, SSML for `spoken` — or `payload`, the
  structured form for what a string cannot express. Adds
  `SignLanguageCardPayload` (a `MediaAssetRef` with multiple sources and MIME
  types, an optional `MediaFragmentRange`, and an optional `signLang`), the
  `CatalogCardPayload` union, `MediaAssetRef`, `MediaKind`, `MediaSource`, and an
  `isSignLanguageCard` narrowing guard.

  A signing card's adaptation language belongs on the card's `language`. That is
  the only field pie-players resolves a card on — resolution runs before anything
  knows the card is a signing card, so it can only key on the generic field — and
  the player falls back to it when the payload omits `signLang`. So `signLang` is
  optional, and redundant on every card the Learnosity importer produces, which
  emits `language` alone. It stays declared for the one shape where the two differ:
  a card tagged with the item's content language, so resolution reaches it by the
  default-language rung while the payload says what the clip is signed in.
  `isSignLanguageCard` deliberately says nothing about it — it briefly required a
  non-empty `signLang`, which would have rejected every imported card.

  The previous flat `content: string` could only hold a bare URL, which cannot
  express a signing video and left malformed payloads indistinguishable from
  text.

  This replaces the `SignLanguageCatalogCard | TextCatalogCard` union that was
  staged here earlier, and with it the `signLanguage` payload key. pie-players
  owns the card shape and canonicalises one generic `payload` slot interpreted by
  `catalog`: QTI's `qti-card` has a single content slot that `@support` already
  discriminates, and a field per accommodation makes every new structured
  alternate — braille next — a breaking widening of the card type in every
  consumer that reads cards. The divergence was not academic: pie-players
  tolerated `signLanguage` as an input alias on its resolution path but not its
  enumeration path, so a card authored against the old shape rendered its signing
  video and was simultaneously reported as carrying no alternate.

  `SignLanguageCatalogCard` survives as a narrowing of `CatalogCard` for the write
  side, since an open-ended `catalog` vocabulary means the type cannot state "a
  signing card must carry a payload".

  Breaking for consumers that referenced `AccessibilityCatalogCard`,
  `TextCatalogCard`, `MediaFragment`, or `card.signLanguage`: they are
  `CatalogCard`, `CatalogCard`, `MediaFragmentRange`, and `card.payload`. No
  element in this repo reads any of them, so nothing here changes behaviour. Data
  model only — resolution, rendering, and PNP gating live in pie-players.
- Breaking: remove `ModelSetEvent`, `SessionChangedEvent`, `ModelUpdatedEvent` and `isPieEvent`, which dispatched `pie.*` events that no player listens for. Import the event classes from `@pie-element/shared-player-events` and `@pie-element/shared-configure-events` instead.

### Patch Changes

- Element packages export `./package.json` and accept React 18.2 or 19 as peers, and the React libraries they use accept React 19. `@emotion/style` and `@pie-lib/test-utils` are gone from runtime dependencies. Multiple choice dispatches `session-changed` when the student answers and no longer when its session is set, and EBSR's session holds a part's answer as soon as the part records it. MathJax initializes once per page, and `PieUpdateSession` types the `updateSession(id, element, properties)` call controllers make.

## 0.2.0-next.2

### Minor Changes

- e3aa4f8: Breaking: remove `ModelSetEvent`, `SessionChangedEvent`, `ModelUpdatedEvent` and `isPieEvent`, which dispatched `pie.*` events that no player listens for. Import the event classes from `@pie-element/shared-player-events` and `@pie-element/shared-configure-events` instead.

## 0.2.0-next.1

### Patch Changes

- 7abcbd2: Element packages export `./package.json` and accept React 18.2 or 19 as peers, and the React libraries they use accept React 19. `@emotion/style` and `@pie-lib/test-utils` are gone from runtime dependencies. Multiple choice dispatches `session-changed` when the student answers and no longer when its session is set, and EBSR's session holds a part's answer as soon as the part records it. MathJax initializes once per page, and `PieUpdateSession` types the `updateSession(id, element, properties)` call controllers make.

## 0.2.0-next.0

### Minor Changes

- 1d74cc2: Carry sign-language cards on `CatalogCard`, the shape pie-players canonicalises (PIE-879)

  An accessibility catalog card is now a single `CatalogCard`: `catalog` (the QTI
  `support=` token, and the only discriminant), optional `language`, and exactly
  one of `content` — the string form, SSML for `spoken` — or `payload`, the
  structured form for what a string cannot express. Adds
  `SignLanguageCardPayload` (a `MediaAssetRef` with multiple sources and MIME
  types, an optional `MediaFragmentRange`, and an optional `signLang`), the
  `CatalogCardPayload` union, `MediaAssetRef`, `MediaKind`, `MediaSource`, and an
  `isSignLanguageCard` narrowing guard.

  A signing card's adaptation language belongs on the card's `language`. That is
  the only field pie-players resolves a card on — resolution runs before anything
  knows the card is a signing card, so it can only key on the generic field — and
  the player falls back to it when the payload omits `signLang`. So `signLang` is
  optional, and redundant on every card the Learnosity importer produces, which
  emits `language` alone. It stays declared for the one shape where the two differ:
  a card tagged with the item's content language, so resolution reaches it by the
  default-language rung while the payload says what the clip is signed in.
  `isSignLanguageCard` deliberately says nothing about it — it briefly required a
  non-empty `signLang`, which would have rejected every imported card.

  The previous flat `content: string` could only hold a bare URL, which cannot
  express a signing video and left malformed payloads indistinguishable from
  text.

  This replaces the `SignLanguageCatalogCard | TextCatalogCard` union that was
  staged here earlier, and with it the `signLanguage` payload key. pie-players
  owns the card shape and canonicalises one generic `payload` slot interpreted by
  `catalog`: QTI's `qti-card` has a single content slot that `@support` already
  discriminates, and a field per accommodation makes every new structured
  alternate — braille next — a breaking widening of the card type in every
  consumer that reads cards. The divergence was not academic: pie-players
  tolerated `signLanguage` as an input alias on its resolution path but not its
  enumeration path, so a card authored against the old shape rendered its signing
  video and was simultaneously reported as carrying no alternate.

  `SignLanguageCatalogCard` survives as a narrowing of `CatalogCard` for the write
  side, since an open-ended `catalog` vocabulary means the type cannot state "a
  signing card must carry a payload".

  Breaking for consumers that referenced `AccessibilityCatalogCard`,
  `TextCatalogCard`, `MediaFragment`, or `card.signLanguage`: they are
  `CatalogCard`, `CatalogCard`, `MediaFragmentRange`, and `card.payload`. No
  element in this repo reads any of them, so nothing here changes behaviour. Data
  model only — resolution, rendering, and PNP gating live in pie-players.
