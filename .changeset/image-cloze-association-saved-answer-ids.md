---
"@pie-element/image-cloze-association": patch
---

Answers loaded from a saved session no longer share an id with an answer choice in the pool. Sharing one, a saved answer dragged with the pool choice's data, so it could not be removed or moved by keyboard, and placing that choice again replaced it; without reusable choices, removing one answer could also remove the answer beside it. A reusable answer choice moved onto a full one-answer drop area now leaves the area it came from, as it already did onto an area with room, where before it stayed in both. A choice dropped back on the drop area it is in no longer shows the "You’ve reached the limit" warning when that area is full: nothing moves, and the selection ends.
