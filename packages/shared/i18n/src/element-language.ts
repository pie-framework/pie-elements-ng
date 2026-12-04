/**
 * `lang` and `dir` for an element's own host, which wraps the item's authored content.
 *
 * Both are stamped only for a language the item declares in a usable tag. An item that declares
 * none, or declares something that is not a language tag (`Spanish`), leaves both off and inherits
 * the page's: imported content in another language often declares nothing, and a default would
 * assert English over it. pie-players' content-language design makes the same rule.
 *
 * Nothing here touches `document.documentElement`, which belongs to the page.
 */

import { canonicalLanguageTag } from '@pie-players/pie-language-tags';
import { localeDirection } from './provider.js';
import type { TextDirection, Translator } from './types.js';

export { canonicalLanguageTag };

export interface LanguageAttributes {
  lang: string;
  dir: TextDirection;
}

/** `lang` and `dir` for an item that declares `language`; `undefined` when it declares none. */
export function elementLanguageAttributes(
  language: string | null | undefined
): LanguageAttributes | undefined {
  const declared = canonicalLanguageTag(language);
  return declared ? { lang: declared, dir: localeDirection(declared) } : undefined;
}

/**
 * `lang` and `dir` for a chrome root whose strings come from `i18n`: the locale they are served in,
 * which is English for a requested locale nothing ships, and for no usable request at all.
 *
 * Always stamped, never left to inherit: the root sits inside a host carrying the content language
 * (`model.language`, else the player's `env.locale`), so an unmarked English root inside Arabic
 * content would be announced as Arabic. `requested` is kept for callers that pass it.
 */
export function chromeLanguageAttributes(
  i18n: Pick<Translator, 'getLocale' | 'getDirection'>,
  _requested?: string | null
): LanguageAttributes {
  const served = i18n.getLocale();
  return { lang: canonicalLanguageTag(served) ?? served, dir: i18n.getDirection() };
}

/**
 * An id for a chrome label that no other node on the page holds. Random rather than counted: a page
 * can load several bundled copies of one element (a standalone item beside an ebsr, or two
 * versions), each with its own counter, and `aria-labelledby` resolves ids across the document.
 */
export function chromeLabelId(prefix: string): string {
  const suffix = globalThis.crypto?.randomUUID?.() ?? Math.random().toString(36).slice(2);
  return `${prefix}-${suffix}`;
}

/**
 * Names `host` by the chrome label rendered inside it with id `labelId`, in place of an `aria-label`.
 * A host carries the content language, so an `aria-label` on it would be read in that language; the
 * label it points at carries the chrome's `lang` and `dir` (`chromeLanguageAttributes`) and stays
 * `hidden`, which `aria-labelledby` still reads.
 */
export function nameByChromeLabel(host: Element, labelId: string): void {
  host.removeAttribute('aria-label');
  host.setAttribute('aria-labelledby', labelId);
}

/**
 * A ref callback for the chrome label with id `labelId`: names `host` by it once the label is in
 * the document, and drops the reference when the label leaves, so `aria-labelledby` never points
 * at a missing node. A React root commits after `render` returns, so naming the host beside the
 * `render` call would point at a label not drawn yet. Keep one per host, so React calls it only on
 * mount and unmount.
 */
export function chromeLabelRef(host: Element, labelId: string): (node: Element | null) => void {
  return (node) => {
    if (node) nameByChromeLabel(host, labelId);
    else if (host.getAttribute('aria-labelledby') === labelId)
      host.removeAttribute('aria-labelledby');
  };
}

/** The `lang` and `dir` a host carried before `stampOwnLanguage` first stamped it. */
const ownedHosts = new WeakMap<Element, { lang: string | null; dir: string | null }>();

/**
 * As `stampElementLanguage`, for a host the page may mark itself: a print page can set `lang` on the
 * element. A language stamps over the page's, and with none the host gets back what the page put
 * there, so an item that declares nothing never strips the page's marking.
 */
export function stampOwnLanguage(host: Element, language: string | null | undefined): void {
  if (elementLanguageAttributes(language)) {
    if (!ownedHosts.has(host)) {
      ownedHosts.set(host, { lang: host.getAttribute('lang'), dir: host.getAttribute('dir') });
    }
    stampElementLanguage(host, language);
    return;
  }
  const original = ownedHosts.get(host);
  if (!original) return;
  ownedHosts.delete(host);
  for (const name of ['lang', 'dir'] as const) {
    const value = original[name];
    if (value === null) host.removeAttribute(name);
    else host.setAttribute(name, value);
  }
}

/** Stamp `lang` and `dir` for a declared language on the element's own host, and clear both otherwise. */
export function stampElementLanguage(host: Element, language: string | null | undefined): void {
  const attributes = elementLanguageAttributes(language);
  if (attributes) {
    host.setAttribute('lang', attributes.lang);
    host.setAttribute('dir', attributes.dir);
  } else {
    host.removeAttribute('lang');
    host.removeAttribute('dir');
  }
}
