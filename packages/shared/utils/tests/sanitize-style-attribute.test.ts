// @vitest-environment jsdom
// The rules that need no CSS engine. tests/browser/sanitize-style-attribute.spec.ts covers what
// depends on how a browser parses a style: custom properties, `var()`, `attr()` and `all`.
import { describe, expect, it } from 'vitest';
import { filterCssAttributes, sanitizeStyleAttribute } from '../src/sanitize-style-attribute';

const SVG = 'http://www.w3.org/2000/svg';

function svgElement(attributes: Record<string, string>): Element {
  const element = document.createElementNS(SVG, 'rect');
  for (const [name, value] of Object.entries(attributes)) element.setAttribute(name, value);
  return element;
}

describe('sanitizeStyleAttribute', () => {
  it.each([
    'text-align: center',
    'color: #333;font-weight:bold',
    'position: absolute; width: 1px; height: 1px; overflow: hidden',
    'position: relative; top: 2px',
    'position: sticky; top: 0',
    'background-image: url(#g)',
    "fill: url('#g')",
    'fill: url(#grad) /* local gradient */',
  ])('returns %j as written', (style) => {
    expect(sanitizeStyleAttribute(style, document)).toBe(style);
  });

  it.each([
    ['a URL', 'color: red; background-image: url(https://x.test/a.png)', 'color: red'],
    ['a URL in an image set', 'color: red; background-image: image-set("a.png" 1x)', 'color: red'],
    ['an escaped URL', 'color: red; background-image: \\75 rl(https://x.test/a.png)', 'color: red'],
    ['a fixed position', 'color: red; position: fixed', 'color: red'],
    ['a URL in a custom property', '--x: url(https://x.test/a.png); color: red', 'color: red'],
  ])('drops a declaration with %s and keeps the rest', (_, style, expected) => {
    expect(sanitizeStyleAttribute(style, document)).toBe(expected);
  });

  it('returns nothing for a value that is not a string', () => {
    expect(sanitizeStyleAttribute(undefined, document)).toBe('');
    expect(sanitizeStyleAttribute(3, document)).toBe('');
  });
});

describe('filterCssAttributes', () => {
  it.each([
    ['fill', 'url(https://x.test/f.svg#p)'],
    ['mask', 'url(//x.test/m.svg#m)'],
    ['filter', 'url(f.svg#blur)'],
    ['clip-path', '\\75 rl(https://x.test/c.svg#c)'],
    ['fill', '\\75\r\nrl(https://x.test/f.svg#p)'],
    ['stroke', '\\75\frl(https://x.test/s.svg#s)'],
    ['marker-end', 'url("https://x.test/m.svg#m")'],
    ['cursor', 'url(https://x.test/c.png), auto'],
    ['fill', 'url(\\27#a\\27)'],
  ])('removes an SVG %s of %j', (name, value) => {
    const element = svgElement({ [name]: value });

    filterCssAttributes(element);

    expect(element.hasAttribute(name)).toBe(false);
  });

  // CSS reads `/* … */` as a comment only outside strings and unquoted URLs, so each of these
  // fetches the external URL between the comments.
  it.each([
    ['filter', '/* url("#a */ url(https://x.test/f.svg#c) /* ") */'],
    ['fill', '/* url("#a */ url(https://x.test/f.svg#c) /* ") */'],
    ['mask', '/* url("#a */ url(https://x.test/m.svg#c) /* ") */'],
    ['fill', "/* url('#a */ url(https://x.test/f.svg#c) /* ') */"],
    ['fill', '/* url(#a */ url(https://x.test/f.svg#c) /* ) */'],
    ['fill', '/* url("#a\\*/ url(https://x.test/f.svg#c) /* ") */'],
    ['fill', '/* \\*/ url(https://x.test/f.svg#c) /* */'],
    ['fill', '/*/ url("#a */ url(https://x.test/f.svg#c) /* ") */'],
    ['filter', 'url(#a) /* url("#b */ url(https://x.test/f.svg#c) /* ") */'],
    ['filter', '/* url("#b */ url(https://x.test/f.svg#c) /* ") */ url(#a)'],
    ['filter', 'url("#a/*") url(https://x.test/f.svg#c) /* */'],
    ['filter', 'url(#a/*) url(https://x.test/f.svg#c) /* */'],
    ['fill', 'url("#a" x)'],
    ['fill', '/* url("#a */ \\75 rl(https://x.test/f.svg#c) /* ") */'],
  ])('removes an SVG %s of %j, whose comments hide an external url()', (name, value) => {
    const element = svgElement({ [name]: value });

    filterCssAttributes(element);

    expect(element.hasAttribute(name)).toBe(false);
  });

  // An unterminated string or comment, or a bad URL, is read the way the filter cannot be sure the
  // browser reads it, so the attribute goes.
  it.each([
    ['fill', 'url("#a'],
    ['fill', 'url(#a) /* note'],
    ['fill', 'url("#a\nb")'],
    ['fill', 'url(#a b)'],
    ['fill', 'url(#a"b)'],
    ['fill', 'url(#a'],
  ])('removes an SVG %s of %j it cannot tokenize', (name, value) => {
    const element = svgElement({ [name]: value });

    filterCssAttributes(element);

    expect(element.hasAttribute(name)).toBe(false);
  });

  it.each([
    ['fill', 'url(#g)'],
    ['stroke', 'url("#g") red'],
    ['clip-path', 'url(#a) url(#b)'],
    ['fill', 'url(#a\\5c b)'],
    ['fill', 'url(#grad)'],
    ['fill', "url('#grad')"],
    ['filter', 'url(#f) /* note */'],
    ['filter', '/* note */ url(#f)'],
    ['filter', 'url("#a/*") url(#b)'],
    ['filter', 'url(#a/*) url(#b)'],
    ['fill', 'url("#g" /* note */)'],
    ['mask', 'url(#m)'],
    ['fill', 'red'],
    ['fill', 'none'],
    ['id', 'url(https://x.test)'],
    ['data-src', 'url(https://x.test)'],
    ['aria-label', 'url(https://x.test)'],
  ])('keeps an SVG %s of %j', (name, value) => {
    const element = svgElement({ [name]: value });

    filterCssAttributes(element);

    expect(element.getAttribute(name)).toBe(value);
  });

  it('leaves the attributes of HTML elements to DOMPurify', () => {
    const element = document.createElement('img');
    element.setAttribute('alt', 'url(https://x.test/a.png)');

    filterCssAttributes(element);

    expect(element.getAttribute('alt')).toBe('url(https://x.test/a.png)');
  });

  it('removes a style with nothing left to keep', () => {
    const element = document.createElement('p');
    element.setAttribute('style', 'position: fixed');

    filterCssAttributes(element);

    expect(element.hasAttribute('style')).toBe(false);
  });
});
