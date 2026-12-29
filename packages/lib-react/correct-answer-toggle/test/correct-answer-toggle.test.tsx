import userEvent from '@testing-library/user-event';
import React, { act, useState } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { loadLocale } from '@pie-element/shared-i18n';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CorrectAnswerToggle } from '../src/index';

type ToggleProps = {
  show?: boolean;
  toggled?: boolean;
  onToggle?: (toggled: boolean) => void;
  showMessage?: string;
  hideMessage?: string;
  language?: string;
};

// The component file is untyped; this is the props contract its callers use.
const Toggle = CorrectAnswerToggle as unknown as React.ComponentType<ToggleProps>;

/** The expander shows the toggle at the end of its 300 ms transition. */
const EXPAND_MS = 300;

/** Holds `toggled` the way an element does: in its own state, updated from `onToggle`. */
function ControlledToggle({ show = true, onToggle }: { show?: boolean; onToggle: (next: boolean) => void }) {
  const [toggled, setToggled] = useState(false);
  return (
    <Toggle
      show={show}
      toggled={toggled}
      onToggle={(next) => {
        onToggle(next);
        setToggled(next);
      }}
    />
  );
}

// The rules emotion emits for an element's own class, in source order.
const rulesFor = (el: Element) => {
  const classes = [...el.classList].filter((c) => c.startsWith('css-'));
  const css = [...document.querySelectorAll('style')].map((s) => s.textContent).join('\n');
  return css.split('}').filter((r) => classes.some((c) => r.includes(`.${c}`)));
};

describe('CorrectAnswerToggle', () => {
  let container: HTMLDivElement;
  let root: Root;

  function render(ui: React.ReactElement) {
    act(() => root.render(ui));
    act(() => {
      vi.advanceTimersByTime(EXPAND_MS);
    });
    return container.querySelector('button') as HTMLButtonElement;
  }

  beforeEach(() => {
    (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
    vi.useFakeTimers();
    container = document.createElement('div');
    document.body.append(container);
    root = createRoot(container);
  });

  afterEach(() => {
    act(() => root.unmount());
    container.remove();
    vi.useRealTimers();
  });

  it('is a native button named by its visible label', () => {
    const button = render(<Toggle show onToggle={() => {}} />);

    expect(button.type).toBe('button');
    expect(button.textContent).toBe('Show correct answer');
    // The icons are decorative and hidden; the label must not be.
    expect(button.querySelector('[aria-hidden="true"]:not(svg)')).toBeNull();
  });

  it('reports whether the correct answer is showing through aria-pressed', () => {
    const button = render(<Toggle show toggled={false} onToggle={() => {}} />);
    expect(button.getAttribute('aria-pressed')).toBe('false');

    act(() => root.render(<Toggle show toggled onToggle={() => {}} />));
    expect(button.getAttribute('aria-pressed')).toBe('true');
    expect(button.textContent).toBe('Hide correct answer');
  });

  it('takes Tab focus and switches on Enter and on Space', async () => {
    const onToggle = vi.fn();
    const button = render(<ControlledToggle onToggle={onToggle} />);
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });

    await user.tab();
    expect(document.activeElement).toBe(button);

    await user.keyboard('{Enter}');
    expect(onToggle).toHaveBeenLastCalledWith(true);
    expect(button.getAttribute('aria-pressed')).toBe('true');

    await user.keyboard(' ');
    expect(onToggle).toHaveBeenLastCalledWith(false);
    expect(button.getAttribute('aria-pressed')).toBe('false');
    expect(onToggle).toHaveBeenCalledTimes(2);
  });

  it('keeps the focus mark inside the button', () => {
    const button = render(<Toggle show onToggle={() => {}} />);
    const focus = rulesFor(button).filter((r) => r.includes(':focus-visible{'));

    expect(focus.at(-1)).toContain('outline-offset:-2px;');
    expect(focus.at(-1)).toContain('box-shadow:none;');
  });

  it('switches once per click', async () => {
    const onToggle = vi.fn();
    const button = render(<ControlledToggle onToggle={onToggle} />);
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });

    await user.click(button);
    expect(onToggle.mock.calls).toEqual([[true]]);
  });

  it('is skipped by Tab while hidden', async () => {
    render(<ControlledToggle show={false} onToggle={() => {}} />);
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });

    await user.tab();
    expect(document.activeElement).toBe(document.body);
  });

  describe('labels', () => {
    it('follows the item language once its catalog is loaded', async () => {
      await loadLocale('es-MX');
      const button = render(<Toggle show language="es-MX" onToggle={() => {}} />);
      expect(button.textContent).toBe('Mostrar respuesta correcta');
    });

    it('labels each toggle in its own item language', async () => {
      await loadLocale('es');
      render(
        <>
          <Toggle show language="es" onToggle={() => {}} />
          <Toggle show onToggle={() => {}} />
        </>
      );
      const labels = [...container.querySelectorAll('button')].map((b) => b.textContent);
      expect(labels).toEqual(['Mostrar respuesta correcta', 'Show correct answer']);
    });

    it('names the locale its label is served in on its root', async () => {
      await loadLocale('es-MX');
      const spanish = render(<Toggle show language="es-MX" onToggle={() => {}} />);
      const root = (button: HTMLElement) => button.closest('[lang]');
      expect(root(spanish)?.getAttribute('lang')).toBe('es');

      // Nothing ships Hebrew, so the label is English and the root says so.
      const english = render(<Toggle show language="he" onToggle={() => {}} />);
      expect(english.textContent).toBe('Show correct answer');
      expect(root(english)?.getAttribute('lang')).toBe('en-US');
      expect(root(english)?.getAttribute('dir')).toBe('ltr');
    });

    it('prefers labels the caller passes', () => {
      const button = render(<Toggle show showMessage="Reveal" language="es" onToggle={() => {}} />);
      expect(button.textContent).toBe('Reveal');
    });
  });
});
