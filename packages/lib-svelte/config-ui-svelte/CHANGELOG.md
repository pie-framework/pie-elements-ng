# @pie-lib/config-ui-svelte

## 0.1.2

### Patch Changes

- [#739](https://github.com/pie-framework/pie-elements-ng/pull/739) [`240828a`](https://github.com/pie-framework/pie-elements-ng/commit/240828a13b450d44405911d48f2230c15315f9ca) Thanks [@chillenious](https://github.com/chillenious)! - The rich-text editor's toolbar buttons and text box, and the settings panel's switches and radios, draw a 2px keyboard focus ring from the `--pie-*` focus tokens (`#1565c0` with no theme, where the settings panel drew `#1a73e8` and the toolbar none). Enabled toolbar icons take 80% `--pie-text`, which holds 3:1 on the toolbar under every pie-players scheme and is darker than the old grey with no theme, and full `--pie-text` on hover; disabled icons keep `--pie-disabled`. The editor's frame, toolbar, menus, code, tables, cell selection and placeholder follow the colour scheme and keep their colours with no theme; under a theme the frame takes `--pie-border-dark`.

## 0.1.1

### Patch Changes

- [#697](https://github.com/pie-framework/pie-elements-ng/pull/697) [`0a4b2fc`](https://github.com/pie-framework/pie-elements-ng/commit/0a4b2fc8b89bf4929e582824ad196a82561aa1f0) Thanks [@chillenious](https://github.com/chillenious)! - Authors can let a response accept Arabic spelling variants (hamza and madda alef forms, tashkeel, ه for ة, ي for ى): one switch in simple-cloze, a switch plus a per-area toggle in explicit-constructed-response. Off by default. Settings-panel toggles take optional help text.
