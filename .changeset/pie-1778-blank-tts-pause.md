---
"@pie-element/mc-populated-blank": patch
---

The empty blank carries `data-tts-break-ms="600"`, so PIE read-aloud pauses where the answer goes instead of reading `I am going to [blank] the car.` as "I am going to the car" (PIE-1778). Screen readers still say "blank", and a filled blank reads as part of the sentence.
