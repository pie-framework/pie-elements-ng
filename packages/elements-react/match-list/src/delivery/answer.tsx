// @ts-nocheck

import { useDraggable, useDroppable } from '@dnd-kit/core';
import PropTypes from 'prop-types';
import React, { useRef, useState } from 'react';
import { debug } from '@pie-element/shared-utils';
import { styled } from '@mui/material/styles';
import {
  ANSWER_MASKING_CONTENT,
  ANSWER_MASKING_ID,
  ANSWER_MASKING_PLACED,
  EliminatedText,
  PlaceHolder,
  draggableAttributes,
  withEliminatedText,
} from '@pie-lib/drag';
import { isEmpty } from '@pie-element/shared-lodash';
import { color } from '@pie-lib/render-ui';
import { sanitizeModelHtml } from '@pie-element/shared-utils';

const log = debug('pie-elements:match-title:answer');
const pieVar = color.v('pie');

const HolderNumber: any = styled('div')(() => ({
  width: '100%',
  fontSize: '18px',
  textAlign: 'center',
  color: 'inherit',
}));

const Holder = ({ index, isOver, disabled, type }) => (
  <PlaceHolder
    extraStyles={{
      display: 'flex',
      padding: '0',
      alignItems: 'center',
      justifyContent: 'center',
      height: '40px',
    }}
    disabled={disabled}
    isOver={isOver}
    type={type}
  >
    {index !== undefined && <HolderNumber>{index}</HolderNumber>}
  </PlaceHolder>
);

Holder.propTypes = {
  index: PropTypes.number,
  isOver: PropTypes.bool,
  disabled: PropTypes.bool,
  type: PropTypes.string,
};

const AnswerContentContainer: any = styled('div')(({ isDragging, isSelected, isOver, disabled, outcome }) => ({
  color: color.text(),
  // White keeps the chip opaque when no theme is set.
  backgroundColor: pieVar('background', color.defaults.WHITE),
  border: `1px solid ${
    outcome === 'correct' ? color.correct() : outcome === 'incorrect' ? color.incorrect() : color.border()
  }`,
  cursor: disabled ? 'not-allowed' : 'pointer',
  width: '100%',
  padding: '10px',
  boxSizing: 'border-box',
  overflow: 'hidden',
  transition: 'opacity 200ms linear',
  wordBreak: 'break-word',
  opacity: (isDragging || isSelected) && !disabled ? 0.5 : isOver && !disabled ? 0.2 : 1,
  // A finger on an answer drags it; a disabled answer cannot be dragged, so it leaves the touch to
  // the page, as the pool around it does.
  touchAction: disabled ? 'auto' : 'none',
}));

const AnswerContent = (props) => {
  const { isDragging, isSelected, isOver, title, disabled, empty, outcome, guideIndex, type } = props;

  if (empty) {
    return <Holder index={guideIndex} isOver={isOver} disabled={disabled} type={type} />;
  } else {
    return (
      <AnswerContentContainer
        isDragging={isDragging}
        isSelected={isSelected}
        isOver={isOver}
        disabled={disabled}
        outcome={outcome}
        {...{ [ANSWER_MASKING_CONTENT]: '' }}
        dangerouslySetInnerHTML={{ __html: sanitizeModelHtml(title) }}
      />
    );
  }
};

const AnswerContainer: any = styled('div')(({ correct, isSelected, isDragging, theme }) => ({
  boxSizing: 'border-box',
  minHeight: 40,
  minWidth: '200px',
  overflow: 'hidden',
  margin: theme.spacing(0.5),
  padding: '0px',
  textAlign: 'center',
  height: 'initial',
  // The status colours: the --feedback-*-bg-color hooks hold the pale panel fills.
  border:
    correct === true
      ? `1px solid ${color.correct()}`
      : correct === false
        ? `1px solid ${color.incorrect()}`
        : isSelected && !isDragging
          ? `2px solid ${color.buttonFocusOutline()}`
          : 'none',
}));

