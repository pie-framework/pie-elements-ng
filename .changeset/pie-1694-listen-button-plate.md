---
"@pie-element/multiple-choice": patch
"@pie-element/ebsr": patch
"@pie-element/categorize": patch
"@pie-element/drag-in-the-blank": patch
"@pie-element/hotspot": patch
"@pie-element/image-cloze-association": patch
"@pie-lib/render-ui": patch
---

The custom audio play button (`customAudioButton`) in multiple-choice, categorize, drag-in-the-blank, hotspot and image-cloze-association, and in ebsr through multiple-choice, sits on a fixed white plate with a `#e2f1fe` hover, as mc-populated-blank's Listen button does, so its artwork stays legible under dark colour schemes (PIE-1694).
