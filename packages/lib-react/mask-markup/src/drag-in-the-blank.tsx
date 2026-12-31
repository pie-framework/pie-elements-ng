// @ts-nocheck

import React from 'react';
import PropTypes from 'prop-types';
import {
  DragProvider,
  LiveAnnouncer,
  DragPreviewOverlay,
  nextAnnouncement,
  placedAnswerMaskingId,
} from '@pie-lib/drag';
import Choices from './choices/index.js';
import Choice from './choices/choice.js';
import Blank from './components/blank.js';
import { withMask } from './with-mask.js';
import { closestDroppableKeyboardCoordinates } from './keyboard-coordinates.js';
import { blanksFirst } from './collision-detection.js';
import { MATHJAX_IGNORE, visuallyHidden } from './visually-hidden.js';
import { BLANK_TILE, POOL_CHOICE } from './focus-targets.js';
import {
  applyPlacement,
  describeDeselection,
  describeFocusTarget,
  describeIntro,
  describeNotOverBlank,
  describePlacementResult,
  describeSelection,
  positionAmong,
  translatorFor,
} from './announcements.js';

// A click that lands right after a real drag gesture ends (pointer drag-and-drop, or
// the browser's own synthetic click for a keyboard Space/Enter) must be ignored by the
// click-to-select/click-to-place handlers below, or it would immediately reopen or
// re-trigger a selection for a drag that just completed.
const CLICK_AFTER_DRAG_GUARD_MS = 250;

// How long a placement's result waits after focus has moved to the tile it landed on: a screen reader reads the
// newly focused tile, and drops a live region that changes while it does.
const RESULT_DELAY_MS = 700;

// How long focus waits for the tile a placement lands on: it appears only once the host hands the session back.
// A host that never does still hears the result, once the wait is over.
const FOCUS_WAIT_MS = 1500;

// The width the markup claims beside the choices before the row wraps them onto a line of their own.
const MARKUP_BASIS = '16rem';
// The space between the markup and the choices beside it, on one line or on two.
const CHOICES_GAP = '40px';

const Masked = withMask('blank', (props) => (node, data, onChange) => {
  const dataset = node.data?.dataset || {};
  if (dataset.component === 'blank') {
    // eslint-disable-next-line react/prop-types
    const {
      disabled,
      duplicates,
      correctResponse,
      feedback,
      showCorrectAnswer,
      emptyResponseAreaWidth,
      emptyResponseAreaHeight,
      instanceId,
      isDragging,
      language,
      selectedItem,
      onSelectClick,
      onPlacementClick,
      eliminatedChoices = [],
      maskingMode = false,
    } = props;
    const choiceId = showCorrectAnswer ? correctResponse[dataset.id] : data[dataset.id];
    // eslint-disable-next-line react/prop-types
    const choice = choiceId && props.choices.find((c) => c.id === choiceId);
    // A filled blank is a placed answer: the answer eliminator's masking mode blocks it with the pool.
    const maskId = choice ? placedAnswerMaskingId(dataset.id) : undefined;

    return (
      <Blank
        key={`${node.type}-${dataset.id}`}
        correct={showCorrectAnswer || (feedback && feedback[dataset.id])}
        disabled={disabled}
        duplicates={duplicates}
        choice={choice}
        id={dataset.id}
        emptyResponseAreaWidth={emptyResponseAreaWidth}
        emptyResponseAreaHeight={emptyResponseAreaHeight}
        onChange={(id, choiceId) => {
          const newData = { ...data };
          if (choiceId === undefined) {
            delete newData[id];
          } else {
            newData[id] = choiceId;
          }
          onChange(newData);
        }}
        instanceId={instanceId}
        isDragging={isDragging}
        language={language}
        selectedItem={selectedItem}
        onSelectClick={onSelectClick}
        onPlacementClick={onPlacementClick}
        maskId={maskId}
        position={choice ? positionAmong(props.choices, choice.id) : undefined}
        blocked={maskId !== undefined && eliminatedChoices.includes(maskId)}
        unavailable={maskingMode && !choice}
      />
    );
  }
});

