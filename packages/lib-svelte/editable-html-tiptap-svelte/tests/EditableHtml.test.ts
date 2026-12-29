/**
 * The editor reports the author's edits and nothing else, leaves URLs as text, keeps its hidden
 * toolbar out of the tab order, and keeps its stylesheet inside its own instances: the consuming
 * elements render without a shadow root, so that stylesheet lands in the host page's <head>.
 */
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { Editor } from '@tiptap/core';
import { flushSync, mount, unmount } from 'svelte';
import { compile } from 'svelte/compiler';
import { afterEach, describe, expect, it, vi } from 'vitest';
import * as color from '../../../lib-react/render-ui/src/color';
import EditableHtml from '../src/EditableHtml.svelte';
import { reactiveProps } from './reactive-props.svelte';

type Props = {
  markup?: string;
  onChange?: (html: string) => void;
  disabled?: boolean;
  placeholder?: string;
  ariaLabel?: string;
};

// A string, not a URL object: happy-dom replaces the global `URL`, which `readFileSync` rejects.
const SOURCE_PATH = resolve(dirname(fileURLToPath(import.meta.url)), '../src/EditableHtml.svelte');

const mounted: Array<ReturnType<typeof mount>> = [];

function mountEditor(initial: Props) {
  const target = document.createElement('div');
  document.body.appendChild(target);
  const props = reactiveProps(initial);
  mounted.push(mount(EditableHtml, { target, props }));
  flushSync();

  const dom = target.querySelector('.ProseMirror') as (HTMLElement & { editor?: Editor }) | null;
  if (!dom?.editor) {
    throw new Error('EditableHtml did not mount a TipTap editor');
  }
  return { target, props, editor: dom.editor };
}

/** Inserts text at the selection, as a keystroke or an IME commit does. */
function type(editor: Editor, text: string) {
  const { from, to } = editor.state.selection;
  editor.view.dispatch(editor.state.tr.insertText(text, from, to));
}

function selectAll(editor: Editor) {
  editor.commands.setTextSelection({ from: 1, to: editor.state.doc.content.size - 1 });
}

afterEach(() => {
  for (const component of mounted.splice(0)) {
    unmount(component);
  }
  document.body.innerHTML = '';
  for (const style of document.head.querySelectorAll('style[data-test-editable-html]')) {
    style.remove();
  }
  vi.restoreAllMocks();
});

describe('EditableHtml onChange', () => {
  it('does not report the markup it mounts with', () => {
    const onChange = vi.fn();
    const { editor } = mountEditor({ markup: '<p>Hello</p>', onChange });

    expect(editor.getHTML()).toBe('<p>Hello</p>');
    expect(onChange).not.toHaveBeenCalled();
  });

  it('does not report markup the host pushes in', () => {
    const onChange = vi.fn();
    const { editor, props } = mountEditor({ markup: '<p>Hello</p>', onChange });
    onChange.mockClear();

    props.markup = '<p>Changed by the host</p>';
    flushSync();

    expect(editor.getHTML()).toBe('<p>Changed by the host</p>');
    expect(onChange).not.toHaveBeenCalled();
  });

  it('does not report disabled being toggled', () => {
    const onChange = vi.fn();
    const { editor, props } = mountEditor({ markup: '<p>Hello</p>', onChange });
    onChange.mockClear();

    props.disabled = true;
    flushSync();
    expect(editor.isEditable).toBe(false);

    props.disabled = false;
    flushSync();
    expect(editor.isEditable).toBe(true);

    expect(onChange).not.toHaveBeenCalled();
  });

  it('reports an edit the author makes', () => {
    const onChange = vi.fn();
    const { editor } = mountEditor({ markup: '<p>Hello</p>', onChange });
    editor.commands.setTextSelection(editor.state.doc.content.size - 1);

    type(editor, ' world');

    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenCalledWith('<p>Hello world</p>');
  });

  it('reports an edit made through the toolbar', () => {
    const onChange = vi.fn();
    const { editor, target } = mountEditor({ markup: '<p>Hello</p>', onChange });
    selectAll(editor);

    const bold = target.querySelector('button[aria-label="Bold"]') as HTMLButtonElement;
    bold.click();

    expect(onChange).toHaveBeenCalledWith('<p><strong>Hello</strong></p>');
  });

  it('does not report Done when nothing was edited', () => {
    const onChange = vi.fn();
    const { target } = mountEditor({ markup: '<p>Hello</p>', onChange });
    onChange.mockClear();

    (target.querySelector('button[aria-label="Done"]') as HTMLButtonElement).click();

    expect(onChange).not.toHaveBeenCalled();
  });
});

