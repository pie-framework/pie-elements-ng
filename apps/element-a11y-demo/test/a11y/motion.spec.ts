import { expect, type Page, test } from '@playwright/test';
import { findMotion } from './motion';

const subjectSelector = '[data-testid="a11y-scan-subject"]';
const keyframes = '@keyframes pulse { from { opacity: 0.2; } to { opacity: 1; } }';

async function motion(page: Page, css: string, html: string) {
  await page.setContent(
    `<style>${keyframes}${css}</style><main data-testid="a11y-scan-subject">${html}</main>`
  );
  return findMotion(page, subjectSelector);
}

test.describe('reduced-motion', () => {
  test('passes an element that sets no motion', async ({ page }) => {
    expect(await motion(page, '', '<p>Still</p>')).toEqual([]);
  });

  test('reports a transition whose duration or delay is above 0s', async ({ page }) => {
    const css = [
      '#fades { transition: opacity 0.3s; }',
      '#waits { transition: color 0s 200ms; }',
      '#still { transition: opacity 0s; }',
    ].join('');

    expect(
      await motion(page, css, '<p id="fades"></p><p id="waits"></p><p id="still"></p>')
    ).toEqual([
      'main > p#fades: transition opacity 0.3s',
      'main > p#waits: transition color 0s after 0.2s',
    ]);
  });

  test('pairs each transition property with its own duration', async ({ page }) => {
    const css = '#mixed { transition: opacity 0s, transform 250ms; }';

    expect(await motion(page, css, '<p id="mixed"></p>')).toEqual([
      'main > p#mixed: transition transform 0.25s',
    ]);
  });

  test('reports an animation that outlasts 0.01ms or repeats', async ({ page }) => {
    const css = [
      '#ends { animation: pulse 0.01ms 1; }',
      '#outlasts { animation: pulse 0.02ms 1; }',
      '#repeats { animation: pulse 0.01ms infinite; }',
      '#unnamed { animation-duration: 2s; }',
    ].join('');
    const html = ['ends', 'outlasts', 'repeats', 'unnamed'].map((id) => `<p id="${id}"></p>`);

    expect(await motion(page, css, html.join(''))).toEqual([
      'main > p#outlasts: animation pulse 2e-05s x 1',
      'main > p#repeats: animation pulse 1e-05s x infinite',
    ]);
  });

  test('reads ::before and ::after', async ({ page }) => {
    const css = [
      'p::before { content: ""; transition: opacity 0.1s; }',
      'p::after { content: ""; animation: pulse 1s infinite; }',
    ].join('');

    expect(await motion(page, css, '<p class="ring"></p>')).toEqual([
      'main > p.ring::before: transition opacity 0.1s',
      'main > p.ring::after: animation pulse 1s x infinite',
    ]);
  });

  test('walks nested open shadow roots, which a page stylesheet does not reach', async ({
    page,
  }) => {
    await page.setContent('<main data-testid="a11y-scan-subject"><x-outer></x-outer></main>');
    await page.locator('x-outer').evaluate((outer) => {
      const outerRoot = outer.attachShadow({ mode: 'open' });
      outerRoot.innerHTML = '<div><x-inner></x-inner></div>';
      const innerRoot = outerRoot.querySelector('x-inner')?.attachShadow({ mode: 'open' });
      if (innerRoot) {
        innerRoot.innerHTML = '<style>b { transition: opacity 1s; }</style><b></b>';
      }
    });
    await page.addStyleTag({ content: '* { transition-duration: 0s !important; }' });

    expect(await findMotion(page, subjectSelector)).toEqual([
      'main > x-outer >> shadow root >> div > x-inner >> shadow root >> b: transition opacity 1s',
    ]);
  });

  test('ignores motion outside the subject', async ({ page }) => {
    await page.setContent(
      '<p style="transition: opacity 1s"></p><main data-testid="a11y-scan-subject"></main>'
    );

    expect(await findMotion(page, subjectSelector)).toEqual([]);
  });
});
