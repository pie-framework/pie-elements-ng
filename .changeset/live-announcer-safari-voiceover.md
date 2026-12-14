---
"@pie-lib/drag": patch
"@pie-lib/mask-markup": patch
"@pie-element/categorize": patch
"@pie-element/match-list": patch
"@pie-element/placement-ordering": patch
"@pie-element/drag-in-the-blank": patch
"@pie-element/image-cloze-association": patch
---

VoiceOver in Safari now says what the drag elements announce: that a choice is selected, which drop area it is over, and what a drop did (PIE-1023). The shared live region empties itself 100 ms after each message, which was before VoiceOver in Safari came to read it, so these messages were never said there. In Safari and other WebKit browsers (every browser on iOS and iPadOS) each message now stays 1.5 seconds before the region empties, still too short for a screen reader reading down the page to find it there later. Other browsers keep 100 ms, as before. In categorize, after a keyboard drop the answer choice that landed now takes focus 150 ms later in WebKit: given it at once, VoiceOver there often stayed on the choice that had gone and said nothing of the drop. VoiceOver may say "web content" just before the result. Other browsers move focus at once, as before. `@pie-lib/drag` exports the check as `isWebKit`, with `announcementClearMs` and `WEBKIT_ANNOUNCEMENT_CLEAR_MS`.
