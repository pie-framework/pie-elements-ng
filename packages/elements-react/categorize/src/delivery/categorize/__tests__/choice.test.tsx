import React from 'react';
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';
import { ThemeProvider } from '@mui/material/styles';
import { defaultTheme } from '@pie-lib/test-utils';
import { Layout } from '../choice';
import DraggableChoice, { FOCUS_AFTER_DROP_MS } from '../choice';

vi.mock('@pie-lib/render-ui', async (importOriginal) => ({
  // The shipped MUI theme, which test-utils hands the tests, stays real.
  ...(({ pieMuiTheme, PieMuiProvider }: any) => ({ pieMuiTheme, PieMuiProvider }))(await importOriginal()),
  HtmlAndMath: (props: any) => <div>{props.text}</div>,
  color: {
    text: () => '#000',
    background: () => '#fff',
    white: () => '#fff',
    correct: () => '#00ff00',
    incorrect: () => '#ff0000',
    buttonFocusOutline: () => '#3B82F6',
    v: () => (name: string, fallback: string) => `var(--pie-${name}, ${fallback})`,
    defaults: { WHITE: '#ffffff' },
  },
}));

const { renderMath } = vi.hoisted(() => ({ renderMath: vi.fn() }));

vi.mock('@pie-element/shared-math-rendering-mathjax', () => ({ renderMath }));

// Hands back the tab stop it is given, and the instructions it is described by, the way dnd-kit's own
// attributes carry them.
vi.mock('@dnd-kit/core', () => ({
  useDraggable: vi.fn(({ attributes }: any) => ({
    attributes: { tabIndex: attributes?.tabIndex ?? 0, 'aria-describedby': 'drag-instructions' },
    listeners: {},
    setNodeRef: vi.fn(),
    isDragging: false,
  })),
}));

vi.mock('@pie-lib/drag', async (importOriginal) => ({
  ...(({ draggableAttributes, isWebKit, ANSWER_MASKING_ID, ANSWER_MASKING_CONTENT, EliminatedText, withEliminatedText }: any) => ({
    draggableAttributes,
    isWebKit,
    ANSWER_MASKING_ID,
    ANSWER_MASKING_CONTENT,
    EliminatedText,
    withEliminatedText,
  }))(await importOriginal<typeof import('@pie-lib/drag')>()),
  uid: {
    withUid: vi.fn((a) => a),
  },
}));

const theme = defaultTheme;

describe('Layout', () => {
  const renderLayout = (extras?: any) => {
    const defaults = {
      classes: {},
      content: 'Choice Content',
    };
    const props = { ...defaults, ...extras };
    return render(
      <ThemeProvider theme={theme}>
        <Layout {...props} />
      </ThemeProvider>,
    );
  };

  describe('rendering', () => {
    it('renders without crashing', () => {
      const { container } = renderLayout();
      expect(container).toBeInTheDocument();
    });

    it('renders the choice content', () => {
      renderLayout({ content: 'Test Choice Text' });
      expect(screen.getByText('Test Choice Text')).toBeInTheDocument();
    });

    it('renders HTML content', () => {
      renderLayout({ content: '<strong>Bold Text</strong>' });
      expect(screen.getByText('Bold Text')).toBeInTheDocument();
    });
  });

  describe('states', () => {
    it('renders when disabled', () => {
      const { container } = renderLayout({ disabled: true });
      expect(container).toBeInTheDocument();
    });

    it('renders when correct', () => {
      const { container } = renderLayout({ correct: true });
      expect(container).toBeInTheDocument();
    });

    it('renders when incorrect', () => {
      const { container } = renderLayout({ correct: false });
      expect(container).toBeInTheDocument();
    });

    it('renders when dragging', () => {
      const { container } = renderLayout({ isDragging: true });
      expect(container).toBeInTheDocument();
    });

    it('dims the card when selected', () => {
      const { container } = renderLayout({ isSelected: true });

      expect(container.firstChild!.firstChild).toBeInTheDocument();
      // Opacity lives on StyledCard (one level inside ChoiceContainer) so the selection
      // border on ChoiceContainer itself stays fully opaque.
      expect(getComputedStyle(container.firstChild!.firstChild as Element).opacity).toBe('0.5');
    });

    it('shows the blue selection border when selected', () => {
      const { container } = renderLayout({ isSelected: true });

      expect(getComputedStyle(container.firstChild as Element).border).toBe('2px solid #3B82F6');
    });

    it('does not show the blue selection border by default', () => {
      const { container } = renderLayout();

      expect(getComputedStyle(container.firstChild as Element).border).not.toBe('2px solid #3B82F6');
    });

    it('lets a correct/incorrect border take precedence over the selection border', () => {
      const { container } = renderLayout({ isSelected: true, correct: true });

      expect(getComputedStyle(container.firstChild as Element).border).toBe('2px solid #00ff00');
    });

    it('keeps the selection border fully opaque even when the choice is selected and dimmed', () => {
      const { container } = renderLayout({ isSelected: true });

      expect(getComputedStyle(container.firstChild as Element).border).toBe('2px solid #3B82F6');
      expect(getComputedStyle(container.firstChild as Element).opacity).not.toBe('0.5');
      expect(getComputedStyle(container.firstChild!.firstChild as Element).opacity).toBe('0.5');
    });
  });
});

