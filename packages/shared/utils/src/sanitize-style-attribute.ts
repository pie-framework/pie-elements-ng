/**
 * Declaration-level filter for the `style` attribute of authored HTML, and the same URL rule for
 * the attributes of SVG elements. `sanitizeModelHtml` runs it on every model field, and pie-players'
 * item markup sanitizer carries the same filter.
 * https://github.com/pie-framework/pie-players/blob/develop/packages/players-shared/src/security/sanitize-style-attribute.ts
 *
 * DOMPurify lists `style` among its URI-safe attributes, so it permits the attribute and inspects
 * nothing inside it. Two things in an inline style therefore reach the page unchecked: a
 * URL-fetching function, which makes the browser request an arbitrary origin every time the content
 * renders and reports back which learner saw which item, and `position: fixed`, which leaves the
 * element's box and covers the host page. Elements and the item player render in light DOM, so
 * nothing else confines it.
 *
 * What stays permitted is the point of filtering declarations rather than dropping the attribute:
 * authored content uses inline styles for ordinary per-element presentation, and
 * `position: absolute` in particular is load-bearing for accessibility. MathJax's
 * `mjx-assistive-mml` carries `position: absolute; width: 1px; height: 1px; overflow: hidden` to
 * expose MathML to a screen reader while hiding it visually.
 *
 * `position: absolute` and `position: sticky` stay. Sticky cannot leave its containing block.
 * Absolute can, when no ancestor between the node and the viewport is positioned, and closing that
 * means making the player's own container a containing block rather than filtering the
 * declaration: a change that re-anchors every absolutely positioned node an element renders, so it
 * is a separate decision with its own visual review.
 *
 * Neither check trusts a declaration's spelling. The CSSOM keeps a custom property's value
 * verbatim, CSS escapes included, and `var()` carries it into any property; a `var()` fallback is
 * kept verbatim the same way, and a shorthand written with `var()` reports its longhands as empty.
 * So URL functions are matched after escapes are decoded, in every declaration and in the raw
 * attribute, and `position` keeps only a keyword that cannot compute to `fixed`: a value the filter
 * cannot resolve, such as `var()` or `attr()`, is dropped.
 *
 * SVG presentation attributes (`fill`, `stroke`, `mask`, `filter`, `clip-path`, `marker-*`,
 * `cursor`) are CSS values spelled as attributes, and the browser fetches a `url()` in one as it
 * does in a style. The URL rule checks SVG attributes broadly, skipping inert `id`, `data-*` and
 * `aria-*` metadata rather than relying on a list of presentation attributes. `url(#id)` stays in
 * attributes and styles alike: gradients, patterns, clip paths, masks, markers and filters are
 * referenced that way, and a fragment-only URL resolves against the document itself, never another
 * origin. Fragments are found by tokenizing the value as CSS does, so that a comment cannot make an
 * external URL read as part of a quoted fragment.
 */

/**
 * CSS functions that make the browser fetch a URL. Matched against values whose CSS escapes are
 * already decoded, so `\75 rl(` is caught as `url(`.
 */
