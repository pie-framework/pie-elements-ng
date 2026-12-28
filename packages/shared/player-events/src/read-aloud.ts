/**
 * What the player's read-aloud can read, which decides the markup an element
 * may use for text it also exposes another way.
 *
 * pie-players' assessment toolkit answers `pie.readAloud` for every element
 * inside it. The key and the value's shape are its `readAloudContext`, declared
 * here because the pinned `@pie-players/pie-context` predates it.
 */
import { connectContextWithRetry, createContext } from '@pie-players/pie-context';

interface ReadAloudContextValue {
  readsMarkedHiddenText?: boolean;
}

export const readAloudContext = createContext<ReadAloudContextValue>(Symbol.for('pie.readAloud'));

/**
 * Calls `onAnswer` with whether read-aloud reads text that is `aria-hidden="true"`
 * and marked `data-tts-read`. An earlier toolkit never answers and skips that text,
 * so until a call with `true` the caller keeps the text exposed. Call it from
 * `connectedCallback`, where the request can reach the player; returns the cleanup
 * for `disconnectedCallback`.
 */
export function subscribeReadsMarkedHiddenText(
  host: Element,
  onAnswer: (reads: boolean) => void
): () => void {
  return connectContextWithRetry(host, readAloudContext, (value) => {
    onAnswer(value?.readsMarkedHiddenText === true);
  });
}
