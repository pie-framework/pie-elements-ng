import React from 'react';
import { beforeAll, describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { ThemeProvider } from '@mui/material/styles';
import { defaultTheme } from '@pie-lib/test-utils';
import { loadLocale } from '@pie-element/shared-i18n';
import { Choices } from '../choices';

vi.mock('../choice', () => ({
  __esModule: true,
  default: ({ label, id, selectedItem, onSelectClick }: any) => (
    <div
      data-testid={`choice-${id}`}
      data-selected-item={selectedItem ? JSON.stringify(selectedItem) : undefined}
      data-has-onselectclick={typeof onSelectClick === 'function' ? 'true' : 'false'}
    >
      {label}
    </div>
  ),
  ChoiceType: {},
}));
vi.mock('../droppable-placeholder', () => ({
  __esModule: true,
  default: ({ children, id, labelId, ariaLabel, selectedItem, onPlacementClick }: any) => (
    <div
      data-testid={`droppable-${id}`}
      data-label-id={labelId}
      data-aria-label={ariaLabel}
      data-selected-item={selectedItem ? JSON.stringify(selectedItem) : undefined}
      data-has-onplacementclick={typeof onPlacementClick === 'function' ? 'true' : 'false'}
    >
      {children}
    </div>
  ),
}));
vi.mock('@pie-lib/drag', () => ({
  DraggableChoice: (props: any) => <div {...props} />,
  PlaceHolder: ({ children }: any) => <div>{children}</div>,
  uid: {
    withUid: vi.fn((input) => input),
    generateUid: vi.fn().mockReturnValue('1'),
  },
}));

const theme = defaultTheme;

// The components read their catalogs synchronously; the Spanish case needs them resident.
beforeAll(() => loadLocale('es_ES'));

describe('Choices', () => {
  const renderChoices = (extras?: any) => {
    const defaults = {
      classes: {},
      choices: [],
      onDropChoice: vi.fn(),
      onRemoveChoice: vi.fn(),
      id: '1',
      label: 'Category Label',
      grid: { columns: 1, rows: 1 },
    };

    const props = { ...defaults, ...extras };
    return render(
      <ThemeProvider theme={theme}>
        <Choices {...props} />
      </ThemeProvider>,
    );
  };

  // A misspelt validator, such as `PropTypes.boolean`, is undefined: React logs an error on every
  // render and never checks the prop.
  it('declares a validator for every prop', () => {
    for (const [name, validator] of Object.entries(Choices.propTypes)) {
      expect(typeof validator, name).toBe('function');
    }
  });

  describe('rendering', () => {
    it('renders without crashing', () => {
      const { container } = renderChoices();
      expect(container).toBeInTheDocument();
    });

    it('renders when disabled', () => {
      const { container } = renderChoices({ disabled: true });
      expect(container).toBeInTheDocument();
    });

    it('renders choices with their labels', () => {
      renderChoices({
        choices: [
          { id: '1', label: 'Choice One' },
          { id: '2', label: 'Choice Two' },
        ],
      });
      expect(screen.getByTestId('choice-1')).toBeInTheDocument();
      expect(screen.getByTestId('choice-2')).toBeInTheDocument();
      expect(screen.getByText('Choice One')).toBeInTheDocument();
      expect(screen.getByText('Choice Two')).toBeInTheDocument();
    });

    it('does not render empty choices as visible elements', () => {
      const { container } = renderChoices({
        choices: [{ empty: true }, { id: '1', label: 'Visible Choice' }],
      });
      expect(screen.getByText('Visible Choice')).toBeInTheDocument();
      // Empty choice renders as empty div
      expect(container.querySelectorAll('[data-testid^="choice-"]').length).toBe(1);
    });
  });

  describe('choices label', () => {
    it('displays choices label when provided', () => {
      renderChoices({
        model: { choicesLabel: 'Available Choices', categoriesPerRow: 1 },
      });
      expect(screen.getByText('Available Choices')).toBeInTheDocument();
    });

    it('does not display label when choicesLabel is empty', () => {
      renderChoices({
        model: { choicesLabel: '', categoriesPerRow: 1 },
      });
      expect(screen.queryByText('Available Choices')).not.toBeInTheDocument();
    });

    it('names the choices pool by its label', () => {
      renderChoices({
        model: { choicesLabel: 'Available Choices', categoriesPerRow: 1 },
      });
      const labelId = screen.getByTestId('droppable-choices-board').getAttribute('data-label-id') as string;

      expect(document.getElementById(labelId)).toHaveTextContent('Available Choices');
    });

    it('leaves the choices pool unnamed without a label', () => {
      renderChoices({
        model: { choicesLabel: '', categoriesPerRow: 1 },
      });

      expect(screen.getByTestId('droppable-choices-board')).not.toHaveAttribute('data-label-id');
    });
  });

  describe('pool name', () => {
    it('names the pool by default', () => {
      renderChoices({ model: { categoriesPerRow: 1, choicesLabel: '' } });
      expect(screen.getByTestId('droppable-choices-board')).toHaveAttribute('data-aria-label', 'Choices list');
    });

    it('names the pool in the item language', () => {
      renderChoices({ language: 'es_ES', model: { categoriesPerRow: 1, choicesLabel: '' } });
      expect(screen.getByTestId('droppable-choices-board')).toHaveAttribute('data-aria-label', 'Lista de opciones');
    });

    it('leaves the name to an authored choices label', () => {
      renderChoices({ model: { categoriesPerRow: 1, choicesLabel: 'Pick one' } });
      expect(screen.getByTestId('droppable-choices-board')).not.toHaveAttribute('data-aria-label');
    });
  });

  // Row 4 is read where the pool is, after its own label (PIE-1023 review).
  describe('summary', () => {
    it('says how many choices are left before them, and ends after them', () => {
      const { container } = renderChoices({
        model: { categoriesPerRow: 1, choicesLabel: 'Pick one' },
        choices: [{ id: 'a', content: 'A' }, { empty: true }, { id: 'b', content: 'B' }],
        summary: { before: '2 available answer choices.', after: 'End of available answer choices.' },
      });
      const order = Array.from(
        container.querySelectorAll('[id$="-choices-label"], [data-categorize-summary], [data-testid^="choice-"]'),
      ).map((el) => el.getAttribute('data-testid') ?? el.textContent);

      expect(order).toEqual(['Pick one', '2 available answer choices.', 'choice-a', 'choice-b', 'End of available answer choices.']);
    });

    it('says nothing without a summary', () => {
      const { container } = renderChoices({ choices: [{ id: 'a', content: 'A' }] });

      expect(container.querySelector('[data-categorize-summary]')).toBeNull();
    });
  });

  describe('selection props', () => {
    it('threads selectedItem, onSelectClick, and onPlacementClick to the pool droppable and each choice', () => {
      const selectedItem = { id: '1', type: 'choice' };
      const onSelectClick = vi.fn();
      const onPlacementClick = vi.fn();

      renderChoices({
        choices: [{ id: '1', label: 'Choice One' }],
        selectedItem,
        onSelectClick,
        onPlacementClick,
      });

      const droppable = screen.getByTestId('droppable-choices-board');
      expect(droppable).toHaveAttribute('data-selected-item', JSON.stringify(selectedItem));
      expect(droppable).toHaveAttribute('data-has-onplacementclick', 'true');

      const choice = screen.getByTestId('choice-1');
      expect(choice).toHaveAttribute('data-selected-item', JSON.stringify(selectedItem));
      expect(choice).toHaveAttribute('data-has-onselectclick', 'true');
    });
  });
});
