# Opt-in Authoring Options

These settings are hidden from the settings panel by default. A host offers one to its authors by setting `settings: true` on its key in the element's authoring `configuration`, the object a player assigns to the author element ([Authoring Contract](PIE_ELEMENT_CONTRACT.md#authoring-contract)).

```js
authorElement.configuration = {
  ignoreCase: { settings: true, label: 'Ignore Case' },
  ignoreAccents: { settings: true, label: 'Ignore Accents' },
};
```

Pass `label` with `settings`. The React elements replace a default entry with the host's whole entry, so an entry without a label leaves the switch unnamed.

`settings` controls the panel only. Each option is off on a new item, `configuration` cannot turn it on for one, and an item saved with it on keeps that value and its scoring while the option is hidden.

## Answer matching

These options widen the answers an item accepts, so they change scores on the items that turn them on. The student's response is stored as typed.

### `explicit-constructed-response`

With every option off, a response must match an accepted answer in case, inner spacing and accents. Spaces at the start and end are ignored, except an encoded space such as `&nbsp;`, which counts unless `collapseWhitespace` is on.

| Configuration key    | Default label                   | Model field                 | Effect when on                                                                                                                            |
| -------------------- | ------------------------------- | --------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| `ignoreCase`         | Ignore Case                     | `ignoreCase`                | Capital and small letters match: `paris` is accepted for `Paris`.                                                                         |
| `collapseWhitespace` | Ignore Extra Spaces             | `collapseWhitespace`        | Repeated spaces count as one space.                                                                                                       |
| `ignoreSlashSpacing` | Ignore Spaces Around /          | `ignoreSlashSpacing`        | Spaces around a slash are ignored: `3 / 4` is accepted for `3/4`.                                                                         |
| `ignoreAccents`      | Ignore Accents                  | `ignoreAccents`             | Accents are ignored: `cafe` is accepted for `café`. The tilde of `ñ` counts as an accent, so `ano` is accepted for `año`.                 |
| `foldLetterVariants` | Accept Arabic Spelling Variants | `foldLetterVariantsEnabled` | Shows a switch on each response area. An area with its switch on accepts أ إ آ ٱ as ا, ignores tashkeel, and accepts ه for ة and ي for ى. |

The first four apply to every response area of the item. An item saved with `foldLetterVariantsEnabled` on still shows its per-area switches while the panel switch is hidden.

### `simple-cloze`

| Configuration key    | Default label                   | Model field          | Effect when on                                                |
| -------------------- | ------------------------------- | -------------------- | ------------------------------------------------------------- |
| `foldLetterVariants` | Accept Arabic Spelling Variants | `foldLetterVariants` | Accepts the same Arabic variants for the item's one response. |

This element ignores case on every item.

[Arabic letter-variant matching](prds/arabic-letter-variants/PRD.md) sets out the design.

## Student paste

### `extended-text-entry`

| Configuration key       | Default label             | Model field                     | Effect when on                                                                                                   |
| ----------------------- | ------------------------- | ------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| `playerPasteFormatting` | Students paste plain text | `playerPasteFormattingDisabled` | Text a student pastes from outside a PIE editor arrives as paragraphs without bold, italics or other formatting. |

Scoring does not change. [Plain-text paste](prds/extended-text-entry/PRD.md) sets out the design.