export default class DragInTheBlank extends React.Component {
  constructor(props) {
    super(props);
    this.state = {
      activeDragItem: null,
      dropAnimation: undefined,
      selectedItem: null,
      // What a placement just did, as `{ id, text }`, for the element's live region, which empties itself
      // shortly after each message; the drag provider's region says the drag as it unfolds.
      announcement: undefined,
      // Where dnd-kit renders its live region and drag instructions, once it is in the document.
      dndAnnouncer: null,
    };
    this.lastDragEndAt = 0;
    this.endingDragForPlacement = false;
    this.pointerDrag = false;
    this.awaitingFirstOver = false;
  }

  static propTypes = {
    markup: PropTypes.string,
    layout: PropTypes.object,
    choicesPosition: PropTypes.string,
    choices: PropTypes.array,
    value: PropTypes.object,
    onChange: PropTypes.func,
    duplicates: PropTypes.bool,
    disabled: PropTypes.bool,
    feedback: PropTypes.object,
    correctResponse: PropTypes.object,
    showCorrectAnswer: PropTypes.bool,
    emptyResponseAreaWidth: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
    emptyResponseAreaHeight: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
    instanceId: PropTypes.string,
    language: PropTypes.string,
    /**
     * The answer-masking ids the answer eliminator blocks: pool choices it eliminated, and every choice
     * and placed answer while its masking mode is on. None of them can be dragged or selected.
     */
    eliminatedChoices: PropTypes.arrayOf(PropTypes.string),
    /**
     * The answer eliminator's wording for each eliminated pool choice, by answer-masking id, which the
     * choice's tile is named with.
     */
    eliminatedText: PropTypes.objectOf(PropTypes.string),
    /** Whether the answer eliminator's masking mode is on: no blank takes an answer, and an empty one says so. */
    maskingMode: PropTypes.bool,
  };

  static defaultProps = {
    instanceId: 'drag-in-the-blank',
    eliminatedChoices: [],
    eliminatedText: {},
    maskingMode: false,
  };

  componentDidUpdate(prevProps) {
    this.focusPendingTile();

    // A choice or placed answer picked up by a click and then blocked is put down, so no later click
    // places it. A live drag says so when its drop is refused; a click selection is said so here.
    const { selectedItem, activeDragItem } = this.state;
    if (prevProps.eliminatedChoices !== this.props.eliminatedChoices && this.isBlocked(selectedItem)) {
      if (activeDragItem) {
        this.cancelSelection();
      } else {
        const { t, config } = this.getAnnouncementContext();
        clearTimeout(this.announceTimer);
        this.setState({
          selectedItem: null,
          announcement: nextAnnouncement(describeDeselection(t, config, selectedItem.choice?.id)),
        });
      }
    }
  }

  // Whether the answer eliminator blocks a pool choice or a placed answer. A keyboard drag outlives the
  // block that disables its tile, so its drop is refused here as well.
  isBlocked: any = (item) => {
    if (!item) return false;

    const maskId = item.fromChoice ? String(item.choice?.id) : placedAnswerMaskingId(item.id);
    return this.props.eliminatedChoices.includes(maskId);
  };

  handleDragStart: any = (event) => {
    const { active } = event;

    // Compared by type, not instanceof: inside an iframe the event's constructor is another realm's.
    this.pointerDrag = /^(pointer|mouse|touch)/.test(event.activatorEvent?.type || '');

    if (active?.data?.current) {
      // A new pick-up outdates the last drop's result, which would otherwise interrupt it.
      clearTimeout(this.announceTimer);
      this.dropPendingFocus();
      this.setState({
        activeDragItem: active.data.current,
        dropAnimation: undefined, // default during drag
        selectedItem: active.data.current,
        announcement: undefined,
      });
    }
  };

  renderDragOverlay: any = () => {
    const { activeDragItem } = this.state;
    if (!activeDragItem) return null;

    if (activeDragItem.type === 'MaskBlank') {
      return (
        <Choice
          disabled={activeDragItem.disabled}
          choice={activeDragItem.choice}
          position={positionAmong(this.props.choices, activeDragItem.choice?.id)}
          instanceId={activeDragItem.instanceId}
          language={this.props.language}
          dragOverlay
        />
      );
    }

    return null;
  };

