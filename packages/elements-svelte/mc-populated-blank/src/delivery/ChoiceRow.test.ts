import { describe, it, expect, afterEach } from 'vitest';
import { mount, unmount, flushSync } from 'svelte';
import ChoiceRow from './ChoiceRow.svelte';

const CHOICE = { id: 'choice-a', labelHtml: '<p>Look</p>' };
const CHOICE_IMG = { id: 'choice-b', imageUrl: 'https://example.com/img.png', imageAlt: 'A cat' };

const BASE = {
  choice: CHOICE,
  instanceId: 'test',
  radioGroupName: 'test-group',
};

const mounts: Array<{ target: HTMLElement; component: ReturnType<typeof mount> }> = [];

function mountRow(props: Record<string, unknown>) {
  const target = document.createElement('div');
  document.body.appendChild(target);
  const component = mount(ChoiceRow, { target, props });
  mounts.push({ target, component });
  flushSync();
  return target;
}

afterEach(() => {
  for (const { target, component } of mounts.splice(0)) {
    unmount(component);
    target.remove();
  }
});

// iPad Safari paints no ::highlight() ranges on text that is an anonymous flex item, so
// the read-aloud highlight needs label text inside an element child of the inline-flex label.
const directText = (el: Element) =>
  [...el.childNodes].filter((n) => n.nodeType === Node.TEXT_NODE && n.textContent?.trim());

describe('ChoiceRow — label text sits in an element inside the inline-flex label', () => {
  for (const isHorizontal of [false, true]) {
    it(`keeps bare label text off the flex box (isHorizontal=${isHorizontal})`, () => {
      const target = mountRow({ ...BASE, isHorizontal, choice: { id: 'c', labelHtml: 'teapot' } });
      const label = target.querySelector('.pie-choice-label') as HTMLElement;
      expect(label.textContent).toBe('teapot');
      expect(directText(label)).toEqual([]);
    });
  }
});

describe('ChoiceRow — inline layout (isHorizontal=false)', () => {
  it('renders a radio input and label for the choice', () => {
    const target = mountRow({ ...BASE });
    expect(target.querySelector('input[type="radio"]')).not.toBeNull();
    expect(target.querySelector('label')).not.toBeNull();
  });

  it('radio id and label for are paired', () => {
    const target = mountRow({ ...BASE });
    const input = target.querySelector('input[type="radio"]') as HTMLInputElement;
    const label = target.querySelector('label') as HTMLLabelElement;
    expect(input.id).toBe('test-opt-choice-a');
    expect(label.htmlFor).toBe('test-opt-choice-a');
  });

  it('radio has correct name and value', () => {
    const target = mountRow({ ...BASE });
    const input = target.querySelector('input[type="radio"]') as HTMLInputElement;
    expect(input.name).toBe('test-group');
    expect(input.value).toBe('choice-a');
  });

  it('radio is not checked when isSelected=false', () => {
    const target = mountRow({ ...BASE, isSelected: false });
    const input = target.querySelector('input[type="radio"]') as HTMLInputElement;
    expect(input.checked).toBe(false);
  });

  it('radio is checked when isSelected=true', () => {
    const target = mountRow({ ...BASE, isSelected: true });
    const input = target.querySelector('input[type="radio"]') as HTMLInputElement;
    expect(input.checked).toBe(true);
  });

  it('radio is disabled when isDisabled=true', () => {
    const target = mountRow({ ...BASE, isDisabled: true });
    const input = target.querySelector('input[type="radio"]') as HTMLInputElement;
    expect(input.disabled).toBe(true);
  });

  it('inline radio has pie-choice-radio-inline class', () => {
    const target = mountRow({ ...BASE });
    const input = target.querySelector('input[type="radio"]') as HTMLInputElement;
    expect(input.classList.contains('pie-choice-radio-inline')).toBe(true);
  });

  it('renders label html for text choice', () => {
    const target = mountRow({ ...BASE });
    expect(target.querySelector('.pie-choice-label')).not.toBeNull();
  });

  it('renders image for image choice', () => {
    const target = mountRow({ ...BASE, choice: CHOICE_IMG, choiceMode: 'image' });
    const img = target.querySelector('img.pie-choice-image') as HTMLImageElement;
    expect(img).not.toBeNull();
    expect(img.alt).toBe('A cat');
  });
});

describe('ChoiceRow — horizontal layout (isHorizontal=true)', () => {
  it('wraps radio inside label (tile layout)', () => {
    const target = mountRow({ ...BASE, isHorizontal: true });
    const label = target.querySelector('label.pie-choice-tile') as HTMLLabelElement;
    expect(label).not.toBeNull();
    expect(label.querySelector('input[type="radio"]')).not.toBeNull();
  });

  it('radio has pie-choice-radio-bottom class in horizontal mode', () => {
    const target = mountRow({ ...BASE, isHorizontal: true });
    const input = target.querySelector('input[type="radio"]') as HTMLInputElement;
    expect(input.classList.contains('pie-choice-radio-bottom')).toBe(true);
  });

  it('choice content is inside pie-choice-tile-content', () => {
    const target = mountRow({ ...BASE, isHorizontal: true });
    expect(target.querySelector('.pie-choice-tile-content')).not.toBeNull();
  });
});

