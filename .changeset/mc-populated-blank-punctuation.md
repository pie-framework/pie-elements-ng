---
"@pie-element/mc-populated-blank": patch
---

fix(mc-populated-blank): set the blank against punctuation next to it (PIE-1824)

In sentence layouts the blank no longer keeps a space before closing punctuation or after an opening bracket or quote, even where the template has one, and that punctuation stays on the blank's line. Templates with a space there, such as `wild {{blank}} .`, render `wild ___.` and no longer match Learnosity's cloze renderer.
