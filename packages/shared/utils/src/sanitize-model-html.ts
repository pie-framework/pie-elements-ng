/**
 * Sanitizer for the rich-text fields of an element model: prompts, choice labels, feedback,
 * rationale, teacher instructions and the markup cloze elements build blanks from.
 *
 * Players pass models to elements verbatim and sanitize only the item's own markup, so every
 * element sink that writes model HTML into the DOM runs it through `sanitizeModelHtml` first.
 *
 * The forbid-lists are pie-players' `sanitize-forbidden-lists.ts` without `<iframe>`: production
 * prompts embed videos, audio and simulations in frames. A frame loads from an https origin other
 * than the document's, inside the sandbox and permissions of `FRAME_SANDBOX` and `FRAME_ALLOW`;
 * `srcdoc` is not an allowed attribute. An `<object>` holding an image becomes an `<img>`; any
 * other `<object>` is removed. Inline styles and SVG attributes go through `filterCssAttributes`,
 * which pie-players' item markup sanitizer applies too.
 * https://github.com/pie-framework/pie-players/blob/develop/packages/players-shared/src/security/sanitize-forbidden-lists.ts
 */

import DOMPurify, { type Config } from 'dompurify';
import { markAuthoredColors } from './authored-colors.js';
import { AUTOPLAY_AUDIO_MARKUP_ATTRS } from './prompt-audio.js';
import { filterCssAttributes } from './sanitize-style-attribute.js';

export const MODEL_HTML_FORBIDDEN_TAGS = [
  'script',
  'embed',
  'base',
  'form',
  'meta',
  'link',
  // Elements render in light DOM, so a <style> restyles the host page outside the element.
  'style',
  'foreignobject',
];

// DOMPurify drops every `on*` attribute on its own; the list keeps them dropped if its
// defaults change.
export const MODEL_HTML_FORBIDDEN_ATTRS = [
  'onerror',
  'onload',
  'onclick',
  'onmouseover',
  'onmouseout',
  'onmouseenter',
  'onmouseleave',
  'onfocus',
  'onblur',
  'onkeydown',
  'onkeyup',
  'onkeypress',
  'onsubmit',
  'onchange',
  'onbeforeunload',
  'formaction',
  'xlink:href',
  // Top-layer entry points. A popover or a modal dialog renders in the top layer, above the host
  // page and any host modal, and these open one without script: a click on a `popovertarget` or
  // `commandfor` button, or interest in an `interestfor` element. DOMPurify keeps the popover pair
  // and the invoker-command pair, and dropping `popover` too renders an authored popover in place
  // rather than leaving it hidden. `<dialog>` stays: with no invoker it opens only non-modally,
  // absolutely positioned like any other authored box.
  'popover',
  'popovertarget',
  'popovertargetaction',
  'command',
  'commandfor',
  'interestfor',
];

// Tags authored content uses beyond DOMPurify's defaults. The rest are MathML that DOMPurify
// drops: elementary math, which `@pie-element/shared-math-rendering-mathjax` rewrites as a table
// before MathJax reads it, and `semantics`, `annotation` and `none`.
// `annotation-xml` stays out because it is an HTML integration point. pie-players' item markup
// sanitizer keeps the same MathML.
const EXTRA_TAGS = new Set([
  'iframe',
  'mstack',
  'mlongdiv',
  'msgroup',
  'msrow',
  'msline',
  'mscarries',
  'mscarry',
  'semantics',
  'annotation',
  'none',
]);

// Prefixed MathML such as `<m:math>`, which the HTML parser reads as unknown HTML elements and
// `@pie-element/shared-math-rendering-mathjax` re-creates as MathML.
const PREFIXED_TAG = /^[a-z_][\w.-]*:[a-z][\w.-]*$/;

const EXTRA_ATTRS = [
  // <img alignment>, written by the image editors and read by PreviewPrompt.
  'alignment',
  'target',
  'frameborder',
  'scrolling',
  // Elementary math and `<mspace linebreak>`.
  'stackalign',
  'charalign',
  'charspacing',
  'longdivstyle',
  'position',
  'shift',
  'location',
  'crossout',
  'leftoverhang',
  'rightoverhang',
  'mslinethickness',
  'linebreak',
];

// Every frame runs in the same sandbox and permissions, whatever it loads: its own scripts and
// storage, sandboxed popups and form posts, fullscreen, picture-in-picture and protected media. It
// cannot navigate the host page, open dialogs, download, autoplay or reach the device. Which
// origins a frame may load is the host's call, made in its CSP `frame-src`. Each permission is
// granted to any origin (`*`): with no allowlist it covers only the `src`'s origin, and a redirect,
// such as the editor's `youtube.com/embed` to `www.youtube.com`, would lose it.
const FRAME_SANDBOX = 'allow-scripts allow-same-origin allow-forms allow-popups allow-presentation';
const FRAME_ALLOW = 'encrypted-media *; fullscreen *; picture-in-picture *';

// Resolves a protocol-relative `src` to https and a relative one to an origin no frame may load.
const NO_ORIGIN = 'https://invalid.invalid';

// A same-origin frame with `allow-same-origin` and `allow-scripts` can lift its own sandbox, and a
// relative `src` is same-origin.
function frameSrc(src: string | null): string | null {
  if (!src) return null;
  let url: URL;
  try {
    url = new URL(src, `${NO_ORIGIN}/`);
  } catch {
    return null;
  }
  if (url.protocol !== 'https:') return null;
  if (url.origin === NO_ORIGIN || url.origin === window.location.origin) return null;
  return url.href;
}

