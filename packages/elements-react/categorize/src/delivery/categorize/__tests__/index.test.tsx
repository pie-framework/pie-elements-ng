import React from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render } from '@testing-library/react';
import { ThemeProvider } from '@mui/material/styles';
import { defaultTheme } from '@pie-lib/test-utils';
import { restrictToWindowEdges } from '@dnd-kit/modifiers';
import { createDragCollision } from '@pie-lib/drag';
import { Categorize } from '../index';
import CategorizeProvider from '../index';
import { closestDroppableKeyboardCoordinates } from '../keyboard-coordinates';
import { categoriesFirst } from '../collision-detection';
import { moveChoiceToCategory, removeChoiceFromCategory } from '@pie-lib/categorize';

let capturedDragProviderProps: any;
let capturedCategoriesProps: any;
let capturedChoicesProps: any;

const { dragCollision } = vi.hoisted(() => ({
  dragCollision: { collisionDetection: () => [], modifiers: [], lastPointer: () => null, reset: () => {} },
}));

vi.mock('@pie-lib/drag', () => ({
  uid: {
    withUid: vi.fn((a) => a),
    Provider: ({ children }: any) => <div>{children}</div>,
    generateId: vi.fn().mockReturnValue('1'),
  },
  withDragContext: vi.fn((n) => n),
  DragProvider: (props: any) => {
    capturedDragProviderProps = props;
    return <div>{props.children}</div>;
  },
  createDragCollision: vi.fn(() => dragCollision),
  DragPreviewOverlay: ({ children }: any) => <div>{children}</div>,
  placedAnswerMaskingId: (...where: unknown[]) => `placed:${where.join(':')}`,
  LiveAnnouncer: ({ announcement }: any) => <div role="status">{announcement?.text}</div>,
  nextAnnouncement: (text: string) => ({ id: Math.random(), text }),
}));

vi.mock('@dnd-kit/core', () => ({
  useSensor: vi.fn(),
  useSensors: vi.fn(() => []),
  PointerSensor: vi.fn(),
}));

vi.mock('../categories', () => ({
  __esModule: true,
  default: (props: any) => {
    capturedCategoriesProps = props;
    return <div {...props} />;
  },
}));
vi.mock('../choices', () => ({
  __esModule: true,
  default: (props: any) => {
    capturedChoicesProps = props;
    return <div data-testid="choices-pool" {...props} />;
  },
}));
vi.mock('../choice', () => ({
  __esModule: true,
  default: (props: any) => <div {...props} />,
}));
vi.mock('@pie-lib/correct-answer-toggle', () => ({
  __esModule: true,
  default: (props: any) => <div {...props} />,
}));
vi.mock('@pie-lib/categorize', () => ({
  buildState: vi.fn(() => ({})),
  removeChoiceFromCategory: vi.fn(() => []),
  moveChoiceToCategory: vi.fn(() => []),
}));
vi.mock('@pie-lib/config-ui', () => ({
  AlertDialog: (props: any) => <div {...props} />,
}));
// `DragPreviewWrapper` (defined inside `index.tsx` itself, so it can't be mocked via
// `../categories`/`../choice`-style sibling mocks) calls `renderMath` unconditionally from
// `componentDidMount` whenever it mounts inside `<DragPreviewOverlay>` — which the "provider
// DragProvider wiring" tests below do via a real `<CategorizeProvider>` render. The jest
// source's equivalent real `@pie-lib/math-rendering` is a synchronous, jsdom-safe, locally
// bundled MathJax build, so pie-elements' test never needed to mock it. The ng package
// swaps that dependency for `@pie-element/shared-math-rendering-mathjax`, which lazily
// injects a `<script src="https://cdn.jsdelivr.net/...">` tag to load MathJax from a CDN —
// happy-dom refuses to execute injected script tags, so the resulting rejected promise
// would otherwise surface as an unhandled rejection on every real-provider render. Nothing
// in this suite asserts on math rendering, so stub it out.
vi.mock('@pie-element/shared-math-rendering-mathjax', () => ({
  renderMath: vi.fn(),
}));
vi.mock('@pie-lib/render-ui', async (importOriginal) => {
  const React = require('react');
  // The shipped MUI theme, which test-utils hands the tests, stays real.
  const { pieMuiTheme, PieMuiProvider }: any = await importOriginal();
  const UiLayout = React.forwardRef((props: any, ref: any) => <div ref={ref} {...props} />);
  UiLayout.displayName = 'UiLayout';

  // The ng `index.tsx` does its own ESM/CJS interop and unconditionally reads a `default`
  // property off this module's namespace (to cope with real @pie-lib/render-ui sometimes
  // exposing its exports under `default` depending on how it was built). Vitest's mocked
  // ESM module objects throw when an undeclared export is accessed (unlike jest, which just
  // returns `undefined`), so `default` must be present here even though nothing in these
  // tests exercises the fallback path it exists for.
  const exportsObj = {
    Collapsible: ({ children }: any) => <div>{children}</div>,
    Feedback: (props: any) => <div {...props} />,
    UiLayout,
    hasText: vi.fn(() => false),
    hasMedia: vi.fn(() => false),
    PreviewPrompt: (props: any) => <div {...props} />,
    createUniqueId: (prefix: string) => `${prefix}-test`,
    pieMuiTheme,
    PieMuiProvider,
    color: {
      text: () => '#000',
      background: () => '#fff',
      white: () => '#fff',
      correct: () => '#00ff00',
      incorrect: () => '#ff0000',
    },
  };

  return { ...exportsObj, default: exportsObj };
});