describe('ChoiceRow — radio target size', () => {
  it.each([false, true])('radio is 24x24 (isHorizontal=%s)', (isHorizontal) => {
    const target = mountRow({ ...BASE, isHorizontal });
    const style = getComputedStyle(target.querySelector('input[type="radio"]') as HTMLInputElement);
    expect([style.width, style.height]).toEqual(['24px', '24px']);
  });
});

/** Text and images a screen reader meets outside the radio. */
const exposedContent = (row: Element) => {
  const found: string[] = [];
  const visit = (node: Node) => {
    if (node instanceof Element) {
      if (node.matches('[aria-hidden="true"], [hidden], [style*="display:none"], input')) return;
      if (node.matches('img')) found.push(node.getAttribute('alt') ?? '');
    } else if (node.nodeType === Node.TEXT_NODE && node.textContent?.trim()) {
      found.push(node.textContent.trim());
    }
    node.childNodes.forEach(visit);
  };
  visit(row);
  return found;
};
const radioName = (row: Element) => row.querySelector('input')?.getAttribute('aria-label');

describe.each([false, true])(
  'ChoiceRow — a choice is exposed once (isHorizontal=%s)',
  (isHorizontal) => {
    const mountHtml = (labelHtml: string, readsMarkedHiddenText = true) =>
      mountRow({ ...BASE, isHorizontal, readsMarkedHiddenText, choice: { id: 'c', labelHtml } });

    it.each([
      ['bare text', 'teapot', 'teapot'],
      ['a paragraph', '<p>Look  at\n it</p>', 'Look at it'],
      ['blocks and line breaks', '<p>one</p><p>two<br>three</p>', 'one two three'],
      ['inline markup inside a word', '<b>in</b>side', 'inside'],
      [
        'separate screen reader text',
        '<span aria-hidden="true">s i d e</span><span class="sr-only">side</span>',
        'side',
      ],
      ['an image', '<img src="a.png" alt="A cat">', 'A cat'],
      ['text around an image', '<p>Big <img src="a.png" alt="cat"> here</p>', 'Big cat here'],
      ['a decorative image', '<p><img src="a.png" alt="">cat</p>', 'cat'],
      ['unrendered content', 'cat<span hidden>dog</span><i style="display:none">cow</i>', 'cat'],
    ])('names the radio from %s', (_case, labelHtml, name) => {
      const row = mountHtml(labelHtml);
      expect(radioName(row)).toBe(name);
      expect(exposedContent(row)).toEqual([]);
    });

    it('names the radio from the image of an image choice', () => {
      const row = mountRow({ ...BASE, isHorizontal, choice: CHOICE_IMG, choiceMode: 'image' });
      expect(radioName(row)).toBe('A cat');
      expect(exposedContent(row)).toEqual([]);
    });

    // A read-aloud that skips hidden text would otherwise fall silent on the choice.
    it('leaves the label to name the radio while read-aloud cannot read it hidden', () => {
      const row = mountHtml('<p>Look</p>', false);
      expect(radioName(row)).toBeNull();
      expect(exposedContent(row)).toEqual(['Look']);
      expect(row.querySelector('[data-tts-read]')).toBeNull();
    });

    it('keeps text it wraps clear of the variant sheets that size authored spans', () => {
      const row = mountHtml('Big <img src="a.png" alt="cat">');
      expect(row.querySelector('.pie-choice-label > span')?.className).toBe('choice-html-text');
    });

    it('marks what it hides for read-aloud, and leaves authored hiding alone', () => {
      const row = mountHtml(
        '<span aria-hidden="true">s i d e</span><span class="sr-only">side</span>'
      );
      const [spelled, spoken] = row.querySelectorAll('.pie-choice-label > span');
      expect(spelled.hasAttribute('data-tts-read')).toBe(false);
      expect(spoken.hasAttribute('data-tts-read')).toBe(true);
    });

    // pie-players wraps an image and makes the wrapper focusable while it scrolls.
    it('hides an image itself, so a wrapper a host puts around it stays exposed', () => {
      const img = mountHtml('<p>Big <img src="a.png" alt="cat"></p>').querySelector('img');
      expect(img?.getAttribute('aria-hidden')).toBe('true');
      expect(img?.parentElement?.closest('[aria-hidden="true"]')).toBeNull();
    });

    it.each([
      ['MathML', '<math><mn>2</mn></math>'],
      ['prefixed MathML', '<m:math><m:mn>2</m:mn></m:math>'],
      ['TeX', 'x is \\(x^2\\)'],
      ['dollar TeX', '$$x^2$$'],
      ['a superscript', '10<sup>2</sup>'],
      ['a subscript', 'H<sub>2</sub>O'],
      ['text in another language', '<span lang="es">casa</span>'],
      ['a list', '<ul><li>one</li><li>two</li></ul>'],
      [
        'content its parent hides and it shows',
        '<p style="visibility: hidden">a<b style="visibility: visible">b</b></p>',
      ],
      ['a table', '<table><tbody><tr><td>1</td></tr></tbody></table>'],
      ['a link', '<a href="https://example.com">more</a>'],
      ['an image without alt text', 'cat <img src="a.png">'],
      ['authored ARIA', '<span role="img" aria-label="cat">:3</span>'],
      ['no readable text', '<p></p>'],
    ])('leaves the label to name the radio for %s', (_case, labelHtml) => {
      const row = mountHtml(labelHtml);
      expect(radioName(row)).toBeNull();
      expect(row.querySelector('[data-tts-read]')).toBeNull();
    });
  }
);