// A choice typesets its own math, so it never depends on the element's mutation observer, which is paused
// during a drag: the pool and the categories key their choices by position, and a choice moving up into
// another's element gets that element's content rewritten with untypeset TeX.
describe('Layout math', () => {
  const layout = (content: string) => (
    <ThemeProvider theme={theme}>
      <Layout content={content} />
    </ThemeProvider>
  );
  const typesetTexts = () => renderMath.mock.calls.map(([el]) => (el as HTMLElement).textContent);

  it('typesets its content when it mounts', () => {
    renderMath.mockClear();
    render(layout('Circle: \\(A = \\pi r^2\\)'));

    expect(typesetTexts()).toEqual(['Circle: \\(A = \\pi r^2\\)']);
  });

  it('typesets the new content when its element is given to another choice', () => {
    const { rerender } = render(layout('Circle: \\(A = \\pi r^2\\)'));
    renderMath.mockClear();

    rerender(layout('Sphere: \\(V = \\frac{4}{3}\\pi r^3\\)'));

    expect(typesetTexts()).toEqual(['Sphere: \\(V = \\frac{4}{3}\\pi r^3\\)']);
  });

  it('does not typeset again when only its state changes', () => {
    const { rerender } = render(layout('Circle: \\(A = \\pi r^2\\)'));
    renderMath.mockClear();

    rerender(
      <ThemeProvider theme={theme}>
        <Layout content={'Circle: \\(A = \\pi r^2\\)'} isDragging isSelected />
      </ThemeProvider>,
    );

    expect(renderMath).not.toHaveBeenCalled();
  });
});