describe('EditableHtml placeholder', () => {
  it('shows the placeholder in an empty editor', () => {
    const { target } = mountEditor({ markup: '', placeholder: 'Enter your question here...' });
    const paragraph = target.querySelector('.ProseMirror p') as HTMLElement;

    expect(paragraph.getAttribute('data-placeholder')).toBe('Enter your question here...');
    expect(paragraph.classList.contains('is-editor-empty')).toBe(true);
  });

  it('shows no placeholder once there is content', () => {
    const { target } = mountEditor({ markup: '<p>Hello</p>', placeholder: 'Enter text' });

    expect(target.querySelector('.ProseMirror [data-placeholder]')).toBeNull();
  });
});

describe('EditableHtml toolbar focus', () => {
  function toolbarOf(target: HTMLElement) {
    return target.querySelector('[role="toolbar"]') as HTMLElement;
  }

  it('keeps the hidden toolbar out of the tab order', () => {
    const { target } = mountEditor({ markup: '<p>Hello</p>' });
    const toolbar = toolbarOf(target);

    expect(toolbar.classList.contains('focused')).toBe(false);
    expect(toolbar.inert).toBe(true);
  });

  it('stays open while focus moves from the text to its buttons, and closes when it leaves', () => {
    const { target, editor } = mountEditor({ markup: '<p>Hello</p>' });
    const toolbar = toolbarOf(target);
    const outside = document.createElement('button');
    document.body.appendChild(outside);

    editor.view.dom.focus();
    flushSync();
    expect(toolbar.classList.contains('focused')).toBe(true);
    expect(toolbar.inert).toBe(false);

    (target.querySelector('button[aria-label="Bold"]') as HTMLButtonElement).focus();
    flushSync();
    expect(toolbar.classList.contains('focused')).toBe(true);
    expect(toolbar.inert).toBe(false);

    outside.focus();
    flushSync();
    expect(toolbar.classList.contains('focused')).toBe(false);
    expect(toolbar.inert).toBe(true);
  });
});

describe('EditableHtml toolbar under browser zoom', () => {
  const sizes = ['outerWidth', 'innerWidth', 'devicePixelRatio'] as const;
  const original = sizes.map((key) => Object.getOwnPropertyDescriptor(window, key));

  /** The window as a 1280px-wide browser window shows it at `factor` zoom on a standard screen. */
  function zoomTo(factor: number, innerWidth = 1280 / factor, devicePixelRatio = factor) {
    const values = { outerWidth: 1280, innerWidth, devicePixelRatio };
    for (const key of sizes) {
      Object.defineProperty(window, key, { configurable: true, value: values[key] });
    }
    window.dispatchEvent(new Event('resize'));
    flushSync();
  }

  afterEach(() => {
    sizes.forEach((key, i) => {
      const descriptor = original[i];
      if (descriptor) Object.defineProperty(window, key, descriptor);
      else delete (window as unknown as Record<string, unknown>)[key];
    });
  });

  const toolbarZoom = (target: HTMLElement) =>
    (target.querySelector('[role="toolbar"]') as HTMLElement).style.zoom;

  it('grows with the page up to 200%', () => {
    zoomTo(2);
    const { target } = mountEditor({ markup: '<p>Hello</p>' });

    expect(toolbarZoom(target)).toBe('');
  });

  it('holds its 200% size past 200%', () => {
    zoomTo(4);
    const { target } = mountEditor({ markup: '<p>Hello</p>' });

    expect(toolbarZoom(target)).toBe('0.5');
  });

  it('follows the zoom as it changes', () => {
    const { target } = mountEditor({ markup: '<p>Hello</p>' });
    expect(toolbarZoom(target)).toBe('');

    zoomTo(4);
    expect(toolbarZoom(target)).toBe('0.5');

    zoomTo(1);
    expect(toolbarZoom(target)).toBe('');
  });

  it('keeps its full size in a frame narrower than the window', () => {
    zoomTo(1, 320, 1);
    const { target } = mountEditor({ markup: '<p>Hello</p>' });

    expect(toolbarZoom(target)).toBe('');
  });
});

