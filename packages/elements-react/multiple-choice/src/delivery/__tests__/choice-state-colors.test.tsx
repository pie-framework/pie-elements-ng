import React from 'react';
import { describe, expect, it, vi } from 'vitest';
import { render } from '@testing-library/react';
import { color } from '@pie-lib/render-ui';

import { Choice as ChoiceComponent, choiceBoxStyles } from '../choice';

vi.mock('@pie-element/shared-math-rendering-mathjax', () => ({ renderMath: () => {} }));

// choice.tsx is untyped, so its class declares no props.
const Choice = ChoiceComponent as unknown as React.ComponentType<Record<string, unknown>>;
const boxStyles = choiceBoxStyles as unknown as (props: Record<string, unknown>) => Record<string, any>;

const baseProps = {
  choice: { label: 'London', value: 'a' },
  index: 0,
  choicesLength: 2,
  choiceMode: 'radio',
  displayKey: 'A',
  choicesLayout: 'vertical',
  checked: false,
  disabled: false,
  onChoiceChanged: () => {},
};

const choice = (props: object = {}) => <Choice {...baseProps} {...props} />;

// The state props the answer box is styled from, as Choice passes them for these choice props.
const boxProps = (props: object = {}) => {
  const instance = new (ChoiceComponent as any)({ ...baseProps, ...props });
  return instance.render().props;
};

// happy-dom drops declarations holding color-mix, so read the style object the box is styled with.
const styles = (props: object = {}) => boxStyles(boxProps(props));
const HOVER = '&:hover';
const OWN_CONTROL_HOVER = '&:hover:has(:is(button, a, select, textarea, audio, video, [role="button"]):hover)';
const hover = (props: object = {}) => styles(props)['@media (hover: hover)']?.[HOVER];
// The authored values, which the box carries as custom properties.
const authored = (props: object = {}) => boxProps(props).style as Record<string, string>;

const SELECTED_FILL = color.choiceSelectedBg();
const HOVER_FILL = color.choiceHoverBg();
const SELECTED_OUTLINE = `inset 0 0 0 2px ${color.choiceSelectedOutline()}`;
const HOVER_OUTLINE = color.choiceHoverOutline();
// A value the box carries only while the theme sets the token it names.
const whileSet = (token: string, value: string) => `color-mix(in srgb, ${value} 100%, var(${token}))`;

// The CSS emotion emitted for the elements' own classes.
const emittedRules = (el: Element) => {
  const classes = [...el.classList];
  return [...document.querySelectorAll('style')]
    .map((style) => style.textContent ?? '')
    .join('\n')
    .split('}')
    .filter((rule) => classes.some((name) => rule.includes(`.${name}`)));
};

