import { describe, expect, it } from 'vitest';
import { computeTemplateParts } from './computeTemplateParts';

const NBSP = ' ';
const inline = (template: string) => computeTemplateParts(template, 'inline_sentence');

describe('computeTemplateParts — inline sentences', () => {
  it('puts one no-break space between the blank and a word on either side', () => {
    expect(inline('<p>I {{blank}} at it.</p>')).toEqual({
      before: `<p>I${NBSP}`,
      open: '',
      close: '',
      after: `${NBSP}at it.</p>`,
    });
  });

  it('adds the space when the author wrote none, and collapses extra whitespace', () => {
    expect(inline('a{{blank}}b')).toMatchObject({ before: `a${NBSP}`, after: `${NBSP}b` });
    expect(inline('a &nbsp; {{blank}}&#160;\n b')).toMatchObject({
      before: `a${NBSP}`,
      after: `${NBSP}b`,
    });
  });

  it('lets closing punctuation touch the blank, whitespace or not', () => {
    expect(inline('<p>and wild {{blank}} .</p>')).toEqual({
      before: `<p>and wild${NBSP}`,
      open: '',
      close: '.',
      after: '</p>',
    });
    for (const punctuation of [
      '.',
      ',',
      '!',
      '?',
      ';',
      ':',
      '…',
      ')',
      ']',
      '”',
      '’',
      '»',
      '&rdquo;',
      '&hellip;',
    ]) {
      expect(inline(`word {{blank}}${punctuation} next`).close).toBe(punctuation);
      expect(inline(`word {{blank}} ${punctuation} next`).close).toBe(punctuation);
    }
  });

  it('keeps a run of closing punctuation together', () => {
    expect(inline('“it was {{blank}}.” Then')).toMatchObject({ close: '.”', after: ' Then' });
    expect(inline('(the {{blank}}).')).toMatchObject({ close: ').', after: '' });
  });

  it('lets opening punctuation touch the blank, whitespace or not', () => {
    expect(inline('word ({{blank}}) next')).toEqual({
      before: 'word ',
      open: '(',
      close: ')',
      after: ' next',
    });
    for (const punctuation of ['(', '[', '“', '‘', '«', '¿', '¡', '&ldquo;']) {
      expect(inline(`word ${punctuation}{{blank}} next`).open).toBe(punctuation);
      expect(inline(`word ${punctuation} {{blank}} next`).open).toBe(punctuation);
    }
  });

  it('lets a straight quote touch the blank only where the author put it against the blank', () => {
    expect(inline('said "{{blank}}" twice')).toMatchObject({ open: '"', close: '"' });
    expect(inline("it's {{blank}}'s")).toMatchObject({ close: "'", after: 's' });
    expect(inline('the "word" {{blank}} "next"')).toMatchObject({
      before: `the "word"${NBSP}`,
      open: '',
      close: '',
      after: `${NBSP}"next"`,
    });
  });

  it('spaces the blank from punctuation behind a tag', () => {
    expect(inline('<p>the <em>{{blank}}</em>.</p>')).toMatchObject({
      close: '',
      after: `${NBSP}</em>.</p>`,
    });
  });

  it('spaces a blank at either end of the template', () => {
    expect(inline('{{blank}}')).toEqual({ before: NBSP, open: '', close: '', after: NBSP });
  });
});

describe('computeTemplateParts — other layouts', () => {
  it('returns the template as written', () => {
    for (const profile of ['', 'token_sequence', undefined]) {
      expect(computeTemplateParts('<p>wild {{blank}} .</p>', profile)).toEqual({
        before: '<p>wild ',
        open: '',
        close: '',
        after: ' .</p>',
      });
    }
  });

  it('returns the whole template as before when it has no blank', () => {
    expect(inline('<p>no blank</p>')).toEqual({
      before: '<p>no blank</p>',
      open: '',
      close: '',
      after: '',
    });
  });
});
