import { describe, expect, it } from 'vitest';
import { speakContent } from '../src/content-speech.js';

const speak = (html: string): string => {
  const host = document.createElement('div');
  host.innerHTML = html;
  return speakContent(host);
};

const assistive = (mathml: string) =>
  `<mjx-assistive-mml unselectable="on" display="inline"><math>${mathml}</math></mjx-assistive-mml>`;

// MathJax's CHTML output: aria-hidden glyphs beside the assistive MathML.
const chtml = (glyphs: string, mathml: string) =>
  `<mjx-container class="MathJax" jax="CHTML"><mjx-math aria-hidden="true">${glyphs}</mjx-math>${assistive(mathml)}</mjx-container>`;

describe('speakContent', () => {
  it('speaks typeset math as the renderer names math in a control', () => {
    const half = chtml(
      '<mjx-mfrac><mjx-num><mjx-c>1</mjx-c></mjx-num><mjx-den><mjx-c>2</mjx-c></mjx-den></mjx-mfrac>',
      '<mfrac><mn>1</mn><mn>2</mn></mfrac>'
    );
    expect(speak(`Add ${half} cup.`)).toBe('Add 1 over 2 cup.');
    expect(
      speak(
        chtml(
          '<mjx-c>𝑥</mjx-c><mjx-c>2</mjx-c>',
          '<msup><mi>x</mi><mn>2</mn></msup><mo>=</mo><mn>4</mn>'
        )
      )
    ).toBe('x squared equals 4');
    // SVG output hides its glyphs on the svg.
    expect(
      speak(
        `<mjx-container jax="SVG"><svg aria-hidden="true"><text>16</text></svg>${assistive('<msqrt><mn>16</mn></msqrt>')}</mjx-container>`
      )
    ).toBe('square root of 16');
    expect(speak('<math><mn>3</mn><mo>&#xd7;</mo><mn>4</mn></math>')).toBe('3 times 4');
  });

  it('keeps a name the renderer or a speech engine gave the math', () => {
    expect(
      speak(
        `<mjx-container aria-label="one half" data-pie-math-name="one half"><mjx-math aria-hidden="true">12</mjx-math>${assistive('<mfrac><mn>1</mn><mn>2</mn></mfrac>')}</mjx-container>`
      )
    ).toBe('one half');
    // MathJax's speech explorer hides every child, the assistive MathML included.
    expect(
      speak(
        `Choice <mjx-container><mjx-math aria-hidden="true">𝑥=2</mjx-math><mjx-assistive-mml aria-hidden="true"><math><mi>x</mi><mo>=</mo><mn>2</mn></math></mjx-assistive-mml><mjx-speech role="img" aria-label="x is 2, math"></mjx-speech></mjx-container> here`
      )
    ).toBe('Choice x is 2, math here');
    // MathJax's own defaults, as a host page loading it may keep them: speech and no hidden MathML.
    expect(
      speak(
        'Add <mjx-container><mjx-math aria-hidden="true">12</mjx-math><mjx-speech role="img" aria-label="one half, math"></mjx-speech></mjx-container> cup'
      )
    ).toBe('Add one half, math cup');
  });

  it('speaks images and labelled graphics by their names', () => {
    expect(speak('An <img src="apple.png" alt="apple"> a day')).toBe('An apple a day');
    expect(speak('Rated <span role="img" aria-label="star">★</span>')).toBe('Rated star');
    expect(speak('Spacer <img src="x.png" alt=""> here')).toBe('Spacer here');
    expect(speak('A <img src="a.png" aria-label="apple"> here')).toBe('A apple here');
    expect(speak('<svg aria-label="Bar chart"><text>10</text><text>20</text></svg>')).toBe(
      'Bar chart'
    );
  });

  it('leaves out what no reader hears', () => {
    expect(
      speak(
        'Seen<span aria-hidden="true"> hidden</span><span hidden> gone</span><script>x()</script>'
      )
    ).toBe('Seen');
  });

  it('separates the words either side of a block or a line break', () => {
    expect(speak('<p>Paris</p><p>France</p>')).toBe('Paris France');
    expect(speak('Line one<br>Line two')).toBe('Line one Line two');
    expect(
      speak('<blockquote>Quoted</blockquote><figure>Cloud<figcaption>Rain</figcaption></figure>')
    ).toBe('Quoted Cloud Rain');
    expect(speak('Between .5 and .75')).toBe('Between .5 and .75');
  });
});
