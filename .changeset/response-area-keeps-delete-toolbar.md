---
"@pie-lib/editable-html-tip-tap": patch
"@pie-element/explicit-constructed-response": patch
---

fix(explicit-constructed-response): keep a clicked response area open in the authoring view, and save what was typed around it

- A clicked response area stays open, with its delete toolbar, when the mouse button is released.
- Text typed in the template before opening an area is saved when the area closes.
- In Safari, an answer typed in an area is saved when the author clicks elsewhere, and clicking back into the template keeps the cursor there.
- Deleting an area directly before another one no longer overwrites the second area's answer.
- An alternate or maximum length edited right after adding or deleting an area is saved to the area it belongs to.
