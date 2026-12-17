# PIE Element Packaging Architecture

This document explains how this repository packages PIE elements for ESM,
browser ESM, and IIFE consumers. It is an architecture map, not the normative
contract. When this document disagrees with
[`PIE_ELEMENT_CONTRACT.md`](PIE_ELEMENT_CONTRACT.md), the contract wins.
[`PUBLISHING.md`](PUBLISHING.md) describes release process and the checks that
enforce the contract.

![Hand-drawn architecture diagram of the PIE element packaging flow](assets/element-packaging-flow-with-configure-shim.jpg)

## Artifact Families

Each element package can produce three related, but intentionally different,
artifact families.

| Family               | Typical output                                                                         | Package surface                                                                     | Dependency policy                                                                                | Primary consumers                                                                                            |
| -------------------- | -------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------ |
| Node and builder ESM | `dist/<view>/index.js`                                                                 | `.`, `./delivery`, `./author`, `./print`, `./controller`                            | Most runtime dependencies are externalized for the consuming builder                             | Node tools, package builders, in-repo ESM player mode                                                        |
| Browser player ESM   | `dist/browser/<view>/index.js`                                                         | `./browser/delivery`, `./browser/author`, `./browser/print`, `./browser/controller` | React and React DOM are shared singletons; other UI/runtime leaf dependencies stay bundled       | Host bundlers registering views with `registerPreloadedElements`; `pie-players`' `esm` strategy, for testing |
| IIFE                 | `dist/index.iife.js` or generated `player.js`, `client-player.js`, `editor.js` bundles | Script/global output, not package subpath imports at runtime                        | Per-element IIFE bundles everything; multi-element bundler externalizes selected shared PIE libs | `@pie-framework/pie-player-components`, legacy players, and demo IIFE strategy                               |

The in-repo `@pie-element/element-player` ESM path loads the standard package
subpaths such as `@pie-element/multiple-choice/author` and
`@pie-element/multiple-choice/controller`.

