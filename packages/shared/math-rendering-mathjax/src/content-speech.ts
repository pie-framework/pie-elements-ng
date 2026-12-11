import { speakMathml } from './math-speech.js';

/** Elements whose content no reader hears. */
const SKIPPED = new Set(['script', 'style', 'template', 'noscript']);

/** Elements whose end separates the words either side of it. */
const BREAKS = new Set([
  'address',
  'article',
  'aside',
  'blockquote',
  'br',
  'caption',
  'dd',
  'div',
  'dl',
  'dt',
  'figcaption',
  'figure',
  'footer',
  'h1',
  'h2',
  'h3',
  'h4',
  'h5',
  'h6',
  'header',
  'hr',
  'li',
  'ol',
  'p',
  'pre',
  'section',
  'table',
  'td',
  'th',
  'tr',
  'ul',
]);

/**
 * The name an element is spoken by in place of its content, or null for one read through: an
 * image by its label or alt text, and a graphic or typeset expression by the label the renderer,
 * MathJax's speech or a host's speech engine gave it.
 */
function ownName(element: Element): string | null {
  const label = element.getAttribute('aria-label');
  if (element.localName === 'img') return label || element.getAttribute('alt') || '';
  const role = element.getAttribute('role');
  const named =
    element.localName === 'mjx-container' ||
    element.localName === 'svg' ||
    role === 'img' ||
    role === 'math';
  return named && label ? label : null;
}

function speak(node: Node): string {
  if (node.nodeType === Node.TEXT_NODE) return node.nodeValue ?? '';
  if (node.nodeType !== Node.ELEMENT_NODE) return '';
  const element = node as Element;
  if (
    SKIPPED.has(element.localName) ||
    element.getAttribute('aria-hidden') === 'true' ||
    element.hasAttribute('hidden')
  ) {
    return '';
  }
  const own = ownName(element);
  if (own !== null) return ` ${own} `;
  if (element.localName === 'math') return ` ${speakMathml(element)} `;
  const words = Array.from(element.childNodes, speak).join('');
  // MathJax hides its glyphs, and with its speech on its MathML too, beside a labelled speech node.
  // A container that leaves nothing to read is spoken from its MathML.
  if (element.localName === 'mjx-container' && !words.trim()) {
    const math = element.querySelector('math');
    return math ? ` ${speakMathml(math)} ` : '';
  }
  return BREAKS.has(element.localName) ? ` ${words} ` : words;
}

/**
 * What a screen reader hears for rendered content, for a name built from it, such as a tool's
 * "Eliminate {choice}": its text, each typeset expression as MathJax's speech or the renderer
 * names it, else spoken from its MathML as the renderer names math in a control ("1 over 2" for
 * ½), each image by its alt text, and nothing marked `aria-hidden="true"` or `hidden`. Reading
 * `textContent` instead gets MathJax's glyphs and its hidden MathML together ("1212"), and the
 * MathML alone runs its symbols into another number ("12").
 */
export function speakContent(root: Element): string {
  // Spoken math and images take a space either side, which punctuation after them does not need.
  return speak(root)
    .replace(/\s+/g, ' ')
    .replace(/ ([.,;:!?])(?=\s|$)/g, '$1')
    .trim();
}