export class Answer extends React.Component {
  static propTypes = {
    className: PropTypes.string,
    isDragging: PropTypes.bool,
    isSelected: PropTypes.bool,
    id: PropTypes.any,
    title: PropTypes.string,
    isOver: PropTypes.bool,
    empty: PropTypes.bool,
    type: PropTypes.string,
    disabled: PropTypes.bool,
    correct: PropTypes.bool,
    maskId: PropTypes.string,
  };

  componentDidMount() {
    if (this.ref) {
      // NOTE: preventing default on touchstart can block dnd-kit pointer handling on some devices.
      // Consider removing this if you have issues on touch devices.
      this.ref.addEventListener('touchstart', this.handleTouchStart, { passive: true });
    }
  }

  componentWillUnmount() {
    if (this.ref) {
      this.ref.removeEventListener('touchstart', this.handleTouchStart);
    }
  }

  handleTouchStart: any = (e) => {
    // do NOT call e.preventDefault() here — it prevents pointer events necessary for dnd-kit.
    // Keep this handler empty or remove it if you don't need it.
    // e.preventDefault();
  };

  render() {
    const {
      id,
      title,
      isDragging = false,
      isSelected = false,
      className,
      disabled,
      isOver = false,
      type,
      correct,
      maskId,
    } = this.props;

    log('[render], props: ', this.props);

    return (
      <AnswerContainer
        correct={correct}
        isSelected={isSelected}
        isDragging={isDragging}
        className={className}
        // A pool choice's mask container holds the margin, so the eliminator's cover lies over the tile alone.
        style={maskId !== undefined ? { margin: 0 } : undefined}
        ref={(ref) => (this.ref = ref)}
      >
        <AnswerContent
          title={title}
          id={id}
          isOver={isOver}
          empty={isEmpty(title)}
          isDragging={isDragging}
          isSelected={isSelected}
          disabled={disabled}
          type={type}
        />
      </AnswerContainer>
    );
  }
}

// dnd-kit keys its entire draggable registry off this string, and derives both
// `isDragging` and the drag transform from `active.id === id`. It therefore has to
// identify the *rendered tile*, not the answer choice the tile happens to hold.
//
// A placed answer is identified by the response area it sits in: with `config.duplicates`
// enabled the same choice can occupy several response areas at once, and naming those
// tiles after the choice would register all of them under one id. dnd-kit's
// `draggableNodes` is a Map, so they would collapse into a single entry — every tile
// with that id reporting `isDragging` and picking up the transform together (all of them
// appearing to move at once), the last-registered tile's data resolving as the drag
// payload (so the wrong response area is the one that actually changes), and unmounting
// any one of them deleting the entry the still-mounted siblings depend on (leaving a
// visible tile that is focusable but no longer draggable or reachable by the keyboard
// sensor).
//
// Pool choices stay keyed by choice id: the pool renders each choice at most once, and
// a choice there has no response area to be identified by.
export const buildDragId = ({ type, id, promptId }) =>
  promptId !== undefined && promptId !== null ? `${type || 'answer'}-prompt-${promptId}` : `${type || 'answer'}-${id}`;

