import React from 'react';
import { beforeAll, describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { ThemeProvider } from '@mui/material/styles';
import { defaultTheme } from '@pie-lib/test-utils';
import { loadLocale } from '@pie-element/shared-i18n';

// Konva draws on a canvas, which happy-dom lacks; the keyboard focusables render outside it. The
// layer stands in for Konva's with a bare canvas element.
vi.mock('react-konva', () => ({
  Stage: ({ children }: any) => <div>{children}</div>,
  Layer: React.forwardRef(({ children }: { children?: React.ReactNode }, ref) => {
    const canvas = React.useRef<HTMLCanvasElement>(null);
    React.useImperativeHandle(ref, () => ({ getNativeCanvasElement: () => canvas.current }));
    return (
      <div>
        <canvas ref={canvas} />
        {children}
      </div>
    );
  }),
}));
// The canvas shapes record the evaluate text their tooltip shows.
const tooltips = vi.hoisted(() => new Map<string, string | null>());
const recordTooltip = vi.hoisted(() => (props: { id: string; evaluateText: string | null }) => {
  tooltips.set(props.id, props.evaluateText);
  return null;
});
vi.mock('../rectangle.js', () => ({ default: recordTooltip }));
vi.mock('../polygon.js', () => ({ default: recordTooltip }));
vi.mock('../circle.js', () => ({ default: recordTooltip }));

const { Container } = await import('../container');

const theme = defaultTheme;

// The container reads its catalog synchronously; the Spanish cases need it resident.
beforeAll(() => loadLocale('es_ES'));

const shapes = {
  rectangles: [
    { id: '1', x: 0, y: 0, width: 10, height: 10, ariaLabel: 'Left wing' },
    { id: '3', x: 20, y: 0, width: 10, height: 10 },
  ],
  circles: [{ id: '2', x: 40, y: 0, radius: 5, ariaLabel: '  ' }],
};

const renderContainer = (extras?: any) =>
  render(
    <ThemeProvider theme={theme}>
      <Container
        dimensions={{ width: 100, height: 100 }}
        disabled={false}
        hotspotColor="rgba(0, 0, 0, 0.2)"
        imageUrl="plane.png"
        isEvaluateMode={false}
        onSelectChoice={vi.fn()}
        outlineColor="blue"
        session={{ answers: [] }}
        shapes={shapes}
        strokeWidth={2}
        {...extras}
      />
    </ThemeProvider>,
  );

describe('Container hotspot focusables', () => {
  it('append an authored name to the position in tab order', () => {
    renderContainer();

    expect(screen.getAllByRole('button').map((button) => button.getAttribute('aria-label'))).toEqual([
      'Hotspot 1 of 3 Left wing',
      'Hotspot 2 of 3',
      'Hotspot 3 of 3',
    ]);
  });

  it('read the authored name from aria_label and aria-label too', () => {
    renderContainer({
      shapes: {
        rectangles: [
          { id: '1', x: 0, y: 0, width: 10, height: 10, aria_label: 'Snake case' },
          { id: '2', x: 20, y: 0, width: 10, height: 10, 'aria-label': 'Kebab case' },
        ],
      },
    });

    expect(screen.getAllByRole('button').map((button) => button.getAttribute('aria-label'))).toEqual([
      'Hotspot 1 of 2 Snake case',
      'Hotspot 2 of 2 Kebab case',
    ]);
  });

  it('name unlabelled shapes in the item language', () => {
    renderContainer({ language: 'es_ES' });

    expect(screen.getByRole('button', { name: 'Zona activa 3 de 3' })).toBeInTheDocument();
  });

  it('toggle a shape with Enter or Space', () => {
    const onSelectChoice = vi.fn();
    renderContainer({ onSelectChoice });
    const shape = screen.getByRole('button', { name: 'Hotspot 3 of 3' });

    fireEvent.keyDown(shape, { key: 'Enter' });
    fireEvent.keyDown(shape, { key: ' ' });

    expect(onSelectChoice).toHaveBeenCalledTimes(2);
    expect(onSelectChoice).toHaveBeenCalledWith({ id: '3', selected: true, selector: 'Keyboard' });
  });

  it('toggle a shape with the click a screen reader sends', () => {
    const onSelectChoice = vi.fn();
    renderContainer({ onSelectChoice });

    fireEvent.click(screen.getByRole('button', { name: 'Hotspot 3 of 3' }));

    expect(onSelectChoice).toHaveBeenCalledTimes(1);
    expect(onSelectChoice).toHaveBeenCalledWith({ id: '3', selected: true, selector: 'Mouse' });
  });

  it('ignore a click when disabled', () => {
    const onSelectChoice = vi.fn();
    renderContainer({ onSelectChoice, disabled: true });

    fireEvent.click(screen.getByRole('button', { name: 'Hotspot 3 of 3' }));

    expect(onSelectChoice).not.toHaveBeenCalled();
  });

  it.each([
    [true, 'true'],
    [false, null],
  ])('with disabled=%s expose aria-disabled %s', (disabled, expected) => {
    renderContainer({ disabled });

    for (const shape of screen.getAllByRole('button')) {
      expect(shape.getAttribute('aria-disabled')).toBe(expected);
    }
  });
});

describe('Container evaluate correctness', () => {
  const evaluated = {
    rectangles: [
      { id: '1', x: 0, y: 0, width: 10, height: 10, correct: true },
      { id: '3', x: 20, y: 0, width: 10, height: 10, correct: false },
      { id: '4', x: 60, y: 0, width: 10, height: 10, correct: false },
    ],
    circles: [{ id: '2', x: 40, y: 0, radius: 5, correct: true }],
  };
  const renderEvaluated = (extras?: any) =>
    renderContainer({
      disabled: true,
      isEvaluateMode: true,
      session: { answers: [{ id: '1' }, { id: '3' }] },
      shapes: evaluated,
      ...extras,
    });

  it('describes each evaluated shape button by its correctness', () => {
    renderEvaluated();

    expect(screen.getByRole('button', { name: 'Hotspot 1 of 4' })).toHaveAccessibleDescription('Correctly selected');
    expect(screen.getByRole('button', { name: 'Hotspot 2 of 4' })).toHaveAccessibleDescription(
      'Should have been selected',
    );
    expect(screen.getByRole('button', { name: 'Hotspot 3 of 4' })).toHaveAccessibleDescription(
      'Should not have been selected',
    );
    expect(screen.getByRole('button', { name: 'Hotspot 4 of 4' })).not.toHaveAttribute('aria-describedby');
  });

  it('describes correctness in the item language', () => {
    renderEvaluated({ language: 'es_ES' });

    expect(screen.getByRole('button', { name: 'Zona activa 1 de 4' })).toHaveAccessibleDescription(
      'Seleccionada correctamente',
    );
    expect(screen.getByRole('button', { name: 'Zona activa 2 de 4' })).toHaveAccessibleDescription('Debía seleccionarse');
    expect(screen.getByRole('button', { name: 'Zona activa 3 de 4' })).toHaveAccessibleDescription(
      'No debía seleccionarse',
    );
  });

  it('shows the same text in the canvas tooltip', () => {
    tooltips.clear();
    renderEvaluated({ language: 'es_ES' });

    expect(Object.fromEntries(tooltips)).toEqual({
      '1': 'Seleccionada correctamente',
      '2': 'Debía seleccionarse',
      '3': 'No debía seleccionarse',
      '4': null,
    });
  });

  it('describes no correctness while gathering', () => {
    renderContainer({ session: { answers: [{ id: '1' }] }, shapes: evaluated });

    for (const button of screen.getAllByRole('button')) {
      expect(button).not.toHaveAttribute('aria-describedby');
    }
  });
});

describe('Container image', () => {
  it('describes the image by its number of hotspots', () => {
    renderContainer();

    expect(screen.getByRole('img', { name: 'Image with 3 hotspots' })).toHaveAttribute('src', 'plane.png');
  });

  it('describes the image in the item language', () => {
    renderContainer({ language: 'es_ES', shapes: { rectangles: [shapes.rectangles[0]] } });

    expect(screen.getByRole('img', { name: 'Imagen con 1 zona activa' })).toBeInTheDocument();
  });

  it('describes the image by its authored alt text', () => {
    renderContainer({ imageAltText: 'A plane seen from above' });

    expect(screen.getByRole('img', { name: 'A plane seen from above' })).toHaveAttribute('src', 'plane.png');
  });

  it('describes the image by its number of hotspots when the alt text is blank', () => {
    renderContainer({ imageAltText: '  ' });

    expect(screen.getByRole('img', { name: 'Image with 3 hotspots' })).toBeInTheDocument();
  });

  it('trims the alt text', () => {
    renderContainer({ imageAltText: '  A plane seen from above ' });

    expect(screen.getByRole('img')).toHaveAttribute('alt', 'A plane seen from above');
  });

  it.each([42, { text: 'A plane' }, null])('describes the image by its number of hotspots when the alt text is %j', (imageAltText) => {
    renderContainer({ imageAltText });

    expect(screen.getByRole('img', { name: 'Image with 3 hotspots' })).toBeInTheDocument();
  });

  it('hides the canvas that redraws the shapes', () => {
    const { container } = renderContainer();

    expect(container.querySelector('canvas')).toHaveAttribute('aria-hidden', 'true');
  });
});

describe('Container image frame', () => {
  // The frame is the image's grandparent. A scheme's tokens go on <body>, which the tree inherits.
  const frame = (vars: Record<string, string>) => {
    for (const [name, value] of Object.entries(vars)) document.body.style.setProperty(name, value);
    const { container, unmount } = renderContainer();
    const style = getComputedStyle(container.querySelector('img')?.parentElement?.parentElement as HTMLElement);
    const colours = { fill: style.backgroundColor, border: style.borderTopColor };
    unmount();
    for (const name of Object.keys(vars)) document.body.style.removeProperty(name);
    return colours;
  };

  // The image's transparent areas, and the hotspot colours authored against them, show this plate.
  it('keeps the image on a white plate under a dark scheme', () => {
    expect(frame({ '--pie-background': '#000066', '--pie-white': '#000066' })).toEqual({
      fill: '#ffffff',
      border: '#ffffff',
    });
  });

  it('keeps the image on a white plate with no scheme', () => {
    expect(frame({})).toEqual({ fill: '#ffffff', border: '#ffffff' });
  });
});