The `./browser/*` subpaths serve two consumers. A host installs the package from
npm, bundles `./browser/delivery`, with `./browser/controller` when the player is
not hosted, and registers them through `registerPreloadedElements` from
`@pie-players/pie-item-player/preloaded` under `strategy="preloaded"`, the
recommended integration ([Preloaded](PIE_ELEMENT_CONTRACT.md#preloaded)). A
browser player under the `esm` strategy loads the built files from a CDN for
testing and provides its own import map for shared browser singletons.

Hosts do not bundle `./delivery`. It imports the `@pie-lib` libraries, whose React
peer resolves the host's React, so under a React 19 host an element and its
libraries can run on different copies of React
([Browser ESM Packaging](PIE_ELEMENT_CONTRACT.md#browser-esm-packaging)).

## Export Surface

Package exports follow the source entries that exist under an element package,
and each package's `package.json` declares them.

Standard ESM exports point at generated `dist` files:

```json
{
  ".": { "types": "./dist/index.d.ts", "default": "./dist/index.js" },
  "./delivery": { "types": "./dist/delivery/index.d.ts", "default": "./dist/delivery/index.js" },
  "./author": { "types": "./dist/author/index.d.ts", "default": "./dist/author/index.js" },
  "./configure": { "types": "./dist/author/index.d.ts", "default": "./dist/author/index.js" },
  "./print": { "types": "./dist/print/index.d.ts", "default": "./dist/print/index.js" },
  "./controller": {
    "types": "./dist/controller/index.d.ts",
    "default": "./dist/controller/index.js"
  },
  "./controller.js": {
    "types": "./dist/controller/index.d.ts",
    "default": "./dist/controller/index.js"
  }
}
```

Browser ESM exports are added when browser output is enabled. The browser build
compiles the same entry sources, so each one takes the declarations of its
standard view:

```json
{
  "./browser/delivery": {
    "types": "./dist/delivery/index.d.ts",
    "default": "./dist/browser/delivery/index.js"
  },
  "./browser/author": {
    "types": "./dist/author/index.d.ts",
    "default": "./dist/browser/author/index.js"
  },
  "./browser/print": {
    "types": "./dist/print/index.d.ts",
    "default": "./dist/browser/print/index.js"
  },
  "./browser/controller": {
    "types": "./dist/controller/index.d.ts",
    "default": "./dist/browser/controller/index.js"
  }
}
```

Packages that do not publish `./browser/*` must publish `./runtime-support`
metadata that makes unsupported ESM explicit. Packages that do publish browser
ESM also declare exact shared singleton versions in `pie.browserSharedDependencies`.
Those versions are checked against `tools/vite/browser-esm-policy.json`.

## Build Pipeline

The core build pipeline is package-local: each element package builds its
declared ESM, browser ESM, IIFE, and type artifacts from its own package
directory. Each React element carries its own package scripts and main Vite config;
its other lanes use shared configs in `tools/vite/`. A package with every build lane,
such as multiple-choice, runs:

```bash
vite build
vite build --config ../../../tools/vite/element-browser.config.ts
vite build --config ../../../tools/vite/element-browser-editor-runtime.config.ts
vite build --config ../../../tools/vite/element-legacy-print.config.ts
vite build --config ../../../tools/vite/element-iife.config.ts
tsc --emitDeclarationOnly
```

The editor-runtime lane writes the variant under `dist/browser/editor-runtime`
([Shared Editor Runtime](PIE_ELEMENT_CONTRACT.md#shared-editor-runtime)), and the
legacy print lane writes `module/print.js` for packages with a print view. A
package's `build` script lists the lanes it has.

The main Vite build emits Node/builder ESM. Element `vite.config.ts`
files use multi-entry library mode with `preserveModules: true`, so source
entries such as `src/controller/index.ts` become stable dist entries such as
`dist/controller/index.js`. These builds externalize React, React DOM,
`@pie-lib/*`, `@pie-element/*`, MUI, Emotion, and other host-provided libraries.

The shared browser ESM config in `tools/vite/element-browser.config.ts` runs from
the element package directory. It discovers existing `src/delivery`,
`src/author`, `src/print`, and `src/controller` entries, writes them to
`dist/browser`, and only externalizes bare imports listed in
`tools/vite/browser-esm-policy.json`. It injects the owning package name/version
as build-time constants so browser artifacts can derive deterministic,
version-scoped private child custom element tags.

An element whose browser build bundles the editor engine then runs
`tools/vite/element-browser-editor-runtime.config.ts`
(`svelte-element-browser-editor-runtime.config.ts` for Svelte elements). It rebuilds the same
entries into `dist/browser/editor-runtime` with the specifiers of
`@pie-element/shared-editor-runtime` external, and fails when an engine module is still bundled:
the runtime's `pie.browserModules` then lacks the specifier that reaches it. It runs after the
standard browser build, which empties `dist/browser`.

Browser ESM keeps the same registration boundary as the runtime contract:
players own authored top-level PIE tag registration, while an element package
owns the package-private child custom elements it renders internally. This is
why private child definitions such as EBSR's multiple-choice parts are kept in
the browser artifact instead of being discovered by `pie-players` at runtime.
Whether or not EBSR's "two multiple-choice children" design is the ideal
architecture, it is the behavior that existing IIFE bundles have shipped for a
long time, so browser ESM must support it for compatibility.

### Browser ESM Stylesheets

Library mode extracts every stylesheet the bundled code imports into a `.css` file and
references it nowhere, and browser ESM hosts, `pie-players` and the legacy
`@pie-framework/pie-print` client alike, load no element CSS, so an element whose library
imports a stylesheet rendered unstyled. MathLive (`@pie-lib/math-input-mathlive`) imports none:
it installs its own styles at runtime, inside each `<math-field>`'s shadow root and, for static
markup, in the document.

`tools/vite/browser-css-loader.ts`, which the React and Svelte browser and legacy print configs
all use, compiles each extracted stylesheet into the chunks that import it and deletes the
`.css` file. Such a chunk starts by appending the rules to `<head>` in a `<style>` element, so
they apply before the chunk's own code runs and an element's first render is styled, as under
IIFE, where style-loader does the same.

The rules travel as a string because a host bundler breaks both alternatives: it copies a
stylesheet reached through `new URL(..., import.meta.url)` verbatim, so the `url()` references
inside it dangle, and holding a chunk until a `<link>` loads takes top-level await, which
default Vite 6 builds reject. `check:publish-surface` rejects top-level await in any shipped
browser module.

Assets the rules reference ship as files in `assets/` beside the chunks, each named by a
literal `new URL("./assets/…", import.meta.url)`, which Vite, webpack and the browser resolve
alike. Library mode inlines every asset as a data URI whatever its size; the plugin applies the
app-build limit instead, keeping data URIs of 4 KiB or less inline and writing larger ones out.
A `@font-face` rule with a WOFF2 source keeps only its `local()` and WOFF2 sources, because every
browser that runs these modules reads WOFF2, so a font a stylesheet offers in several formats
ships as one file rather than every format embedded in the stylesheet.

Each `<style>` carries a hash of its stylesheet as `data-pie-css`, and a chunk skips a
stylesheet the document already has, so a stylesheet that several elements ship installs once
however many of them a page loads.

The bundler-facing `dist/` builds and the IIFE builds keep their CSS imports for the consuming
bundler, and are untouched.

### Browser ESM CommonJS Interop

Browser ESM builds are static browser files. They must not depend on a runtime
`require` function, and they must not rely on CDN transforms such as jsDelivr
`+esm` to rewrite package internals at load time. Most legacy CommonJS-era code
is handled by upgrading or replacing dependencies, but a
few browser-reachable packages still publish CJS-shaped internals even when
consumed through an ESM entry.

Rolldown represents those cases with a generated helper that tries to call
`require` if the environment provides it and otherwise throws an error like:

```js
var req = /* @__PURE__ */ ((fallback) => (typeof require < 'u' ? require : fallback))(
  function (id) {
    throw Error(
      'Calling `require` for "' +
        id +
        '" in an environment that doesn\'t expose the `require` function.'
    );
  }
);
```

That helper is not browser-safe. The browser build therefore uses
`tools/vite/browser-cjs-require-interop.ts` as a narrowly scoped output pass. It
finds Rolldown require helpers in generated chunks, follows helper exports across
shared chunks, records the literal module IDs passed to those helpers, and
rewrites the helper assignment to call a generated browser dispatcher:

```js
var req = __pieBrowserCjsRequire;
```

The dispatcher is intentionally small and allow-listed:

- `react`, `react-dom`, and `react-dom/client` are mapped to real ESM imports.
  They remain browser shared singletons owned by the player import map.
- `classnames` is mapped to a tiny inline implementation that handles strings,
  numbers, arrays, and object truthy-key expansion.
- `prop-types` is mapped to no-op validators with CommonJS default-import
  compatibility. Production browser ESM does not need runtime prop validation,
  but transitive React packages may still read `PropTypes.string.isRequired`,
  `PropTypes.shape(...)`, `PropTypes.oneOf(...)`, `checkPropTypes`, or
  `resetWarningCache`.

For example, a dependency chunk that contains:

```js
var PropTypes = req('prop-types');
Icon.propTypes = {
  title: PropTypes.string,
  size: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
};
```

is rewritten so `req("prop-types")` returns an inline object whose validators are
functions returning `null`, with `.isRequired` pointing back to the same
validator. This preserves module evaluation without shipping the CJS
`prop-types` package or introducing browser `require`.

The shim is a compatibility boundary for browser packaging, not a new dependency
policy. If a generated browser chunk calls the helper with any unsupported
package-shaped target, the plugin fails the build instead of silently shipping a
runtime error. Add a new target only when all of the following are true:

- Upgrading, replacing, or removing the dependency is not currently viable.
- The dependency is browser-reachable and required for an element we need to
  ship.
- The fallback behavior is small, deterministic, and safe for production browser
  ESM.
- Focused tests cover the generated helper shape and the expected interop
  behavior in `tools/cli/tests/browser-esm-vite-config.test.ts`.

React elements build their IIFE with the shared `tools/vite/element-iife.config.ts`, which
resolves `@pie-element/shared-*` and `@pie-lib/*` imports to workspace source and bundles
every dependency, producing a self-contained `dist/index.iife.js` for that package.

Svelte elements carry no Vite configs of their own; every one runs the same
build script against shared configs in `tools/vite/`:

```bash
vite build --config ../../../tools/vite/svelte-element-esm.config.ts
vite build --config ../../../tools/vite/svelte-element-browser.config.ts
vite build --config ../../../tools/vite/svelte-element-browser-editor-runtime.config.ts
vite build --config ../../../tools/vite/svelte-element-legacy-print.config.ts
vite build --config ../../../tools/vite/svelte-element-iife.config.ts
tsc --emitDeclarationOnly
```

simple-cloze and venn-classification bundle the editor engine and run the
editor-runtime step; mc-populated-blank skips it.

`svelte-element-esm.config.ts` empties `dist/` and builds each npm ESM lane
whose entry exists (`src/index.ts`, `src/{delivery,controller,author,print}/index.ts`,
`src/runtime-support.ts`) as a separate self-contained file, compiling Svelte
only in the component lanes. `dist/index.js` imports `./delivery/index.js`
instead of bundling it again, so the root and `/delivery` exports are one
element class. `svelte-element-iife.config.ts` names the IIFE global after the
package: `@pie-element/simple-cloze` becomes `SimpleClozeElement`. Exported
package surfaces point at generated files, not raw source, as for React
elements.

## Controller And Configure Packaging

Controller-bearing packages are available dynamically through the package
subpath:

```ts
import * as controller from '@pie-element/multiple-choice/controller';
```

That subpath is the standard ESM API. For compatibility with legacy
filesystem-alias builders, each controller package also publishes a root
`controller.js` shim:

```js
export * from './dist/controller/index.js';
```

A package with a controller source entry carries that shim, lists `controller.js`
in `files`, sets `pie.controller` to `@pie-element/<name>/controller`, and exposes
both `./controller` and `./controller.js` at the same `dist/controller/index.js`
target.

Author-capable packages keep `./author` as the modern ESM entry. For legacy
production builders, the package also exposes `./configure`, sets
`pie.configure` to `@pie-element/<name>/configure`, and publishes a root
`configure.js` shim:

```js
export { default } from './dist/author/index.js';
export * from './dist/author/index.js';
```

For packages whose only authoring source is `src/author`, the legacy
`./configure` export intentionally points at the same `dist/author/index.js`
artifact. This preserves modern `./author` imports while giving alias-based
builders a filesystem-resolvable configure target.

The IIFE bundler also depends on this package-level controller contract.
`packages/shared/bundler-shared/src/entry-generator.ts` reads each installed
package's `package.json`; if `exports["./controller"]` exists, generated
`client-player` and `editor` entries import
`@pie-element/<name>/controller` and expose it as `controller` in the generated
bundle manifest.

## Dependency Location And Singletons

Dependency handling is different for each runtime surface:

| Layer                                      | Where dependencies come from                                                                   | Singleton or external policy                                                                                        |
| ------------------------------------------ | ---------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| Node/builder ESM                           | The consuming tool's package manager and bundler                                               | Generated Vite configs externalize common runtime libraries and workspace packages                                  |
| Browser player ESM, host-bundled           | The host's package manager and bundler, from `dist/browser`                                    | Only `allowedBareImports` are external; the host bundler resolves them from the element's own React 18 dependency   |
| Browser player ESM, `esm` strategy         | Static `dist/browser` files plus player import map                                             | Only `allowedBareImports` are external; currently React, JSX runtimes, React DOM, and React DOM client              |
| Browser player ESM, editor-runtime variant | Static `dist/browser/editor-runtime` files plus the runtime's modules in the player import map | `allowedBareImports` and the specifiers in `@pie-element/shared-editor-runtime`'s `pie.browserModules` are external |
| Per-element IIFE                           | The element's IIFE build output                                                                | Everything is bundled into that element's IIFE                                                                      |
| Multi-element IIFE bundler                 | Temporary install workspace created by `@pie-element/element-bundler`                          | `@pie-lib/pie-toolbox` and `@pie-lib/math-rendering` are externalized shared PIE libs                               |
| Demo dev server                            | Workspace files and optimized dependencies                                                     | Additional ProseMirror aliases pin editor packages to one physical Bun store copy                                   |

The browser singleton contract is intentionally not inferred from
`dependencies` or `peerDependencies`. Those fields describe installation.
Browser runtime sharing is governed by `tools/vite/browser-esm-policy.json`,
the package's `pie.browserSharedDependencies`, and the external player's import
map generation. Adding a new shared browser singleton requires updating this
repository's policy and the player import-map generation together. Dependencies
not in the policy should remain bundled by default.

The React browser singleton contract is React 18. React 16/17-era helper
dependencies are therefore upgraded or replaced instead of preserving shim support
for browser ESM consumers.

## Runtime Consumption

`packages/element-player` supports three strategies:

- `esm` dynamically imports package subpaths such as
  `@pie-element/<name>`, `@pie-element/<name>/author`,
  `@pie-element/<name>/print`, and `@pie-element/<name>/controller`.
- `iife` loads generated bundles, usually through the demo bundle API or a host
  bundle service. Delivery expects the controller to be present in the
  `client-player` bundle when the package has a controller export.
- `preloaded` assumes the host has already registered the custom element tag.
  It is a runtime strategy, not a separate package format.

`packages/shared/bundler-shared` creates multi-element IIFE bundles by installing
requested packages into a temporary workspace, generating entry files, and
running webpack. The generated `player.js` contains element classes,
`client-player.js` contains element classes plus controllers, and `editor.js`
contains author/configure views plus controllers where available.

### Legacy production player components

The production legacy item and authoring players are in
`@pie-framework/pie-player-components` (`../pie-player-components` in the usual
sibling checkout). They do not consume `./browser/*` exports directly. Instead,
they ask the PIE build service for script bundles and then read constructors from
`window.pie.default`.

The important bundle shapes are:

- `pie-player` requests `player.js` for hosted item delivery. It requires
  `Element` only.
- `pie-player` requests `client-player.js` for client-side item preview and
  evaluation. It requires `Element` and `controller`.
- `pie-author` defaults to `editor.js`. It requires `Element`, `Configure`, and
  `controller`.

The generated bundler entries in this repository preserve those shapes:
`player.js` imports the package root element, `client-player.js` adds
`@pie-element/<name>/controller` when `exports["./controller"]` exists, and
`editor.js` adds `@pie-element/<name>/author` as `Configure` when
`exports["./author"]` exists.

The production `pie-api-aws` bundler at `../../kds/pie-api-aws/packages/bundler`
is older than `packages/shared/bundler-shared` and has a stricter compatibility
requirement. It reads `pkg.pie.controller` and `pkg.pie.configure` from the
installed element package, then generates:

- `player.js` from `pkg.pie.element`,
- `client-player.js` from `pkg.pie.element` plus `pkg.pie.controller`,
- `editor.js` from `pkg.pie.element`, `pkg.pie.controller`, and
  `pkg.pie.configure`.

That means `pie.controller` plus the root `controller.js` shim covers item
delivery and client-side scoring. Authoring through the production `pie-author`
path is covered by `pie.configure`, `exports["./configure"]`, and the root
`configure.js` shim, which all resolve to the same implementation as the modern
`./author` entry for current React element packages.

## Verification Gates

Run the aggregate verifier before publishing packages:

```bash
bun run verify:element-contracts
```

That command orchestrates the contract-relevant checks:

- `scripts/check-publish-surface.mjs` verifies dist-only exports, rejects
  forbidden export conditions such as `development` and `svelte`, rejects a
  `svelte` dependency or a runtime `svelte` import in any publishable package,
  checks browser ESM policy, rejects stylesheets in `dist/browser` or `module/`
  that no reachable module loads and top-level await in any module those
  directories ship, verifies packed tarball contents, and enforces
  runtime-support metadata for non-browser-ESM elements. `tests/svelte-leak.test.ts`
  runs its Svelte rules over the built workspace on every pull request.
- `tools/cli/src/commands/verify/controllers.ts` checks `pie.controller`,
  `./controller`, `./controller.js`, the root `controller.js` shim,
  `pie.configure`, `./configure`, the root `configure.js` shim, and built
  controller/configure artifacts.
- `scripts/verify-runtime-support-exports.mjs` checks declared
  `./runtime-support` files are publishable.
- `scripts/check-sourcemap-sources.mjs` checks source maps carry inline source
  content so debugging does not depend on raw source being packed.

Before release, also run the browser smoke matrix
(`apps/element-demo/test/e2e/smoke-matrix.spec.ts`; `bun run test:iife:e2e` for
ESM and IIFE together). Preloaded flows are covered in `pie-players`.

## Common Pitfalls

- Do not add `development` or `svelte` export conditions to package manifests.
  Local source loading belongs in demo resolver tooling, not published package
  exports.
- Do not externalize `svelte` from an element build or declare it as a
  dependency or peer. Clients install no Svelte; element builds inline its runtime.
- Do not expose `src`, `.ts`, `.tsx`, `.svelte`, or `.svelte.ts` files as public
  package entry points.
- Do not rely on jsDelivr `+esm` or other CDN package transforms for element
  package code. Browser ESM is built and published under `dist/browser`.
- Do not treat `dependencies` or `peerDependencies` as the browser singleton
  contract. Use `pie.browserSharedDependencies` and the browser ESM policy.
- Do not remove the root shims `controller.js`, `configure.js`, `author.js` and
  `print.js` from packages that publish the matching subpath exports. The subpath
  exports are the modern API; the root shims preserve legacy alias-based builder
  compatibility.

## Related Documents

- [`PIE_ELEMENT_CONTRACT.md`](PIE_ELEMENT_CONTRACT.md) defines the normative
  runtime and npm package contract.
- [`PUBLISHING.md`](PUBLISHING.md) explains release routing and publish-time
  verification.
- [`DEMO_SYSTEM.md`](DEMO_SYSTEM.md) explains how the demo app loads package
  artifacts during development.
- [`PRINT_SUPPORT.md`](PRINT_SUPPORT.md) explains how the print bundle is built
  and rendered with the new print player.