  // Shared placement logic for both the drag-end path and the click-to-place path, so
  // neither reimplements the other's mutation rules.
  //
  // `targetId === undefined` means "the choice board" — placing there removes the item
  // from wherever it currently is (mirroring image-cloze-association's
  // `containerIndex === undefined` convention for its own choices pool).
  commitPlacement: any = (draggedItem, targetId) => {
    const { onChange, value } = this.props;

    if (!onChange) return false;

    const next = applyPlacement(value, draggedItem, targetId);

    // A drop that changes nothing is not a change to report.
    if (next === value) return false;

    onChange(next);

    return true;
  };

  // Focus goes to the tile that now holds the choice: in the blank it went to, or in the pool it went back to.
  // Left where it was, it sat on the blank, which stops being a tab stop once the selection ends and was read
  // as a "group" (PIE-1792), or fell to the page when the tile it was on left the pool. The tile appears only
  // once the host has handed the new session back, which may take a while, so each render looks for it until
  // it is there or the wait is over. The result is said once focus is on it, which a screen reader reads first.
  focusLandedTile: any = (draggedItem, targetId, message) => {
    const selector =
      targetId === undefined
        ? `[${POOL_CHOICE}="${CSS.escape(String(draggedItem?.choice?.id))}"]`
        : `[${BLANK_TILE}="${CSS.escape(String(targetId))}"]`;

    this.dropPendingFocus();
    this.pendingFocus = { selector, message, until: Date.now() + FOCUS_WAIT_MS };
    // A placement that changes nothing renders nothing new, so the tile, which is already there, is looked for now;
    // and a host that never hands the session back renders nothing either, so the wait ends on its own.
    requestAnimationFrame(() => requestAnimationFrame(() => this.focusPendingTile()));
    this.focusWaitTimer = setTimeout(() => this.focusPendingTile(true), FOCUS_WAIT_MS);
  };

  // `waitIsOver` comes from the timer that ends the wait, which may run a moment before the clock says so.
  focusPendingTile: any = (waitIsOver = false) => {
    const pending = this.pendingFocus;

    if (!pending) return;

    const node = this.rootRef?.querySelector(pending.selector);

    if (!node && !waitIsOver && Date.now() < pending.until) return;

    this.dropPendingFocus();
    node?.focus();
    this.announce(pending.message, node ? RESULT_DELAY_MS : 0);
  };

  // A new selection or pick-up outdates a placement whose tile has not appeared yet.
  dropPendingFocus: any = () => {
    clearTimeout(this.focusWaitTimer);
    this.pendingFocus = null;
  };

  // dnd-kit's announcements name math in words as well, and it would render them beside the element's
  // content, which the element typesets as a whole: on a page that typesets $…$, a choice's $ would
  // turn the announcement into math. Rendered in here instead, they are out of MathJax's reach.
  setDndAnnouncer: any = (node) => {
    if (node && node !== this.state.dndAnnouncer) {
      this.setState({ dndAnnouncer: node });
    }
  };

  // The i18n view, and the model's slice the announcements are built from.
  getAnnouncementContext: any = () => {
    const { markup, duplicates, choices, value, language } = this.props;

    return {
      t: translatorFor(language, () => this.forceUpdate()),
      config: { markup, duplicates, choices: choices || [] },
      value: value || {},
    };
  };

  componentWillUnmount() {
    clearTimeout(this.announceTimer);
    this.dropPendingFocus();
  }

  // Each message is a new announcement. `delay` is for a result that follows a focus move.
  announce: any = (message, delay = 0) => {
    clearTimeout(this.announceTimer);

    const show = () => this.setState({ announcement: nextAnnouncement(message) });

    if (delay) {
      this.announceTimer = setTimeout(show, delay);
    } else {
      show();
    }
  };

  // Describes the placement against the session as it is *before* the placement is applied.
  describeResult: any = (draggedItem, targetId, committed = true) => {
    const { t, config, value } = this.getAnnouncementContext();

    return committed
      ? describePlacementResult(t, config, value, draggedItem, targetId)
      : describeDeselection(t, config, draggedItem.choice?.id);
  };