const theme = defaultTheme;

describe('categorize', () => {
  const defaultProps = {
    classes: {},
    session: {
      answers: [],
    },
    model: {
      choices: [],
      categories: [],
    },
  };
  let onAnswersChange: any;
  let onShowCorrectToggle: any;

  beforeEach(() => {
    onAnswersChange = vi.fn();
    onShowCorrectToggle = vi.fn();
  });

  const renderCategorize = (extras?: any) => {
    const defaults = {
      ...defaultProps,
      onAnswersChange,
      onShowCorrectToggle,
    };
    const props = { ...defaults, ...extras };

    return render(
      <ThemeProvider theme={theme}>
        <Categorize {...props} />
      </ThemeProvider>,
    );
  };

  describe('renders', () => {
    it('renders without crashing', () => {
      const { container } = renderCategorize();
      expect(container).toBeInTheDocument();
    });

    it('renders with feedback', () => {
      const { container } = renderCategorize({
        model: {
          ...defaultProps.model,
          correctness: 'correct',
          feedback: {
            correct: {
              type: 'default',
              default: 'Correct',
            },
            incorrect: {
              type: 'default',
              default: 'Incorrect',
            },
            partial: {
              type: 'default',
              default: 'Nearly',
            },
          },
        },
      });
      expect(container).toBeInTheDocument();
    });

    it('renders when incorrect', () => {
      const { container } = renderCategorize({ incorrect: true });
      expect(container).toBeInTheDocument();
    });
  });

  // Rows 3 and 4 are read where the boxes are, as a screen reader reads down the page (PIE-1023 review).
  describe('what a screen reader reads', () => {
    const model = {
      categories: [
        { id: 'yes', label: 'Yes' },
        { id: 'no', label: '\\(x\\)' },
      ],
      categoriesPerRow: 2,
      maxChoicesPerCategory: 2,
      rowLabels: [''],
      choices: [{ id: '0', content: 'lists specifics', categoryCount: 1 }],
    };
    const session = { answers: [{ category: 'yes', choices: ['0'] }] };

    it('reads rows 1 and 2 after the prompt, and nothing more', () => {
      const { container } = renderCategorize({ model, session });
      const intro = Array.from(container.querySelectorAll('[data-categorize-intro]'), (el) => el.textContent);

      expect(intro).toEqual([
        'The question has 2 categories, which can each hold up to 2 answer choices. There is 1 answer choice, which cannot be reused.',
        'Use TAB to move between answer choices and categories, ENTER to select/drop, and ESC to cancel.',
      ]);
    });

    it('hands each category its row 3 and the pool its row 4', () => {
      renderCategorize({ model, session });

      expect(capturedCategoriesProps.summaries).toEqual({
        yes: { before: 'Category 1 Yes contains 1 answer choice.', saysLabel: true },
        no: { before: 'Category 2 number 2 contains 0 answer choices.', saysLabel: false },
      });
      expect(capturedCategoriesProps.rowLabelsSaid).toEqual([false]);
      // buildState is stubbed to an empty pool.
      expect(capturedChoicesProps.summary).toEqual({ before: '0 available answer choices.' });
    });

    it('says none of it when the item is not answered here', () => {
      const { container } = renderCategorize({ model: { ...model, disabled: true }, session });

      expect(container.querySelector('[data-categorize-intro]')).toBeNull();
      expect(capturedCategoriesProps.summaries).toBeUndefined();
      expect(capturedCategoriesProps.rowLabelsSaid).toBeUndefined();
      expect(capturedChoicesProps.summary).toBeUndefined();
    });
  });

  describe('choicesPosition', () => {
    const layoutFor = (choicesPosition?: string) => {
      const { container } = renderCategorize({ model: { ...defaultProps.model, choicesPosition } });
      const pool = container.querySelector('[data-testid="choices-pool"]') as HTMLElement;
      const content = pool.parentElement as HTMLElement;

      return { poolComesFirst: content.firstElementChild === pool, flexDirection: content.style.flexDirection };
    };

    it.each([
      ['above', true, 'column'],
      ['below', false, 'column'],
      ['left', true, 'row'],
      ['right', false, 'row'],
      [undefined, true, 'column'],
    ])('puts the pool %s the categories in the DOM, so the tab path follows the layout', (position, first, direction) => {
      expect(layoutFor(position)).toEqual({ poolComesFirst: first, flexDirection: direction });
    });
  });

  describe('provider onDragEnd', () => {
    const createProvider = (extras: any = {}) => {
      const instance: any = new (CategorizeProvider as any)({
        ...defaultProps,
        onAnswersChange: vi.fn(),
        onShowCorrectToggle: vi.fn(),
        resumeMathObserver: vi.fn(),
        eliminatedChoices: [],
        ...extras,
      });

      instance.setState = vi.fn();
      instance.categorizeRef = {
        removeChoice: vi.fn(),
        dropChoice: vi.fn(),
      };

      return instance;
    };

    const dndEvent = ({ activeData, overId, overData }: any) => ({
      active: activeData ? { data: { current: activeData } } : null,
      over: overId || overData ? { id: overId, data: { current: overData } } : null,
    });

    it('removes choice from source when dropped outside valid target', () => {
      const provider = createProvider();
      const event = dndEvent({
        activeData: {
          id: 'c1',
          type: 'choice',
          categoryId: 'cat-1',
          choiceIndex: 0,
          value: 'v1',
          itemType: 'categorize',
        },
      });

      provider.onDragEnd(event);

      expect(provider.categorizeRef.removeChoice).toHaveBeenCalledWith(
        expect.objectContaining({
          id: 'c1',
          categoryId: 'cat-1',
          choiceIndex: 0,
        }),
      );
      expect(provider.categorizeRef.dropChoice).not.toHaveBeenCalled();
    });

    it('removes choice from source when dropped on choices-board', () => {
      const provider = createProvider();
      const event = dndEvent({
        overId: 'choices-board',
        overData: { itemType: 'categorize' },
        activeData: {
          id: 'c2',
          type: 'choice',
          categoryId: 'cat-2',
          choiceIndex: 1,
          value: 'v2',
          itemType: 'categorize',
        },
      });

      provider.onDragEnd(event);

      expect(provider.categorizeRef.removeChoice).toHaveBeenCalled();
      expect(provider.categorizeRef.dropChoice).not.toHaveBeenCalled();
    });

    // A keyboard drag outlives the block that disables its tile, so its drop is what has to be refused.
    it('refuses the drop of a choice the answer eliminator blocks, in the pool or in a category', () => {
      const poolTile = { id: 'c1', type: 'choice', value: 'v1', itemType: 'categorize' };
      const pool = createProvider({ eliminatedChoices: ['c1'] });
      pool.onDragEnd(dndEvent({ activeData: poolTile, overId: 'cat-2', overData: { itemType: 'categorize' } }));
      expect(pool.categorizeRef.dropChoice).not.toHaveBeenCalled();

      const placed = createProvider({ eliminatedChoices: ['placed:cat-1:0'] });
      placed.onDragEnd(dndEvent({ activeData: { ...poolTile, categoryId: 'cat-1', choiceIndex: 0 } }));
      expect(placed.categorizeRef.removeChoice).not.toHaveBeenCalled();

      const free = createProvider({ eliminatedChoices: ['c2'] });
      free.onDragEnd(dndEvent({ activeData: poolTile, overId: 'cat-2', overData: { itemType: 'categorize' } }));
      expect(free.categorizeRef.dropChoice).toHaveBeenCalledWith('cat-2', expect.objectContaining({ id: 'c1' }));
    });

    it('drops choice into category when valid category target exists', () => {
      const provider = createProvider();
      const event = dndEvent({
        overId: 'cat-target',
        overData: { itemType: 'categorize' },
        activeData: {
          id: 'c3',
          type: 'choice',
          categoryId: 'cat-source',
          choiceIndex: 2,
          value: 'v3',
          itemType: 'categorize',
        },
      });

      provider.onDragEnd(event);

      expect(provider.categorizeRef.dropChoice).toHaveBeenCalledWith(
        'cat-target',
        expect.objectContaining({
          id: 'c3',
          categoryId: 'cat-source',
          choiceIndex: 2,
        }),
      );
    });
  });

  describe('provider selection state', () => {
    const makeProvider = () => {
      const instance: any = new (CategorizeProvider as any)({
        ...defaultProps,
        onAnswersChange: vi.fn(),
        onShowCorrectToggle: vi.fn(),
        resumeMathObserver: vi.fn(),
        pauseMathObserver: vi.fn(),
      });

      instance.setState = (s: any) => Object.assign(instance.state, typeof s === 'function' ? s(instance.state) : s);
      instance.categorizeRef = { removeChoice: vi.fn(), dropChoice: vi.fn() };

      return instance;
    };

    const poolItem = {
      id: 'c1',
      categoryId: undefined,
      choiceIndex: undefined,
      value: 'v1',
      itemType: 'categorize',
      type: 'choice',
    };
    const placedItem = {
      id: 'c2',
      categoryId: 'cat-1',
      choiceIndex: 0,
      value: 'v2',
      itemType: 'categorize',
      type: 'choice',
    };

    it('mirrors an active drag into selectedItem on drag start', () => {
      const provider = makeProvider();

      provider.onDragStart({ active: { data: { current: placedItem } } });

      expect(provider.state.selectedItem).toEqual(placedItem);
    });

    it('toggleItemSelection selects, then deselects the same item', () => {
      const provider = makeProvider();

      provider.toggleItemSelection(poolItem);
      expect(provider.state.selectedItem).toEqual(poolItem);

      provider.toggleItemSelection(poolItem);
      expect(provider.state.selectedItem).toBeNull();
    });

    it('toggleItemSelection switches to a different item rather than deselecting', () => {
      const provider = makeProvider();

      provider.toggleItemSelection(poolItem);
      provider.toggleItemSelection(placedItem);

      expect(provider.state.selectedItem).toEqual(placedItem);
    });

    it('placeSelectedItem routes a category target through dropChoice', () => {
      const provider = makeProvider();

      provider.toggleItemSelection(poolItem);
      provider.placeSelectedItem('cat-2');

      expect(provider.categorizeRef.dropChoice).toHaveBeenCalledWith('cat-2', expect.objectContaining({ id: 'c1' }));
      expect(provider.state.selectedItem).toBeNull();
    });

    it('placeSelectedItem routes the choices board through removeChoice for a placed choice', () => {
      const provider = makeProvider();

      provider.toggleItemSelection(placedItem);
      provider.placeSelectedItem('choices-board');

      expect(provider.categorizeRef.removeChoice).toHaveBeenCalledWith(expect.objectContaining({ id: 'c2' }));
      expect(provider.categorizeRef.dropChoice).not.toHaveBeenCalled();
    });

    it('placeSelectedItem on the choices board is a no-op for a choice already in the pool', () => {
      const provider = makeProvider();

      provider.toggleItemSelection(poolItem);
      provider.placeSelectedItem('choices-board');

      expect(provider.categorizeRef.removeChoice).not.toHaveBeenCalled();
      expect(provider.categorizeRef.dropChoice).not.toHaveBeenCalled();
    });

    it('placeSelectedItem does nothing when nothing is selected', () => {
      const provider = makeProvider();

      provider.placeSelectedItem('cat-2');

      expect(provider.categorizeRef.dropChoice).not.toHaveBeenCalled();
    });

    it('a pure click placement does not arm the post-drag guard, so the next click still works', () => {
      const provider = makeProvider();

      provider.toggleItemSelection(poolItem);
      provider.onPlacementClick('cat-2');
      expect(provider.categorizeRef.dropChoice).toHaveBeenCalledTimes(1);

      // Immediately afterwards a second select+place must still go through.
      provider.onItemClick(placedItem);
      expect(provider.state.selectedItem).toEqual(placedItem);

      provider.onPlacementClick('cat-3');
      expect(provider.categorizeRef.dropChoice).toHaveBeenCalledTimes(2);
    });

    it('ignores onItemClick and onPlacementClick for a short window right after a real drag ends', () => {
      const provider = makeProvider();

      provider.onDragEnd({ active: null, over: null });

      provider.onItemClick(poolItem);
      expect(provider.state.selectedItem).toBeNull();

      // Seed a selection directly, then confirm the placement click is also guarded.
      provider.state.selectedItem = poolItem;
      provider.onPlacementClick('cat-2');
      expect(provider.categorizeRef.dropChoice).not.toHaveBeenCalled();
    });

    it('clears any selection when a drag is cancelled, and resumes the math observer', () => {
      const provider = makeProvider();

      provider.onDragStart({ active: { data: { current: placedItem } } });
      expect(provider.state.selectedItem).toEqual(placedItem);

      // A genuine, user-driven cancellation (e.g. the user pressed Escape themselves) is not
      // preceded by endAnyLiveKeyboardDrag, so it must still arm the post-drag click guard —
      // exactly as before this fix round. Losing this would silently reopen the original bug
      // this guard exists for (the browser's own synthetic click that follows a real
      // keyboard-driven drag end).
      provider.onDragCancel();

      expect(provider.state.selectedItem).toBeNull();
      expect(provider.state.activeDragItem).toBeNull();
      expect(provider.props.resumeMathObserver).toHaveBeenCalled();
      expect(provider.isClickSoonAfterDragEnd()).toBe(true);
    });

    it('a live keyboard drag ended via click-to-place does not arm the post-drag guard', () => {
      const provider = makeProvider();

      // dnd-kit's KeyboardSensor listens for an Escape keydown on `document` and, when a drag
      // is live, handles it completely synchronously -- which means it synchronously invokes
      // the real onDragCancel handler as a direct side effect of the dispatch. Simulate that
      // here, since the unit-level provider instance under test isn't wrapped in a real
      // <DragProvider>/dnd-kit sensor tree.
      const onEscape = (event: KeyboardEvent) => {
        if (event.code === 'Escape') {
          provider.onDragCancel();
        }
      };
      document.addEventListener('keydown', onEscape);

      try {
        // Pick up a choice via keyboard (Space) -- this is a live drag, so activeDragItem is set.
        provider.onDragStart({ active: { data: { current: poolItem } } });
        expect(provider.state.activeDragItem).toEqual(poolItem);

        // Switch to the mouse and click a category to complete the placement. Internally this
        // calls endAnyLiveKeyboardDrag, which dispatches the synthetic Escape that -- via the
        // listener above -- synchronously triggers onDragCancel, exactly as dnd-kit would.
        provider.onPlacementClick('cat-2');

        expect(provider.categorizeRef.dropChoice).toHaveBeenCalledWith('cat-2', expect.objectContaining({ id: 'c1' }));

        // This was an internal cleanup dispatch, not a real user-driven drag end -- no browser
        // synthetic click follows it, so the guard must NOT be armed by it.
        expect(provider.isClickSoonAfterDragEnd()).toBe(false);

        // End to end: the user's very next click (selecting the next choice to place) within
        // the 250ms window must go through rather than being silently swallowed.
        provider.onItemClick(placedItem);
        expect(provider.state.selectedItem).toEqual(placedItem);

        provider.onPlacementClick('cat-3');
        expect(provider.categorizeRef.dropChoice).toHaveBeenCalledWith('cat-3', expect.objectContaining({ id: 'c2' }));
      } finally {
        document.removeEventListener('keydown', onEscape);
      }
    });
  });

  describe('provider screen reader announcements', () => {
    const makeNamedProvider = () => {
      const instance: any = new (CategorizeProvider as any)({
        ...defaultProps,
        model: {
          categories: [
            { id: 'cat-1', label: 'Yes' },
            { id: 'cat-2', label: 'No' },
          ],
          categoriesPerRow: 2,
          maxChoicesPerCategory: 2,
          choices: [
            { id: 'c1', content: 'lists specifics', categoryCount: 1 },
            { id: 'c2', content: 'explains ideas', categoryCount: 1 },
          ],
        },
        onAnswersChange: vi.fn(),
        onShowCorrectToggle: vi.fn(),
      });

      instance.setState = (s: any) => Object.assign(instance.state, typeof s === 'function' ? s(instance.state) : s);

      return instance;
    };

    const fromPool = { id: 'c1', categoryId: undefined, choiceIndex: undefined, value: 'lists specifics' };
    const placed = { id: 'c2', categoryId: 'cat-1', choiceIndex: 0, value: 'explains ideas' };
    const escape = () => ({ key: 'Escape', preventDefault: vi.fn(), stopPropagation: vi.fn() });

    // Two live regions compete in JAWS, so dnd-kit's own is left empty, as in match-list.
    it("says a keyboard drag in the element's one live region, leaving dnd-kit's empty", () => {
      const provider = makeNamedProvider();
      const active = { data: { current: fromPool } };

      provider.onDragStart({ active, activatorEvent: { type: 'keydown' } });
      const { announcements } = provider.render().props.accessibility;

      expect(announcements.onDragStart({ active })).toBeUndefined();
      expect((provider.state.announcement?.text ?? '')).toBe('Selected answer choice lists specifics. Use TAB to move to a drop area.');

      expect(announcements.onDragOver({ active, over: { id: 'cat-2' } })).toBeUndefined();
      expect((provider.state.announcement?.text ?? '')).toMatch(/^Selected drop area for category No\./);

      expect(announcements.onDragCancel({ active })).toBeUndefined();
      expect((provider.state.announcement?.text ?? '')).toBe(
        'Answer choice lists specifics is no longer selected. Use TAB to move to an answer choice.',
      );
    });

    it('says nothing in words for a pointer drag', () => {
      const provider = makeNamedProvider();
      const active = { data: { current: fromPool } };

      provider.onDragStart({ active, activatorEvent: { type: 'pointerdown' } });
      const { announcements } = provider.render().props.accessibility;

      announcements.onDragStart({ active });
      announcements.onDragOver({ active, over: { id: 'cat-2' } });

      expect((provider.state.announcement?.text ?? '')).toBe('');
    });

    // dnd-kit would put focus back on the tile the drag started from, which a reusable choice leaves in the
    // pool: the learner would hear that tile, not the tile that landed and carries the result.
    it('leaves focus after a drop to the element, not to dnd-kit', () => {
      expect(makeNamedProvider().render().props.accessibility.restoreFocus).toBe(false);
    });

    it("keeps a keyboard drop's result in the landed tile's name until focus leaves that tile", () => {
      const provider = makeNamedProvider();
      const landed = { id: 'c1', value: 'lists specifics', categoryId: 'cat-1' };

      provider.setResultNote({ id: 'c1', categoryId: 'cat-1', message: 'Placed answer choice lists specifics.' });
      expect(provider.getChoiceLabel(landed)).toBe(
        'Placed answer choice lists specifics. Answer choice: lists specifics in category Yes',
      );
      expect(provider.shouldFocus(landed)).toBe(true);

      // Another tile losing focus leaves it alone.
      provider.onChoiceBlur({ id: 'c2', categoryId: 'cat-1' });
      expect(provider.getChoiceLabel(landed)).toMatch(/^Placed/);

      provider.onChoiceBlur({ id: 'c1', categoryId: 'cat-1' });
      expect(provider.getChoiceLabel(landed)).toBe('Answer choice: lists specifics in category Yes');
      expect(provider.shouldFocus(landed)).toBe(false);
    });

    it('names a category and the pool by what ENTER does there (rows 9 to 11)', () => {
      const provider = makeNamedProvider();

      expect(provider.getTargetLabel(fromPool, 'cat-2')).toBe(
        'Selected drop area for category No. Press ENTER to move selected answer choice lists specifics here or TAB to move to a different drop area.',
      );
      expect(provider.getTargetLabel(placed, 'choices-board')).toBe(
        'Press ENTER to remove selected answer choice explains ideas from drop area for category Yes or TAB to move to a category drop area.',
      );
      expect(provider.getTargetLabel(fromPool, 'choices-board')).toBe(
        'Press ENTER to leave selected answer choice lists specifics unplaced or TAB to move to a category drop area.',
      );
      expect(provider.getTargetLabel(null, 'cat-2')).toBeUndefined();
    });

    it('ends the selection on ESC and says so (rows 8 and 15)', () => {
      const provider = makeNamedProvider();
      const event = escape();

      provider.onItemClick(fromPool);
      provider.onRegionKeyDown(event);

      expect(provider.state.selectedItem).toBeNull();
      expect((provider.state.announcement?.text ?? '')).toBe(
        'Answer choice lists specifics is no longer selected. Use TAB to move to an answer choice.',
      );
      expect(event.stopPropagation).toHaveBeenCalled();
    });

    it('leaves ESC alone with nothing selected, and during a live drag, which dnd-kit cancels', () => {
      const provider = makeNamedProvider();
      const idle = escape();

      provider.onRegionKeyDown(idle);
      expect(idle.stopPropagation).not.toHaveBeenCalled();

      provider.onDragStart({ active: { data: { current: fromPool } }, activatorEvent: { type: 'keydown' } });
      const live = escape();

      provider.onRegionKeyDown(live);
      expect(live.stopPropagation).not.toHaveBeenCalled();
      expect(provider.state.selectedItem).toEqual(fromPool);
    });

    it('ignores other keys', () => {
      const provider = makeNamedProvider();
      const enter = { ...escape(), key: 'Enter' };

      provider.onItemClick(fromPool);
      provider.onRegionKeyDown(enter);

      expect(provider.state.selectedItem).toEqual(fromPool);
    });

    // A reusable choice can sit in one category more than once: only the copy that landed carries the result.
    it('tells copies of a choice in one category apart by their position', () => {
      const provider = makeNamedProvider();
      const first = { id: 'c1', value: 'lists specifics', categoryId: 'cat-1', choiceIndex: 0 };
      const landed = { ...first, choiceIndex: 1 };

      provider.setResultNote({ id: 'c1', categoryId: 'cat-1', choiceIndex: 1, message: 'Placed.' });

      expect(provider.shouldFocus(landed)).toBe(true);
      expect(provider.shouldFocus(first)).toBe(false);
      expect(provider.getChoiceLabel(first)).toBe('Answer choice: lists specifics in category Yes');

      provider.onChoiceBlur(first);
      expect(provider.getChoiceLabel(landed)).toMatch(/^Placed\./);
    });

    // A click placement leaves focus on the category, which stops being a tab stop and is read as an unnamed
    // "group" (PIE-1792). Focus goes to the tile that landed instead, which carries the result, as after a
    // keyboard drop.
    it('hands a click placement to the landed tile, which carries the result', () => {
      const provider = makeNamedProvider();

      provider.categorizeRef = { dropChoice: vi.fn(() => 'placed'), removeChoice: vi.fn() };
      provider.toggleItemSelection(fromPool);
      provider.placeSelectedItem('cat-2');

      const landed = { id: 'c1', value: 'lists specifics', categoryId: 'cat-2', choiceIndex: 0 };

      expect(provider.shouldFocus(landed)).toBe(true);
      expect(provider.getChoiceLabel(landed)).toMatch(/^Placed answer choice lists specifics in drop area for category No\./);
    });

    // Left on the target, focus would again be on a box that is no longer a tab stop, read as a "group".
    it('hands a click placement that moves nothing back to the tile it was made from', () => {
      const provider = makeNamedProvider();

      provider.categorizeRef = { dropChoice: vi.fn(() => 'unchanged'), removeChoice: vi.fn() };
      provider.toggleItemSelection(placed);
      provider.placeSelectedItem('cat-1');

      expect(provider.shouldFocus(placed)).toBe(true);
      expect(provider.getChoiceLabel(placed)).toMatch(
        /^Answer choice explains ideas is no longer selected\. Use TAB to move to an answer choice\. /,
      );
    });

    it('notes where a keyboard drop lands: after what the category already holds', () => {
      const provider = makeNamedProvider();

      provider.props = { ...provider.props, session: { answers: [{ category: 'cat-1', choices: ['c2'] }] } };
      provider.announceResult(fromPool, 'cat-1', () => 'placed', true);

      expect(provider.state.resultNote).toEqual({
        id: 'c1',
        categoryId: 'cat-1',
        choiceIndex: 1,
        message: 'Placed answer choice lists specifics in drop area for category Yes.',
      });
    });

    // The choice stays in the tile that has focus, which a new name alone would not make a screen reader read.
    it('says a keyboard drop that moved nothing in the live region, not in a tile name', () => {
      const provider = makeNamedProvider();

      provider.announceResult(placed, 'cat-1', () => 'unchanged', true);

      expect(provider.state.resultNote).toBeNull();
      expect((provider.state.announcement?.text ?? '')).toBe(
        'Answer choice explains ideas is no longer selected. Use TAB to move to an answer choice.',
      );
    });

    it('leaves a full category to its warning dialog', () => {
      const provider = makeNamedProvider();

      provider.announceResult(fromPool, 'cat-1', () => 'area-full', true);

      expect(provider.state.resultNote).toBeNull();
      expect((provider.state.announcement?.text ?? '')).toBe('');
    });
  });

  describe('dropChoice on a full category', () => {
    const makeCategorize = () => {
      const instance: any = new (Categorize as any)({
        ...defaultProps,
        model: { ...defaultProps.model, maxChoicesPerCategory: 2 },
        session: { answers: [{ category: 'cat-1', choices: ['c1', 'c2'] }] },
        onAnswersChange: vi.fn(),
      });

      instance.state = {};
      instance.setState = (s: any) => Object.assign(instance.state, s);

      return instance;
    };

    beforeEach(() => {
      vi.mocked(moveChoiceToCategory).mockImplementation((_id, from, to, _index, answers) =>
        from === to ? answers : [],
      );
    });

    it('refuses a choice from elsewhere and shows the warning', () => {
      const categorize = makeCategorize();

      expect(categorize.dropChoice('cat-1', { id: 'c3', categoryId: undefined })).toBe('area-full');
      expect(categorize.state.showMaxChoiceAlert).toBe(true);
    });

    it('takes back a choice of its own as a drop that moved nothing, without the warning', () => {
      const categorize = makeCategorize();

      expect(categorize.dropChoice('cat-1', { id: 'c1', categoryId: 'cat-1', choiceIndex: 0 })).toBe('unchanged');
      expect(categorize.state.showMaxChoiceAlert).toBeUndefined();
    });
  });

  describe('dropChoice on a one-choice category that holds a choice', () => {
    const answers = [{ category: 'cat-1', choices: ['c1'] }];

    const makeCategorize = () => {
      const instance: any = new (Categorize as any)({
        ...defaultProps,
        model: { ...defaultProps.model, maxChoicesPerCategory: 1 },
        session: { answers },
        onAnswersChange: vi.fn(),
      });

      instance.state = {};
      instance.setState = (s: any) => Object.assign(instance.state, s);

      return instance;
    };

    beforeEach(() => {
      vi.mocked(moveChoiceToCategory).mockImplementation((_id, from, to, _index, current) =>
        from === to ? current : [{ category: 'cat-1', choices: ['c1', 'c2'] }],
      );
      vi.mocked(removeChoiceFromCategory).mockClear();
      vi.mocked(removeChoiceFromCategory).mockImplementation(() => [{ category: 'cat-1', choices: ['c2'] }]);
    });

    afterEach(() => {
      vi.mocked(removeChoiceFromCategory).mockImplementation(() => []);
    });

    // The choice it holds is the one dropped, so replacing it would send it to the pool.
    it('keeps its own choice as a drop that moved nothing', () => {
      const categorize = makeCategorize();

      expect(categorize.dropChoice('cat-1', { id: 'c1', categoryId: 'cat-1', choiceIndex: 0 })).toBe('unchanged');
      expect(removeChoiceFromCategory).not.toHaveBeenCalled();
      expect(categorize.props.onAnswersChange).toHaveBeenCalledWith(answers);
      expect(categorize.state.showMaxChoiceAlert).toBeUndefined();
    });

    it('gives up its choice to one dropped from elsewhere', () => {
      const categorize = makeCategorize();

      expect(categorize.dropChoice('cat-1', { id: 'c2', categoryId: undefined })).toBe('placed');
      expect(removeChoiceFromCategory).toHaveBeenCalledWith('c1', 'cat-1', 0, [
        { category: 'cat-1', choices: ['c1', 'c2'] },
      ]);
    });
  });

  describe('provider DragProvider wiring', () => {
    const renderProvider = () =>
      render(
        <ThemeProvider theme={theme}>
          <CategorizeProvider {...defaultProps} onAnswersChange={vi.fn()} onShowCorrectToggle={vi.fn()} />
        </ThemeProvider>,
      );

    it('passes the Tab/Shift+Tab coordinate getter', () => {
      renderProvider();

      expect(capturedDragProviderProps.keyboardCoordinateGetter).toBe(closestDroppableKeyboardCoordinates);
    });

    it('overrides keyboardCodes so Tab cycles instead of ending the drag', () => {
      renderProvider();

      expect(capturedDragProviderProps.keyboardCodes).toEqual({
        start: ['Space', 'Enter'],
        cancel: ['Escape'],
        end: ['Space', 'Enter'],
      });
    });

    it('passes onDragCancel', () => {
      renderProvider();

      expect(typeof capturedDragProviderProps.onDragCancel).toBe('function');
    });

    it('collides categories first through the drag collision helper, which keeps the modifier holding the choice in the window', () => {
      renderProvider();

      expect(createDragCollision).toHaveBeenCalledWith({
        detect: categoriesFirst,
        modifiers: [restrictToWindowEdges],
      });
      expect(capturedDragProviderProps.collisionDetection).toBe(dragCollision.collisionDetection);
      expect(capturedDragProviderProps.modifiers).toBe(dragCollision.modifiers);
    });
  });
});