function DragAndDropAnswer(props) {
  const {
    id,
    instanceId,
    promptId,
    labelId,
    draggable = true,
    disabled = false,
    type,
    selectedAnswer,
    onSelectClick,
    onPlacementClick,
    onTargetFocus,
    ariaLabel,
    ariaDescription,
    blocked = false,
    eliminatedText,
    unavailable = false,
    maskId,
    placedMaskId,
  } = props;

  // The match-list spec reads a tile as the answer choice itself, so it is named after the choice.
  // dnd-kit's "draggable" role description is dropped where its attributes are spread.
  const tileName = withEliminatedText(ariaLabel, eliminatedText);
  const tileA11y = tileName ? { 'aria-label': tileName } : {};

  const dragId = buildDragId({ type, id, promptId });
  // Where a placed answer sits, read after its name and before dnd-kit's instructions on focus.
  const descriptionId = ariaDescription ? `${instanceId}-tile-description-${dragId}` : undefined;
  const describedBy = (instructionsId?: string) =>
    descriptionId ? { 'aria-describedby': [descriptionId, instructionsId].filter(Boolean).join(' ') } : {};
  // droppable only if promptId exists
  const dropId = promptId !== undefined && promptId !== null ? `drop-${promptId}` : undefined;

  // Built once and reused for both dnd-kit's own data and the click handlers below, so
  // a click carries exactly the same shape dnd-kit's onDragStart/onDragEnd would.
  const activeData = {
    type: type || 'answer',
    id,
    instanceId,
    value: props.title,
    promptId,
  };
  const dropZoneData = dropId
    ? {
        type: 'drop-zone',
        promptId,
        instanceId,
      }
    : undefined;

  const {
    attributes,
    listeners,
    setNodeRef: setDragRef,
    transform,
    transition,
    isDragging,
  } = useDraggable({
    id: dragId,
    data: activeData,
    disabled: !draggable || disabled || blocked,
    // dnd-kit's own `attributes` default tabIndex to 0 unconditionally, even when
    // `disabled` — so a non-draggable (empty) tile stays a native Tab stop of its own.
    // For a drop-zone (dropId set), that duplicates the outer wrapper's own tab stop
    // (see isNativeTabStop below) at the exact same position, so Tab/Shift+Tab has to
    // pass through both to move anywhere visibly, making every other press look like a
    // no-op. Drop it out of the tab order here whenever it isn't independently
    // reachable/interactive, leaving the outer wrapper (for an empty drop-zone) or
    // nothing (for a disabled choice) as the sole stop.
    attributes: { tabIndex: draggable && !disabled ? 0 : -1 },
  });

  const droppable = useDroppable({
    id: dropId,
    data: dropZoneData,
    disabled: disabled || !dropId,
  });

  const setDropRef = droppable.setNodeRef;
  const isOver = droppable.isOver;

  // dnd-kit's own isOver only reflects real collision detection during an active drag,
  // so it stays false while an answer is merely click-selected (no drag in progress).
  // Track hovering locally and fold it into the same isOver signal used everywhere
  // below, so hovering a response area while something is selected gets the exact same
  // treatment as hovering it during a real drag — one code path, no duplicated CSS.
  const [isHovered, setIsHovered] = useState(false);
  // Whether the focus about to arrive was given by a pointer, whose click says what it did.
  const pointerFocus = useRef(false);
  const hasSelection = !!selectedAnswer;
  const showsHoverEffect = isOver || (hasSelection && isHovered && !disabled);

  const isSelected =
    !!selectedAnswer &&
    selectedAnswer.type === activeData.type &&
    selectedAnswer.id === activeData.id &&
    selectedAnswer.promptId === activeData.promptId;

  // compute style: apply transform to the element that actually moves
  const transformStyle = transform ? `translate3d(${transform.x}px, ${transform.y}px, 0)` : undefined;

  // If this item is a drop-zone (prompt slot), we render an outer droppable wrapper.
  // The outer wrapper's rect is what dnd-kit measures for this slot's own droppable
  // ("drop-{promptId}"), so it must stay untransformed — applying the drag transform
  // there would make the slot's own droppable rect chase the dragged item during the
  // drag, corrupting collision/keyboard-navigation results. The transform belongs on
  // the inner draggable node instead.
  if (dropId) {
    const handleResponseAreaClick = () => {
      pointerFocus.current = false;

      // A placed answer is blocked only in the answer eliminator's masking mode, which blocks every
      // tile, so nothing is selected to place here either.
      if (disabled || blocked || unavailable) return;

      if (isSelected) {
        // Clicking the already-selected placed answer again deselects it, same as
        // for a choice in the pool.
        onSelectClick?.(activeData);
      } else if (selectedAnswer) {
        // Something else is selected — place it here, same whether this area is
        // currently empty or already occupied.
        onPlacementClick?.(dropZoneData);
      } else if (draggable) {
        // Nothing selected yet, and this response area holds an answer — clicking it
        // selects that answer for moving elsewhere, the same way Tab+Space/Enter does.
        onSelectClick?.(activeData);
      }

      // Empty response area clicked with nothing selected: nothing to place or select.
    };

    // An empty response area isn't draggable, so dnd-kit's own attributes (only
    // applied to the inner node, and only when draggable) never make it tabbable —
    // this outer wrapper needs its own focus/activation handling so "select a choice,
    // then Tab to a response area and press Space/Enter" works even when the area is
    // empty. This is independent of, and doesn't change, the existing in-drag
    // Tab-cycling (that's driven by an active dnd-kit drag, not native focus).
    //
    // Only made a native Tab stop when NOT draggable (i.e. empty) AND something is
    // currently selected: with nothing selected, an empty area has nothing to land on
    // (a bare click/Enter there is a no-op — see handleResponseAreaClick above), so
    // plain page Tab navigation skips it entirely, landing only on pool choices and
    // already-filled response areas (PIE-996). Once a choice is selected, it becomes
    // tabbable again so "select a choice, then Tab to an empty area and press
    // Space/Enter" still works. When the target is filled, the inner node is already
    // independently tabbable via dnd-kit's own attributes for the existing
    // pick-up-to-move gesture, and adding a second, outer Tab stop for the same visual
    // tile would add an extra stop to the existing Tab order. Placing into an occupied
    // area is still fully reachable by mouse click here, or by the existing keyboard
    // drag flow (Tab+Space/Enter on the choice, Tab-cycle to the occupied target,
    // Space/Enter to swap).
    const isNativeTabStop = !draggable && !disabled && hasSelection;
    // A filled area holds a dnd-kit draggable, and a button's children are presentational to
    // assistive technology, so the area is a button, named by its prompt, only while it is the tab
    // stop. Otherwise it has no role or name of its own: the object's text has just been read, and
    // what the area holds is read from the row's own text (rows 2 to 4). The inner node takes dnd-kit's attributes only while it
    // can be dragged: empty, it would be an unnamed disabled button inside this one, and disabled,
    // it would announce pick-up instructions that do nothing.

    // dnd-kit's attributes, less the instructions for a tile that cannot be picked up, then the tile's
    // name and description.
    const placedTileAttributes = () => {
      const marked = draggableAttributes(attributes);

      return { ...marked, ...tileA11y, ...describedBy(marked['aria-describedby']) };
    };

    // While a choice is selected by click, Enter on the answer placed here puts the selection here, as
    // its focus cue says; without this dnd-kit would pick the placed answer up instead. A keyboard drag
    // keeps focus on the tile it started from, which `isSelected` leaves to dnd-kit.
    const handlePlacedAnswerKeyDownCapture = (e) => {
      if (!draggable || !selectedAnswer || isSelected || disabled || blocked || unavailable) return;
      if (e.code !== 'Space' && e.code !== 'Enter') return;

      e.preventDefault();
      e.stopPropagation();
      onPlacementClick?.(dropZoneData);
    };

    const handleResponseAreaKeyDown = (e) => {
      if (e.code === 'Space' || e.code === 'Enter') {
        e.preventDefault();
        handleResponseAreaClick();
      }
    };

    return (
      <div
        ref={setDropRef}
        data-drop-area={promptId}
        {...(isNativeTabStop && { role: 'button', 'aria-labelledby': labelId })}
        {...(unavailable && { 'aria-disabled': true })}
        tabIndex={isNativeTabStop ? 0 : -1}
        onClick={handleResponseAreaClick}
        onKeyDown={isNativeTabStop ? handleResponseAreaKeyDown : undefined}
        onKeyDownCapture={handlePlacedAnswerKeyDownCapture}
        onMouseDown={() => {
          // The focus a press gives arrives before the next frame; a press that gives none (on what
          // already has focus, or one that becomes a drag) must not silence a later keyboard focus.
          pointerFocus.current = true;
          requestAnimationFrame(() => {
            pointerFocus.current = false;
          });
        }}
        // Focus on the area or on the answer placed in it: keyboard focus arriving says what Enter does here.
        onFocus={() => {
          if (pointerFocus.current) {
            pointerFocus.current = false;
            return;
          }

          onTargetFocus?.(promptId);
        }}
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
        style={{
          flex: 1,
          // Selection's own dimming happens inside AnswerContentContainer (nested inside
          // AnswerContainer, which now carries the selection border) — not dropped here
          // too, or the border above would inherit this wrapper's reduced opacity.
          opacity: isDragging ? 0.5 : 1,
          backgroundColor: isDragging || isSelected || showsHoverEffect ? 'rgba(0,0,0,0.05)' : 'transparent',
          cursor: hasSelection && !disabled ? 'pointer' : undefined,
        }}
      >
        <div
          ref={setDragRef}
          {...listeners}
          {...(draggable && !disabled ? placedTileAttributes() : {})}
          {...(draggable && placedMaskId !== undefined && { [ANSWER_MASKING_PLACED]: placedMaskId })}
          data-tile-id={`${instanceId}:${dragId}`}
          style={{ transform: transformStyle, transition }}
        >
          <Answer
            {...props}
            isDragging={isDragging}
            isSelected={isSelected}
            isOver={showsHoverEffect}
            disabled={disabled || blocked}
          />
        </div>
        {/* Hidden, so it is read only as the tile's description and never on its own in the reading order. */}
        {descriptionId && draggable && !disabled && (
          <span id={descriptionId} hidden>
            {ariaDescription}
          </span>
        )}
      </div>
    );
  }

  const handleChoiceClick = (e) => {
    if (disabled) {
      return;
    }

    e.stopPropagation();

    // A choice the answer eliminator blocks cannot be picked up, by a click as by a drag.
    if (blocked) {
      return;
    }

    onSelectClick?.(activeData);
  };

  // if there is NO dropId (this is a choice / draggable-only), render only draggable node and apply transform to it.
  const tile = (
    <div
      ref={setDragRef}
      {...listeners}
      {...draggableAttributes(attributes)}
      {...tileA11y}
      data-tile-id={`${instanceId}:${dragId}`}
      onClick={handleChoiceClick}
      style={{
        transform: transformStyle,
        transition,
        cursor: disabled || blocked ? 'not-allowed' : 'grab',
        // Selection's own dimming happens inside AnswerContentContainer (nested inside
        // AnswerContainer, which now carries the selection border) — not dropped here
        // too, or the border above would inherit this wrapper's reduced opacity.
        opacity: isDragging ? 0.5 : 1,
        touchAction: draggable && !disabled && !blocked ? 'none' : 'auto',
      }}
    >
      <Answer {...props} isDragging={isDragging} isSelected={isSelected} isOver={false} disabled={disabled || blocked} />
      {!ariaLabel && <EliminatedText text={eliminatedText} />}
    </div>
  );

  // A pool choice, which the answer eliminator can mask, is found by its `maskId`.
  return maskId === undefined ? (
    tile
  ) : (
    <div {...{ [ANSWER_MASKING_ID]: maskId }} style={{ display: 'flex', margin: '4px' }}>
      {tile}
    </div>
  );
}