describe('multiple-choice choice state colours', () => {
  it('read the theme choice fills, falling back to the recessed surface and the text mixed into the page', () => {
    expect(SELECTED_FILL).toMatch(
      /^var\(--pie-choice-selected-bg, color-mix\(in srgb, var\(--pie-text, black\) 12%, var\(--pie-background, #ffffff\)\)\)$/
    );
    expect(HOVER_FILL).toMatch(/^var\(--pie-choice-hover-bg, var\(--pie-background-dark,/);
  });

  it('fill a selected choice with the theme choice fill, in every theme', () => {
    for (const selectedAnswerBackgroundColor of [undefined, 'initial']) {
      expect(styles({ checked: true, selectedAnswerBackgroundColor }).backgroundColor).toBe(SELECTED_FILL);
    }
    expect(styles({ checked: true, disabled: true }).backgroundColor).toBe(SELECTED_FILL);
  });

  it('hover every pickable choice with the theme choice fill when the item authors no hover', () => {
    for (const hoverAnswerBackgroundColor of [undefined, 'initial']) {
      expect(hover({ hoverAnswerBackgroundColor }).backgroundColor).toBe(HOVER_FILL);
    }
  });

  it('fill a selected choice with the authored colour where no theme sets the choice fill', () => {
    const props = { checked: true, selectedAnswerBackgroundColor: 'rgb(182,210,232)' };

    expect(styles(props).backgroundColor).toBe('var(--pie-choice-selected-bg, var(--mc-selected-fill))');
    expect(authored(props)['--mc-selected-fill']).toBe('rgb(182,210,232)');
  });

  it('fill a hovered choice with the authored hover colour where no theme sets the choice fill', () => {
    expect(hover({ hoverAnswerBackgroundColor: '#ffff00' }).backgroundColor).toBe(
      'var(--pie-choice-hover-bg, var(--mc-hover-fill))',
    );
    expect(authored({ hoverAnswerBackgroundColor: '#ffff00' })['--mc-hover-fill']).toBe('#ffff00');
  });

  it('keep a state with an authored stroke and no fill unfilled, unless the theme sets a fill', () => {
    expect(hover({ hoverAnswerStrokeColor: 'red' }).backgroundColor).toBe('var(--pie-choice-hover-bg, transparent)');
    expect(styles({ checked: true, selectedAnswerStrokeColor: 'red' }).backgroundColor).toBe(
      'var(--pie-choice-selected-bg, transparent)',
    );
  });

  // A separate rule, so a browser without :has() drops only the exclusion and keeps the hover.
  it("clear the hover while the pointer is on one of the box's own controls", () => {
    const props = { hoverAnswerStrokeColor: 'red' };

    expect(styles(props)['@media (hover: hover)'][OWN_CONTROL_HOVER]).toEqual({
      backgroundColor: 'transparent',
      boxShadow: 'none',
      outline: 'none',
      color: 'inherit',
      '--mc-state-color': 'initial',
    });
    expect(styles()['@media (hover: hover) and (forced-colors: active)'][OWN_CONTROL_HOVER]).toEqual({
      outline: 'none',
    });
  });

  it('give an answer box only its own class and the last one a marker', () => {
    expect(boxProps().className).toBe('choice');
    expect(boxProps({ checked: true, disabled: true, index: 1 }).className).toBe('choice last');
  });

  it('round the corners only under an authored stroke', () => {
    expect(styles().borderRadius).toBeUndefined();
    expect(styles({ checked: true, selectedAnswerBackgroundColor: 'red' }).borderRadius).toBeUndefined();
    expect(styles({ hoverAnswerStrokeColor: 'red' }).borderRadius).toBe('8px');
  });

  it('show no hover on a selected or disabled choice', () => {
    expect(hover({ checked: true })).toBeUndefined();
    expect(hover({ disabled: true })).toBeUndefined();
    expect(styles({ disabled: true }).cursor).toBeUndefined();
  });

  it("outline a hovered answer dashed in the theme's hover outline, transparent with no theme", () => {
    expect(HOVER_OUTLINE).toBe('var(--pie-choice-hover-outline, transparent)');
    expect(hover()).toMatchObject({ outline: `2px dashed ${HOVER_OUTLINE}`, outlineOffset: '-2px' });
    for (const state of [styles(), styles({ checked: true })]) {
      expect(state.outline).toBeUndefined();
    }
  });

  // A hover outline the theme sets hides the authored stroke; with none, the stroke is the outline.
  it('draw the authored hover stroke unless the theme sets a hover outline', () => {
    const state = hover({ hoverAnswerStrokeColor: 'red' });
    expect(state.outline).toBe(`2px dashed ${HOVER_OUTLINE}`);
    expect(state.boxShadow).toBe(
      'inset 0 0 0 var(--mc-hover-stroke-width) var(--mc-hover-outline-set, var(--mc-hover-stroke))',
    );
    expect(styles()['--mc-hover-outline-set']).toBe(whileSet('--pie-choice-hover-outline', 'transparent'));
  });

  it("paint each state's text in the theme's colour for it, which the label reads", () => {
    expect(color.choiceSelectedColor()).toMatch(/^var\(--pie-choice-selected-color, var\(--pie-text,/);
    expect(color.choiceHoverColor()).toMatch(/^var\(--pie-choice-hover-color, var\(--pie-text,/);
    expect(styles({ checked: true })).toMatchObject({
      color: color.choiceSelectedColor(),
      '--mc-state-color': color.choiceSelectedColor(),
    });
    expect(hover()).toMatchObject({ color: color.choiceHoverColor(), '--mc-state-color': color.choiceHoverColor() });
    expect(styles().color).toBeUndefined();

    const { container } = render(choice());
    const label = container.querySelector('.MuiFormControlLabel-label') as Element;
    expect(emittedRules(label).join('}')).toContain('var(--mc-state-color, var(--pie-text');
    // The answer's text follows the label, so it never keeps the page ink on an inverted fill.
    const text = container.querySelector('.prompt-label') as Element;
    const own = emittedRules(text).filter((rule) => rule.includes('.prompt-label{'));
    expect(own.join('}')).toMatch(/color:inherit ?!important/);
  });

  // An inverted state's text is the page colour, which would vanish on an authored fill or on the page.
  // The authored ink is measured against the authored fill, so a fill the theme sets drops it.
  it("paint the authored fill's ink unless the theme sets the fill, and the theme's text over all", () => {
    const text = (value: string) => ({ color: value, '--mc-state-color': value });

    expect(styles({ checked: true, selectedAnswerBackgroundColor: 'rgb(182,210,232)' })).toMatchObject(
      text(
        'var(--pie-choice-selected-color, var(--mc-selected-fill-set, var(--mc-selected-ink, var(--mc-page-ink))))',
      ),
    );
    expect(styles({ checked: true, selectedAnswerStrokeColor: 'red' })).toMatchObject(text(color.choiceSelectedColor()));
    expect(hover({ hoverAnswerBackgroundColor: '#ffff00' })).toMatchObject(
      text('var(--pie-choice-hover-color, var(--mc-hover-fill-set, var(--mc-hover-ink, var(--mc-page-ink))))'),
    );
    expect(hover({ hoverAnswerStrokeColor: 'blue' })).toMatchObject(text(color.choiceHoverColor()));
    expect(styles()).toMatchObject({
      '--mc-selected-fill-set': whileSet('--pie-choice-selected-bg', 'var(--mc-page-ink)'),
      '--mc-hover-fill-set': whileSet('--pie-choice-hover-bg', 'var(--mc-page-ink)'),
    });
  });

  // The browser parses the colour; without a canvas the page ink stands.
  it('measure black or white against an authored fill', () => {
    const context = { fillStyle: '' };
    const parsed: Record<string, string> = {
      '#000': '#000000',
      '#fff': '#ffffff',
      '#fcfcd3': '#fcfcd3',
      navy: '#000080',
      Canvas: '#ffffff',
      'rgb(0 0 0 / 50%)': 'rgba(0, 0, 0, 0.5)',
    };
    // Like a canvas, ignore a value it cannot parse and keep the last one.
    Object.defineProperty(context, 'fillStyle', {
      get: () => (context as { value?: string }).value ?? '#000000',
      set: (value: string) => {
        if (value in parsed) (context as { value?: string }).value = parsed[value];
      },
    });
    const getContext = vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(context as never);
    try {
      const ink = (selectedAnswerBackgroundColor: string) =>
        authored({ selectedAnswerBackgroundColor })['--mc-selected-ink'];
      expect(ink('#fcfcd3')).toBe('#000');
      expect(ink('navy')).toBe('#fff');
      expect(ink('rgb(0 0 0 / 50%)')).toBeUndefined();
      expect(ink('light-dark(#fff, #000)')).toBeUndefined();
      expect(ink('Canvas')).toBeUndefined();
    } finally {
      getContext.mockRestore();
    }
  });

  // A table rule or a page-coloured box in the answer would vanish on an inverted fill otherwise.
  it("point the content's ink tokens at the state's text and its page tokens at the state's fill", () => {
    const CONTENT = ' :is(.prompt-label, .rationale)';
    const content = (state: Record<string, any>, key: string) => state[`${key}${CONTENT}`];
    const swap = {
      '--pie-text': 'currentColor',
      '--pie-black': 'currentColor',
      '--pie-border': 'currentColor',
      '--pie-background': 'var(--mc-state-fill)',
      '--pie-white': 'var(--mc-state-fill)',
    };

    expect(styles()).toMatchObject({ '--mc-page': color.background(), '--mc-page-ink': color.text() });
    expect(styles({ checked: true })['--mc-state-fill']).toBe(SELECTED_FILL);
    expect(content(styles({ checked: true }), '&')).toMatchObject(swap);
    expect(hover()['--mc-state-fill']).toBe(HOVER_FILL);
    const answerHover = OWN_CONTROL_HOVER.replace(':has(', ':not(:has(').concat(')');
    expect(content(styles()['@media (hover: hover)'], answerHover)).toMatchObject(swap);
    expect(content(styles(), '&')).toBeUndefined();
    // An unfilled state sits on the page, so its content keeps the page.
    expect(styles({ checked: true, selectedAnswerStrokeColor: 'red' })['--mc-state-fill']).toBe(
      'var(--pie-choice-selected-bg, var(--mc-page))',
    );
  });

  it('keep the page surface and ink behind images, tables and drawings in a state', () => {
    const content = styles({ checked: true })['& :is(.prompt-label, .rationale)'];

    expect(content['& :is(table, svg:not(mjx-container svg))']).toEqual({
      backgroundColor: 'var(--mc-page)',
      color: 'var(--mc-page-ink)',
      '--pie-background': 'var(--mc-page)',
      '--pie-white': 'var(--mc-page)',
    });
    expect(content['& img']).toEqual({
      backgroundColor: 'light-dark(var(--mc-page), #fff)',
      color: 'light-dark(var(--mc-page-ink), Canvas)',
    });
  });

  // Forced colours repaint the fills and drop the strokes. Inside the box, so a grid neighbour or a
  // clipping parent does not cut the outline.
  it('restate the selected and hovered states as system-colour outlines under forced colours', () => {
    const forced = styles({ checked: true })['@media (forced-colors: active)'];
    const forcedHover = styles()['@media (hover: hover) and (forced-colors: active)'];

    expect(forced).toEqual({ outline: '3px solid Highlight', outlineOffset: '-3px' });
    expect(styles()['@media (forced-colors: active)']).toEqual({});
    expect(forcedHover[HOVER]).toEqual({ outline: '2px dashed CanvasText', outlineOffset: '-2px' });
    for (const props of [{ checked: true }, { disabled: true }]) {
      expect(styles(props)['@media (hover: hover) and (forced-colors: active)']).toBeUndefined();
    }
  });

  it("draw an authored stroke as an inset shadow, so no width moves the content, in the theme's outline where set", () => {
    const props = {
      selectedAnswerStrokeColor: 'red',
      selectedAnswerStrokeWidth: '3',
      hoverAnswerStrokeColor: 'blue',
      hoverAnswerStrokeWidth: '1',
    };

    expect(styles({ ...props, checked: true }).boxShadow).toBe(
      `inset 0 0 0 var(--mc-selected-stroke-width) var(--pie-choice-selected-outline, var(--mc-selected-stroke)), ${SELECTED_OUTLINE}`,
    );
    expect(hover(props).boxShadow).toBe(
      'inset 0 0 0 var(--mc-hover-stroke-width) var(--mc-hover-outline-set, var(--mc-hover-stroke))',
    );
    expect(authored(props)).toEqual({
      '--mc-selected-stroke': 'red',
      '--mc-selected-stroke-width': '3px',
      '--mc-hover-stroke': 'blue',
      '--mc-hover-stroke-width': '1px',
    });
    for (const state of [styles(props), styles({ ...props, checked: true }), hover(props)]) {
      expect(state.border).toBeUndefined();
      expect(state.padding).toBeUndefined();
    }
  });

  it('take an unset or initial stroke width as 2px, and a border-width keyword as its length', () => {
    const width = (selectedAnswerStrokeWidth?: string) =>
      authored({ selectedAnswerStrokeColor: 'red', selectedAnswerStrokeWidth })['--mc-selected-stroke-width'];

    expect(width(undefined)).toBe('2px');
    expect(width('initial')).toBe('2px');
    expect(width('thick')).toBe('5px');
    expect(width('Thin')).toBe('1px');
    expect(width('0.2em')).toBe('0.2em');
    expect(width('.5')).toBe('.5px');
  });

  // The width sits at the top level of box-shadow, so a list there would add shadows of its own.
  it('take a stroke width that is not a single length as 2px', () => {
    const width = (selectedAnswerStrokeWidth?: unknown) =>
      authored({ selectedAnswerStrokeColor: 'red', selectedAnswerStrokeWidth })['--mc-selected-stroke-width'];

    expect(width('2px red, 0 0 0 100vmax green, inset 0 0 0 2px')).toBe('2px');
    expect(width('50%')).toBe('2px');
    expect(width('var(--x)')).toBe('2px');
    expect(width({ toString: () => '9px' })).toBe('2px');
    expect(width(4)).toBe('4px');
  });

  it('take a colour the browser cannot parse as unset, so the unauthored look applies', () => {
    vi.stubGlobal('CSS', { supports: (property: string, value: string) => property === 'color' && value !== 'yello' });
    try {
      expect(styles({ checked: true, selectedAnswerBackgroundColor: 'yello' }).backgroundColor).toBe(SELECTED_FILL);
      expect(hover({ hoverAnswerBackgroundColor: 'yello' }).backgroundColor).toBe(HOVER_FILL);
      expect(authored({ selectedAnswerBackgroundColor: 'yello', hoverAnswerStrokeColor: 'yello' })).toEqual({});
      expect(authored({ selectedAnswerBackgroundColor: ' red ' })).toEqual({ '--mc-selected-fill': 'red' });
    } finally {
      vi.unstubAllGlobals();
    }
  });

  // On a custom property these would pull a value in from the page around the element.
  it('take a CSS-wide keyword, a substitution or a non-string colour as unset', () => {
    for (const value of [
      'inherit',
      'UNSET',
      'revert-layer',
      'var(--host)',
      'attr(data-x)',
      'v\\61r(--host)',
      'inh\\65rit',
      { a: 1 },
      ['red'],
    ]) {
      expect(authored({ selectedAnswerBackgroundColor: value, hoverAnswerStrokeColor: value })).toEqual({});
    }
  });

  it("outline the selected answer in the theme's selected outline, transparent with no theme", () => {
    expect(color.choiceSelectedOutline()).toBe('var(--pie-choice-selected-outline, transparent)');
    expect(styles({ checked: true }).boxShadow).toBe(SELECTED_OUTLINE);
    expect(styles({ checked: true, selectedAnswerBackgroundColor: 'yellow' }).boxShadow).toBe(SELECTED_OUTLINE);
    expect(styles().boxShadow).toBeUndefined();
    expect(hover().boxShadow).toBeUndefined();
  });

  it('take a blank colour as unset', () => {
    expect(styles({ checked: true, selectedAnswerBackgroundColor: '  ' }).backgroundColor).toBe(SELECTED_FILL);
    expect(styles({ checked: true, selectedAnswerStrokeColor: ' ' }).boxShadow).toBe(SELECTED_OUTLINE);
    expect(authored({ selectedAnswerBackgroundColor: '  ', selectedAnswerStrokeColor: ' ' })).toEqual({});
  });

  // Emotion writes what it interpolates into the rule as is, so a value there could end the rule.
  it('keep authored values out of the stylesheet', () => {
    const value = 'red)} .choice ~ .choice { display: none } .zz{color:(red';
    render(
      choice({
        checked: true,
        selectedAnswerBackgroundColor: value,
        selectedAnswerStrokeColor: value,
        selectedAnswerStrokeWidth: value,
        hoverAnswerBackgroundColor: value,
        hoverAnswerStrokeColor: value,
        hoverAnswerStrokeWidth: value,
      }),
    );
    const css = [...document.querySelectorAll('style')].map((style) => style.textContent ?? '').join('\n');

    expect(css).toContain('var(--mc-selected-fill)');
    expect(css).not.toContain('.zz');
    expect(css).not.toContain('~ .choice');
    expect(css).not.toContain('~.choice');
  });

  it('keep the state props off the DOM', () => {
    const { container } = render(
      choice({
        checked: true,
        disabled: true,
        selectedAnswerBackgroundColor: 'rgb(182,210,232)',
        selectedAnswerStrokeColor: 'red',
        selectedAnswerStrokeWidth: '3',
        hoverAnswerBackgroundColor: '#ffff00',
        hoverAnswerStrokeColor: 'blue',
        hoverAnswerStrokeWidth: '1',
      }),
    );
    const box = container.firstElementChild as HTMLElement;

    expect(box.className).toContain('choice');
    expect([...box.attributes].map((attribute) => attribute.name)).toEqual(['class', 'style']);
    expect(box.style.getPropertyValue('--mc-selected-stroke')).toBe('red');
    expect((box as unknown as Record<string, unknown>).checked).toBeUndefined();
  });

  it('emit the hover as a :hover rule under (hover: hover)', () => {
    const { container } = render(choice());
    const css = [...document.querySelectorAll('style')].map((style) => style.textContent ?? '').join('\n');
    const boxClass = [...(container.firstElementChild as Element).classList].find((name) => name.startsWith('css-'));

    expect(css).toMatch(new RegExp(`@media \\(hover: ?hover\\) ?\\{\\.${boxClass}:hover ?\\{[^}]*background-color:var\\(--pie-choice-hover-bg`));
    expect(css).toMatch(new RegExp(`\\.${boxClass}:hover:has\\(`));
  });

  // The -14px pull-in suits a control before its label; above the control it put the label
  // outside the box.
  it('start the answer inside its box when the selection button is below it', () => {
    const labelStyle = (props: object) => {
      const { container } = render(choice(props));
      return getComputedStyle(container.querySelector('.MuiFormControlLabel-root') as Element);
    };

    expect(labelStyle({}).marginLeft).toBe('-14px');
    // Side by side, -14px reached into the previous answer, so a click there picked this one.
    for (const choicesLayout of ['horizontal', 'grid']) {
      expect(labelStyle({ choicesLayout }).marginLeft).toBe('-10px');
    }
    for (const choicesLayout of ['vertical', 'horizontal', 'grid']) {
      expect(labelStyle({ isSelectionButtonBelow: true, choicesLayout }).marginLeft).toBe('0px');
    }
    // A grid answer centres in its column.
    expect(labelStyle({ isSelectionButtonBelow: true, choicesLayout: 'grid' }).marginRight).toBe('0px');
  });

  // Keeps the control round and its focus ring clear of the forced-colours selected outline.
  it('pull the control below the answer in by 2px', () => {
    const { container } = render(choice({ isSelectionButtonBelow: true }));
    const control = container.querySelector('.MuiRadio-root') as Element;

    expect(getComputedStyle(control).marginLeft).toBe('-2px');
  });

  // Each of these sat over the choice's fill painting --pie-background, which pie-theme publishes
  // opaque, so the fill showed only as a frame in the padding.
  it('paint no background between the choice and its text', () => {
    const { container } = render(choice({ checked: true, selectedAnswerBackgroundColor: 'rgb(182,210,232)' }));
    const label = container.querySelector('.MuiFormControlLabel-root') as Element;
    const layers = [
      container.querySelector('.corespring-radio-button > div'),
      container.querySelector('.checkbox-holder'),
      label,
      label.querySelector('.MuiFormControlLabel-label > span'),
    ];

    for (const layer of layers) {
      expect(layer).not.toBeNull();
      expect(emittedRules(layer as Element).join('}')).not.toMatch(/background/);
    }
  });
});
