import { test, expect, type Page } from '@playwright/test';
import {
  deliveryContainer,
  getModelFromSource,
  switchTab,
  updateModelInSource,
} from './test-helpers';

/**
 * Star lays most audio prompts out as a one-row presentation table: the text in a `width="80%"`
 * cell, the `<audio>` in the other, which the prompt replaces with its 128px Listen button. A
 * table cell centres its content and the table is only as wide as its content, so the button sat
 * at the text's mid-height, lower the longer the text, wherever the text ended (PIE-1243). Star
 * asked for the button in one place on every item: the prompt's top-right corner.
 *
 * Star's markup also carries Bootstrap's `table table-no-border` classes, which style nothing in a
 * Star host. This demo's daisyUI theme styles `.table` itself (full width, cell padding), so the
 * spec leaves them out.
 */

const LISTEN_IMAGE = '/pie-logo-orange.svg';

const starPrompt = (text: string) =>
  '<table role="presentation"><tbody><tr>' +
  `<td width="80%">${text}</td>` +
  '<td><audio id="prompt.mp3"></audio></td>' +
  '</tr></tbody></table>';

const POEM = [
  'The Sloth',
  "I'm slow to climb.",
  'I sleep most of the day.',
  'I hang upside down,',
  'In trees where I play.',
  'I look very cute,',
  'but I have to say:',
  "I'm as friendly as a cactus,",
  'So . . . stay away!',
].join('<br>');

async function listenLayout(page: Page, text: string) {
  await page.goto('/multiple-choice/source?demo=radio-simple');
  await page.locator('[data-testid="source-editor"]').waitFor({ timeout: 60_000 });
  await updateModelInSource(page, {
    ...(await getModelFromSource(page)),
    promptEnabled: true,
    prompt: starPrompt(text),
    customAudioButton: { playImage: LISTEN_IMAGE, pauseImage: LISTEN_IMAGE },
  });
  await switchTab(page, 'deliver');
  const button = deliveryContainer(page).locator('.play-audio-button');
  await button.waitFor({ state: 'visible' });

  return button.evaluate((node) => {
    const prompt = node.closest('.preview-prompt') as HTMLElement;
    const promptStyle = getComputedStyle(prompt);
    const cell = node.closest('td') as HTMLElement;
    const cellStyle = getComputedStyle(cell);
    const textCell = node.closest('tr')?.querySelector('td[width="80%"]') as HTMLElement;
    const textRange = document.createRange();
    textRange.selectNodeContents(textCell);
    const text = textRange.getBoundingClientRect();
    const own = node.getBoundingClientRect();

    return {
      top: own.top,
      right: own.right,
      middle: own.top + own.height / 2,
      cellTop:
        cell.getBoundingClientRect().top +
        parseFloat(cellStyle.borderTopWidth) +
        parseFloat(cellStyle.paddingTop),
      promptRight:
        prompt.getBoundingClientRect().right -
        parseFloat(promptStyle.paddingRight) -
        parseFloat(promptStyle.borderRightWidth),
      textMiddle: text.top + text.height / 2,
      textHeight: text.height,
    };
  });
}

test.describe('the Listen button in a Star layout table', () => {
  test('sits in the top-right corner beside a long passage', async ({ page }) => {
    const layout = await listenLayout(page, `<p>${POEM}</p>`);

    // Taller than the button by enough that a centred button would sit 20px below the top.
    expect(layout.textHeight).toBeGreaterThan(128 + 40);
    expect(Math.abs(layout.top - layout.cellTop)).toBeLessThanOrEqual(1);
    expect(Math.abs(layout.right - layout.promptRight)).toBeLessThanOrEqual(1);
  });

  test('stays level with a one-line prompt, at the right edge', async ({ page }) => {
    const layout = await listenLayout(page, '<p>Pick the word I say.</p>');

    expect(Math.abs(layout.middle - layout.textMiddle)).toBeLessThanOrEqual(2);
    expect(Math.abs(layout.right - layout.promptRight)).toBeLessThanOrEqual(1);
  });
});