describe('DraggableChoice click-to-select', () => {
  const renderChoice = (extras?: any) => {
    const props = { id: 'c1', content: 'Choice Content', ...extras };

    return render(
      <ThemeProvider theme={theme}>
        <DraggableChoice {...props} />
      </ThemeProvider>,
    );
  };

  const poolDragData = {
    id: 'c1',
    categoryId: undefined,
    choiceIndex: undefined,
    value: 'Choice Content',
    itemType: 'categorize',
    type: 'choice',
  };
  const placedDragData = {
    id: 'c1',
    categoryId: 'cat-1',
    choiceIndex: 0,
    value: 'Choice Content',
    itemType: 'categorize',
    type: 'choice',
  };

  it('selects a pool choice on click when nothing is selected', () => {
    const onSelectClick = vi.fn();
    const { container } = renderChoice({ selectedItem: null, onSelectClick });

    fireEvent.click(container.firstChild as Element);

    expect(onSelectClick).toHaveBeenCalledWith(poolDragData);
  });

  it('toggles off when clicking the already-selected choice', () => {
    const onSelectClick = vi.fn();
    const { container } = renderChoice({ selectedItem: poolDragData, onSelectClick });

    fireEvent.click(container.firstChild as Element);

    expect(onSelectClick).toHaveBeenCalledWith(poolDragData);
  });

  it('toggles off when clicking the already-selected PLACED choice, without letting the click bubble to the enclosing category', () => {
    // For a pool choice, the toggle-off branch and the "nothing selected / pool choice"
    // fallback branch both call onSelectClick(dragData) identically, so a pool-only test can't
    // prove the toggle-off branch exists. For a placed choice (categoryId set), the two
    // branches diverge: without toggle-off, a click on an already-selected placed choice would
    // fall through to the "let it bubble to the enclosing category" branch instead of
    // deselecting. Exercising a placed choice here is what actually makes this branch
    // load-bearing.
    const onSelectClick = vi.fn();
    const onEnclosingClick = vi.fn();
    const { getByTestId } = render(
      <ThemeProvider theme={theme}>
        <div data-testid="category-droppable" onClick={onEnclosingClick}>
          <DraggableChoice
            id="c1"
            content="Choice Content"
            categoryId="cat-1"
            choiceIndex={0}
            selectedItem={placedDragData}
            onSelectClick={onSelectClick}
          />
        </div>
      </ThemeProvider>,
    );

    fireEvent.click(getByTestId('category-droppable').firstChild as Element);

    expect(onSelectClick).toHaveBeenCalledWith(placedDragData);
    expect(onEnclosingClick).not.toHaveBeenCalled();
  });

  it('selects a pool choice even while a different item is selected (pool items are never placement targets)', () => {
    const onSelectClick = vi.fn();
    const { container } = renderChoice({ selectedItem: placedDragData, onSelectClick });

    fireEvent.click(container.firstChild as Element);

    expect(onSelectClick).toHaveBeenCalledWith(poolDragData);
  });

  it('selects a placed choice on click when nothing is selected', () => {
    const onSelectClick = vi.fn();
    const { container } = renderChoice({
      categoryId: 'cat-1',
      choiceIndex: 0,
      selectedItem: null,
      onSelectClick,
    });

    fireEvent.click(container.firstChild as Element);

    expect(onSelectClick).toHaveBeenCalledWith(placedDragData);
  });

  it('lets the click bubble (no selection call) when a different item is selected and this choice is inside a category', () => {
    const onSelectClick = vi.fn();
    const onEnclosingClick = vi.fn();
    const { getByTestId } = render(
      <ThemeProvider theme={theme}>
        <div data-testid="category-droppable" onClick={onEnclosingClick}>
          <DraggableChoice
            id="c1"
            content="Choice Content"
            categoryId="cat-1"
            choiceIndex={0}
            selectedItem={poolDragData}
            onSelectClick={onSelectClick}
          />
        </div>
      </ThemeProvider>,
    );

    fireEvent.click(getByTestId('category-droppable').firstChild as Element);

    expect(onSelectClick).not.toHaveBeenCalled();
    expect(onEnclosingClick).toHaveBeenCalledTimes(1);
  });

  it('stops propagation when it does handle the click, so the enclosing droppable does not also fire', () => {
    const onSelectClick = vi.fn();
    const onEnclosingClick = vi.fn();
    const { getByTestId } = render(
      <ThemeProvider theme={theme}>
        <div data-testid="category-droppable" onClick={onEnclosingClick}>
          <DraggableChoice
            id="c1"
            content="Choice Content"
            categoryId="cat-1"
            choiceIndex={0}
            selectedItem={null}
            onSelectClick={onSelectClick}
          />
        </div>
      </ThemeProvider>,
    );

    fireEvent.click(getByTestId('category-droppable').firstChild as Element);

    expect(onSelectClick).toHaveBeenCalledTimes(1);
    expect(onEnclosingClick).not.toHaveBeenCalled();
  });

  it('does nothing on click when disabled', () => {
    const onSelectClick = vi.fn();
    const { container } = renderChoice({ disabled: true, selectedItem: null, onSelectClick });

    fireEvent.click(container.firstChild as Element);

    expect(onSelectClick).not.toHaveBeenCalled();
  });
});

