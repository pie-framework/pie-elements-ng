---
"@pie-element/mc-populated-blank": patch
"@pie-element/shared-player-events": patch
"@pie-lib/delivery-events-svelte": patch
---

fix: screen readers read each choice once in browse mode (PIE-1890)

The radio carries the choice's name, and the visible label is hidden from screen readers. A text choice
does this only in a host that answers the `pie.readAloud` context, which `@pie-players/pie-assessment-toolkit`
does from the release that reads text marked `data-tts-read`. A host without the toolkit can answer it itself. In any other host the label stays exposed,
so read-aloud keeps every choice and a screen reader still reads it twice.
