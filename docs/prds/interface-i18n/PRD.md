# Interface i18n

Status: **Accepted** · Impl. path: Cross-cutting

## Context

Elements localize their own strings through `@pie-lib/translator`, an i18next singleton initialized at import with English and Spanish inlined. Every call passes `{ lng: model.language }`, so an element's chrome speaks whatever language its item declares. A hand-written switch maps six tag spellings to `en` and `es`; i18next resolves other lowercase Spanish tags, and `ES`, `Es-Mx` or `spa` render English. Every browser ESM, IIFE and Svelte bundle inlines its own i18next with both catalogs, 64 KB minified and 20 KB gzipped per element on the page, for a host that only ever shows English.

The data does not support keying chrome on the model. Across the four live PIE installations, one element on one installation declares `language`: about 90% of that installation's multiple-choice models carry it, and a tenth of all of them declare Spanish. Every other model sampled declares none, Spanish items included; their language lives in item search metadata the element never receives (about 1.7% of production items are tagged Spanish). No session, assignment, organization, user or PNP record carries a locale. So Spanish items render English chrome almost everywhere today, and the Spanish chrome that does render comes from a field that also describes content.

pie-players settled the same question for its own chrome: the interface locale is a deployment fact the player publishes as a [composition context](https://github.com/pie-framework/pie-players/blob/develop/docs/architecture/composition-context.md), published only once a host chooses a locale, independent of content language ([internationalization](https://github.com/pie-framework/pie-players/blob/develop/docs/architecture/internationalization.md#interface-locale), [adoption record](https://github.com/pie-framework/pie-players/blob/develop/docs/architecture/i18n-interface-locale-adoption.md)). This PRD puts elements on that contract and ports its engine. [`notes/migration.md`](./notes/migration.md) has the rollout.

## Goals

- A host sets one interface locale on its player, and every migrated element and library renders its own strings in it. A host that sets none gets each item's declared language, else `en-US`, as pie-elements renders today, so moving a host onto pie-players changes no learner's chrome.
- A page that shows only English loads no i18next and no locale data beyond English.
- Each package owns its catalogs: a new locale or key touches and releases that package alone.
- A host can rename any string, or serve a locale no package ships, in every build shape, IIFE included, with no rebuild.
- An element marks its authored content with the language the item declares, and asserts nothing when the item declares none.

## Non-goals

- **Sharing code or catalogs with pie-players.** The engine is ported; the repositories release independently and share semantics.
- **A locale allow-list in elements.** The one published locale is the restriction: a district that allows only English publishes `en-US` or nothing, and no item can override it. Which locales a district may pick is host configuration.
- **Browser-locale detection.** It would switch a Dutch-configured laptop's assessment chrome to Dutch unasked.
- **Translating authored content.** Renaissance authors one item per locale. In-item alternates are pie-players' catalog cards.
- **Lazy loading inside IIFE.** A single file has no base URL for a chunk; IIFE ships English and reaches any other locale through message registration ([IIFE](#iife)).
- **Authoring UI.** `-config` bundles keep their English labels; an authoring locale is a separate decision. The one authoring string the translator held, categorize's per-category limit alert, is a key in categorize's catalog read in `model.language`, as the translator read it.

## Proposed surface

### Engine

`@pie-element/shared-i18n` (`packages/shared/i18n`) ports pie-players' `players-shared/src/i18n`:

- RFC 4647 lookup, then primary-subtag widening: `es_MX` reads `es-MX`, then `es`. Both stay within the request's script, the CLDR likely script for a bare tag: `zh-TW` reads `zh-TW`, `zh-Hant`, and never the Simplified `zh`.
- Per-key lookup: host messages along the request's truncation chain (`es-MX`, then `es`), the shipped catalog the request resolves to, host `en-US`, shipped `en-US`, the key itself. The catalog locale resolves against shipped catalogs alone, because it decides what loads: a host override for `es-MX` layers over a shipped `es`, which still loads and gates readiness. Host messages match their tag whatever its case or separator.
- `{name}` interpolation; CLDR plural groups selected by `Intl.PluralRules`, `other` required, each category resolving within the requested locale's sources (host messages, then its catalog) before the fallback's: the first carrying the selected category, then the first carrying `other`, else the key, so a locale's own `other` wins over English `one`; `localeDirection` from `Intl.Locale.textInfo`. A finite numeric value renders through `Intl.NumberFormat` for the resolved locale, so digits and grouping follow CLDR locale defaults (`ar-SA` renders Arabic-Indic digits; current CLDR resolves bare `ar` to Western digits).
- `catalogs.forLocale(tag)` returns a per-locale view over shared catalogs and host messages, pie-players' `withLocale`, so two players on one page can differ. A locale change re-renders; nothing reloads. A view's `getLocale()` and `getDirection()` name the locale its strings are served in: the catalog locale once resident, else the host-message locale, else `en-US`.

Catalog leaves carry `{name}` placeholders and structured plural groups, not Unicode MessageFormat 2.0 strings. Assessment chrome needs only arguments and plurals — none of the 500+ keys uses `select` or rich formatting — so the engine stays dependency-free, and the gate validates the structured shape mechanically. If MF2 semantics are ever needed, the leaf syntax moves behind the same gate; the keys, loaders, registry and fallback chain are format-agnostic.

It replaces i18next outright. `@pie-lib/translator` as a facade over the engine is the alternative; it keeps i18next and both full catalogs in every bundle until the last of 270 call sites in 37 packages moves, and those sites move a package at a time with their strings anyway. The translator stays untouched for unmigrated packages and is deprecated with its last dependent.

Every bundled copy of the engine shares one page registry at `Symbol.for('pie-element.i18n.registry')`, holding the catalog sets evaluated on the page and the host messages. `loadLocale(tag)` loads a locale into every set and never rejects; a failed chunk is reported once and renders English. `isLocaleReady(tag)` answers for every set. `registerMessages(package, tag, messages)` reaches copies evaluated later, and a host plural group overrides only the categories it carries.

### Interface locale

Precedence, permanent: the locale the player publishes, else the item's declared language (`model.language`, or where the element has always read it, such as ebsr's `partA.language`), else `en-US`. The declared language stays the fallback because one live installation's multiple-choice models declare `es_ES` and render Spanish chrome through it, under hosts that set no locale; removing it would turn that content English on their move to pie-players. `lang` and `dir` follow the declared language alone ([lang and dir](#lang-and-dir)).

**Invariant:** an element treats an unanswered `interfaceLocaleContext` request as "no locale chosen" and falls back to the declared language, never to `en-US` directly. pie-players holds the other half: a player answers only once a host chooses a locale (`locale` set, or a supplied provider resolving another locale than `en-US`), so the fallback is reached under every host that chooses none. A host that wants English chrome over Spanish content sets `locale="en-US"`. Each migrated element's interface-locale test renders a Spanish-declaring item with no player and asserts Spanish chrome.

The channel is a composition context in `@pie-players/pie-context` at `Symbol.for('pie.interfaceLocale')`, published by the item and section players from their `locale` attribute. Elements already consume `sessionCommitContext` the same way for the idle-save delay (`packages/shared/player-events/src/idle-save-delay.ts`). The custom element subscribes in `connectedCallback`, re-renders on republish, and passes the locale into the `language` prop its libraries already take. Two alternatives lose:

- An `env` field: pie-players reserves `Env.locale` for content language, an input to filtering authored data.
- A custom-element attribute: the player would have to enumerate its elements, and a library nested inside one cannot see it.

Unmigrated elements can only follow `model.language`, and the shared precedence keeps a page of migrated and unmigrated elements in one language when no locale is published.

### Catalogs and loading

Each package keeps its strings in `src/i18n/`: `en-US.ts` (the source, whose shape types the keys), one file per shipped locale, `index.ts` calling `defineCatalogs({ packageName, source, loaders })`, and `catalog-manifest.json`. `en-US` is a static import; every other locale is a dynamic `import()` carrying a `webpackMode: "eager"` comment.

| Output shape                                                         | Non-default locales                                                                                                                                       |
| -------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Browser ESM (`dist/browser`), served by pie-players' `local-esm-cdn` | one chunk per locale, fetched on first use                                                                                                                |
| React `./delivery`, built by the consumer                            | webpack inlines them through the eager comment, since a webpack bundle built from npm fetches chunks relative to the host page; other bundlers split them |
| Svelte npm ESM (`dist/delivery`), built by the consumer              | inlined; the Svelte build lanes do not split them                                                                                                         |
| IIFE                                                                 | none; a host registers them ([IIFE](#iife))                                                                                                               |

An element holds its first render until the locale is resident: `_rerender` calls `loadLocale` while `isLocaleReady` is false, so no English frame precedes Spanish. A library rendered by an unmigrated element passes a re-render to `catalogs.forLocale(tag, onLoad)` and shows one English frame first. A deliberate trade: libraries migrate ahead of their elements, at the cost of that frame.

A string lives in the package that renders it. A phrase several elements pass into one library component moves into that component: the teacher-instructions and rationale toggle labels (48 key uses, all passed into `Collapsible`, whose `teacherInstructions` and `rationale` variants own them). The Svelte elements render their own toggles and keep those labels in their catalogs. The alternates note stays with each element that renders it, compared through one helper ([Default notes](#default-notes)). A shared common catalog is the alternative; nobody owns it, and changing one of its keys means auditing every element that renders it, as the translator's `common` namespace does today.

### IIFE

IIFE ships English only, and a host that needs another locale registers its messages with `registerMessages` before mounting. `tools/vite/iife-english-only-catalogs.ts` drops the loaders from every workspace catalog an IIFE build inlines, and fails the build on a loader it cannot strip. Every IIFE configuration runs it, so an unmigrated element's IIFE renders its migrated libraries in English.

No current content needs another locale there. No live installation serves elements from this repository through IIFE, and the installation whose models declare Spanish delivers them as single-select items in gather mode, where the multiple-choice it runs today renders no translated string to a learner. This repository's multiple-choice would translate one string on such an item, its region name, for assistive technology alone. Inlining every shipped locale is the alternative; it loads locale data on every English IIFE page, which the [goals](#goals) rule out, and no content today would use it.

- **Runtime injection** (chosen) works in every build shape and doubles as the host's custom-strings seam.
- **Per-locale IIFE artifacts** multiply the publish matrix by the locale count.
- **JSON over fetch** adds a serving contract IIFE hosts do not have.

PIE's delivery model already tiers packaging: browser ESM is the supported path, and IIFE is legacy packaging for hosts that cannot consume modules. The i18n contract follows that tiering deliberately: **locale coverage is not tiered, only its acquisition mechanism is.** Every build shape can render every shipped locale — browser ESM fetches per-locale chunks on first use, and an IIFE takes locale data at runtime through `registerMessages`, because a single file has no chunk base URL and inlining every shipped locale would cost every English IIFE page its bytes for a need no current content has. A host that needs a locale no package ships uses the same seam in both shapes.

`tests/interface-i18n-artifacts.test.ts` holds each migrated element's built output to the contract: English in the static import graph of the browser delivery and print entries and in the IIFE, every other locale outside that graph and absent from the IIFE, no i18next in either, and every loader in `dist/i18n/index.js` eager.

### Keys and gates

The source catalog types the keys: `forLocale(tag).t('showCorrectAnswer')` checks against `en-US.ts`, so a mistyped key fails to compile. A key built from runtime data goes through `dynamicMessageKey`.

`bun run verify:i18n-catalogs`, part of `bun run lint` and so of CI, checks every `src/i18n`: locale file, loader and manifest entry present together; key parity both ways; leaf kind; `other` in every plural group; placeholder parity per plural form; no i18next `{{slot}}`; freshness by manifest status. A `generated` locale records its source's hash and fails on any English change. A `reviewed` locale records the English each key was reviewed against and fails only the keys whose English moved.

The hardcoded-string scanner needs a TSX variant; pie-players' walks Svelte ASTs. It runs advisory, per migrated package, until the English [the migration notes](./notes/migration.md#remaining-english) list is moved.

### lang and dir

An element stamps `lang` and `dir` on its own host for the item's content language, canonicalized (`es_MX` → `es-MX`), and removes both when there is none or it is a non-tag such as `Spanish`. It never writes `document.documentElement`, and it writes no ancestor the pie-players own. The one ancestor an element writes is a legacy player's `.player-container`: math inline marks it with the item's declared language for multi-part items (PD-2483), because legacy players are still in use and mark nothing there. The pie-players have no such container. Since 1.0.0-beta.4 the item player marks its own content root (`div.pie-item-player[data-pie-content]`) from `env.locale`. Since beta.7 it falls back to the `content-language` attribute, and to `lang=""` `dir="auto"` once a host sets an interface locale. It never marks element hosts, so an element's own `lang` is the nearest and wins. The players pass `env.locale` through as the host gave it, uncanonicalized; `contentLanguage()` canonicalizes it (`es-mx` → `es-MX`) and drops a value that names no language. The content language is the item's declared language, else the player's `env.locale`. Explicit constructed response, extended text entry, inline dropdown, math inline, passage and video stimulus read it from their view model's `contentLanguage`, which the controller resolves with `contentLanguage()` from `@pie-element/shared-controller-utils`. `env.locale` reaches the host alone: the chrome still falls back to the declared language, so a host that sets no interface locale renders as before. The six once stamped `lang="en"` on every undeclared item; that default is gone. The player half of pie-players' content-language slice reflects the resolved content language on the content subtree.

A chrome name on a host that carries the content language is given by reference. The region of multiple choice, math inline, explicit constructed response, extended text entry, inline dropdown and passage takes `aria-labelledby` (`nameByChromeLabel`, with an id from `chromeLabelId`, both in `@pie-element/shared-i18n`). It points at a hidden label marked with the chrome's `lang` and `dir`, in place of an `aria-label` the host's `lang` would claim. ebsr and the other elements that put an `aria-label` on their host have not moved yet, so they keep their host on the declared language alone.

Chrome roots carry the `lang` and `dir` of the locale their strings are served in, their view's `getLocale()`, always, including `en-US` when nothing is requested: they sit inside a host that may carry another content language, so they never inherit. That covers the correct-answer toggle's root, the Svelte elements' chrome and the transcript controls. A Spanish toggle label inside English content is announced in Spanish, and the English fallback for an unshipped `he` or a failed `ar` chunk as English; `Collapsible`'s root carries neither yet. A library that renders both chrome and content takes the two languages apart: `mask-markup`'s `ConstructedResponse` names its blanks in `language` and marks their text in `contentLanguage`, and `editable-html-tip-tap` labels its toolbar in the published locale, else its `language`.

### React and Svelte

The engine has no framework dependency. React gets no context or hook: libraries already take `language` as a prop for their 63 call sites, the element is the one place the locale resolves, and a React provider would leave libraries rendered by unmigrated elements without one. The Svelte elements replace their `src/i18n.ts` shims with catalogs read through a resident-language rune: `defineDeliveryElement` subscribes to the interface locale and stamps the declared language, and the element renders once the chrome language is resident, so it needs no relabel.

### Default notes

categorize and placement-ordering rewrote `model.note` in `UNSAFE_componentWillReceiveProps` when it equalled the previous language's translated default, and their controllers, ECR's, math-inline's and math-templated's wrote the translated default into the model when the note was absent. Both behaviours are gone:

- The controller leaves `note` as authored.
- Delivery renders `model.note`, or the alternates default in the chrome language when the note is absent.
- A stored note equal to the shipped default in `en-US`, the chrome language or the content language (the declared language, else `env.locale`) counts as absent. `authoredOrDefault` in `@pie-element/shared-i18n` compares them ignoring markup, whitespace including `&nbsp;`, and a leading label such as `Note:`, which the historical English form omits.

The third rule carries the risk. On production, 25–37% of sampled Spanish ECR models, and about half of the Spanish placement-ordering sample, store the English default sentence, which under `note || t()` renders English on Spanish items. No categorize model stores a note, so its swap guards nothing in the data.

### Controller messages

A controller that sends chrome text sends its catalog key next to the English, never in its place: multiple-choice's per-choice `feedbackKey` (`correctFeedback`, `incorrectFeedback`), and ebsr's in each part, which multiple-choice's delivery renders; math-inline's `feedbackKey` (`correctFeedback`, `incorrectFeedback`, `partialFeedback`, `unansweredFeedback`) and extended-text-entry's (`submittedFeedback`), each beside the `feedback` it has always sent.

- The key comes only with the shipped default: the default feedback type (a missing type reads as it) whose text is the English default, as models store it (`messageKey` in `@pie-element/shared-controller-utils`, ignoring markup and spacing). Custom feedback, and an edited default, is content: it comes without a key and renders as sent, in the content language.
- Delivery renders a key its catalog holds in the chrome language, marked with that language's `lang` and `dir`, else the text (`controllerMessage` in `@pie-element/shared-i18n`). A delivery older than the key renders the English as before; a controller older than the key sends none, and delivery renders its English.
- explicit-constructed-response's controller still sends its per-choice default `feedback` in English alone: its delivery renders no per-choice feedback, so a key would change its output for nothing.

Keys replacing the English is the alternative; a delivery older than the controller, such as a builder-served controller beside an element on a CDN, would render the raw key.

### Print

A print element stamps what delivery stamps. Its host takes `lang` and `dir` from the content language: the declared language, else `options.env.locale`. With neither, it leaves whatever `lang` and `dir` the page put on the host (`stampOwnLanguage`): a print page may mark the element itself. Its chrome nodes take the chrome language's (`chromeLanguageAttributes`), and it names its region through a chrome-marked label (`chromeLabelId`, `nameByChromeLabel`). The chrome language is the interface locale, else the declared language, as in delivery. pie-players' `<pie-print>` passes `options` through from its host config and answers no `interfaceLocaleContext`, so under it an undeclared item's host stays unmarked and the chrome follows the declared language until a host sets either.

### Releases

Each package releases its catalogs with a changeset; a new locale or key is a patch. The engine starts at 0.1.0 and needs a trusted publisher before its first publish.

### Contracts touched

- **`@pie-players/pie-context`**: a new `interfaceLocaleContext`, a pie-players change.
- **Item and section players**: answer it from `locale`.
- **Element host**: `lang` and `dir` only for a declared language.
- **Host API**: `registerMessages` and `loadLocale` from `@pie-element/shared-i18n`.
- **Element model**: unchanged; `note` stays as authored.
- **Controller output**: `feedbackKey` added next to the English `feedback` it names ([Controller messages](#controller-messages)).
- **Print options**: an optional `env.locale`, the content language of an item that declares none ([Print](#print)).

### Migration story

Phase 1 ships the engine, the catalog gate, the artifact assertion, and `@pie-lib/render-ui`, `@pie-lib/correct-answer-toggle` and `@pie-element/multiple-choice`, which together render multiple-choice's whole chrome. Phase 2 adds the context. Elements then follow in usage order, each with the libraries it renders through.

## Worked example

> _Deployment_: a district delivers English lessons in pie-section-player with no `locale`. One item's multiple-choice model declares `es_ES`.

End state: the toggle reads "Show correct answer", because nothing publishes a locale. The element's host carries `lang="es-ES"` over the Spanish choices; the toggle's root carries `lang="en-US"`. When the district enables its Spanish program and sets `locale="es-MX"`, the player republishes; the element calls `loadLocale('es-MX')`, which fetches each package's `es` chunk once, and re-renders "Mostrar respuesta correcta" without a remount. A host needing French registers `fr-CA` messages for each package before mounting and publishes `fr-CA`.

With no publisher, the toggle follows `es_ES` and reads "Mostrar respuesta correcta", as it does under the translator. From an IIFE it reads "Show correct answer" unless the host registers `es`.

## Accessibility

- **Language of page (3.1.1)**: the page owns `document.documentElement`; no element writes it.
- **Language of parts (3.1.2)**: content takes `lang` from the declaration alone; chrome roots carry the locale their strings are served in.
- **Direction**: `dir` comes from `Intl.Locale.textInfo`, with an RTL primary-subtag set as fallback, so RTL chrome lays out inside an LTR page.
- **Region names**: the strings an element gives assistive technology, such as multiple-choice's region name, are catalog keys and translate with the rest. Keys ending `A11y` are for assistive technology only.

## Open questions

- [x] Whether `@pie-lib/translator` honours the published locale during the transition, so a host's `en-US` pin also covers unmigrated elements. Moot: no package here calls it (2026-11-10).
- [ ] Whether elements read content language from `Env.locale`, pie-players' planned slice 2, which decides whether an undeclared item ever gets a content `lang` from its element.

## Status log

- Proposal → Accepted. Phase 1 shipped in #475.
- The declared-language fallback is permanent, and pie-players answers `interfaceLocaleContext` only once a host chooses a locale (2026-11-09).
- Phases 2 and 3 done: every delivery element follows the interface locale (#629–#635, 2026-11-09). Phase 4, deprecating `@pie-lib/translator` 5.x, is maintainer-run.
- Categorize's authoring alert reads its catalog, and `@pie-lib/translator` left this repository (2026-11-10). Its npm deprecation is still maintainer-run.
- Controllers send message keys next to their English, and print elements stamp the host and chrome languages delivery stamps (PIE-1662).
