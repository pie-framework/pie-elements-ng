import { describe, expect, it } from 'vitest';
import { defineCatalogs } from '../src/catalogs.js';
import { controllerMessage } from '../src/controller-message.js';

const catalogs = defineCatalogs({
  packageName: '@pie-element/test-controller-message',
  source: { correctFeedback: 'Correct' },
  loaders: {},
});

describe('controllerMessage', () => {
  it('renders a key the catalog holds, as chrome', () => {
    expect(controllerMessage(catalogs.forLocale('en-US'), 'correctFeedback', 'Correct')).toEqual({
      text: 'Correct',
      chrome: true,
    });
  });

  it('renders the text of a message that came without a key, as content', () => {
    expect(controllerMessage(catalogs.forLocale('en-US'), undefined, '<p>Well done</p>')).toEqual({
      text: '<p>Well done</p>',
      chrome: false,
    });
  });

  it('renders the text when the catalog lacks the key, as a newer controller may send', () => {
    expect(controllerMessage(catalogs.forLocale('en-US'), 'nearlyFeedback', 'Nearly')).toEqual({
      text: 'Nearly',
      chrome: false,
    });
  });

  it('renders nothing for neither', () => {
    expect(controllerMessage(catalogs.forLocale('en-US'), undefined, undefined)).toEqual({
      text: undefined,
      chrome: false,
    });
  });
});
