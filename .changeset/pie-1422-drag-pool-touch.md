---
"@pie-lib/drag": patch
"@pie-lib/mask-markup": patch
"@pie-element/match-list": patch
"@pie-element/drag-in-the-blank": patch
"@pie-element/image-cloze-association": patch
---

On a touch device, a swipe that starts in the gaps of the choices pool in match-list, drag-in-the-blank and image-cloze-association scrolls the page, and a pinch over the pool zooms it (PIE-1422). `@pie-lib/drag`'s choices board no longer sets `touch-action: none` on the whole pool. The choices in it still claim the touch, so a one-finger drag of a choice places it without scrolling the page: match-list's answers already set `touch-action: none`, and drag-in-the-blank's and image-cloze-association's choices now set it themselves while they can be dragged (image-cloze-association's tiles also still prevent the touch's default). A disabled match-list answer, which cannot be dragged, now leaves the touch to the page too.
