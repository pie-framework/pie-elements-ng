---
"@pie-element/explicit-constructed-response": patch
"@pie-element/extended-text-entry": patch
"@pie-element/simple-cloze": patch
---

fix: hide seven recent authoring options until a host offers them (PIE-1883)

The settings panel no longer shows these by default: `ignoreCase`, `collapseWhitespace`,
`ignoreSlashSpacing`, `ignoreAccents` and `foldLetterVariants` in explicit-constructed-response,
`foldLetterVariants` in simple-cloze, and `playerPasteFormatting` in extended-text-entry. A host that
wants one sets it in the authoring configuration, for example
`ignoreCase: { settings: true, label: 'Ignore Case' }`. Saved items keep their values and scoring.