describe('DraggableChoice tab stop', () => {
  const renderChoice = (extras?: any) =>
    render(
      <ThemeProvider theme={theme}>
        <DraggableChoice id="c1" content="Choice Content" {...extras} />
      </ThemeProvider>,
    );

  it('is a tab stop in the pool while nothing is selected', () => {
    const { container } = renderChoice({ selectedItem: null });

    expect((container.firstChild as Element).getAttribute('tabindex')).toBe('0');
  });

  it('is a tab stop in a category while nothing is selected', () => {
    const { container } = renderChoice({ selectedItem: null, categoryId: 'cat-1', choiceIndex: 0 });

    expect((container.firstChild as Element).getAttribute('tabindex')).toBe('0');
  });

  it('leaves the tab path while a choice is selected, so it runs through the categories and the pool', () => {
    const selection = { id: 'c2', categoryId: undefined, choiceIndex: undefined, type: 'choice' };
    const { container } = renderChoice({ selectedItem: selection, categoryId: 'cat-1', choiceIndex: 0 });

    expect((container.firstChild as Element).getAttribute('tabindex')).toBe('-1');
  });

  it('leaves the tab path while it is the selected choice itself', () => {
    const { container } = renderChoice({
      selectedItem: { id: 'c1', categoryId: undefined, choiceIndex: undefined, type: 'choice' },
    });

    expect((container.firstChild as Element).getAttribute('tabindex')).toBe('-1');
  });

  // In review nothing can be done with a choice, so focus never enters the named category or pool around it.
  it('is no tab stop when disabled, in the pool or in a category', () => {
    const inPool = renderChoice({ selectedItem: null, disabled: true });
    const inCategory = renderChoice({ selectedItem: null, disabled: true, categoryId: 'cat-1', choiceIndex: 0 });

    expect((inPool.container.firstChild as Element).getAttribute('tabindex')).toBe('-1');
    expect((inCategory.container.firstChild as Element).getAttribute('tabindex')).toBe('-1');
  });

  it('is told how to select it while it can be selected', () => {
    const { container } = renderChoice({ selectedItem: null });

    expect(container.firstChild).toHaveAttribute('aria-describedby', 'drag-instructions');
  });

  it('is not told to press ENTER to select when disabled, as it cannot be selected', () => {
    const { container } = renderChoice({ selectedItem: null, disabled: true });

    expect(container.firstChild).not.toHaveAttribute('aria-describedby');
  });

  it('is not told to press ENTER to select when the answer eliminator blocks it', () => {
    const { container } = renderChoice({ selectedItem: null, blocked: true });

    expect(container.firstChild).not.toHaveAttribute('aria-describedby');
  });
});

describe('DraggableChoice focus after a keyboard drop', () => {
  const SAFARI =
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Safari/605.1.15';
  const CHROME =
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36';

  const renderLanded = (userAgent: string) => {
    vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue(userAgent);

    return render(
      <ThemeProvider theme={theme}>
        <DraggableChoice id="c1" content="Choice Content" categoryId="cat-1" choiceIndex={0} shouldFocus={() => true} />
      </ThemeProvider>,
    );
  };

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('takes focus at once outside Safari, as before', () => {
    const { container } = renderLanded(CHROME);

    expect(document.activeElement).toBe(container.firstChild);
  });

  // VoiceOver in Safari often stays on the tile that is gone and says nothing when focus moves at once.
  it('takes focus after FOCUS_AFTER_DROP_MS in Safari', () => {
    vi.useFakeTimers();
    const { container } = renderLanded(SAFARI);

    expect(document.activeElement).not.toBe(container.firstChild);

    act(() => {
      vi.advanceTimersByTime(FOCUS_AFTER_DROP_MS);
    });

    expect(document.activeElement).toBe(container.firstChild);
  });

  it('does not take focus late in Safari once it is gone', () => {
    vi.useFakeTimers();
    const { unmount } = renderLanded(SAFARI);
    const before = document.activeElement;

    unmount();
    act(() => {
      vi.advanceTimersByTime(FOCUS_AFTER_DROP_MS);
    });

    expect(document.activeElement).toBe(before);
  });
});

// The drop zones leave `touch-action` alone so the page scrolls and zooms over them
// (droppable-placeholder.test.tsx); a finger drag holds only because the choice claims the touch.
describe('DraggableChoice touch', () => {
  type TouchCaseProps = { categoryId?: string; choiceIndex?: number; disabled?: boolean };
  const renderChoice = (extras: TouchCaseProps = {}) =>
    render(
      <ThemeProvider theme={theme}>
        <DraggableChoice id="c1" content="Choice Content" {...extras} />
      </ThemeProvider>,
    );

  it('claims a touch for the drag, in the pool and in a category', () => {
    const pool = renderChoice();
    expect(pool.container.firstChild).toHaveStyle({ touchAction: 'none' });

    const placed = renderChoice({ categoryId: 'cat-1', choiceIndex: 0 });
    expect(placed.container.firstChild).toHaveStyle({ touchAction: 'none' });
  });

  it('leaves a touch to the page when disabled, since it cannot be dragged', () => {
    const { container } = renderChoice({ disabled: true });

    expect((container.firstChild as HTMLElement).style.touchAction).toBe('');
  });
});
