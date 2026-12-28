# Explicit Constructed Response A11y Coverage

## Intended Use

Students enter constructed responses into fields embedded inside rich prompt content. Evaluate mode shows field-level feedback.

## Automated Coverage

- `embedded-response-fields`: embedded field labels, focus order, and input assistance metadata.
- `constructed-response-evaluate-errors`: evaluate-mode feedback, preserved labels, and status-message semantics.

Each response field is named by its position in reading order, such as "Response 2 of 3", in the item's language ([PIE-1154](https://illuminate.atlassian.net/browse/PIE-1154)). The name does not carry the surrounding sentence.

Each field's toolbar is a `role="toolbar"` named "Editing tools" in the item's language, and is `inert` while its field lacks focus ([PIE-1180](https://illuminate.atlassian.net/browse/PIE-1180)). Rolling over a toolbar button shows the ring the button shows on keyboard focus and leaves its colours as they are, so a rolled-over button does not look pressed ([PIE-1868](https://illuminate.atlassian.net/browse/PIE-1868)); `apps/element-demo/test/e2e/editor-toolbar-hover.spec.ts` checks it.

With Spanish characters on, a field's toolbar grows with browser zoom up to 200% and holds that size past it, so at 400% zoom it leaves the sentence the room it needs ([PIE-1866](https://illuminate.atlassian.net/browse/PIE-1866)). `apps/element-demo/test/e2e/editor-toolbar-zoom.spec.ts` checks it under Chromium's own tab zoom.

Its buttons' tooltips grow and hold the same way ([PIE-1867](https://illuminate.atlassian.net/browse/PIE-1867)): the editor draws them in the page, as a `title` tooltip, drawn by the browser at one size, would not. `apps/element-demo/test/e2e/editor-tooltip-zoom.spec.ts` checks them.

The special-character picker keys draw the [THEMING.md](../THEMING.md) focus chain on keyboard focus ([PIE-1200](https://illuminate.atlassian.net/browse/PIE-1200)).

## Not Covered / Manual

- Confirm each blank remains understandable in the surrounding sentence or rich text.
- Confirm error messages are specific enough for remediation and are associated with the affected field.
- Confirm a field's toolbar and its tooltips hold their 200% size at 400% zoom in Firefox and Safari; the automated check is Chromium only.
