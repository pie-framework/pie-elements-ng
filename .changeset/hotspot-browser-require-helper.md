---
"@pie-element/hotspot": patch
---

fix(build): rewrite only Rolldown's require helper in the element browser builds

Hotspot 12.1.6's `./browser/delivery` and `./browser/author` entries, and their editor-runtime variants, did not load: their Rolldown runtime chunk exported a helper the build had deleted (`Export 'p' is not defined`). Since Rolldown 1.4 the cached `__toCommonJS` helper is declared right before the require helper, and the browser build's `require` rewrite took it for the require helper and replaced both. The rewrite now matches only the require helper, and the build fails when a chunk it rewrote is no longer a valid module or when it finds Rolldown's require proxy without a helper it can rewrite.