// PIE-1867: a `title` tooltip is drawn by the browser at one size, whatever the zoom.
describe('EditableHtml toolbar tooltips', () => {
  const toolbarOf = (target: HTMLElement) =>
    target.querySelector('[role="toolbar"]') as HTMLElement;
  const tooltip = () => document.querySelector<HTMLElement>('[data-pie-tooltip]');
  const hover = (el: Element) =>
    el.dispatchEvent(new PointerEvent('pointerover', { bubbles: true, pointerType: 'mouse' }));

  it('names every button with the text of its tooltip, and none has a title', () => {
    const { target } = mountEditor({ markup: '<p>Hello</p>' });
    const buttons = [...toolbarOf(target).querySelectorAll('button')];

    expect(buttons.length).toBeGreaterThan(0);
    for (const button of buttons) {
      expect(button.getAttribute('aria-label')).toBeTruthy();
      expect(button.getAttribute('data-tooltip')).toBe(button.getAttribute('aria-label'));
      expect(button.hasAttribute('title')).toBe(false);
    }
  });

  it('shows a button’s name in the toolbar, where the toolbar’s zoom reaches it', async () => {
    const { target, editor } = mountEditor({ markup: '<p>Hello</p>' });
    editor.view.dom.focus();
    flushSync();

    hover(target.querySelector('button[aria-label="Bold"]') as HTMLButtonElement);

    await vi.waitFor(() => expect(tooltip()?.textContent).toBe('Bold'));
    expect(tooltip()?.parentElement).toBe(toolbarOf(target));
    expect(tooltip()?.getAttribute('aria-hidden')).toBe('true');
  });

  it('while the alignment menu is open, shows only its options’ tooltips', async () => {
    const { target, editor } = mountEditor({ markup: '<p>Hello</p>' });
    editor.view.dom.focus();
    flushSync();
    const align = target.querySelector('button[aria-label="Text Alignment"]') as HTMLButtonElement;
    expect(align.getAttribute('aria-expanded')).toBe('false');

    align.click();
    flushSync();
    expect(align.getAttribute('aria-expanded')).toBe('true');
    const menu = document.getElementById(align.getAttribute('aria-controls') ?? '');
    expect(menu?.querySelector('button[aria-label="Align Center"]')).toBeTruthy();

    for (const name of ['Text Alignment', 'Bullet List']) {
      hover(target.querySelector(`button[aria-label="${name}"]`) as HTMLButtonElement);
      await new Promise((resolve) => setTimeout(resolve, 400));
      expect(tooltip()).toBeNull();
    }
    hover(target.querySelector('button[aria-label="Align Center"]') as HTMLButtonElement);
    await vi.waitFor(() => expect(tooltip()?.textContent).toBe('Align Center'));
  });

  it('does not open while the toolbar is hidden', async () => {
    const { target } = mountEditor({ markup: '<p>Hello</p>' });
    expect(toolbarOf(target).inert).toBe(true);

    hover(target.querySelector('button[aria-label="Bold"]') as HTMLButtonElement);
    await new Promise((resolve) => setTimeout(resolve, 400));

    expect(tooltip()).toBeNull();
  });
});

describe('EditableHtml accessible name', () => {
  it('names the text box from ariaLabel', () => {
    const { editor } = mountEditor({ markup: '<p>Hello</p>', ariaLabel: 'Prompt' });

    expect(editor.view.dom.getAttribute('role')).toBe('textbox');
    expect(editor.view.dom.getAttribute('aria-multiline')).toBe('true');
    expect(editor.view.dom.getAttribute('aria-label')).toBe('Prompt');
  });

  it('follows the host, and keeps the name and role when disabled toggles', () => {
    const onChange = vi.fn();
    const { editor, props } = mountEditor({
      markup: '<p>Hello</p>',
      ariaLabel: 'Prompt',
      onChange,
    });

    props.ariaLabel = 'Question';
    flushSync();
    expect(editor.view.dom.getAttribute('aria-label')).toBe('Question');

    props.disabled = true;
    flushSync();
    expect(editor.view.dom.getAttribute('aria-label')).toBe('Question');
    expect(editor.view.dom.getAttribute('role')).toBe('textbox');
    expect(onChange).not.toHaveBeenCalled();
  });
});