DragAndDropAnswer.propTypes = {
  id: PropTypes.any,
  instanceId: PropTypes.string,
  promptId: PropTypes.any,
  labelId: PropTypes.string,
  title: PropTypes.string,
  draggable: PropTypes.bool,
  disabled: PropTypes.bool,
  type: PropTypes.string,
  selectedAnswer: PropTypes.object,
  onSelectClick: PropTypes.func,
  onPlacementClick: PropTypes.func,
  /** Called with the prompt id when keyboard focus arrives at a response area or the answer in it. */
  onTargetFocus: PropTypes.func,
  ariaLabel: PropTypes.string,
  /** The tile's description, read after its name on focus: where a placed answer sits (row 7). */
  ariaDescription: PropTypes.string,
  /** Whether the answer eliminator blocks the tile: it cannot be dragged or selected. */
  blocked: PropTypes.bool,
  /** The answer eliminator's wording for a pool choice while it is eliminated, which names its tile. */
  eliminatedText: PropTypes.string,
  /** The response area takes no answer, and says so: the answer eliminator's masking mode is on, and it is empty. */
  unavailable: PropTypes.bool,
  /** The choice's answer-masking id, for a choice in the pool. */
  maskId: PropTypes.string,
  /** The answer-masking id of an answer placed in a response area, from `placedAnswerMaskingId`. */
  placedMaskId: PropTypes.string,
};

export default DragAndDropAnswer;