  announceResult: any = (draggedItem, targetId, committed = true) => {
    this.announce(this.describeResult(draggedItem, targetId, committed));
  };

  handleDragEnd: any = (event) => {
    const { active, over } = event;

    const draggedData = active?.data?.current;
    const dropData = over?.data?.current;

    const isValidDrop =
      !!active &&
      !!over &&
      draggedData?.type === 'MaskBlank' &&
      dropData?.accepts?.includes('MaskBlank') &&
      !this.isBlocked(draggedData);

    // Only animate back when drop is invalid
    this.setState({
      activeDragItem: null,
      dropAnimation: isValidDrop ? null : undefined,
    });

    this.cancelSelection();
    this.lastDragEndAt = Date.now();

    if (!draggedData) return;

    if (!isValidDrop) {
      this.announceResult(draggedData, undefined, false);
      return;
    }

    const targetId = dropData.toChoiceBoard === true ? undefined : dropData.id;

    const message = this.describeResult(draggedData, targetId);

    // A drop that moved the choice hands focus to where it landed, and its result follows that. One that moved
    // nothing leaves focus on the dragged tile, which a keyboard drag never moved.
    if (this.commitPlacement(draggedData, targetId)) {
      this.focusLandedTile(draggedData, targetId, message);
    } else {
      this.announce(message);
    }
  };

  onDragCancel: any = () => {
    // A placement ended this drag itself, and has already said what it did.
    if (!this.endingDragForPlacement) clearTimeout(this.announceTimer);
    this.setState(
      this.endingDragForPlacement
        ? { activeDragItem: null, dropAnimation: undefined }
        : { activeDragItem: null, dropAnimation: undefined, announcement: undefined },
    );
    this.cancelSelection();
    this.lastDragEndAt = Date.now();
  };

  isSameItem: any = (a, b) => {
    if (!a || !b || a.fromChoice !== b.fromChoice) return false;
    return a.fromChoice ? a.choice.id === b.choice.id : a.id === b.id;
  };

  // Click-to-select semantics: selecting the currently-selected item again clears the
  // selection instead of re-selecting it.
  toggleItemSelection: any = (data) => {
    const { t, config } = this.getAnnouncementContext();

    // A result still waiting to be said is outdated by the new selection, which it would otherwise interrupt.
    clearTimeout(this.announceTimer);
    this.dropPendingFocus();

    this.setState((state) => {
      const deselecting = this.isSameItem(state.selectedItem, data);

      return {
        selectedItem: deselecting ? null : data,
        announcement: nextAnnouncement(
          deselecting ? describeDeselection(t, config, data.choice?.id) : describeSelection(t, config, data.choice?.id),
        ),
      };
    });
  };

  cancelSelection: any = () => {
    this.setState({ selectedItem: null });
  };

  // If a real dnd-kit drag (started via keyboard Space/Enter) is still live when a
  // click completes the placement below, it needs to be cleanly ended — otherwise
  // dnd-kit would still think a drag is in progress. Escape is already configured as
  // this sensor's cancel key (see the keyboardCodes passed to DragProvider below), and
  // dispatching it as a real DOM KeyboardEvent is how dnd-kit's own document-level
  // listener is reached from outside its sensor.
  //
  // Only dispatch when a drag is actually live — this is a synthetic Escape keydown on
  // `document`, so an unconditional dispatch would also be observed by any other
  // document-level Escape listener (host player modals/dialogs, or another mounted
  // instance of this same component) even when nothing here actually needed cancelling.
  endAnyLiveKeyboardDrag: any = () => {
    if (!this.state.activeDragItem) return;

    // dnd-kit's cancel handler runs onDragCancel and its announcement synchronously (it only awaits
    // for a drop with `cancelDrop`), so the flag is still up when they read it.
    this.endingDragForPlacement = true;

    try {
      document.dispatchEvent(new KeyboardEvent('keydown', { code: 'Escape', bubbles: true, cancelable: true }));
    } finally {
      this.endingDragForPlacement = false;
    }
  };