function containFrame(node: Element) {
  if (node.nodeName !== 'IFRAME') return;
  const src = frameSrc(node.getAttribute('src'));
  if (src === null) {
    node.remove();
    return;
  }
  node.setAttribute('src', src);
  node.setAttribute('sandbox', FRAME_SANDBOX);
  node.setAttribute('allow', FRAME_ALLOW);
  // A link whose `target` names the frame would navigate it to any URL.
  node.removeAttribute('name');
}

// Production prompts use `<object>` only for item-bank SVG images, mostly written self-closing.
// HTML ignores the slash, so the object holds the rest of the prompt as fallback content, hidden
// once the image loads. An object that declares an image type, or none, becomes an `<img>` with its
// attributes, followed by that content; both are sanitized after it. DOMPurify removes the emptied
// object, and keeps the content of any other.
const IMAGE_TYPE = /^\s*image\//i;

function objectToImage(node: Node) {
  if (node.nodeName !== 'OBJECT') return;
  const object = node as Element;
  const data = object.getAttribute('data');
  const type = object.getAttribute('type');
  if (!data || (type && !IMAGE_TYPE.test(type))) return;
  const img = object.ownerDocument.createElement('img');
  for (const { name, value } of object.attributes) {
    if (name !== 'data' && name !== 'type') img.setAttribute(name, value);
  }
  img.setAttribute('src', data);
  object.after(img, ...object.childNodes);
}

// The one inline handler authored content relies on: Star's listening prompts play an `<audio>`
// that has no controls from an image link. Such a link keeps the audio's id in `PLAY_AUDIO_ATTR`
// instead, and one document listener plays it, so the prompt still plays and no authored script
// runs.
const PLAY_AUDIO_HANDLER =
  /^\s*document\.getElementById\((['"])([^'"]+)\1\)\.play\(\)\s*;?\s*(?:return\s+false\s*;?\s*)?$/;
export const PLAY_AUDIO_ATTR = 'data-pie-play-audio';

const CONFIG: Config = {
  ADD_TAGS: (tagName: string) => EXTRA_TAGS.has(tagName) || PREFIXED_TAG.test(tagName),
  ADD_ATTR: EXTRA_ATTRS,
  FORBID_TAGS: MODEL_HTML_FORBIDDEN_TAGS,
  // Security first, then the switches a model setting replaces, which their feature owns.
  FORBID_ATTR: [...MODEL_HTML_FORBIDDEN_ATTRS, ...AUTOPLAY_AUDIO_MARKUP_ATTRS],
  ALLOW_UNKNOWN_PROTOCOLS: false,
  RETURN_TRUSTED_TYPE: false,
};

let playListenerInstalled = false;

function playAudioFromLink(event: MouseEvent) {
  for (const target of event.composedPath()) {
    if (!(target instanceof Element)) continue;
    const id = target.getAttribute(PLAY_AUDIO_ATTR);
    if (id === null) continue;
    event.preventDefault();
    const root = target.getRootNode() as Document | ShadowRoot;
    const audio = root.getElementById?.(id) ?? document.getElementById(id);
    if (audio instanceof HTMLMediaElement) void audio.play()?.catch(() => undefined);
    return;
  }
}

let purifier: typeof DOMPurify | null = null;

// A purifier of its own, so the hooks stay off the default instance other code shares.
function getPurifier(): typeof DOMPurify {
  if (purifier) return purifier;
  purifier = DOMPurify(window);
  purifier.addHook('beforeSanitizeElements', objectToImage);
  purifier.addHook('beforeSanitizeAttributes', (node) => {
    if (node.nodeName !== 'A') return;
    const id = PLAY_AUDIO_HANDLER.exec(node.getAttribute('onclick') ?? '')?.[2];
    if (id === undefined) return;
    node.removeAttribute('onclick');
    node.setAttribute(PLAY_AUDIO_ATTR, id);
    if (!playListenerInstalled) {
      document.addEventListener('click', playAudioFromLink);
      playListenerInstalled = true;
    }
  });
  purifier.addHook('afterSanitizeAttributes', containFrame);
  // Before the color markers, which read the filtered style.
  purifier.addHook('afterSanitizeAttributes', filterCssAttributes);
  purifier.addHook('afterSanitizeAttributes', markAuthoredColors);
  return purifier;
}

// Components re-render the same fields many times, so results are cached per input. The budget
// is in characters, inputs and outputs together, because a passage or a select-text body is
// orders of magnitude longer than a choice label.
const CACHE_BUDGET = 1_000_000;
const cache = new Map<string, string>();
let cachedChars = 0;

/**
 * Returns `html` with scripts, event handlers, `javascript:` URLs and the forbidden tags and
 * attributes removed, and frames contained by `FRAME_SANDBOX` and `FRAME_ALLOW`. A link that only plays an
 * `<audio>` keeps working; see `PLAY_AUDIO_ATTR`. Inline styles and SVG attributes are filtered by
 * `filterCssAttributes`.
 * Elements with an authored color carry the markers a color scheme overrides them by; see
 * `markAuthoredColors`.
 * Returns an empty string where there is no DOM to sanitize against.
 *
 * Takes any value because model fields are not always strings: a number renders as its text,
 * as it did when passed to `innerHTML` directly.
 */
export function sanitizeModelHtml(value: unknown): string {
  if (value === null || value === undefined || value === '') return '';
  if (!DOMPurify.isSupported) return '';
  const html = typeof value === 'string' ? value : String(value);

  const hit = cache.get(html);
  if (hit !== undefined) return hit;

  const sanitized = String(getPurifier().sanitize(html, CONFIG));
  const size = html.length + sanitized.length;
  if (size > CACHE_BUDGET) return sanitized;

  for (const [key, entry] of cache) {
    if (cachedChars + size <= CACHE_BUDGET) break;
    cache.delete(key);
    cachedChars -= key.length + entry.length;
  }
  cache.set(html, sanitized);
  cachedChars += size;
  return sanitized;
}
