import { describe, expect, it } from 'vitest';
import { wrapBareFlexText } from '../src/flex-text';

describe('wrapBareFlexText', () => {
  it('wraps bare text', () => {
    expect(wrapBareFlexText('teapot', 't')).toBe('<span class="t">teapot</span>');
  });

  it('leaves markup with no top-level text unchanged', () => {
    for (const html of ['<p>Look</p>', '<span style="color: red">a</span>', '<img src="a.png">']) {
      expect(wrapBareFlexText(html, 't')).toBe(html);
    }
  });

  it('wraps each run between elements and leaves the elements as they are', () => {
    expect(wrapBareFlexText('a <b>b</b> c<img src="x.png">', 't')).toBe(
      '<span class="t">a </span><b>b</b><span class="t"> c</span><img src="x.png">'
    );
  });

  it('leaves whitespace-only runs alone', () => {
    const html = '<p>a</p>\n  <p>b</p>';
    expect(wrapBareFlexText(html, 't')).toBe(html);
  });

  it('keeps a comment inside the run it splits', () => {
    expect(wrapBareFlexText('a<!--x-->b', 't')).toBe('<span class="t">a<!--x-->b</span>');
  });

  it('keeps text escaped', () => {
    expect(wrapBareFlexText('1 &lt; 2 &amp; &lt;b&gt;', 't')).toBe(
      '<span class="t">1 &lt; 2 &amp; &lt;b&gt;</span>'
    );
  });

  it('returns empty input unchanged', () => {
    expect(wrapBareFlexText('', 't')).toBe('');
  });
});
