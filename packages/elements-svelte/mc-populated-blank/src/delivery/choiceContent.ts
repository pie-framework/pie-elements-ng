import { sanitizeModelHtml, wrapBareFlexText } from '@pie-element/shared-utils';

export interface ChoiceContent {
  html: string;
  /** The radio's name, or undefined where the label has to name it. */
  name?: string;
}

const TEXT_CLASS = 'choice-html-text';

const BLOCKS = ['br', 'center', 'div', 'p'];
/** The markup a flat name can stand in for; any other element keeps its label. */
const NAMEABLE = new Set([
  ...BLOCKS,
  ...['b', 'big', 'em', 'font', 'i', 'img', 'mark', 'small', 'span', 'strong', 'sub', 'sup', 'u'],
]);
/** Pronunciation, authored ARIA and rendered math, an image without alt text, and focus targets. */
const NEEDS_LABEL =
  '[lang], [role], [aria-label], [aria-labelledby], [data-latex], [tabindex], [contenteditable], ' +
  '[style*="visibility" i], img:not([alt])';
const TEX = /\\|\$[^$]*\$/;

const isNameable = (root: DocumentFragment) =>
  !root.querySelector(NEEDS_LABEL) &&
  !TEX.test(root.textContent ?? '') &&
  [...root.querySelectorAll('*')].every((el) => NAMEABLE.has(el.localName));

const isUnexposed = (el: Element) =>
  el.getAttribute('aria-hidden') === 'true' ||
  el.hasAttribute('hidden') ||
  /(?:^|;)\s*display\s*:\s*none/i.test(el.getAttribute('style') ?? '');

function nameOf(node: Node): string {
  if (node.nodeType === Node.TEXT_NODE) return node.textContent ?? '';
  if (node instanceof Element) {
    if (isUnexposed(node)) return '';
    if (node.localName === 'img') return ` ${node.getAttribute('alt')} `;
  }
  const text = [...node.childNodes].map(nameOf).join('');
  return node instanceof Element && BLOCKS.includes(node.localName) ? ` ${text} ` : text;
}

/**
 * Hides `parent`'s content, each image on its own: a host wraps an image in a scroll container it
 * makes focusable, which must not sit inside `aria-hidden`. `data-tts-read` keeps the text in
 * pie-players' read-aloud, which speaks no image.
 */
function hideContent(parent: ParentNode & Node) {
  for (const node of [...parent.childNodes]) {
    if (node.nodeType === Node.TEXT_NODE && node.textContent?.trim()) {
      const span = document.createElement('span');
      span.className = TEXT_CLASS;
      node.replaceWith(span);
      span.append(node);
      hideText(span);
    } else if (node instanceof Element && !isUnexposed(node)) {
      if (node.localName === 'img') node.setAttribute('aria-hidden', 'true');
      else if (node.querySelector('img')) hideContent(node);
      else hideText(node);
    }
  }
}

function hideText(el: Element) {
  el.setAttribute('aria-hidden', 'true');
  el.setAttribute('data-tts-read', '');
}

/**
 * A choice's label markup. Left exposed, a native `<label>` reads twice in browse mode: as the
 * radio's name and as its own text. With `hideLabel` the markup comes back hidden from screen
 * readers, with the name its radio takes in its place, computed here because `aria-labelledby`
 * skips the hidden content of a label that is itself exposed. Markup a name cannot stand in for
 * comes back exposed and unnamed.
 */
export function choiceContent(labelHtml: string, hideLabel: boolean): ChoiceContent {
  if (hideLabel && labelHtml && typeof document !== 'undefined') {
    const template = document.createElement('template');
    template.innerHTML = sanitizeModelHtml(labelHtml);
    const root = template.content;
    const name = isNameable(root) && nameOf(root).replace(/\s+/g, ' ').trim();
    if (name) {
      hideContent(root);
      return { html: template.innerHTML, name };
    }
  }
  return { html: wrapBareFlexText(sanitizeModelHtml(labelHtml), TEXT_CLASS) };
}
