// @ts-nocheck

import React, { useEffect, useRef } from 'react';
import PropTypes from 'prop-types';
import classNames from 'clsx';
import { styled } from '@mui/material/styles';
import { useDraggable } from '@dnd-kit/core';
import {
  ANSWER_MASKING_CONTENT,
  ANSWER_MASKING_ID,
  ANSWER_MASKING_PLACED,
  EliminatedText,
  draggableAttributes,
  withEliminatedText,
} from '@pie-lib/drag';
import { color } from '@pie-lib/render-ui';

import EvaluationIcon from './evaluation-icon.js';
import StaticHTMLSpan from './static-html-span.js';

const TEXT_CHOICE_MARGIN = '4px 6px';

const BaseContainer: any = styled('div')(() => ({
  position: 'relative',
  // A tile that cannot be dragged, such as one the answer eliminator blocks, says so to the pointer.
  '&[aria-disabled="true"], &[aria-disabled="true"] *': { cursor: 'not-allowed' },
  // White keeps the tile opaque when no theme is set.
  backgroundColor: color.v('pie')('background', color.defaults.WHITE),
  color: color.text(),
  border: `1px solid ${color.borderDark()}`,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  minHeight: '28px',
  // A 24px target (WCAG 2.5.8) also while an image choice is still loading.
  minWidth: '24px',
  width: 'fit-content',
  '& span img': {
    // Added for touch devices, for image content.
    // This will prevent the context menu from appearing and not allowing other interactions with the image.
    // If interactions with the image in the token will be requested we should handle only the context Menu.
    pointerEvents: 'none',
  },
  '&.textAnswerChoiceStyle': {
    padding: '0 10px',
    margin: `${TEXT_CHOICE_MARGIN} !important`,
  },
  // A pool tile's container holds the margin, so a mask laid over it covers the tile alone.
  '&.inMaskContainer': {
    margin: '0 !important',
  },
  '&.answerChoiceTransparency': {
    border: 'none',
    backgroundColor: `${color.transparent()}`,
    '&:hover': {
      border: `1px solid ${color.borderDark()}`,
    },
  },
  '&.baseCorrect': {
    border: `2px solid ${color.correct()} !important`,
  },
  '&.baseIncorrect': {
    border: `2px solid ${color.incorrect()} !important`,
  },
  '&.selected': {
    border: `2px solid ${color.buttonFocusOutline()}`,
    // Dimming lives on the direct children, not here, so the selection border above
    // stays fully opaque even while the tile content dims.
    '& > *': {
      opacity: 0.7,
    },
  },
}));

// What the answer eliminator puts its toggle in, beside the draggable tile: inside the tile the
// toggle would be part of what drags and selects.
const MaskContainer: any = styled('div')({
  display: 'flex',
  alignItems: 'center',
  // Forced colours dash the hatch's outline, which lands on the tile's solid border here, so the
  // border is dashed with it.
  '@media (forced-colors: active)': {
    '&.pie-answer-eliminator-hatched[data-pie-answer-eliminated="true"] > [data-dnd-draggable]': {
      borderStyle: 'dashed',
    },
  },
});

const StyledSpan: any = styled(StaticHTMLSpan)(() => ({
  cursor: 'grab',
  // Text takes the theme's colour, so it keeps the theme's background on a transparent tile, where
  // the item's image would otherwise be behind it.
  '&.textSpan': {
    backgroundColor: color.background(),
  },
  '&.hiddenSpan': {
    visibility: 'hidden',
  },
}));

/** Whether `tile` is the one `note` names: the same id, value and place (an area, or the pool when undefined). */
export const isResultTile = (note, tile) =>
  !!note &&
  !!tile &&
  note.id === tile.id &&
  note.value === tile.value &&
  note.containerIndex === tile.containerIndex;