const URL_FUNCTION_REGEX = /(?:^|[^\w-])(?:url|image-set|-webkit-image-set|src)\s*\(/i;

/**
 * CSS reads CR LF, CR and FF as LF before it tokenizes, so a CR LF after an escape is the one
 * whitespace that ends it.
 */
const CSS_NEWLINE_REGEX = /\r\n?|\f/g;

/** CSS whitespace, once newlines are normalized. A space such as U+00A0 is part of a name or URL. */
const CSS_WHITESPACE = new Set([' ', '\t', '\n']);

/** CSS reads U+0000 as U+FFFD before it tokenizes. */
const NULL_REGEX = new RegExp(String.fromCharCode(0), 'g');

/** Whether an unquoted URL may not contain `character`: a non-printable code point makes it bad. */
function isNonPrintable(character: string): boolean {
  const code = character.charCodeAt(0);
  return code <= 0x08 || code === 0x0b || (code >= 0x0e && code <= 0x1f) || code === 0x7f;
}

/** A CSS escape: up to six hex digits and one optional whitespace, or any other character. */
const CSS_ESCAPE_REGEX = /\\(?:([0-9a-f]{1,6})[ \t\n]?|([^\n]))/gi;

/**
 * Characters that delimit tokens or start an escape when written plainly and lose that role when
 * escaped: `url(\27#a\27)` names the path `'`, not the fragment `#a`, and `url(#a\5c b)` names the
 * fragment `a\b`.
 */
const CSS_DELIMITER_REGEX = /["'()\s\\]/;

/** What an escaped delimiter decodes to: a name character, as CSS reads it. */
const ESCAPED_DELIMITER = '_';

/**
 * Cheap gate on the raw attribute so the common case costs one regex and no CSSOM parse.
 * `position` and `all` are included because those checks need the parser, and a backslash because
 * it introduces a CSS escape, which is exactly how a forbidden token hides from a raw-string match.
 */
const NEEDS_INSPECTION_REGEX = /url\s*\(|image-set\s*\(|src\s*\(|position|\ball\s*:|\\/i;

/**
 * The `position` values that cannot compute to `fixed`. `fixed` is dropped, and so is every value
 * whose computed result the filter cannot see: `var()`, `attr()`, `inherit` and the other CSS-wide
 * keywords. `-webkit-sticky` is the spelling WebKit still parses.
 */
const CONTAINED_POSITIONS = new Set(['static', 'relative', 'absolute', 'sticky', '-webkit-sticky']);

const SVG_NAMESPACE = 'http://www.w3.org/2000/svg';

/**
 * Decode CSS escapes so a URL function cannot hide behind one. An escaped delimiter decodes to a
 * name character, so an escaped quote, parenthesis, space or backslash can never read as one that
 * opens or closes a URL.
 */
function decodeCssEscapes(value: string): string {
  if (!value.includes('\\')) return value;
  const normalized = value.replace(CSS_NEWLINE_REGEX, '\n');
  return normalized.replace(
    CSS_ESCAPE_REGEX,
    (_escape, hex: string | undefined, character: string | undefined) => {
      let decoded: string;
      if (hex === undefined) {
        decoded = character ?? '';
      } else {
        const codePoint = Number.parseInt(hex, 16);
        const isScalarValue =
          codePoint > 0 && codePoint <= 0x10ffff && (codePoint < 0xd800 || codePoint > 0xdfff);
        decoded = isScalarValue ? String.fromCodePoint(codePoint) : '\ufffd';
      }
      return CSS_DELIMITER_REGEX.test(decoded) ? ESCAPED_DELIMITER : decoded;
    }
  );
}

function isWhitespace(character: string | undefined): boolean {
  return character !== undefined && CSS_WHITESPACE.has(character);
}

function isNameStart(character: string | undefined): boolean {
  if (character === undefined) return false;
  return /[A-Za-z_]/.test(character) || character.charCodeAt(0) >= 0x80;
}

function isNameCharacter(character: string | undefined): boolean {
  return isNameStart(character) || (character !== undefined && /[0-9-]/.test(character));
}

/** A backslash starts an escape unless a newline follows it. */
function isEscape(css: string, index: number): boolean {
  return css[index] === '\\' && css[index + 1] !== '\n';
}

function startsName(css: string, index: number): boolean {
  if (css[index] === '-') {
    return isNameStart(css[index + 1]) || css[index + 1] === '-' || isEscape(css, index + 1);
  }
  return isNameStart(css[index]) || isEscape(css, index);
}

/** Consumes the escape whose backslash is at `index`: its code point and the index after it. */
function consumeEscape(css: string, index: number): [string, number] {
  let next = index + 1;
  if (next >= css.length) return ['\ufffd', next];
  const hex = /^[0-9a-f]{1,6}/i.exec(css.slice(next, next + 6))?.[0];
  if (hex === undefined) return [css[next] as string, next + 1];
  next += hex.length;
  if (isWhitespace(css[next])) next += 1;
  const codePoint = Number.parseInt(hex, 16);
  const isScalarValue =
    codePoint > 0 && codePoint <= 0x10ffff && (codePoint < 0xd800 || codePoint > 0xdfff);
  return [isScalarValue ? String.fromCodePoint(codePoint) : '\ufffd', next];
}

function consumeName(css: string, index: number): [string, number] {
  let name = '';
  let next = index;
  while (next < css.length) {
    if (isNameCharacter(css[next])) {
      name += css[next];
      next += 1;
    } else if (isEscape(css, next)) {
      const [character, after] = consumeEscape(css, next);
      name += character;
      next = after;
    } else break;
  }
  return [name, next];
}

/** The decoded string whose opening quote is at `index`, or null if it is bad or unterminated. */
function consumeString(css: string, index: number): [string, number] | null {
  const quote = css[index];
  let value = '';
  let next = index + 1;
  while (next < css.length) {
    const character = css[next];
    if (character === quote) return [value, next + 1];
    if (character === '\n') return null;
    if (character === '\\') {
      if (css[next + 1] === '\n') next += 2;
      else if (next + 1 >= css.length) next += 1;
      else {
        const [decoded, after] = consumeEscape(css, next);
        value += decoded;
        next = after;
      }
      continue;
    }
    value += character;
    next += 1;
  }
  return null;
}

/** The decoded unquoted URL that starts at `index`, or null if it is bad or unterminated. */
function consumeUnquotedUrl(css: string, index: number): [string, number] | null {
  let value = '';
  let next = index;
  while (next < css.length) {
    const character = css[next] as string;
    if (character === ')') return [value, next + 1];
    if (isWhitespace(character)) {
      while (isWhitespace(css[next])) next += 1;
      return css[next] === ')' ? [value, next + 1] : null;
    }
    if (character === '"' || character === "'" || character === '(') return null;
    if (isNonPrintable(character)) return null;
    if (character === '\\') {
      if (!isEscape(css, next)) return null;
      const [decoded, after] = consumeEscape(css, next);
      value += decoded;
      next = after;
      continue;
    }
    value += character;
    next += 1;
  }
  return null;
}

/** The index after the whitespace and comments at `index`, or null for an unterminated comment. */
function skipWhitespaceAndComments(css: string, index: number): number | null {
  let next = index;
  while (next < css.length) {
    if (isWhitespace(css[next])) next += 1;
    else if (css.startsWith('/*', next)) {
      const end = css.indexOf('*/', next + 2);
      if (end === -1) return null;
      next = end + 2;
    } else break;
  }
  return next;
}

/**
 * The spans of `css` that are `url()`s naming a same-document fragment, found the way CSS Syntax
 * tokenizes: a comment starts only outside a string and outside an unquoted URL, a quoted string is
 * one token even when it holds `/*`, and an unquoted URL runs to its `)`. A span is either a whole
 * unquoted URL or `url(` around one string, and its decoded URL starts with `#`. Null when the input
 * holds an unterminated comment or string, a bad string or a bad URL: how a browser recovers from
 * those is not worth predicting, so the caller drops the value.
 */
function sameDocumentUrlSpans(css: string): Array<[number, number]> | null {
  const spans: Array<[number, number]> = [];
  let index = 0;
  while (index < css.length) {
    const character = css[index];
    if (character === '/' && css[index + 1] === '*') {
      const end = css.indexOf('*/', index + 2);
      if (end === -1) return null;
      index = end + 2;
    } else if (character === '"' || character === "'") {
      const string = consumeString(css, index);
      if (string === null) return null;
      index = string[1];
    } else if (/[0-9]/.test(character as string)) {
      // A number and its unit: `1url(` is a dimension followed by a parenthesis.
      index = consumeName(css, index)[1];
    } else if (character === '#' && (isNameCharacter(css[index + 1]) || isEscape(css, index + 1))) {
      index = consumeName(css, index + 1)[1];
    } else if (character === '@' && startsName(css, index + 1)) {
      index = consumeName(css, index + 1)[1];
    } else if (startsName(css, index)) {
      const nameStart = index;
      const [name, afterName] = consumeName(css, index);
      index = afterName;
      if (css[afterName] !== '(' || name.replace(/[A-Z]/g, (c) => c.toLowerCase()) !== 'url') {
        continue;
      }
      let start = afterName + 1;
      while (isWhitespace(css[start])) start += 1;
      if (css[start] === '"' || css[start] === "'") {
        const string = consumeString(css, start);
        if (string === null) return null;
        const end = skipWhitespaceAndComments(css, string[1]);
        if (end === null) return null;
        if (css[end] === ')' && string[0].startsWith('#')) {
          spans.push([nameStart, end + 1]);
          index = end + 1;
        } else {
          // Not a lone fragment string: rescanned as ordinary tokens, and checked as a URL.
          index = afterName + 1;
        }
      } else {
        const url = consumeUnquotedUrl(css, start);
        if (url === null) return null;
        if (url[0].startsWith('#')) spans.push([nameStart, url[1]]);
        index = url[1];
      }
    } else {
      index += 1;
    }
  }
  return spans;
}

/**
 * Whether a CSS value makes the browser fetch from outside the document: a URL-fetching function,
 * escaped or not, other than `url(#fragment)`. The fragments are found by tokenizing, so a comment
 * cannot pass an external URL off as part of one, and everything else, comment text included, is
 * then searched for a URL-fetching function.
 */
function carriesExternalUrl(value: string): boolean {
  if (!URL_FUNCTION_REGEX.test(decodeCssEscapes(value))) return false;
  const css = value.replace(CSS_NEWLINE_REGEX, '\n').replace(NULL_REGEX, '\ufffd');
  const spans = sameDocumentUrlSpans(css);
  if (spans === null) return true;
  let rest = '';
  let from = 0;
  for (const [start, end] of spans) {
    rest += `${css.slice(from, start)} `;
    from = end;
  }
  rest += css.slice(from);
  return URL_FUNCTION_REGEX.test(decodeCssEscapes(rest));
}

function isForbiddenDeclaration(property: string, value: string): boolean {
  const name = property.toLowerCase();
  // `all` sets `position` too, and takes only CSS-wide keywords, so it never passes. `position` is
  // a shorthand for nothing, so the CSSOM reports it verbatim.
  if (name === 'position' || name === 'all') {
    return !CONTAINED_POSITIONS.has(value.trim().toLowerCase());
  }
  return carriesExternalUrl(value);
}

/**
 * Rebuild the attribute from the parsed declarations, dropping the forbidden ones. Anything the
 * engine failed to parse is dropped with them: an unparsed declaration cannot be inspected, and
 * this path only runs on input that already tripped the gate. A shorthand written with `var()` goes
 * too, because its longhands read as empty and it cannot be reassembled from them.
 */
function rebuildFromCssom(declarations: CSSStyleDeclaration): string {
  const kept: string[] = [];
  for (let index = 0; index < declarations.length; index += 1) {
    const property = declarations.item(index);
    if (!property) continue;
    const propertyValue = declarations.getPropertyValue(property);
    if (!propertyValue) continue;
    if (isForbiddenDeclaration(property, propertyValue)) continue;
    const priority = declarations.getPropertyPriority(property);
    kept.push(`${property}: ${propertyValue}${priority ? ` !${priority}` : ''}`);
  }
  return kept.join('; ');
}

/**
 * Filter one `style` attribute value.
 *
 * Returns the input unchanged when nothing needs removing, so authored markup keeps its own
 * spelling (shorthands stay shorthands) in every case but the one that carries something forbidden.
 */
export function sanitizeStyleAttribute(value: unknown, doc: Document | null | undefined): string {
  if (typeof value !== 'string' || value.length === 0) return '';
  if (!doc) return value;
  if (!NEEDS_INSPECTION_REGEX.test(value)) return value;

  const probe = doc.createElement('span');
  probe.setAttribute('style', value);
  const declarations = probe.style;
  let hasForbidden = false;
  for (let index = 0; index < declarations.length; index += 1) {
    const property = declarations.item(index);
    if (!property) continue;
    if (isForbiddenDeclaration(property, declarations.getPropertyValue(property))) {
      hasForbidden = true;
      break;
    }
  }
  // A URL function no parsed declaration shows still goes through the rebuild, which drops it: one
  // in a declaration the engine did not parse, or in a shorthand written with `var()`, whose
  // longhands read as empty.
  if (!hasForbidden && !carriesExternalUrl(value)) return value;

  return rebuildFromCssom(declarations);
}

/**
 * Remove SVG attributes whose CSS values fetch from outside the document. `style` is filtered
 * separately, declaration by declaration.
 */
function filterSvgAttributes(element: Element): void {
  if (element.namespaceURI !== SVG_NAMESPACE) return;
  for (const { name, value } of Array.from(element.attributes)) {
    if (name === 'style' || name === 'id' || name.startsWith('data-') || name.startsWith('aria-')) {
      continue;
    }
    if (carriesExternalUrl(value)) element.removeAttribute(name);
  }
}

/**
 * Filter the CSS an element carries: its `style` attribute and, on an SVG element, its other
 * attributes. A DOMPurify `afterSanitizeAttributes` hook, so the declarations are filtered on the
 * node DOMPurify is about to serialize instead of costing another DOM round-trip.
 */
export function filterCssAttributes(element: Element): void {
  if (typeof element.getAttribute !== 'function') return;
  filterSvgAttributes(element);
  const raw = element.getAttribute('style');
  if (!raw) return;
  const filtered = sanitizeStyleAttribute(raw, element.ownerDocument);
  if (filtered === raw) return;
  if (filtered) element.setAttribute('style', filtered);
  else element.removeAttribute('style');
}
