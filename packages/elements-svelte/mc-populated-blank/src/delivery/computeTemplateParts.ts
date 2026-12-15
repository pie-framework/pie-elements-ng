const BLANK_TOKEN = '{{blank}}';

const NBSP = '\u00a0';

export interface TemplateParts {
  /** Template HTML before the blank. */
  before: string;
  /** Opening punctuation that touches the blank from before, as HTML. */
  open: string;
  /** Closing punctuation that touches the blank from after, as HTML. */
  close: string;
  /** Template HTML after the blank. */
  after: string;
}

const SPACE = String.raw`(?:\s|&nbsp;|&#160;|&#x0*a0;)`;
const LEADING_SPACE = new RegExp(`^${SPACE}+`, 'i');
const TRAILING_SPACE = new RegExp(`${SPACE}+$`, 'i');

// Straight quotes open or close, so they count only when the author wrote them
// against the blank; the typographic forms say which side they belong to.
const STRAIGHT_QUOTE = `["']|&(?:quot|apos|#0*34|#0*39);`;
const CLOSING = String.raw`[.,!?;:…)\]}”’»]|&(?:rdquo|rsquo|raquo|hellip);`;
const OPENING = String.raw`[(\[{“‘«¿¡]|&(?:ldquo|lsquo|laquo|iquest|iexcl);`;
const runAtStart = (unit: string) => new RegExp(`^(?:${unit})+`, 'i');
const runAtEnd = (unit: string) => new RegExp(`(?:${unit})+$`, 'i');
const CLOSING_RUN = runAtStart(CLOSING);
const CLOSING_OR_QUOTE_RUN = runAtStart(`${CLOSING}|${STRAIGHT_QUOTE}`);
const OPENING_RUN = runAtEnd(OPENING);
const OPENING_OR_QUOTE_RUN = runAtEnd(`${OPENING}|${STRAIGHT_QUOTE}`);

/**
 * Splits the template around `{{blank}}`.
 *
 * Inline sentences put the blank in running text the way a typed word sits
 * there: punctuation next to it touches it, whatever whitespace the author left
 * between them, and every other neighbour is one space away. That space is a
 * no-break space, as the CQT's cloze renderer writes it (CONTOOL-2572). The
 * punctuation comes back in `open` and `close` so the element can keep it on the
 * blank's line; browsers break freely around an inline-block (PIE-1824). Other
 * layouts space their tokens themselves and get the template as written.
 */
export function computeTemplateParts(
  template: string,
  layoutProfile: string | undefined
): TemplateParts {
  const idx = template.indexOf(BLANK_TOKEN);
  if (idx < 0) return { before: template, open: '', close: '', after: '' };
  const rawBefore = template.slice(0, idx);
  const rawAfter = template.slice(idx + BLANK_TOKEN.length);
  if (layoutProfile !== 'inline_sentence') {
    return { before: rawBefore, open: '', close: '', after: rawAfter };
  }

  let before = rawBefore.replace(TRAILING_SPACE, '');
  const openRun = before === rawBefore ? OPENING_OR_QUOTE_RUN : OPENING_RUN;
  const open = before.match(openRun)?.[0] ?? '';
  before = open ? before.slice(0, -open.length) : `${before}${NBSP}`;

  let after = rawAfter.replace(LEADING_SPACE, '');
  const closeRun = after === rawAfter ? CLOSING_OR_QUOTE_RUN : CLOSING_RUN;
  const close = after.match(closeRun)?.[0] ?? '';
  after = close ? after.slice(close.length) : `${NBSP}${after}`;

  return { before, open, close, after };
}