describe('ChoiceRow — CSS state classes', () => {
  it('applies is-selected and pie-choice-selected when isSelected=true', () => {
    const target = mountRow({ ...BASE, isSelected: true });
    const row = target.querySelector('.pie-choice') as HTMLElement;
    expect(row.classList.contains('is-selected')).toBe(true);
    expect(row.classList.contains('pie-choice-selected')).toBe(true);
  });

  it('does not apply selected classes when isSelected=false', () => {
    const target = mountRow({ ...BASE, isSelected: false });
    const row = target.querySelector('.pie-choice') as HTMLElement;
    expect(row.classList.contains('is-selected')).toBe(false);
  });

  it('applies choice-correct and pie-choice-correct when correctness=correct', () => {
    const target = mountRow({ ...BASE, correctness: 'correct' });
    const row = target.querySelector('.pie-choice') as HTMLElement;
    expect(row.classList.contains('choice-correct')).toBe(true);
    expect(row.classList.contains('pie-choice-correct')).toBe(true);
  });

  it('applies choice-incorrect and pie-choice-incorrect when correctness=incorrect', () => {
    const target = mountRow({ ...BASE, correctness: 'incorrect' });
    const row = target.querySelector('.pie-choice') as HTMLElement;
    expect(row.classList.contains('choice-incorrect')).toBe(true);
    expect(row.classList.contains('pie-choice-incorrect')).toBe(true);
  });

  it('applies no correctness class when correctness=undefined', () => {
    const target = mountRow({ ...BASE });
    const row = target.querySelector('.pie-choice') as HTMLElement;
    expect(row.classList.contains('choice-correct')).toBe(false);
    expect(row.classList.contains('choice-incorrect')).toBe(false);
  });
});

describe('ChoiceRow — feedback badge', () => {
  it('renders no badge outside evaluate mode', () => {
    const target = mountRow({ ...BASE, isEvaluateMode: false, correctness: 'correct' });
    expect(target.querySelector('.pie-choice-feedback-badge')).toBeNull();
  });

  it('renders no badge in evaluate mode when correctness is undefined', () => {
    const target = mountRow({ ...BASE, isEvaluateMode: true, correctness: undefined });
    expect(target.querySelector('.pie-choice-feedback-badge')).toBeNull();
  });

  it('renders ✓ badge with pie-choice-feedback-correct in evaluate mode when correct', () => {
    const target = mountRow({ ...BASE, isEvaluateMode: true, correctness: 'correct' });
    const badge = target.querySelector('.pie-choice-feedback-badge') as HTMLElement;
    expect(badge).not.toBeNull();
    expect(badge.classList.contains('pie-choice-feedback-correct')).toBe(true);
    expect(badge.textContent?.trim()).toBe('✓');
  });

  it('renders ✕ badge with pie-choice-feedback-incorrect in evaluate mode when incorrect', () => {
    const target = mountRow({ ...BASE, isEvaluateMode: true, correctness: 'incorrect' });
    const badge = target.querySelector('.pie-choice-feedback-badge') as HTMLElement;
    expect(badge).not.toBeNull();
    expect(badge.classList.contains('pie-choice-feedback-incorrect')).toBe(true);
    expect(badge.textContent?.trim()).toBe('✕');
  });

  it('badge has aria-hidden=true', () => {
    const target = mountRow({ ...BASE, isEvaluateMode: true, correctness: 'correct' });
    const badge = target.querySelector('.pie-choice-feedback-badge') as HTMLElement;
    expect(badge.getAttribute('aria-hidden')).toBe('true');
  });
});
