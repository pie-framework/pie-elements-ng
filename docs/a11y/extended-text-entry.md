# Extended Text Entry A11y Coverage

## Intended Use

Students compose longer free-text responses in an editor-like response area. Evaluate mode can show scoring or feedback.

## Automated Coverage

- `extended-text-editor-labels`: response area naming, keyboard entry path, editor controls, and target sizing.
- `extended-text-evaluate-feedback`: evaluate-mode feedback and status-message semantics.

The response editor is named by the visible prompt, or "Your response" in the item's language when there is no prompt text ([PIE-1154](https://illuminate.atlassian.net/browse/PIE-1154)). In annotation mode the comment editor is named "Comment" in the item's language, the same string as its visible label.

The editor toolbar is a `role="toolbar"` named "Editing tools" in the item's language, with no tab stop of its own. It is `inert` while the editor lacks focus, so Tab skips its hidden buttons, and stays open while focus is anywhere in the editor ([PIE-1180](https://illuminate.atlassian.net/browse/PIE-1180)). Rolling over a toolbar button shows the ring the button shows on keyboard focus and leaves its colours as they are, so a rolled-over button does not look pressed ([PIE-1868](https://illuminate.atlassian.net/browse/PIE-1868)); `apps/element-demo/test/e2e/editor-toolbar-hover.spec.ts` checks it. Buttons take the toolbar ink, and a pressed one, such as a mark the text has or the current alignment, adds a fill and a ring in the ink inside its rollover ring. With no theme they use the design's `#495B8F` and `#B3B7C5`. Under a theme the ink is the text, which holds 4.5:1 on the toolbar and 3:1 on the pressed fill under every built-in theme. Text options, such as the language list, show the ring alone, because their text would fall under 4.5:1 on the fill. High-contrast mode drops the fill and ring, so there a pressed button takes the system highlight colours ([PIE-1869](https://illuminate.atlassian.net/browse/PIE-1869)); `apps/element-demo/test/e2e/editor-toolbar-pressed.spec.ts` checks it.

The toolbar grows with browser zoom up to 200% and holds that size past it, so at 400% zoom it leaves the response the room it needs ([PIE-1866](https://illuminate.atlassian.net/browse/PIE-1866)). The same holds for the toolbar of every authoring field. `apps/element-demo/test/e2e/editor-toolbar-zoom.spec.ts` checks it under Chromium's own tab zoom, and checks that a frame narrower than the window keeps the full-size toolbar at 100% and, on a 2x screen, grows with the page up to 200%. In a frame under a page of another origin, which hides its window's size, the toolbar is not held.

The toolbar buttons' tooltips, and the special-character picker's preview of the character under the pointer, grow with browser zoom up to 200% and hold that size past it too ([PIE-1867](https://illuminate.atlassian.net/browse/PIE-1867)). A `title` tooltip is drawn by the browser at one size whatever the zoom, so the editors draw their own: `hoverTooltips` in `@pie-element/shared-utils`. A tooltip opens for the mouse, not for keyboard focus, as a `title` tooltip does; it repeats the button's `aria-label`, so it is `aria-hidden`. It stays while the pointer is on the button or on the tooltip, and Escape closes it without moving focus (WCAG 1.4.13). While a toolbar menu is open, only its options show tooltips, and while a character picker is open, no toolbar button does, so no tooltip covers either or takes the click meant for an option or a key. `apps/element-demo/test/e2e/editor-tooltip-zoom.spec.ts` checks both under Chromium's own tab zoom.

The math and special-character keypad keys draw the [THEMING.md](../THEMING.md) focus chain on keyboard focus ([PIE-1200](https://illuminate.atlassian.net/browse/PIE-1200)). Math fields are MathLive `<math-field>` elements from `@pie-lib/math-input-mathlive`, which draw their own caret, bars and border.

## Not Covered / Manual

- Confirm rich-text editor keyboard shortcuts, focus mode, and announcement behavior with screen readers.
- Confirm feedback remains clear for long responses and does not interrupt text navigation unexpectedly.
- Confirm the toolbar and its tooltips hold their 200% size at 400% zoom in Firefox and Safari. The automated check is Chromium only; a browser that leaves its zoom out of `outerWidth / innerWidth` or `devicePixelRatio` shows the toolbar at full size.
