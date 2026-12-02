import { dynamicMessageKey } from './provider.js';
import type { Translator } from './types.js';

/** A controller message ready to render. */
export interface ControllerMessage {
  text: string | undefined;
  /**
   * Whether `text` is chrome, rendered from a key in the chrome locale, so its node takes
   * `chromeLanguageAttributes`; otherwise it is the controller's text, which inherits the host's.
   */
  chrome: boolean;
}

/**
 * The text of a message a controller sent as a key next to its English text: the key in the chrome
 * locale when `i18n`'s catalog holds it, else the text unchanged. The text stands alone for authored
 * feedback, which is content and comes without a key, and for a controller older than the key.
 */
export function controllerMessage(
  i18n: Pick<Translator, 't' | 'hasKey'>,
  key: unknown,
  text: string | null | undefined
): ControllerMessage {
  if (typeof key === 'string' && key && i18n.hasKey(dynamicMessageKey(key))) {
    return { text: i18n.t(dynamicMessageKey(key)), chrome: true };
  }
  return { text: text ?? undefined, chrome: false };
}
