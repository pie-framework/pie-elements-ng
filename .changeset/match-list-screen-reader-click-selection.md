---
"@pie-element/match-list": patch
---

fix(match-list): give an answer choice selected by click the keyboard drag's screen reader cues (PIE-836)

A screen reader's Enter can reach the page as a click alone, so no keyboard drag starts and the answer choice is selected by the click path, which lacked what a drag says and does.

- Escape cancels the selection and says the choice is no longer selected, pointing back to the answer choices.
- A drop area that takes keyboard focus while a choice is selected says what Enter does there; focus a pointer gave stays quiet.
- The answer choice pool is a tab stop, before its choices, while a choice is selected. It is named by what Enter does there, takes a click as well as Enter, outlines the pool while it has focus (and drops the outline if the stop goes away with focus on it), and puts a placed answer back or leaves a pool choice unplaced.
- Enter on an answer already in a drop area places the selected choice there, as that area's focus cue says, instead of picking the placed answer up.
- Escape cancels only the item's own selection: not an Escape something else handled, one from outside the item, or the made-up Escape a placement in another drag-and-drop item on the page sends. It still works when the item is rendered inside a shadow root.
- What a placement did is announced once focus has moved to where the choice landed, so it is no longer followed by that tile's name and its object's text.
- An answer choice in a drop area is named "Answer choice: [text]", and the drop area it sits in is its description, read after the name on focus. Reading the page no longer repeats the object's text after the object has been read: a drop area has no name of its own unless it is the tab stop, and each one reads "Drop area N contains the answer choice [text]" or "Drop area N is empty" after its object.
- While an answer choice is selected by click, Tab in the answer choice pool moves to the first drop area, as the selection's cue says. Tab then cycles through the drop areas and the pool until ESC cancels the selection.
- The interface message `answerChoiceInDropAreaA11y` is replaced by `inDropAreaA11y`, which holds only the "in drop area for Object {number} {text}" part: the "Answer choice: {choice}" part is the answer's name, `answerChoiceA11y`. A host that registers its own messages with `registerMessages` registers `inDropAreaA11y` instead; a translation still registered under the old key is no longer used.
- Author text is read with its character references decoded: `&#8212;` is a dash, not "hashtag 8212".
- "End of available answer choices" is read after the last answer choice, not before the first.
