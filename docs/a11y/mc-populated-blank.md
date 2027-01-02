# MC Populated Blank A11y Coverage

## Intended Use

Students choose an answer for a populated blank in a stem, with variants that can include audio or transcript content.

## Automated Coverage

- `populated-blank-choice-labels`: choice names, stem text, keyboard reachability, and target size.
- `populated-blank-audio-transcript`: audio/transcript variant, labelled controls, media alternatives, and keyboard reachability.
- `populated-blank-stem-association`: stem reading order, choice names, and blank association.

Each choice is in the accessibility tree once ([PIE-1890](https://illuminate.atlassian.net/browse/PIE-1890)): `aria-label` names the radio, and the visible label is `aria-hidden` with `data-tts-read`, which keeps it in pie-players' read-aloud. A text choice keeps its native label, which a screen reader reads twice in browse mode, in two cases:

- The host does not answer the `pie.readAloud` context with `readsMarkedHiddenText`. pie-players' assessment toolkit answers it from the release that reads `data-tts-read`; an earlier read-aloud skips hidden text and would leave the choice out. A host that renders `pie-item-player` without the toolkit gets no answer from any release and [answers the context itself](https://github.com/pie-framework/pie-players/blob/develop/docs/accessibility/accessibility-catalogs-integration-guide.md).
- The label holds more than formatted text and images with alt text: math, a superscript or subscript, a list, a table, media, a link or other control, its own `lang` or ARIA.

Every variant renders the radios at 24×24 ([PIE-1171](https://illuminate.atlassian.net/browse/PIE-1171)), including `sel_r1-s3_plusggg`, whose CQT original scales them to 85%.

## Not Covered / Manual

- Confirm transcripts are complete and synchronized enough for the task.
- Confirm each blank’s relationship to the stem remains clear in screen-reader navigation.
- Confirm with JAWS, NVDA and VoiceOver that browse mode reads each choice once, and that touch exploration on iOS and Android finds the choices: with the label hidden, only the radio responds to it.
