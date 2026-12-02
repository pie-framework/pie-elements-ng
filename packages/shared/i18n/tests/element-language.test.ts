import { describe, expect, it } from 'vitest';
import {
  chromeLabelId,
  chromeLabelRef,
  elementLanguageAttributes,
  nameByChromeLabel,
  stampElementLanguage,
  stampOwnLanguage,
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

describe('stampOwnLanguage', () => {
  it('stamps a declared language over the one the page put on the host', () => {
    const host = document.createElement('div');
    host.setAttribute('lang', 'fr');
    stampOwnLanguage(host, 'ar');
    expect([host.getAttribute('lang'), host.getAttribute('dir')]).toEqual(['ar', 'rtl']);
  });

  it("leaves the page's marking alone when nothing names a language", () => {
    const host = document.createElement('div');
    host.setAttribute('lang', 'es');
    stampOwnLanguage(host, undefined);
    expect([host.getAttribute('lang'), host.hasAttribute('dir')]).toEqual(['es', false]);
  });

  it("gives the host back the page's marking once the language goes", () => {
    const host = document.createElement('div');
    host.setAttribute('lang', 'es');
    stampOwnLanguage(host, 'ar');
    stampOwnLanguage(host, null);
    expect([host.getAttribute('lang'), host.hasAttribute('dir')]).toEqual(['es', false]);
  });

  it('clears what it stamped on an unmarked host', () => {
    const host = document.createElement('div');
    stampOwnLanguage(host, 'es_MX');
    stampOwnLanguage(host, 'Spanish');
    expect([host.hasAttribute('lang'), host.hasAttribute('dir')]).toEqual([false, false]);
  });
});

describe('chromeLabelRef', () => {
  it('names the host only once the label mounts, and drops the reference when it leaves', () => {
    const host = document.createElement('div');
    host.setAttribute('aria-label', 'stale');
    const ref = chromeLabelRef(host, 'label-1');
    expect(host.hasAttribute('aria-labelledby')).toBe(false);

    ref(document.createElement('span'));
    expect(host.getAttribute('aria-labelledby')).toBe('label-1');
    expect(host.hasAttribute('aria-label')).toBe(false);

    ref(null);
    expect(host.hasAttribute('aria-labelledby')).toBe(false);
  });

  it('leaves a reference another label set', () => {
    const host = document.createElement('div');
    host.setAttribute('aria-labelledby', 'other');
    chromeLabelRef(host, 'label-1')(null);
    expect(host.getAttribute('aria-labelledby')).toBe('other');
  });
});
