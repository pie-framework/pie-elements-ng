/**
 * Star lays most audio prompts out as a one-row presentation table: the text in a `width="80%"`
 * cell, the `<audio>` in the other, which the prompt replaces with its Listen button. A table cell
 * centres its content, so the button sat at the text's mid-height and dropped beside a long
 * passage, and the table was only as wide as its content (PIE-1243). The button's table spans the
 * prompt, its cell aligns to the top and the button to the cell's end, so the button keeps the
 * prompt's top-right corner whatever the length of the text.
 *
 * happy-dom computes the cascade but lays nothing out, so this holds the rules; the element-demo
 * spec `listen-button-position.spec.ts` measures where the button lands.
 */
import { afterEach, describe, expect, it, vi } from 'vitest';
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';

// The prompt renders math on mount, which pulls MathJax off a CDN.
vi.mock('@pie-element/shared-math-rendering-mathjax', () => ({ renderMath: () => {} }));

const { PreviewPrompt } = await import('../src/preview-prompt');

const LISTEN = {
  playImage: 'https://example.test/listen.png',
  pauseImage: 'https://example.test/listening.png',
};

const AUDIO = '<audio id="sloth.mp3" src="https://example.test/sloth.mp3"></audio>';

const layoutTable = (otherCell: string) =>
  '<table class="table table-no-border" role="presentation"><tbody><tr>' +
  "<td width=\"80%\"><p>The Sloth</p><p>I'm slow to climb.</p></td>" +
  `<td>${otherCell}</td>` +
  '</tr></tbody></table>';

let root: Root | undefined;

function mount(prompt: string, { wrapped = false, listen = true, className = undefined as string | undefined } = {}) {
  const host = document.createElement('div');
  document.body.appendChild(host);
  root = createRoot(host);
  const customAudioButton = listen ? LISTEN : undefined;
  act(() => root?.render(React.createElement(PreviewPrompt as any, { prompt, customAudioButton, className })));
  const table = host.querySelector('table');
  // The item player wraps an authored table in `.pie-table-scroll` after the prompt renders.
  if (wrapped && table) {
    const wrapper = document.createElement('div');
    wrapper.className = 'pie-table-scroll';
    table.replaceWith(wrapper);
    wrapper.appendChild(table);
  }
  return host;
}

const style = (node: Element | null) => getComputedStyle(node as HTMLElement);

afterEach(() => {
  act(() => root?.unmount());
  document.body.innerHTML = '';
  root = undefined;
});

describe('the Listen button in a layout table', () => {
  it.each([
    ['a bare table', AUDIO, false],
    ['a table the player wrapped', AUDIO, true],
    ['a paragraph of its cell', `<p>${AUDIO}</p>`, false],
  ])('keeps the top-right corner from %s', (_label, audioCell, wrapped) => {
    const host = mount(layoutTable(audioCell), { wrapped });
    const button = host.querySelector('.play-audio-button') as HTMLElement;
    const cell = button.closest('td');

    expect(style(button.closest('table')).width).toBe('100%');
    expect(style(cell).verticalAlign).toBe('top');
    expect(style(button).getPropertyValue('margin-inline-start')).toBe('auto');
    expect(style(button).marginTop).toBe('0px');
  });

  // Multiple choice renders its prompt as `.prompt.legend` at full width, and a host stylesheet
  // can pad `.prompt`: border-box keeps that padding inside the width, where content-box pushed
  // the table, and the button at its end, past the item's edge.
  it('keeps host padding inside a full-width legend prompt', () => {
    const host = mount(layoutTable(AUDIO), { className: 'prompt legend' });
    const prompt = host.querySelector('.legend');

    expect(style(prompt).width).toBe('100%');
    expect(style(prompt).boxSizing).toBe('border-box');
  });

  // The text keeps its own alignment, so a one-line prompt stays level with the button.
  it('leaves the text cell aligned as authored', () => {
    const host = mount(layoutTable(AUDIO));

    expect(style(host.querySelector('td[width="80%"]')).verticalAlign).not.toBe('top');
  });

  it.each([
    ['an image', '<img src="https://example.test/sloth.png" alt="A sloth">', true],
    ['a native audio control', AUDIO, false],
  ])('leaves a layout table holding %s as authored', (_label, otherCell, listen) => {
    const host = mount(layoutTable(otherCell), { listen });

    expect(host.querySelector('.play-audio-button')).toBeNull();
    expect(style(host.querySelector('table')).width).not.toBe('100%');
    for (const cell of host.querySelectorAll('td')) {
      expect(style(cell).verticalAlign).not.toBe('top');
    }
  });

  it('leaves a button outside a table at the start of its line', () => {
    const host = mount(`<p>Pick the letter.</p>${AUDIO}`);
    const button = host.querySelector('.play-audio-button') as HTMLElement;

    expect(style(button).marginLeft).toBe('0px');
    expect(style(button).getPropertyValue('margin-inline-start')).not.toBe('auto');
  });
});
