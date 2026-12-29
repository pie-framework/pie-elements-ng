import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';

// MathJax loads off a CDN and has no bearing on the combobox's semantics.
vi.mock('@pie-element/shared-math-rendering-mathjax', () => ({ renderMath: () => {} }));

const { default: Dropdown } = await import('../dropdown');

const choices = [
  { value: '0', label: 'Jupiter' },
  { value: '1', label: 'Saturn' },
];

const renderDropdown = () => render(<Dropdown id="0" choices={choices} onChange={vi.fn()} />);

describe('Dropdown', () => {
  it('is a collapsed combobox while closed', () => {
    renderDropdown();

    const combobox = screen.getByRole('combobox');
    expect(combobox).toHaveAttribute('aria-expanded', 'false');
    expect(combobox).toHaveAttribute('aria-haspopup', 'listbox');
  });

  it('is an expanded combobox that controls its listbox while open', () => {
    renderDropdown();
    const combobox = screen.getByRole('combobox');

    fireEvent.click(combobox);

    expect(combobox).toHaveAttribute('aria-expanded', 'true');
    const listbox = screen.getByRole('listbox');
    expect(combobox).toHaveAttribute('aria-controls', listbox.id);
  });

  it('collapses again once an option is chosen', () => {
    renderDropdown();
    const combobox = screen.getByRole('combobox');

    fireEvent.click(combobox);
    fireEvent.click(screen.getByRole('option', { name: 'Saturn' }));

    expect(combobox).toHaveAttribute('aria-expanded', 'false');
  });
});

describe('Dropdown ids', () => {
  const ids = () => [...document.querySelectorAll('[id]')].map((el) => el.id);

  it('stay unique when two items render the same response on one page', () => {
    render(<Dropdown id="0" choices={choices} value="0" onChange={vi.fn()} />);
    render(<Dropdown id="0" choices={choices} value="1" onChange={vi.fn()} />);

    expect(new Set(ids()).size).toBe(ids().length);
    const [first, second] = screen.getAllByRole('combobox');
    expect(first).toHaveAccessibleName(expect.stringContaining('Jupiter'));
    expect(second).toHaveAccessibleName(expect.stringContaining('Saturn'));
  });

  it('stay the same across re-renders', () => {
    const { rerender } = render(<Dropdown id="0" choices={choices} onChange={vi.fn()} />);
    const before = ids();

    rerender(<Dropdown id="0" choices={choices} value="1" onChange={vi.fn()} />);

    expect(ids()).toEqual(before);
  });
});

describe('Dropdown name', () => {
  it('is the query before a choice is made', () => {
    renderDropdown();

    expect(screen.getByRole('combobox')).toHaveAccessibleName('Query 1');
  });

  it('is the query followed by the chosen value', () => {
    const { rerender } = renderDropdown();
    const combobox = screen.getByRole('combobox');

    fireEvent.click(combobox);
    fireEvent.click(screen.getByRole('option', { name: 'Saturn' }));
    rerender(<Dropdown id="0" choices={choices} value="1" onChange={vi.fn()} />);

    expect(combobox).toHaveAccessibleName('Query 1 Saturn');
  });

  it('is the query followed by the correct value in show-correct mode', () => {
    render(<Dropdown id="1" choices={choices} value="0" correctValue="Saturn" correct showCorrectAnswer disabled onChange={vi.fn()} />);

    expect(screen.getByRole('combobox')).toHaveAccessibleName('Query 2 Saturn');
  });

  it('is "Query" in a single-query item', () => {
    render(<Dropdown id="0" singleQuery choices={choices} value="0" onChange={vi.fn()} />);

    expect(screen.getByRole('combobox')).toHaveAccessibleName('Query Jupiter');
  });

  it('names the listbox by the query', () => {
    renderDropdown();

    fireEvent.click(screen.getByRole('combobox'));

    expect(screen.getByRole('listbox')).toHaveAccessibleName('Query 1');
  });

  it.each([
    ['en_US', 'Query 2', 'Query'],
    ['es_ES', 'Consulta 2', 'Consulta'],
  ])('follows the %s item language', async (language, numbered, single) => {
    render(<Dropdown id="1" language={language} choices={choices} onChange={vi.fn()} />);
    render(<Dropdown id="0" singleQuery language={language} choices={choices} onChange={vi.fn()} />);

    const [first, second] = screen.getAllByRole('combobox');
    await waitFor(() => expect(first).toHaveAccessibleName(numbered));
    expect(second).toHaveAccessibleName(single);
  });
});

describe('Dropdown combobox styles', () => {
  // The rules emotion emits for the combobox's own class, in source order.
  const rulesFor = (el: Element) => {
    const [cls] = [...el.classList].filter((c) => c.startsWith('css-'));
    const css = [...document.querySelectorAll('style')].map((s) => s.textContent).join('\n');
    return css.split('}').filter((r) => r.includes(`.${cls}`));
  };
  const lastRule = (rules: string[], selector: string) => rules.filter((r) => r.includes(selector)).at(-1);

  it('outlines keyboard focus on Mui-focusVisible, the class ButtonBase sets', () => {
    renderDropdown();
    const rules = rulesFor(screen.getByRole('combobox'));

    expect(lastRule(rules, '.Mui-focusVisible{')).toContain('outline:3px solid var(--pie-tertiary, #146EB3);');
    expect(rules.some((r) => r.includes('.Mui-focused'))).toBe(false);
  });

  it('keeps the focus mark of a menu item inside the item', () => {
    renderDropdown();
    fireEvent.click(screen.getByRole('combobox'));
    const focus = lastRule(rulesFor(screen.getAllByRole('option')[0]), '.Mui-focusVisible{');

    expect(focus).toContain('outline-offset:-1px;');
    expect(focus).toContain('box-shadow:none;');
  });

  it('inks the view-mode answer in the disabled text colour', () => {
    render(<Dropdown id="0" choices={choices} value="0" disabled onChange={vi.fn()} />);
    const rules = rulesFor(screen.getByRole('combobox'));

    expect(lastRule(rules, '.Mui-disabled{color:')).toContain(
      'color:var(--pie-disabled-text, var(--pie-text, #545454));',
    );
  });
});
