---
"@pie-element/mc-populated-blank": patch
---

fix: screen readers read each choice once in browse mode (PIE-1890)

The radio carries the choice's name, and the visible label is hidden from screen readers. Read-aloud in
pie-players skips these choices until the host has the `@pie-players/pie-assessment-toolkit` release
that reads text marked `data-tts-read`.
