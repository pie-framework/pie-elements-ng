# PIE Elements Theming

PIE elements are themed with CSS custom properties. Keep it simple:

- Set `--pie-*` variables on a wrapper element.
- Let variables cascade to all nested PIE elements.
- Prefer semantic tokens (`--pie-primary`, `--pie-correct`, etc.) over component-specific overrides.

## Packages

- `@pie-element/shared-theming`: core theme objects and CSS-variable helpers.
- `@pie-element/element-theme`: generic custom-element wrapper (`pie-element-theme`).
- `@pie-element/element-theme-daisyui`: DaisyUI wrapper/utilities (`pie-element-theme-daisyui`), no React hooks.

## Core Usage

```ts
import {
  PIE_LIGHT_THEME,
  generateCssVariables,
  injectCssVariables,
} from '@pie-element/shared-theming';

const vars = generateCssVariables(PIE_LIGHT_THEME);
injectCssVariables(vars); // defaults to document.documentElement
```

Or scope variables to a specific container:

```ts
const container = document.querySelector('.pie-container');
if (container) {
  injectCssVariables(vars, container as HTMLElement);
}
```

## Wrapper Usage

Hosts theme elements through `pie-players`' `<pie-theme>` and the `--pie-*`
tokens it sets. The wrappers below serve `pie-element-player` and the demos.

Generic wrapper:

```html
<pie-element-theme theme="light">
  <pie-element-player element-name="multiple-choice"></pie-element-player>
</pie-element-theme>
```

DaisyUI wrapper:

```html
<pie-element-theme-daisyui theme="auto">
  <pie-element-player element-name="multiple-choice"></pie-element-player>
</pie-element-theme-daisyui>
```

`theme` supports `light | dark | auto`.  
`scope` supports `self | document`.

## High-Value Variables

Use these first:

- Core: `--pie-text`, `--pie-background`, `--pie-border`
- Brand: `--pie-primary`, `--pie-primary-light`, `--pie-primary-dark`
- Status: `--pie-correct`, `--pie-incorrect`, `--pie-missing`
- Focus: `--pie-focus-checked`, `--pie-focus-checked-border`

The presets emit every required canonical token in the `pie-players` registry
that its base themes set, the `--pie-button-*` set among them. Like those base
themes, they leave the `--pie-choice-*` states unset, so an item's authored state
colours render as authored.

Component-specific hooks still exist (e.g. `--choice-input-*`, `--feedback-*`)
as optional overrides. The presets don't set them, and a theme that sets one
still emits it. Each reader falls back to its `--pie-*` role, so a `pie-players`
scheme reaches it.

## Token Ownership

`pie-players` owns the `--pie-*` namespace. Its token registry
(`packages/theme/src/token-registry.json`, published as
`@pie-players/pie-theme/token-registry.json`) records what a host may theme and
who owns each name. An element must not invent a `--pie-*` name: an unregistered
one is invisible to that registry's gate, so no color scheme overrides it and no
contrast rule covers it. It renders its hardcoded fallback in every scheme.

Elements read canonical tokens and declare none, with one exception: content in
a hovered or selected answer re-points `--pie-text`, `--pie-black`,
`--pie-border`, `--pie-content-emphasis` and the assessment toolkit's
`--pie-annotation-underline` and `--pie-annotation-underline-dark` at
`currentColor`, `--pie-background` and `--pie-white` at an element-private
state fill or page, and the toolkit's `--pie-annotation-highlight-color` at the
element-private page ink, so content painted from those tokens takes the
state's colours and a highlight keeps the page's ink its fill is chosen against.
pie-players' shade fill re-points the same nine. Where an
element needs a local hook — sizing, a CQT variant override, a per-instance
handoff — it uses its own prefix (`--mpb-*` for `mc-populated-blank`), which is
element-private and outside the host contract. A per-component `--pie-*` hook is
possible but is a `component-public` registry entry owned by the defining
package, so it needs a registry change in `pie-players` first.

`--pie-white` is the page colour and `--pie-black` the ink, not absolute white
and black: pie-players' themes invert them, and so do this repository's presets
and DaisyUI converter. Read `--pie-white` only for ink on a fill, such as a
glyph on a correctness badge or text on `--pie-primary`. A page surface reads
`--pie-background` (`color.paper()`), because a host that sets only
`--pie-background` leaves `--pie-white` white.

An elevation shadow takes its colour from `--pie-shadow`, black in every
pie-players theme and scheme and in both presets. Each shadow mixes it to its own
strength, `color.shadowAt(20)` in React and
`color-mix(in srgb, var(--pie-shadow, #000) 20%, transparent)` in Svelte, rather
than a fixed black, and the shared MUI theme builds its elevations the same way.
The contract test fails on a literal colour in a `box-shadow`.

`tests/pie-token-contract.test.ts` pins this for the Svelte element packages: it
fails on any unregistered `--pie-*` read and on any `--pie-*` declaration
besides those re-points.

Focus outlines chain through registered focus tokens rather than a literal
color:

```css
outline: 2px solid
  var(--pie-focus-outline, var(--pie-button-focus-outline, var(--pie-focus-checked-border, #1565c0)));
```

