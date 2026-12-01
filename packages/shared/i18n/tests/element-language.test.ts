import { describe, expect, it } from 'vitest';
import {
  chromeLabelId,
  elementLanguageAttributes,
  nameByChromeLabel,
  stampElementLanguage,
} from '../src/element-language.js';

describe('elementLanguageAttributes', () => {
  it.each([
    ['es_MX', { lang: 'es-MX', dir: 'ltr' }],
    ['ES_mx', { lang: 'es-MX', dir: 'ltr' }],
    ['en_US.UTF-8', { lang: 'en-US', dir: 'ltr' }],
    ['ar', { lang: 'ar', dir: 'rtl' }],
  ])('%j stamps %j', (language, expected) => {
    expect(elementLanguageAttributes(language)).toEqual(expected);
  });

  it.each([undefined, null, '', '  ', 'Spanish', 'en US'])('%j stamps nothing', (language) => {
    expect(elementLanguageAttributes(language)).toBeUndefined();
  });
});

describe('stampElementLanguage', () => {
  it('stamps the host and never the document', () => {
    const host = document.createElement('div');
    document.body.append(host);
    document.documentElement.setAttribute('lang', 'nl');

    stampElementLanguage(host, 'he_IL');
    expect(host.getAttribute('lang')).toBe('he-IL');
    expect(host.getAttribute('dir')).toBe('rtl');

    // The content's language is unknown, so the host inherits the page's.
    stampElementLanguage(host, undefined);
    expect(host.hasAttribute('lang')).toBe(false);
    expect(host.hasAttribute('dir')).toBe(false);
    expect(document.documentElement.getAttribute('lang')).toBe('nl');
    host.remove();
  });
});

describe('chromeLabelId', () => {
  it('gives every call its own id under the prefix', () => {
    const ids = new Set(Array.from({ length: 50 }, () => chromeLabelId('region-label')));
    expect(ids.size).toBe(50);
    for (const id of ids) expect(id).toMatch(/^region-label-\S+$/);
  });
});

describe('nameByChromeLabel', () => {
  it('names the host by reference in place of an aria-label', () => {
    const host = document.createElement('div');
    host.setAttribute('aria-label', 'Passage');

    nameByChromeLabel(host, 'region-label-1');

    expect(host.hasAttribute('aria-label')).toBe(false);
    expect(host.getAttribute('aria-labelledby')).toBe('region-label-1');
  });
});
