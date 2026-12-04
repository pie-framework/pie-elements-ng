// Markup and spacing (`&nbsp;` included) do not tell authored text from a shipped default: a
// rich-text field can store the English default wrapped in a paragraph. A tag's body excludes `<`
// as well as `>`, so a run of `<` with no `>` fails at each `<` at once rather than rescanning to
// the end of the text from every one of them.
const comparable = (text: string) =>
  text
    .replace(/<[^<>]*>/g, ' ')
    .replace(/&nbsp;|&#160;|&#xa0;/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();

/**
 * The catalog key for a controller message, when the message is the shipped English default it
 * names; `undefined` for anything else, which is authored content and travels without a key.
 *
 * A controller sends the key next to the English text, never in its place: delivery renders the key
 * in the chrome locale, and a delivery older than the key still renders the text.
 */
export function messageKey<K extends string>(
  text: unknown,
  english: string,
  key: K
): K | undefined {
  return typeof text === 'string' && comparable(text) === comparable(english) ? key : undefined;
}