`--pie-focus-outline` is `planned` in the registry and not yet defined by the
theme, so the chain falls through to `--pie-button-focus-outline` (set by every
`pie-players` scheme and by both presets in `packages/shared/theming`) and then
`--pie-focus-checked-border`.

A control drawn on its own fill rather than the page, such as a key of the
math-input keypad, reads `--pie-focus-keyboard-outline` ahead of that chain
(`color.keyboardFocusOutline()`), and so does the shared MUI theme's focus ring.
Every `pie-players` scheme and both presets set it to hold 3:1 against the page
and that fill, where the button focus outline can fall under it. The MathLive
keypad takes the chain above instead, backed inside by a `--pie-background` ring.

## MUI Theme (React Elements)

The React elements render MUI inside one theme, `pieMuiTheme` in
`@pie-lib/render-ui` (`packages/lib-react/render-ui/src/mui-theme.tsx`).
`UiLayout`, `PreviewLayout` and config-ui's `ConfigLayout` provide it through
`PieMuiProvider`, and `@pie-lib/test-utils` renders tests with it.

- **Palette.** Every role reads a `color` helper: primary and secondary with
  their light and dark tokens, error `--pie-incorrect-icon`, warning
  `--pie-missing`, success `--pie-correct`, info `--pie-tertiary`, text
  `--pie-text`, paper `--pie-background` (white with no theme), divider
  `--pie-border-light`. The contained button reads `--pie-button-*`, and a tooltip
  draws `--pie-background` text on `--pie-text`. Author views
  use `--pie-primary` as their one accent, including controls styled outside the
  palette, such as config-ui's checkboxes.
- **Fixed colours.** The theme serves the palette roles only. `theme.palette.common`,
  `theme.palette.grey`, a numbered shade such as `error[400]` and the
  `@mui/material/colors` hues hold one colour under every scheme, or are undefined,
  so React code reads a `color` helper instead; `tests/pie-token-contract.test.ts`
  fails on any of them. An opaque surface that was MUI's white takes
  `color.paper()`, since `color.background()` is transparent with no theme. A
  plate behind authored artwork, such as hotspot's image frame, stays
  `color.defaults.WHITE`, since an image's transparent areas were drawn on white.
  The graph plane and the marks on it keep `color.defaults` until PIE-1575 decides
  the plane.
- **Colour maths.** The theme uses MUI's `cssVariables.nativeColor`, which derives
  colours with `color-mix()` and relative colour. MUI's `alpha`, `lighten`,
  `darken` and `emphasize` exports throw on a `var()` value: adjust a palette
  colour with `theme.alpha` and its siblings.
- **Variables.** MUI declares its own variables as `--mui-pie-*`, outside the
  `--pie-*` namespace, on each layout root (`.pie-mui-root`), where `--pie-*`
  resolves against a self-scoped wrapper, and on `:root` for anything portalled to
  `<body>`. It leaves `color-scheme` to the theme wrapper.
- **Portals.** Menus, popovers, dialogs and tooltips render into a portal host,
  the last child of the layout root, so a self-scoped wrapper's tokens, the
  item's `extraCSSRules` and the player's reduce-motion rule reach them. A modal
  there locks the page as MUI does under `<body>`: the document stops scrolling
  unless the modal sets `disableScrollLock`, and the page outside the newest
  modal's host is hidden from assistive technology, through shadow roots and
  slots, until MUI releases the modal, which a menu or popover does as it starts
  closing and a dialog after its exit transition. Text directly inside an ancestor
  of the host stays exposed, since `aria-hidden` cannot mark a text node. A portal
  mounted on the layout's first render inside a shadow root, such as
  inline-dropdown's kept-mounted menu, renders into `<body>` while it stays
  mounted, and opening it locks scrolling without hiding the page. Chrome in a
  closed shadow root that the layout is slotted into stays exposed, since a
  closed root's slots cannot be read from outside it.
- **Focus.** MUI's ButtonBase removes the outline, so the theme draws a 2px ring
  offset 2px on `.Mui-focusVisible` from `color.keyboardFocusOutline()`, inset
  instead on switches, tabs, menu items and list items, whose parents clip their
  overflow. A control that draws its own ring sets its own offset. Text fields
  and selects take the same ring while their input matches `:focus-visible`,
  which a text input does on any focus and a select on keyboard focus. An
  outlined field draws its border in the ring's colour instead, since a ring
  would cross its floating label, and keeps its error colour.

## Runtime Theme Changes

Theme changes apply immediately because elements consume CSS variables at render time.  
Updating wrapper attributes or re-injecting variables updates the computed styles automatically.

## Accessibility

- Keep text/background contrast at WCAG AA (4.5:1 for body text).
- Ensure focus indicators remain visible in both light and dark modes.
- Do not rely on color alone to communicate correctness/incorrectness.

## Source of Truth

- Mappings/defaults: `packages/shared/theming/src/constants.ts`
- Theme presets: `packages/shared/theming/src/pie-themes.ts`
- Generic wrapper: `packages/element-theme/src/theme-elements.ts`
- DaisyUI wrapper: `packages/element-theme-daisyui/src/theme-element-daisyui.ts`
