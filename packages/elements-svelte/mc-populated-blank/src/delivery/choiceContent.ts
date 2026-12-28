import { sanitizeModelHtml, wrapBareFlexText } from '@pie-element/shared-utils';

export interface ChoiceContent {
  html: string;
  /** The radio's name, or undefined where the label has to name it. */
  name?: string;
}

/**
 * Content a flat name loses or gets wrong: math, which the renderer names; pronunciation in
 * another language; structure; anything focusable; authored ARIA; an image without alt text.
 */
const NEEDS_LABEL = [
  'math, mjx-container, [data-latex]',
  '[lang]',
  'table, svg, audio, video, iframe, object, canvas',
  'a[href], button, input, select, textarea, summary, [tabindex], [contenteditable]',
  '[role], [aria-label], [aria-labelledby]',
  'img:not([alt])',
].join(', ');
const TEX = /\\|\$[^$]*\$/;

const BLOCK =
  /^(?:address|article|aside|blockquote|br|center|dd|div|dl|dt|figcaption|figure|footer|h[1-6]|header|hr|li|ol|p|pre|section|ul)$/;

const isUnexposed = (el: Element) =>
  el.getAttribute('aria-hidden') === 'true' ||
  el.hasAttribute('hidden') ||
  /(?:^|;)\s*(?:display\s*:\s*none|visibility\s*:\s*hidden)/i.test(el.getAttribute('style') ?? '');

function nameOf(node: Node): string {
  if (node.nodeType === Node.TEXT_NODE) return node.textContent ?? '';
  if (node instanceof Element) {
    if (isUnexposed(node)) return '';
    if (node.localName === 'img') return ` ${node.getAttribute('alt')} `;
  }
  const text = [...node.childNodes].map(nameOf).join('');
  return node instanceof Element && BLOCK.test(node.localName) ? ` ${text} ` : text;
}

/**
 * Hides `parent`'s content, each image on its own: a host wraps an image in a scroll container it
 * makes focusable, which must not sit inside `aria-hidden`.
 */
function hideContent(parent: ParentNode & Node) {
  for (const node of [...parent.childNodes]) {
    if (node.nodeType === Node.TEXT_NODE && node.textContent?.trim()) {
      const span = document.createElement('span');
      node.replaceWith(span);
      span.append(node);
      hide(span);
    } else if (node instanceof Element && !isUnexposed(node)) {
      if (node.querySelector('img')) hideContent(node);
      else hide(node);
    }
  }
}

/** `data-tts-read` keeps what this hides in pie-players' read-aloud. */
function hide(el: Element) {
  el.setAttribute('aria-hidden', 'true');
  el.setAttribute('data-tts-read', '');
}

/**
 * A choice's label markup, hidden from screen readers, with the name its radio takes in
 * its place. Left exposed, a native `<label>` reads twice in browse mode: as the radio's name and
 * as its own text. Markup a name cannot stand in for comes back exposed and unnamed.
 */
export function choiceContent(labelHtml: string): ChoiceContent {
  const html = wrapBareFlexText(sanitizeModelHtml(labelHtml), 'choice-html-text');
  if (!html || typeof document === 'undefined') return { html };
  const template = document.createElement('template');
  template.innerHTML = sanitizeModelHtml(html);
  const root = template.content;
  if (root.querySelector(NEEDS_LABEL) || TEX.test(root.textContent ?? '')) return { html };

  const name = nameOf(root).replace(/\s+/g, ' ').trim();
  if (!name) return { html };
  hideContent(root);
  return { html: template.innerHTML, name };
}