  placeSelectedItem: any = (targetId) => {
    const { selectedItem } = this.state;

    if (!selectedItem) return;

    const message = this.describeResult(selectedItem, targetId);
    const placed = this.commitPlacement(selectedItem, targetId);
    this.cancelSelection();
    this.endAnyLiveKeyboardDrag();

    // Focus goes to the tile holding the choice: where it landed, or, when nothing moved, the tile it never left
    // (the pool's own for a choice there). Either way the target has focus now, which stops being a tab stop.
    this.focusLandedTile(selectedItem, placed ? targetId : selectedItem.fromChoice ? undefined : selectedItem.id, message);
  };

  isClickSoonAfterDragEnd = () => Date.now() - this.lastDragEndAt < CLICK_AFTER_DRAG_GUARD_MS;

  onItemClick: any = (data) => {
    if (this.isClickSoonAfterDragEnd()) return;

    // End any still-live keyboard drag BEFORE toggling the new selection: ending it
    // also cancels the current selection as a side effect (see onDragCancel above), so
    // doing it before — not after — lets this click's own selection be the one that
    // sticks.
    this.endAnyLiveKeyboardDrag();
    this.toggleItemSelection(data);
  };

  onPlacementClick: any = (targetId) => {
    if (this.isClickSoonAfterDragEnd()) return;

    this.placeSelectedItem(targetId);
  };

  // Beside the choices the markup is a flex item, whose default `min-width: auto` holds it at its
  // content's width, so in a narrow column an authored table pushed the choices out of view and never
  // scrolled in its own wrapper (PIE-1773). The row wraps instead: the markup starts from `MARKUP_BASIS`
  // and may shrink to nothing, and once that and the choices no longer fit side by side the choices take
  // a line of their own, after the markup or before it as the DOM orders them. The basis rather than the
  // markup's own width decides that, because text's own width is its longest line unwrapped and would
  // stack the choices in any column; the pool likewise claims only its minimum width there (see
  // Choices). Sharing a line, both grow up to their own one-row width and no further, so the choices
  // sit beside the text as they did before. The gap spaces the two whether they share a line or not.
  isRow: any = (choicePosition) => choicePosition === 'left' || choicePosition === 'right';

  getPositionDirection: any = (choicePosition) =>
    this.isRow(choicePosition)
      ? { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: CHOICES_GAP }
      : { flexDirection: 'column' };

  // The choices come first in the DOM only when they show first, above or left of the markup,
  // rather than being moved after it by a reversed flex direction: the tab path, the reading order
  // and text-to-speech follow the DOM, so they then follow what is on screen.
  showsChoicesFirst: any = (choicePosition) => choicePosition === 'above' || choicePosition === 'left';

