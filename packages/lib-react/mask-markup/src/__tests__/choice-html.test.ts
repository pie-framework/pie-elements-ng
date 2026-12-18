import { describe, expect, it } from 'vitest';

import { silenceUnnamedImages } from '../choice-html';

const drawn = (html: string) => {
  const root = document.createElement('span');
  root.innerHTML = html;
  return root;
};

const altsOf = (root: Element) => [...root.querySelectorAll('img')].map((image) => image.getAttribute('alt'));

describe('silenceUnnamedImages', () => {
  it('marks an image without alt text decorative, and leaves alt text that is there', () => {
    const root = drawn('<img src="a.svg"><p><img alt="a planet" src="b.svg"></p><img alt="" src="c.svg">');

    silenceUnnamedImages(root);

    expect(altsOf(root)).toEqual(['', 'a planet', '']);
  });

  it('leaves a choice without an image as it is, and a missing root alone', () => {
    const root = drawn('<p>Tom &amp; Jerry</p>');

    silenceUnnamedImages(root);
    silenceUnnamedImages(null);

    expect(root.innerHTML).toBe('<p>Tom &amp; Jerry</p>');
  });
});