describe('EditableHtml math', () => {
  it('keeps the class MathJax skips when the host updates the editor', () => {
    const { editor, props } = mountEditor({ markup: '<p>\\(x^2\\)</p>', ariaLabel: 'Prompt' });
    expect(editor.view.dom.classList).toContain('mathjax_ignore');

    props.ariaLabel = 'Question';
    flushSync();
    props.disabled = true;
    flushSync();
    expect(editor.view.dom.classList).toContain('mathjax_ignore');
    expect(editor.view.dom.classList).toContain('ProseMirror');
  });
});

describe('EditableHtml links', () => {
  it('leaves a typed URL as text', () => {
    const { editor } = mountEditor({ markup: '' });

    type(editor, 'https://example.com ');

    expect(editor.getHTML()).toBe('<p>https://example.com </p>');
  });

  it('leaves a pasted URL as text', () => {
    const { editor } = mountEditor({ markup: '' });

    editor.view.pasteText('https://example.com');

    expect(editor.getHTML()).toBe('<p>https://example.com</p>');
  });

  it('leaves a URL pasted over a selection as text', () => {
    const { editor } = mountEditor({ markup: '<p>Hello</p>' });
    selectAll(editor);

    editor.view.pasteText('https://example.com');

    expect(editor.getHTML()).not.toContain('<a');
  });

  it('keeps links that are already in the markup', () => {
    const { editor } = mountEditor({ markup: '<p><a href="https://example.com">site</a></p>' });

    expect(editor.getHTML()).toContain('href="https://example.com"');
  });

  it('registers each extension once', () => {
    const warn = vi.spyOn(console, 'warn');
    mountEditor({ markup: '<p>Hello</p>' });

    const duplicates = warn.mock.calls.filter((args) =>
      args.some((arg) => String(arg).includes('Duplicate extension names'))
    );
    expect(duplicates).toEqual([]);
  });
});

describe('EditableHtml paste', () => {
  function paste(editor: Editor, flavours: Record<string, string>) {
    const clipboardData = {
      types: Object.keys(flavours),
      items: Object.keys(flavours).map((type) => ({ kind: 'string', type })),
      getData: (type: string) => flavours[type] ?? '',
    };
    const event = new Event('paste', { bubbles: true, cancelable: true });
    Object.defineProperty(event, 'clipboardData', { value: clipboardData });
    editor.view.dom.dispatchEvent(event);
  }

  it("keeps Word's bold and lists, and drops its fonts and alignment", () => {
    const { editor } = mountEditor({ markup: '' });

    paste(editor, {
      'text/html':
        `<p class=MsoNormal style='text-align:center'><span style='font-family:"Calibri",sans-serif;` +
        `font-weight:bold'>Read the passage.</span></p><p class=MsoListParagraph style='mso-list:l0 level1 lfo1'>` +
        `<span style='mso-list:Ignore'>1.<span style='font:7.0pt "Times New Roman"'>&nbsp; </span></span>` +
        `Second line</p>`,
      'text/plain': 'Read the passage.\r\n1. Second line',
      'text/rtf': '{\\rtf1 }',
    });

    expect(editor.getHTML()).toBe(
      '<p><strong>Read the passage.</strong></p><ol><li><p>Second line</p></li></ol><p></p>'
    );
  });

  it("keeps a pasted table's caption and header scopes", () => {
    const { editor } = mountEditor({ markup: '' });

    paste(editor, {
      'text/html':
        '<table style="width:100%"><caption>Prices</caption><tr><th scope="col">Item</th>' +
        '<th scope="col">Cost</th></tr><tr><th scope="row">Pen</th><td>$1</td></tr></table>',
      'text/plain': 'Prices\nItem\tCost\nPen\t$1',
    });

    const html = editor.getHTML();
    expect(html).toContain('<caption>Prices</caption>');
    expect(html.match(/scope="(col|row)"/g)).toEqual(['scope="col"', 'scope="col"', 'scope="row"']);
    expect(html).not.toContain('100%');
  });

  it('keeps the formatting of content copied from a PIE editor', () => {
    const { editor } = mountEditor({ markup: '' });

    paste(editor, {
      'text/html': '<p data-pm-slice="1 1 []">Copied <strong>bold</strong></p>',
      'text/plain': 'Copied bold',
    });

    expect(editor.getHTML()).toBe('<p>Copied <strong>bold</strong></p>');
  });
});