const PossibleResponse = ({
  canDrag,
  blocked = false,
  eliminatedText,
  maskId,
  placedMaskId,
  containerStyle = {},
  data,
  getChoiceLabel,
  onDragBegin,
  answerChoiceTransparency = false,
  isOverlay = false,
  resultNote = null,
  selectedResponse = null,
  onSelectClick,
  onPlacementClick,
}) => {
  const rootRef = useRef(null);
  // Not memoized: the name follows the item's language and its drop areas' labels, which the tile cannot see change.
  const label = getChoiceLabel?.(data.value, data.containerIndex, data.id);
  const longPressTimer = useRef(null);
  const holdsResult = !isOverlay && isResultTile(resultNote, data);

  // The tile a keyboard drop leaves the choice on takes focus, so its name, which says what the drop did, is read.
  // dnd-kit hands focus back by the dragged tile's id, which a reusable choice's new copy, or the pool tile it
  // returns to, does not have. Each drop's note is a new object, so a second drop onto the same tile refocuses it.
  useEffect(() => {
    if (holdsResult) {
      rootRef.current?.focus();
    }
  }, [holdsResult, resultNote]);

  // While a choice is selected the tab path runs through the response areas and the pool, the
  // places it can go, so no choice is a tab stop; with nothing selected every choice is, in the
  // pool or in an area, and the areas and the pool are not (see image-drop-target.tsx and
  // possible-responses.tsx). A keyboard drag moves between targets on Tab itself
  // (keyboard-coordinates.ts), so this governs the path a click selection leaves.
  const { setNodeRef, attributes, listeners, isDragging } = useDraggable({
    id: `possible-response-${data.id}`,
    data: {
      id: data.id,
      value: data.value,
      containerIndex: data.containerIndex,
    },
    disabled: !canDrag || blocked,
    attributes: { tabIndex: selectedResponse ? -1 : 0 },
  });

  const isSelected =
    !!selectedResponse && selectedResponse.id === data.id && selectedResponse.containerIndex === data.containerIndex;

  const handleClick = (e) => {
    if (!canDrag) return;

    e.stopPropagation();

    // A choice the answer eliminator blocks cannot be picked up, by a click as by a drag. A placed
    // tile is blocked only in the masking mode, which blocks every tile, so nothing is selected for
    // the click to place.
    if (blocked) return;

    const isPlaced = data.containerIndex !== undefined;

    if (isSelected) {
      // Clicking the already-selected tile again deselects it.
      onSelectClick?.(data);
    } else if (selectedResponse && isPlaced) {
      // Something else is selected, and this tile is already inside a container:
      // place the selection into that same container (a swap/insert, handled by the
      // existing handleOnAnswerSelect logic).
      onPlacementClick?.(data.containerIndex);
    } else {
      // Nothing selected yet, or this is a pool item (pool items are never placement
      // targets — the pool itself, in possible-responses.jsx, is): select this tile.
      onSelectClick?.(data);
    }
  };

  const handleTouchEnd = () => {
    clearTimeout(longPressTimer.current);
  };

  const handleTouchMove = () => {
    clearTimeout(longPressTimer.current);
  };

  const handleTouchStart = (e) => {
    // A blocked tile never drags, and leaves the touch to the page.
    if (blocked) return;

    e.preventDefault();
    longPressTimer.current = setTimeout(() => {
      if (canDrag && rootRef.current) {
        onDragBegin(data);
      }
    }, 500); // start drag after 500ms (touch and hold duration) for chromebooks and other touch devices
  };

  useEffect(() => {
    const node = rootRef.current;

    if (!node) return;

    node.addEventListener('touchstart', handleTouchStart, { passive: false });
    node.addEventListener('touchend', handleTouchEnd);
    node.addEventListener('touchmove', handleTouchMove, { passive: false });

    return () => {
      node.removeEventListener('touchstart', handleTouchStart);
      node.removeEventListener('touchend', handleTouchEnd);
      node.removeEventListener('touchmove', handleTouchMove);
    };
  }, [canDrag, blocked, data]);

  const { isCorrect } = data || {};
  const evaluationStyle = {
    fontSize: 14,
    position: 'absolute',
    bottom: '3px',
    right: '3px',
  };
  const correctnessClass = isCorrect === true ? 'baseCorrect' : isCorrect === false ? 'baseIncorrect' : undefined;

  const imgRegex = /<img[^>]+src="([^">]+)"/;
  const containsImage = imgRegex.test(data.value);

  const masked = maskId !== undefined && !isOverlay;

  const containerClassNames = classNames({
    inMaskContainer: masked,
    answerChoiceTransparency: answerChoiceTransparency && !isDragging,
    [correctnessClass]: !!correctnessClass,
    textAnswerChoiceStyle: !containsImage && !isOverlay,
    selected: isSelected && !isDragging,
  });

  const promptClassNames = classNames({ hiddenSpan: data.hidden, textSpan: !containsImage });

  const tile = (
    <BaseContainer
      className={containerClassNames}
      // A finger on a tile it can drag claims the touch, so the page does not pan under the drag even
      // when the `touchstart` below cannot be cancelled (during a momentum scroll), and in Safari; the
      // pool around the tiles leaves the touch to the page.
      style={{ touchAction: canDrag && !blocked ? 'none' : 'auto', ...containerStyle }}
      ref={(ref) => {
        rootRef.current = ref;
        setNodeRef(ref);
      }}
      {...(placedMaskId !== undefined && !isOverlay && { [ANSWER_MASKING_PLACED]: placedMaskId })}
      onClick={handleClick}
      {...listeners}
      {...draggableAttributes(attributes)}
      // The name says what the tile is: "Answer choice: …", with the drop area it sits in.
      aria-label={withEliminatedText(label, eliminatedText)}
    >
      <StyledSpan html={data.value} className={promptClassNames} {...{ [ANSWER_MASKING_CONTENT]: '' }} />
      <EvaluationIcon isCorrect={data.isCorrect} containerStyle={evaluationStyle} />
      {!label && <EliminatedText text={eliminatedText} />}
    </BaseContainer>
  );

  // A tile in the pool, which the answer eliminator can mask, is found by its `maskId`.
  return masked ? (
    <MaskContainer
      {...{ [ANSWER_MASKING_ID]: maskId }}
      style={{ margin: containsImage ? containerStyle.margin : TEXT_CHOICE_MARGIN }}
    >
      {tile}
    </MaskContainer>
  ) : (
    tile
  );
};

PossibleResponse.propTypes = {
  canDrag: PropTypes.bool.isRequired,
  /** Whether the answer eliminator blocks the choice: it cannot be dragged or selected. */
  blocked: PropTypes.bool,
  /** The answer eliminator's wording for the choice while it is eliminated, which names its tile. */
  eliminatedText: PropTypes.string,
  /** The choice's answer-masking id, for a tile in the pool. */
  maskId: PropTypes.string,
  /** The answer-masking id of a tile placed in a response area, from `placedAnswerMaskingId`. */
  placedMaskId: PropTypes.string,
  containerStyle: PropTypes.object,
  data: PropTypes.object.isRequired,
  getChoiceLabel: PropTypes.func,
  onDragBegin: PropTypes.func.isRequired,
  answerChoiceTransparency: PropTypes.bool,
  isOverlay: PropTypes.bool,
  resultNote: PropTypes.object,
  selectedResponse: PropTypes.object,
  onSelectClick: PropTypes.func,
  onPlacementClick: PropTypes.func,
};

export default PossibleResponse;
