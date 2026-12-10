import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { ThemeProvider } from '@mui/material/styles';
import { defaultTheme } from '@pie-lib/test-utils';
import { Categories } from '../categories';

vi.mock('../category', () => ({
  __esModule: true,
  default: ({ id, label, labelId, selectedItem, onSelectClick, onPlacementClick, summary }: any) => (
    <div
      data-testid={`category-${id}`}
      data-label-id={labelId}
      data-summary={summary ? summary.before : undefined}
      data-selected-item={selectedItem ? JSON.stringify(selectedItem) : undefined}
      data-has-onselectclick={typeof onSelectClick === 'function' ? 'true' : 'false'}
      data-has-onplacementclick={typeof onPlacementClick === 'function' ? 'true' : 'false'}
    >
      {label}
    </div>
  ),
  CategoryType: {},
}));

vi.mock('../grid-content', () => ({
  __esModule: true,
  default: ({ children, columns }: any) => (
    <div data-testid="grid-content" data-columns={columns}>
      {children}
    </div>
  ),
}));

const theme = defaultTheme;

describe('Categories', () => {
  const renderCategories = (extras?: any) => {
    const defaults = {
      classes: {},
      categories: [{ choices: [], id: '1', label: 'Category One' }],
      onDropChoice: vi.fn(),
      onRemoveChoice: vi.fn(),
      id: '1',
      label: 'Category Label',
      grid: { columns: 1, rows: 1 },
    };

    const props = { ...defaults, ...extras };
    return render(
      <ThemeProvider theme={theme}>
        <Categories {...props} />
      </ThemeProvider>,
    );
  };

  describe('rendering', () => {
    it('renders without crashing', () => {
      const { container } = renderCategories();
      expect(container).toBeInTheDocument();
    });

    it('renders when disabled', () => {
      const { container } = renderCategories({ disabled: true });
      expect(container).toBeInTheDocument();
    });

    it('renders the grid content wrapper', () => {
      renderCategories();
      expect(screen.getByTestId('grid-content')).toBeInTheDocument();
    });
  });

  describe('category labels', () => {
    it('displays category labels', () => {
      renderCategories({
        categories: [
          { id: '1', label: 'First Category', choices: [] },
          { id: '2', label: 'Second Category', choices: [] },
        ],
      });
      // Multiple elements may contain the same text (label + category mock)
      expect(screen.getAllByText('First Category').length).toBeGreaterThan(0);
      expect(screen.getAllByText('Second Category').length).toBeGreaterThan(0);
    });

    it('names each category by its own label', () => {
      renderCategories({
        categories: [
          { id: '1', label: 'First Category', choices: [] },
          { id: '2', label: 'Second Category', choices: [] },
        ],
        model: { categoriesPerRow: 2 },
      });
      const ids = ['1', '2'].map((id) => screen.getByTestId(`category-${id}`).getAttribute('data-label-id') as string);

      expect(new Set(ids).size).toBe(2);
      expect(document.getElementById(ids[0])).toHaveTextContent('First Category');
      expect(document.getElementById(ids[1])).toHaveTextContent('Second Category');
    });
  });

  describe('categories per row', () => {
    it('respects categoriesPerRow setting', () => {
      renderCategories({
        categories: [
          { id: '1', label: 'Cat 1', choices: [] },
          { id: '2', label: 'Cat 2', choices: [] },
        ],
        model: { categoriesPerRow: 2 },
      });
      const grid = screen.getByTestId('grid-content');
      expect(grid).toHaveAttribute('data-columns', '2');
    });
  });

  describe('row labels', () => {
    it('renders row labels when provided', () => {
      renderCategories({
        categories: [{ id: '1', label: 'Category', choices: [] }],
        rowLabels: ['Row 1 Label'],
      });
      expect(screen.getByText('Row 1 Label')).toBeInTheDocument();
    });

    it('does not render row labels when empty', () => {
      renderCategories({
        categories: [{ id: '1', label: 'Category', choices: [] }],
        rowLabels: [],
      });
      expect(screen.queryByText('Row 1 Label')).not.toBeInTheDocument();
    });
  });

  // Each category's summary says its label and its row's, so a screen reader is not read them twice.
  describe('summaries', () => {
    const categories = [
      { id: '1', label: 'Volume', choices: [] },
      { id: '2', label: 'Pitch', choices: [] },
    ];
    const labelOf = (id: string) =>
      document.getElementById(screen.getByTestId(`category-${id}`).getAttribute('data-label-id') as string);

    it('hands each category its summary', () => {
      renderCategories({
        categories,
        model: { categoriesPerRow: 2 },
        summaries: { 1: { before: 'one', saysLabel: true }, 2: { before: 'two', saysLabel: false } },
      });

      expect(screen.getByTestId('category-1')).toHaveAttribute('data-summary', 'one');
      expect(screen.getByTestId('category-2')).toHaveAttribute('data-summary', 'two');
    });

    it('leaves out of the reading a label its summary says, and keeps the one it does not', () => {
      renderCategories({
        categories,
        model: { categoriesPerRow: 2 },
        summaries: { 1: { before: 'one', saysLabel: true }, 2: { before: 'two', saysLabel: false } },
      });

      expect(labelOf('1')).toHaveAttribute('aria-hidden', 'true');
      expect(labelOf('2')).not.toHaveAttribute('aria-hidden');
    });

    it('leaves out of the reading a row label the summaries say', () => {
      renderCategories({
        categories,
        model: { categoriesPerRow: 1 },
        rowLabels: ['Range', 'Unit'],
        rowLabelsSaid: [true, false],
      });

      // The text can sit in a span of its own inside the label (wrapBareFlexText), so what counts is whether it is
      // inside a hidden element.
      expect(screen.getByText('Range').closest('[aria-hidden="true"]')).not.toBeNull();
      expect(screen.getByText('Unit').closest('[aria-hidden]')).toBeNull();
    });

    it('keeps every label in the reading without summaries', () => {
      renderCategories({ categories, model: { categoriesPerRow: 1 }, rowLabels: ['Range', 'Unit'] });

      expect(labelOf('1')).not.toHaveAttribute('aria-hidden');
      expect(screen.getByText('Range')).not.toHaveAttribute('aria-hidden');
    });
  });

  describe('selection props', () => {
    it('threads selectedItem, onSelectClick, and onPlacementClick to each category', () => {
      const selectedItem = { id: 'choice-1', type: 'choice' };
      const onSelectClick = vi.fn();
      const onPlacementClick = vi.fn();

      renderCategories({
        categories: [
          { id: '1', label: 'First Category', choices: [] },
          { id: '2', label: 'Second Category', choices: [] },
        ],
        selectedItem,
        onSelectClick,
        onPlacementClick,
      });

      const category1 = screen.getByTestId('category-1');
      expect(category1).toHaveAttribute('data-selected-item', JSON.stringify(selectedItem));
      expect(category1).toHaveAttribute('data-has-onselectclick', 'true');
      expect(category1).toHaveAttribute('data-has-onplacementclick', 'true');

      const category2 = screen.getByTestId('category-2');
      expect(category2).toHaveAttribute('data-selected-item', JSON.stringify(selectedItem));
      expect(category2).toHaveAttribute('data-has-onselectclick', 'true');
      expect(category2).toHaveAttribute('data-has-onplacementclick', 'true');
    });
  });
});