describe('EditableHtml tables', () => {
  const TABLE =
    '<table><caption>Prices</caption><tbody><tr><th scope="col">Item</th><th scope="col">Cost</th></tr>' +
    '<tr><th scope="row">Pen</th><td>$1</td></tr></tbody></table>';

  it("keeps a table's caption and header scopes", () => {
    const { editor } = mountEditor({ markup: TABLE });
    const html = editor.getHTML();

    expect(html).toMatch(/^<table[^>]*><caption>Prices<\/caption><colgroup>/);
    expect(html.match(/<th[^>]*>/g)?.map((cell) => /scope="(\w+)"/.exec(cell)?.[1])).toEqual([
      'col',
      'col',
      'row',
    ]);
  });

  it('shows the caption above the table, outside the text the author edits', () => {
    const { target } = mountEditor({ markup: TABLE });
    const caption = target.querySelector('.ProseMirror table > caption') as HTMLElement;

    expect(caption.textContent).toBe('Prices');
    expect(caption.getAttribute('contenteditable')).toBe('false');
    expect(caption.parentElement?.firstElementChild).toBe(caption);
  });

  it('leaves out a caption the markup does not have', () => {
    const { editor, target } = mountEditor({
      markup: '<table><tbody><tr><td><p>Pen</p></td></tr></tbody></table>',
    });

    expect(editor.getHTML()).not.toContain('<caption');
    expect(target.querySelector('caption')).toBeNull();
  });
});