  render() {
    const {
      markup,
      duplicates,
      value,
      onChange,
      choicesPosition,
      choices,
      correctResponse,
      disabled,
      feedback,
      showCorrectAnswer,
      emptyResponseAreaWidth,
      emptyResponseAreaHeight,
      layout,
      instanceId,
      language,
      eliminatedChoices,
      eliminatedText,
      maskingMode,
    } = this.props;

    const { t, config: announcementConfig, value: announcementValue } = this.getAnnouncementContext();
    const dragData = (event) => event?.data?.current;
    const element = this;

    // The drag provider's live region carries the drag as it unfolds; what a drop did is announced
    // by `announceResult`, which knows the session before and after.
    const announcements = {
      onDragStart({ active }) {
        // dnd-kit's first over event reports where the choice was lifted from, which is not a move
        // and would replace the selection announcement within milliseconds.
        element.awaitingFirstOver = true;

        return describeSelection(t, announcementConfig, dragData(active)?.choice?.id);
      },

      onDragOver({ active, over }) {
        // The "press ENTER / TAB" wording is for the keyboard; a pointer drag has no use for it.
        if (element.pointerDrag) {
          return undefined;
        }

        const selected = dragData(active);
        const first = element.awaitingFirstOver;

        element.awaitingFirstOver = false;

        if (!over) {
          return describeNotOverBlank(t, announcementConfig, selected?.choice?.id);
        }

        const overData = dragData(over);

        // A choice lifted from the pool is first reported over the pool; row 12 is for Tab reaching it.
        if (first && selected?.fromChoice && overData?.toChoiceBoard) {
          return undefined;
        }

        // A filled blank is its own drop target when picked up; it is where the choice already sits.
        if (!selected || !overData || (!overData.toChoiceBoard && selected.fromChoice === false && String(overData.id) === String(selected.id))) {
          return undefined;
        }

        return describeFocusTarget(t, announcementConfig, selected, overData);
      },

      // What the drop did is said in the element's own region. dnd-kit's region is emptied instead of
      // left alone (`undefined`): it changes only when a drag event writes to it, so the selection it
      // still held would be the same text next time and a new selection of that choice would go unsaid.
      onDragEnd() {
        return '';
      },

      onDragCancel({ active }) {
        // A click placement ended the drag and says what it did; dnd-kit's region is emptied, as at a drop.
        if (element.endingDragForPlacement) {
          return '';
        }

        return describeDeselection(t, announcementConfig, dragData(active)?.choice?.id);
      },
    };

    const choicePosition = choicesPosition || 'below';
    const style = { display: 'flex', minWidth: '100px', ...this.getPositionDirection(choicePosition) };
    const choicesPool = (
      <Choices
        choicePosition={choicePosition}
        choices={choices}
        value={value}
        duplicates={duplicates}
        disabled={disabled}
        instanceId={instanceId}
        selectedItem={this.state.selectedItem}
        onSelectClick={this.onItemClick}
        onPlacementClick={this.onPlacementClick}
        markup={markup}
        language={language}
        eliminatedChoices={eliminatedChoices}
        eliminatedText={eliminatedText}
      />
    );
    const choicesFirst = this.showsChoicesFirst(choicePosition);

    return (
      <DragProvider
        onDragStart={this.handleDragStart}
        onDragEnd={this.handleDragEnd}
        onDragCancel={this.onDragCancel}
        collisionDetection={blanksFirst}
        keyboardCoordinateGetter={closestDroppableKeyboardCoordinates}
        keyboardCodes={{ start: ['Space', 'Enter'], cancel: ['Escape'], end: ['Space', 'Enter'] }}
        accessibility={{
          announcements,
          container: this.state.dndAnnouncer || undefined,
          screenReaderInstructions: { draggable: t('dragInstructionsA11y') },
        }}
      >
        <div ref={(ref) => (this.rootRef = ref)} style={style}>
          {/* What these say has its math in words already, so MathJax is kept out of them. */}
          {!disabled && (
            <div className={MATHJAX_IGNORE} style={visuallyHidden}>
              {describeIntro(t, announcementConfig, announcementValue)}
            </div>
          )}
          <LiveAnnouncer politeness="polite" announcement={this.state.announcement} />
          <div ref={this.setDndAnnouncer} className={MATHJAX_IGNORE} style={visuallyHidden} />
          {choicesFirst && choicesPool}
          <Masked
            elementType="drag-in-the-blank"
            containerStyle={
              this.isRow(choicePosition)
                ? { flex: `1 1 ${MARKUP_BASIS}`, minWidth: 0, maxWidth: 'max-content' }
                : undefined
            }
            markup={markup}
            layout={layout}
            value={value}
            choices={choices}
            onChange={onChange}
            disabled={disabled}
            duplicates={duplicates}
            feedback={feedback}
            correctResponse={correctResponse}
            showCorrectAnswer={showCorrectAnswer}
            emptyResponseAreaWidth={emptyResponseAreaWidth}
            emptyResponseAreaHeight={emptyResponseAreaHeight}
            instanceId={instanceId}
            isDragging={!!this.state.activeDragItem}
            language={language}
            selectedItem={this.state.selectedItem}
            onSelectClick={this.onItemClick}
            onPlacementClick={this.onPlacementClick}
            eliminatedChoices={eliminatedChoices}
            maskingMode={maskingMode}
          />
          {!choicesFirst && choicesPool}
          <DragPreviewOverlay style={{ pointerEvents: 'none' }} dropAnimation={this.state.dropAnimation}>
            {this.renderDragOverlay()}
          </DragPreviewOverlay>
        </div>
      </DragProvider>
    );
  }
}
