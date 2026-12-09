import { describe, it, expect, afterEach } from 'vitest';
import { mount, unmount, flushSync } from 'svelte';
import ClozeMarker from './ClozeMarker.svelte';

const BASE = {
  blankWidth: '8rem',
  blankBorderWidth: '2px',
  ariaLabel: 'Selected answer',
};

const mounts: Array<{ target: HTMLElement; component: ReturnType<typeof mount> }> = [];

function mountSlot(props: Record<string, unknown>) {
  const target = document.createElement('div');
  document.body.appendChild(target);
  const component = mount(ClozeMarker, { target, props });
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

describe('ClozeMarker — ARIA contract', () => {
  it('renders a span with role=status', () => {
    const target = mountSlot({ ...BASE });
    const span = target.querySelector('.pie-blank-slot') as HTMLElement;
    expect(span.getAttribute('role')).toBe('status');
  });

  it('has aria-live=polite and aria-atomic=true', () => {
    const target = mountSlot({ ...BASE });
    const span = target.querySelector('.pie-blank-slot') as HTMLElement;
    expect(span.getAttribute('aria-live')).toBe('polite');
    expect(span.getAttribute('aria-atomic')).toBe('true');
  });

  it('forwards ariaLabel to aria-label', () => {
    const target = mountSlot({ ...BASE, ariaLabel: 'Your answer' });
    const span = target.querySelector('.pie-blank-slot') as HTMLElement;
    expect(span.getAttribute('aria-label')).toBe('Your answer');
  });
});

describe('ClozeMarker — layout props', () => {
  it('applies blankWidth and blankBorderWidth as inline styles', () => {
    const target = mountSlot({ ...BASE, blankWidth: '10rem', blankBorderWidth: '4px' });
    const span = target.querySelector('.pie-blank-slot') as HTMLElement;
    expect(span.style.width).toBe('10rem');
    expect(span.style.borderBottomWidth).toBe('4px');
  });

  it('applies standalone classes when isStandalone=true', () => {
    const target = mountSlot({ ...BASE, isStandalone: true });
    const span = target.querySelector('.pie-blank-slot') as HTMLElement;
    expect(span.classList.contains('cloze-marker-standalone')).toBe(true);
    expect(span.classList.contains('pie-blank-slot-standalone')).toBe(true);
  });

  it('does not apply standalone classes when isStandalone=false', () => {
    const target = mountSlot({ ...BASE, isStandalone: false });
    const span = target.querySelector('.pie-blank-slot') as HTMLElement;
    expect(span.classList.contains('cloze-marker-standalone')).toBe(false);
  });
});

describe('ClozeMarker — content modes', () => {
  it('renders empty placeholder when no choice is set', () => {
    const target = mountSlot({ ...BASE });
    expect(target.querySelector('.cloze-marker-empty')).not.toBeNull();
    expect(target.querySelector('.pie-blank-value')).toBeNull();
    expect(target.querySelector('img')).toBeNull();
  });

  it('announces "(blank)" to screen readers when no choice is set', () => {
    const target = mountSlot({ ...BASE });
    const empty = target.querySelector('.cloze-marker-empty') as HTMLElement;
    expect(empty.querySelector('.sr-only')?.textContent).toBe('(blank)');
  });

  it('does not render the "(blank)" sr-only text once a choice is set', () => {
    const target = mountSlot({ ...BASE, displayChoiceLabelHtml: '<p>Look</p>' });
    expect(target.querySelector('.cloze-marker-empty')).toBeNull();
  });

  // Read-aloud skips the sr-only text, so without a pause it read the sentence
  // straight through the blank (PIE-1778).
  it('asks read-aloud to pause at the blank while no choice is set', () => {
    const target = mountSlot({ ...BASE });
    const span = target.querySelector('.pie-blank-slot') as HTMLElement;
    expect(span.getAttribute('data-tts-break-ms')).toBe('600');
  });

  it('asks for no pause once a text choice fills the blank', () => {
    const target = mountSlot({ ...BASE, displayChoiceLabelHtml: '<p>Look</p>' });
    const span = target.querySelector('.pie-blank-slot') as HTMLElement;
    expect(span.hasAttribute('data-tts-break-ms')).toBe(false);
  });

  // Read-aloud speaks no image, so a blank filled with one still has nothing to say.
  it('keeps the pause while the choice filling the blank has no text', () => {
    const image = mountSlot({
      ...BASE,
      choiceMode: 'image',
      displayChoice: { imageUrl: 'https://example.com/cat.png', imageAlt: 'A cat' },
    });
    const imageLabel = mountSlot({
      ...BASE,
      displayChoiceLabelHtml: '<p><img src="https://example.com/cat.png" alt="A cat"></p>',
    });
    for (const target of [image, imageLabel]) {
      const span = target.querySelector('.pie-blank-slot') as HTMLElement;
      expect(span.getAttribute('data-tts-break-ms')).toBe('600');
    }
  });

  it('keeps the pause while the label text is hidden from read-aloud', () => {
    const labels = [
      '<img src="https://example.com/dog.png" alt=""><span class="sr-only">dog</span>',
      '<span aria-hidden="true">dog</span>',
      '<p>&#xa0;&ensp;</p>',
      '<img src="https://example.com/cat.png" alt="cats > dogs">',
    ];
    for (const displayChoiceLabelHtml of labels) {
      const span = mountSlot({ ...BASE, displayChoiceLabelHtml }).querySelector(
        '.pie-blank-slot'
      ) as HTMLElement;
      expect(span.getAttribute('data-tts-break-ms'), displayChoiceLabelHtml).toBe('600');
    }
  });

  it('asks for no pause when the label reads a screen-reader alternate in place of its shown text', () => {
    const target = mountSlot({
      ...BASE,
      displayChoiceLabelHtml:
        '<span aria-hidden="true">½</span><span class="sr-only">one half</span>',
    });
    const span = target.querySelector('.pie-blank-slot') as HTMLElement;
    expect(span.hasAttribute('data-tts-break-ms')).toBe(false);
  });

  // iPad Safari paints no ::highlight() ranges on text that is an anonymous flex item.
  it('keeps bare answer text off the inline-flex value box, in the answer and its copies', () => {
    const target = mountSlot({
      ...BASE,
      choices: [{ labelHtml: 'teapot' }, { labelHtml: 'freezer' }],
      displayChoiceLabelHtml: 'teapot',
    });
    const values = [...target.querySelectorAll('.pie-blank-value')];
    expect(values.map((v) => v.textContent)).toEqual(['teapot', 'teapot', 'freezer']);
    for (const value of values) {
      const direct = [...value.childNodes].filter(
        (n) => n.nodeType === Node.TEXT_NODE && n.textContent?.trim()
      );
      expect(direct).toEqual([]);
    }
  });

  it('renders text value when displayChoiceLabelHtml is set', () => {
    const target = mountSlot({ ...BASE, displayChoiceLabelHtml: '<p>Look</p>' });
    expect(target.querySelector('.pie-blank-value')).not.toBeNull();
    expect(target.querySelector('.cloze-marker-empty')).toBeNull();
  });

  it('renders image when choiceMode=image and displayChoice has imageUrl', () => {
    const target = mountSlot({
      ...BASE,
      choiceMode: 'image',
      displayChoice: { imageUrl: 'https://example.com/cat.png', imageAlt: 'A cat' },
    });
    const img = target.querySelector('img.pie-blank-image') as HTMLImageElement;
    expect(img).not.toBeNull();
    expect(img.alt).toBe('A cat');
    expect(target.querySelector('.cloze-marker-empty')).toBeNull();
  });

  it('falls back to empty placeholder when choiceMode=image but imageUrl is missing', () => {
    const target = mountSlot({
      ...BASE,
      choiceMode: 'image',
      displayChoice: { imageUrl: undefined },
    });
    expect(target.querySelector('.cloze-marker-empty')).not.toBeNull();
    expect(target.querySelector('img')).toBeNull();
  });

  it('uses fallback alt text when imageAlt is not provided', () => {
    const target = mountSlot({
      ...BASE,
      choiceMode: 'image',
      displayChoice: { imageUrl: 'https://example.com/img.png' },
    });
    const img = target.querySelector('img') as HTMLImageElement;
    expect(img.alt).toBe('Selected answer image');
  });

  it('prefers image over text when both choiceMode=image and displayChoiceLabelHtml are set', () => {
    const target = mountSlot({
      ...BASE,
      choiceMode: 'image',
      displayChoice: { imageUrl: 'https://example.com/img.png', imageAlt: 'Cat' },
      displayChoiceLabelHtml: '<p>Look</p>',
    });
    expect(target.querySelector('img')).not.toBeNull();
    expect(target.querySelector('.pie-blank-value')).toBeNull();
  });
});

describe('ClozeMarker — reserved size', () => {
  const sizers = (target: HTMLElement) =>
    target.querySelector('.pie-blank-sizers') as HTMLElement | null;
  const copies = (target: HTMLElement) => [...(sizers(target)?.children ?? [])];

  it('holds a hidden copy of every text choice beside the empty placeholder', () => {
    const target = mountSlot({
      ...BASE,
      choices: [{ labelHtml: '<p>brown</p>' }, { labelHtml: '<p>ran</p>' }],
    });
    const slot = target.querySelector('.pie-blank-slot') as HTMLElement;
    expect(slot.firstElementChild?.classList.contains('cloze-marker-empty')).toBe(true);
    expect(sizers(target)?.getAttribute('aria-hidden')).toBe('true');
    expect(copies(target).map((c) => c.textContent)).toEqual(['brown', 'ran']);
  });

  it('keeps the answer first, ahead of the copies', () => {
    const target = mountSlot({
      ...BASE,
      choices: [{ labelHtml: '<p>brown</p>' }, { labelHtml: '<p>ran</p>' }],
      displayChoiceLabelHtml: '<p>ran</p>',
    });
    const slot = target.querySelector('.pie-blank-slot') as HTMLElement;
    expect(slot.firstElementChild?.matches('.pie-blank-value')).toBe(true);
    expect(slot.lastElementChild).toBe(sizers(target));
  });

  it('copies image choices as images with no alt text', () => {
    const target = mountSlot({
      ...BASE,
      choiceMode: 'image',
      choices: [
        { imageUrl: 'https://example.com/a.png', imageAlt: 'A cat' },
        { labelHtml: '<p>dog</p>' },
      ],
    });
    const [img, text] = copies(target);
    expect(img.matches('img.pie-blank-image')).toBe(true);
    expect(img.getAttribute('alt')).toBe('');
    expect(text.textContent).toBe('dog');
  });

  it('copies no choice that has nothing to show', () => {
    const target = mountSlot({ ...BASE, choiceMode: 'text', choices: [{ imageUrl: 'a.png' }] });
    expect(sizers(target)).toBeNull();
  });
});
