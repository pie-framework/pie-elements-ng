# @pie-lib/editable-html-tiptap-svelte

## 0.1.4

### Patch Changes

- [#739](https://github.com/pie-framework/pie-elements-ng/pull/739) [`240828a`](https://github.com/pie-framework/pie-elements-ng/commit/240828a13b450d44405911d48f2230c15315f9ca) Thanks [@chillenious](https://github.com/chillenious)! - The rich-text editor's toolbar buttons and text box, and the settings panel's switches and radios, draw a 2px keyboard focus ring from the `--pie-*` focus tokens (`#1565c0` with no theme, where the settings panel drew `#1a73e8` and the toolbar none). Enabled toolbar icons take 80% `--pie-text`, which holds 3:1 on the toolbar under every pie-players scheme and is darker than the old grey with no theme, and full `--pie-text` on hover; disabled icons keep `--pie-disabled`. The editor's frame, toolbar, menus, code, tables, cell selection and placeholder follow the colour scheme and keep their colours with no theme; under a theme the frame takes `--pie-border-dark`.

## 0.1.3

### Patch Changes

- [#165](https://github.com/pie-framework/pie-elements-ng/pull/165) [`d8f1c99`](https://github.com/pie-framework/pie-elements-ng/commit/d8f1c99a23d3a02cfc1ca6b9923f928c2646bda6) Thanks [@chillenious](https://github.com/chillenious)! - Scope the editor styles to the editor, and stop reporting changes the author did not make.

- [#168](https://github.com/pie-framework/pie-elements-ng/pull/168) [`85910c0`](https://github.com/pie-framework/pie-elements-ng/commit/85910c0c3681f7e1f063bd680dd0171954a62ce9) Thanks [@chillenious](https://github.com/chillenious)! - The rich-text editor shows its `placeholder` while empty, as the React editor does; the prop was accepted and never displayed (PIE-1075).

- [#168](https://github.com/pie-framework/pie-elements-ng/pull/168) [`3f989fb`](https://github.com/pie-framework/pie-elements-ng/commit/3f989fb4833beeddcd5e0aa6067f42b9cd1eb820) Thanks [@chillenious](https://github.com/chillenious)! - The rich-text editor's Done and alignment buttons take the editor stylesheet's padding, colours and hover states, which hard-coded inline styles overrode (PIE-1075).

- [#168](https://github.com/pie-framework/pie-elements-ng/pull/168) [`3f989fb`](https://github.com/pie-framework/pie-elements-ng/commit/3f989fb4833beeddcd5e0aa6067f42b9cd1eb820) Thanks [@chillenious](https://github.com/chillenious)! - The type declarations in `dist` resolve on their own and export `EditableHtmlProps` (PIE-1075).

## 0.1.3-next.2

### Patch Changes

- Scope the editor styles to the editor, and stop reporting changes the author did not make.
- The rich-text editor shows its `placeholder` while empty, as the React editor does; the prop was accepted and never displayed (PIE-1075).
- The rich-text editor's Done and alignment buttons take the editor stylesheet's padding, colours and hover states, which hard-coded inline styles overrode (PIE-1075).
- The type declarations in `dist` resolve on their own and export `EditableHtmlProps` (PIE-1075).

## 0.1.3-next.1

### Patch Changes

- d8f1c99: Scope the editor styles to the editor, and stop reporting changes the author did not make.
- 85910c0: The rich-text editor shows its `placeholder` while empty, as the React editor does; the prop was accepted and never displayed (PIE-1075).
- 3f989fb: The rich-text editor's Done and alignment buttons take the editor stylesheet's padding, colours and hover states, which hard-coded inline styles overrode (PIE-1075).
- 3f989fb: The type declarations in `dist` resolve on their own and export `EditableHtmlProps` (PIE-1075).

## 0.1.3-next.0

### Patch Changes

- Updated dependencies [7634975]
  - @pie-lib/styling-svelte@0.1.3-next.0

## 0.1.2

### Patch Changes

- Publish Svelte styling under a publishable npm scope and update dependent packages to consume the published library.
- Updated dependencies
  - @pie-lib/styling-svelte@0.1.2

## 0.1.1

### Patch Changes

- Updated dependencies
  - @pie-lib-svelte/styling@0.1.1
