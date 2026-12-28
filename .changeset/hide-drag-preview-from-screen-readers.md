---
'@pie-lib/drag': patch
'@pie-lib/mask-markup': patch
'@pie-element/categorize': patch
'@pie-element/drag-in-the-blank': patch
'@pie-element/image-cloze-association': patch
'@pie-element/match-list': patch
'@pie-element/placement-ordering': patch
---

fix(drag): screen readers no longer find a second copy of a choice while it is dragged and as it drops (PIE-1892). `@pie-lib/drag` exports `DragPreviewOverlay`, a dnd-kit `DragOverlay` that is hidden from assistive technology and takes its drop animation from `motionSafeDropAnimation`.