describe('EditableHtml styles', () => {
  function compiledCss(cssHash?: string) {
    const { css } = compile(readFileSync(SOURCE_PATH, 'utf8'), {
      filename: 'EditableHtml.svelte',
      css: 'external',
      ...(cssHash ? { cssHash: () => cssHash } : {}),
    });
    if (!css) {
      throw new Error('EditableHtml emitted no CSS');
    }
    return css.code;
  }

  it('anchors every selector under the component root', () => {
    const css = compiledCss().replace(/\/\*[\s\S]*?\*\//g, '');
    // @media is not a selector; the rules inside it are still checked.
    const selectors = (css.match(/[^{}]+(?=\{)/g) ?? [])
      .filter((list) => !list.trim().startsWith('@'))
      .flatMap((list) => list.split(',').map((selector) => selector.trim()));

    expect(selectors.length).toBeGreaterThan(0);
    expect(selectors.filter((selector) => !/^\.pie-editable-html\.svelte-/.test(selector))).toEqual(
      []
    );
  });

  it('leaves unrelated toolbars and ProseMirror editors on the page alone', () => {
    const { target } = mountEditor({ markup: '<p>Hello</p>' });
    // Compile with the scope class the mounted instance carries, so the injected rules can match it.
    const root = target.firstElementChild as HTMLElement;
    const hash = [...root.classList].find((name) => name.startsWith('svelte-'));

    const unrelated = document.createElement('div');
    unrelated.innerHTML = '<div class="toolbar"></div><div class="ProseMirror"><p>Other</p></div>';
    document.body.appendChild(unrelated);
    const otherToolbar = unrelated.querySelector('.toolbar') as HTMLElement;
    const otherParagraph = unrelated.querySelector('.ProseMirror p') as HTMLElement;
    const paragraphMarginBefore = getComputedStyle(otherParagraph).marginTop;

    const style = document.createElement('style');
    style.setAttribute('data-test-editable-html', '');
    style.textContent = compiledCss(hash);
    document.head.appendChild(style);

    // The stylesheet does apply inside the component: its own toolbar is hidden until focus.
    const ownToolbar = target.querySelector('.toolbar') as HTMLElement;
    expect(getComputedStyle(ownToolbar).opacity).toBe('0');

    expect(getComputedStyle(otherToolbar).opacity).not.toBe('0');
    expect(getComputedStyle(otherToolbar).pointerEvents).not.toBe('none');
    expect(getComputedStyle(otherToolbar).position).not.toBe('absolute');
    expect(getComputedStyle(otherParagraph).marginTop).toBe(paragraphMarginBefore);
  });

  it('styles the Done and align-menu buttons from the stylesheet alone', () => {
    const { target } = mountEditor({ markup: '<p>Hello</p>' });
    const root = target.firstElementChild as HTMLElement;
    const hash = [...root.classList].find((name) => name.startsWith('svelte-'));
    const style = document.createElement('style');
    style.setAttribute('data-test-editable-html', '');
    style.textContent = compiledCss(hash);
    document.head.appendChild(style);

    (target.querySelector('button[aria-label="Text Alignment"]') as HTMLButtonElement).click();
    flushSync();

    const buttons = ['Done', 'Align Left', 'Align Center', 'Align Right'].map(
      (name) => target.querySelector(`button[aria-label="${name}"]`) as HTMLButtonElement
    );
    for (const button of buttons) {
      // An inline `style` overrode the stylesheet's padding and colour tokens.
      expect(button.getAttribute('style')).toBeNull();
      expect(getComputedStyle(button).paddingTop).toBe('4px');
    }
  });

  // happy-dom computes no outline, so this reads the rules; a browser draws them.
  it('removes no outline, and rings keyboard focus from the focus tokens', () => {
    const css = compiledCss().replace(/\/\*[\s\S]*?\*\//g, '');
    const rules = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map(([, selector, body]) => ({
      selector: selector.trim(),
      body: body.replace(/\s+/g, ' '),
    }));
    const ring =
      'outline: 2px solid var(--pie-focus-keyboard-outline, var(--pie-focus-outline, var(--pie-button-focus-outline, var(--pie-focus-checked-border, #1565c0))));';

    expect(rules.filter(({ body }) => /outline:\s*(none|0)\b/.test(body))).toEqual([]);
    for (const focused of [
      '.toolbar button.pie-toolbar-btn:focus-visible',
      '.ProseMirror:focus-visible',
      // Rollover shows the keyboard focus ring (PIE-1868), and so do the Done and align buttons.
      '.toolbar button.pie-toolbar-btn:hover:not(:disabled)',
      '.done-btn:focus-visible',
      '.done-btn:hover',
      '.align-menu-btn:focus-visible',
      '.align-menu-btn:hover',
    ]) {
      const rule = rules.find(({ selector }) =>
        selector.split(',').some((part) => part.trim().endsWith(focused))
      );
      expect(rule?.body, focused).toContain(ring);
      expect(rule?.body, focused).toContain('outline-offset: 2px;');
    }
  });

  // A rolled-over button that changed colour looked pressed (PIE-1868).
  it('changes no button colour on rollover', () => {
    const css = compiledCss().replace(/\/\*[\s\S]*?\*\//g, '');
    const recoloured = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].filter(
      ([, selector, body]) => selector.includes(':hover') && /(^|;)\s*(color|background)/.test(body)
    );

    expect(recoloured.map(([, selector]) => selector.trim())).toEqual([]);
  });

  // render-ui's tests check these colours' contrast under every theme.
  it("takes the toolbar fill, ink and pressed fill from render-ui's helpers", () => {
    const css = compiledCss().replace(/\/\*[\s\S]*?\*\//g, '');
    const rules = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)];
    const body = (selector: string) =>
      rules.find(([, list]) => list.trim().endsWith(selector))?.[2].replace(/\s+/g, ' ') ?? '';
    const declared = (name: string) =>
      new RegExp(`${name}:([^;]*);`)
        .exec(body('.toolbar'))?.[1]
        .trim()
        .replace(/\(\s+/g, '(')
        .replace(/\s+\)/g, ')');

    expect(declared('--eht-toolbar-fill')).toBe(
      `var(--editable-html-toolbar-bg, ${color.editorToolbar()})`
    );
    expect(declared('--eht-toolbar-ink')).toBe(color.editorToolbarInk());
    expect(declared('--eht-toolbar-pressed')).toBe(
      color.editorToolbarPressed('var(--eht-toolbar-fill)')
    );
    expect(body('.toolbar button.pie-toolbar-btn')).toContain(
      'color: var(--eht-toolbar-ink) !important;'
    );
    expect(body('.toolbar button.pie-toolbar-btn:disabled')).toContain(
      'color: var(--pie-disabled, grey) !important;'
    );
    expect(body('.align-menu-btn')).toContain('color: var(--eht-toolbar-ink);');
  });

  it('fills a pressed button and rings it inside the rollover and focus ring', () => {
    const css = compiledCss().replace(/\/\*[\s\S]*?\*\//g, '');
    const pressed = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].find(([list]) =>
      list.includes(".toolbar button.pie-toolbar-btn[aria-pressed='true']")
    );

    expect(pressed?.[1]).toContain(".align-menu-btn[aria-pressed='true']");
    expect(pressed?.[2].replace(/\s+/g, ' ')).toContain(
      'background: var(--eht-toolbar-pressed) !important;'
    );
    expect(pressed?.[2].replace(/\s+/g, ' ')).toContain(
      'box-shadow: inset 0 0 0 1.5px var(--eht-toolbar-ink) !important;'
    );
  });

  it('gives a pressed button the system highlight in high-contrast mode', () => {
    const css = compiledCss().replace(/\/\*[\s\S]*?\*\//g, '');
    const forced = /@media \(forced-colors: active\)\s*\{([^{}]+)\{([^{}]*)\}\s*\}/.exec(css);

    expect(forced?.[1]).toContain(".toolbar button.pie-toolbar-btn[aria-pressed='true']");
    expect(forced?.[1]).toContain(".align-menu-btn[aria-pressed='true']");
    expect(forced?.[2].replace(/\s+/g, ' ').trim()).toBe(
      'background: Highlight !important; color: HighlightText !important;'
    );
  });
});

describe('EditableHtml pressed buttons', () => {
  const button = (target: HTMLElement, name: string) =>
    target.querySelector<HTMLButtonElement>(`button[aria-label="${name}"]`);
  const pressed = (target: HTMLElement, name: string) =>
    button(target, name)?.getAttribute('aria-pressed');

  it('presses Bold as soon as it is clicked with nothing selected', () => {
    const { target, editor } = mountEditor({ markup: '<p>Hello</p>' });
    editor.commands.setTextSelection(3);
    flushSync();
    expect(pressed(target, 'Bold')).toBe('false');

    button(target, 'Bold')?.click();
    flushSync();
    expect(pressed(target, 'Bold')).toBe('true');
  });

  it('presses the formatting of the text the cursor is in', () => {
    const { target, editor } = mountEditor({ markup: '<ul><li><p><em>Hello</em></p></li></ul>' });
    editor.commands.setTextSelection(4);
    flushSync();

    expect(pressed(target, 'Italic')).toBe('true');
    expect(pressed(target, 'Bullet List')).toBe('true');
    expect(pressed(target, 'Bold')).toBe('false');
    expect(pressed(target, 'Numbered List')).toBe('false');
  });

  it('presses the current alignment in the alignment menu', () => {
    const { target, editor } = mountEditor({ markup: '<p style="text-align: center">Hello</p>' });
    editor.commands.setTextSelection(3);
    button(target, 'Text Alignment')?.click();
    flushSync();

    expect(
      ['Align Left', 'Align Center', 'Align Right'].map((name) => pressed(target, name))
    ).toEqual(['false', 'true', 'false']);
  });

  it('marks no table operation as pressed, only the table border toggle', () => {
    const { target, editor } = mountEditor({ markup: '<p>Hello</p>' });
    editor.chain().focus().insertTable({ rows: 2, cols: 2 }).run();
    flushSync();

    for (const name of ['Add Row', 'Delete Row', 'Add Column', 'Delete Column', 'Delete Table']) {
      expect(pressed(target, name), name).toBeNull();
    }
    expect(pressed(target, 'Toggle Table Border')).not.toBeNull();
  });
});
