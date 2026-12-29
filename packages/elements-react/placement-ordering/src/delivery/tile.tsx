// @ts-nocheck

import React from 'react';
import { debug } from '@pie-element/shared-utils';
import PropTypes from 'prop-types';
import { useDndContext, useDraggable, useDroppable } from '@dnd-kit/core';
import { styled } from '@mui/material/styles';
import ChevronLeft from '@mui/icons-material/ChevronLeft';
import ChevronRight from '@mui/icons-material/ChevronRight';
import KeyboardArrowDown from '@mui/icons-material/KeyboardArrowDown';
import KeyboardArrowUp from '@mui/icons-material/KeyboardArrowUp';

import { PlaceHolder, draggableAttributes } from '@pie-lib/drag';
import { color } from '@pie-lib/render-ui';
import { sanitizeModelHtml } from '@pie-element/shared-utils';

const log = debug('pie-elements:placement-ordering:tile');

const StyledNumberContainer: any = styled('div')(({ theme }) => ({
  width: '100%',
  fontSize: theme.typography.fontSize + 4,
  textAlign: 'center',
  color: 'inherit',
}));

const Holder = ({ type, index, isOver, disabled }) => (
  <PlaceHolder type={type} isOver={isOver} disabled={disabled}>
    {type === 'target' && index !== undefined && <StyledNumberContainer>{index}</StyledNumberContainer>}
  </PlaceHolder>
);

Holder.propTypes = {
  type: PropTypes.string,
  index: PropTypes.number,
  isOver: PropTypes.bool,
  disabled: PropTypes.bool,
};

const StyledTileContent: any = styled('div')(
  ({ theme, isDragging, isGhost, isSelected, isOver, disabled, outcome, label, type }) => ({
    cursor: disabled ? 'not-allowed' : 'grab',
    width: '100%',
    height: '100%',
    padding: '10px',
    boxSizing: 'border-box',
    overflow: 'hidden',
    border: type === 'choice' || type === 'target' ? `1px solid ${color.borderDark()}` : '1px solid transparent',
    backgroundColor: type === 'choice' || type === 'target' ? color.background() : 'transparent',
    transition:
      type === 'choice' || type === 'target'
        ? 'background-color 150ms ease, border-color 150ms ease, opacity 150ms ease'
        : 'none',
    pointerEvents: 'none',
    userSelect: 'none',

    ...((type === 'choice' || type === 'target') && {
      '&:hover': {
        backgroundColor: disabled ? color.background() : color.secondary(),
        // The disabled branch says "disabled", so it takes the disabled token rather
        // than the neutral stroke the resting state uses.
        borderColor: disabled ? color.disabled() : theme.palette.primary.main,
        transform: disabled ? 'none' : 'scale(1.02)',
      },
    }),

    // Apply conditional styles based on props (only if not empty spacing tile)
    ...((type === 'choice' || type === 'target') &&
      isOver &&
      !disabled && {
        opacity: 0.4,
        backgroundColor: color.primaryLight(),
        borderColor: theme.palette.primary.main,
        borderStyle: 'dashed',
        transform: 'scale(1.05)',
      }),

    ...((type === 'choice' || type === 'target') &&
      (isDragging || isSelected) &&
      !disabled && {
        opacity: 0.6,
        backgroundColor: color.secondaryLight(),
        transform: 'scale(1.05) rotate(2deg)',
        boxShadow: `0 8px 16px ${color.shadowAt(20)}`,
        cursor: 'grabbing',
      }),

    // The tile a drag was picked up from stays in its slot while the preview moves. It must not
    // lift as a selected tile does: that transform overflows the scroll region around the tiles,
    // which would then scroll under the drag.
    ...((type === 'choice' || type === 'target') &&
      isGhost &&
      !disabled && {
        opacity: 0,
        transform: 'none',
        boxShadow: 'none',
        cursor: 'grabbing',
      }),

    ...((type === 'choice' || type === 'target') &&
      disabled && {
        cursor: 'not-allowed',
        '&:hover': {
          backgroundColor: color.background(),
          transform: 'none',
        },
      }),

    ...((type === 'choice' || type === 'target') &&
      outcome === 'incorrect' && {
        border: `1px solid ${color.incorrect()}`,
      }),

    ...((type === 'choice' || type === 'target') &&
      outcome === 'correct' && {
        border: `1px solid ${color.correct()}`,
      }),

    ...(!label && {
      border: 'none',
      '&:hover': {
        backgroundColor: 'unset',
      },
    }),
  }),
);

const TileContent = (props) => {
  const { type, isDragging, isGhost, isSelected, empty, isOver, label, disabled, outcome, guideIndex } = props;

  if (empty) {
    return <Holder type={type} index={guideIndex} isOver={isOver} disabled={disabled} />;
  } else {
    return (
      <StyledTileContent
        type={type}
        isDragging={isDragging}
        isGhost={isGhost}
        isSelected={isSelected}
        isOver={isOver}
        disabled={disabled}
        outcome={outcome}
        label={label}
        dangerouslySetInnerHTML={{ __html: sanitizeModelHtml(label) }}
      />
    );
  }
};

// The box a tile's content sits in. The drag preview is drawn outside the tile, so it needs the same
// box to lay its label out as the tile does, text alignment included.
const tileBoxStyle = {
  boxSizing: 'border-box',
  overflow: 'visible',
  padding: 0,
  margin: 0,
  textAlign: 'center',
};

const MOVE_BUTTON_SIZE = 24;

/**
 * The tile under the pointer during a drag. It is drawn by the drag overlay, in a layer of its own,
 * so it is neither clipped by the element's scroll region nor counted in the region's overflow.
 * `tile` is the dragged tile's drag data (see `tileData` below).
 */
export const DragPreview = ({ tile }) => (
  <div
    className="placement-ordering-drag-preview"
    style={{
      ...tileBoxStyle,
      width: '100%',
      height: '100%',
      // The tile gives its move strips' room to them, so the label wraps here as it does there
      ...(tile.moveAxis === 'x' && { paddingLeft: MOVE_BUTTON_SIZE, paddingRight: MOVE_BUTTON_SIZE }),
      ...(tile.moveAxis === 'y' && { paddingTop: MOVE_BUTTON_SIZE, paddingBottom: MOVE_BUTTON_SIZE }),
    }}
  >
    <TileContent type={tile.type} label={tile.value} isDragging />
  </div>
);

DragPreview.propTypes = {
  tile: PropTypes.shape({ type: PropTypes.string, value: PropTypes.string, moveAxis: PropTypes.oneOf(['x', 'y']) })
    .isRequired,
};
const MOVE_BUTTON_RADIUS = 8;

// A strip along the edge of the tile that moves it one position toward the start (up, left) or the end
// (down, right) of the order. It is as long as the tile is wide or high, and rounded on its outer corners.
const StyledMoveButton: any = styled('button')(({ theme, vertical, earlier }) => {
  // The corners away from the tile: the left side of an up strip, the right side of a down strip, and in a
  // horizontal item the bottom of a left strip and the top of a right strip.
  const radius = `${MOVE_BUTTON_RADIUS}px`;
  const rounded = vertical
    ? earlier
      ? `${radius} 0 0 ${radius}`
      : `0 ${radius} ${radius} 0`
    : earlier
      ? `0 0 ${radius} ${radius}`
      : `${radius} ${radius} 0 0`;
  const tileSide = vertical ? (earlier ? 'borderRight' : 'borderLeft') : earlier ? 'borderTop' : 'borderBottom';

  return {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
    alignSelf: 'stretch',
    boxSizing: 'border-box',
    padding: 0,
    margin: 0,
    ...(vertical ? { width: MOVE_BUTTON_SIZE } : { height: MOVE_BUTTON_SIZE }),
    cursor: 'pointer',
    // A touch that starts on a strip drags the object, so the browser must not take it for a pan
    touchAction: 'none',
    color: color.text(),
    backgroundColor: color.backgroundDark(),
    border: `1px solid ${color.borderLight()}`,
    [tileSide]: 'none',
    borderRadius: rounded,
    '&:hover': { backgroundColor: color.secondary() },
    '&:focus-visible': {
      // An inset outline, so focus does not change the size of the strip or of the tile beside it
      outline: `2px solid ${theme.palette.primary.main}`,
      outlineOffset: -2,
      // Drops the band pie-theme draws around the focused control, which would cover the tile beside it
      boxShadow: 'none',
      backgroundColor: color.primaryLight(),
    },
  };
});

// A tile at an end has no strip that way, but keeps its place so the tiles stay aligned.
const MoveButton = ({ earlier, vertical, label, onMove }) => {
  const Icon = vertical ? (earlier ? KeyboardArrowUp : KeyboardArrowDown) : earlier ? ChevronLeft : ChevronRight;

  if (!label) {
    return (
      <span
        aria-hidden="true"
        style={{
          flexShrink: 0,
          ...(vertical ? { width: MOVE_BUTTON_SIZE } : { height: MOVE_BUTTON_SIZE }),
        }}
      />
    );
  }

  return (
    <StyledMoveButton
      type="button"
      vertical={vertical}
      earlier={earlier}
      aria-label={label}
      data-move={earlier ? 'earlier' : 'later'}
      onClick={() => onMove(earlier ? -1 : 1)}
    >
      <Icon style={{ fontSize: 16 }} />
    </StyledMoveButton>
  );
};

MoveButton.propTypes = {
  earlier: PropTypes.bool,
  vertical: PropTypes.bool,
  label: PropTypes.string,
  onMove: PropTypes.func.isRequired,
};

export const Tile = (props) => {
  const {
    label,
    type,
    id,
    empty,
    disabled,
    outcome,
    index,
    guideIndex,
    instanceId,
    draggable,
    tileIndex,
    selectedChoice,
    onChoiceClick,
    onPlacementClick,
    ariaLabel,
    moveControls,
  } = props;

  // Use type + tileIndex in the IDs to guarantee uniqueness in all modes.
  // In includeTargets mode, a choice (id:'c1', type:'choice') and a target (id:'c1', type:'target')
  // can coexist — the type differentiates them.
  // tileIndex (array position from tiler) ensures empty placeholders are also unique.
  const dragId = `tile-${type}-${id != null ? id : 'empty'}-${tileIndex}-${instanceId}`;
  const dropId = `drop-${type}-${id != null ? id : 'empty'}-${tileIndex}-${instanceId}`;

  // Built once and reused for dnd-kit's own drag/drop data and for the click handlers
  // below, so a click carries exactly the same shape a real drag would.
  const tileData = {
    id,
    type,
    instanceId,
    value: label,
    index,
    // Which way the move strips take room from the label, for the drag preview
    moveAxis: moveControls ? (moveControls.vertical ? 'x' : 'y') : undefined,
  };

  const {
    attributes,
    listeners,
    setNodeRef: setDragRef,
    isDragging,
  } = useDraggable({
    id: dragId,
    data: tileData,
    disabled: !draggable || disabled,
  });

  const { setNodeRef: setDropRef, isOver: dropIsOver } = useDroppable({
    id: dropId,
    data: tileData,
    // Disable droppable on the tile currently being dragged so closestCenter
    // cannot pick it as the drop target (prevents self-collision and wrong matches).
    disabled: isDragging,
  });

  const isSelected =
    !!selectedChoice &&
    selectedChoice.type === tileData.type &&
    selectedChoice.id === tileData.id &&
    selectedChoice.index === tileData.index;

  // dnd-kit's own isOver (dropIsOver) only reflects real collision detection during an
  // active drag, so it stays false while a placement area is merely a candidate for a
  // pending click-based placement. Track hovering locally and fold it into the same
  // isOver signal the styling below already uses, so hovering a response area while
  // something is selected gets the exact same treatment as hovering it during a real
  // drag — one code path, no duplicated CSS.
  const [isHovered, setIsHovered] = React.useState(false);
  const hasSelection = !!selectedChoice && !disabled;
  // A drag marks its tile as selected too, and its preview takes no pointer events, so the slot under
  // the pointer is hovered as well as the one dnd-kit finds the tile over. The hover is for clicks only:
  // during a drag, `dropIsOver` alone says which slot takes the tile.
  const { active: activeDrag } = useDndContext();
  // A picked-up placed answer can only go back to the source slot of its own choice, so that is the
  // one choice tile a click can place it on, and the one that takes the hover effect for it.
  const isReturnSlotOfSelection = type === 'choice' && selectedChoice?.type === 'target' && selectedChoice.id === id;
  const showsHoverEffect =
    dropIsOver || (!activeDrag && (type === 'target' || isReturnSlotOfSelection) && hasSelection && isHovered);

  // Click-to-select/click-to-place (both choices and targets are handled by this same
  // component, differentiated by `type`):
  //  - Choice tile: selects/switches/deselects it, UNLESS a placed answer (a "target")
  //    is currently selected. Then clicking the tile it belongs to returns it to the
  //    choices column/row, and clicking any other choice-row tile does nothing: a
  //    choice can only go back to its own spot.
  //  - Target tile: clicking the already-selected placed answer again deselects it;
  //    clicking it while something else is selected places that selection here
  //    (empty or occupied); clicking a filled target with nothing selected selects
  //    that placed answer for moving, the same way Tab+Space/Enter does. An empty
  //    target with nothing selected is a no-op.
  const handleClick = () => {
    if (disabled) return;

    if (type === 'choice') {
      if (selectedChoice?.type === 'target') {
        if (isReturnSlotOfSelection) onPlacementClick?.(tileData);
      } else if (draggable) {
        onChoiceClick?.(tileData);
      }
    } else if (type === 'target') {
      if (isSelected) {
        onChoiceClick?.(tileData);
      } else if (selectedChoice) {
        onPlacementClick?.(tileData);
      } else if (draggable) {
        onChoiceClick?.(tileData);
      }
    }
  };

  // dnd-kit's own draggable attributes (spread below) already make a draggable tile a
  // native Tab stop with its own Space/Enter activation. An empty tile is never
  // draggable, so without this it wouldn't be reachable by Tab at all — needed for
  // "select a choice, then Tab to a placement area and press Space/Enter" to work.
  // Gated to non-draggable tiles specifically so it never overrides dnd-kit's own
  // keydown handling (see the conditional spread order below).
  //
  // Only made a native Tab stop when something is currently selected: with nothing
  // selected, an empty tile has nothing to land on (handleClick above no-ops for every
  // type when selectedChoice is falsy), so plain page Tab navigation skips it entirely,
  // landing only on draggable choice/target tiles (PIE-997). Once a choice is selected,
  // it becomes tabbable again so "select a choice, then Tab to an empty tile and press
  // Space/Enter" still works.
  const isNativeTabStop = !(draggable && !disabled) && !disabled && hasSelection;

  const handleKeyDown = (e) => {
    if (e.code === 'Space' || e.code === 'Enter') {
      e.preventDefault();
      handleClick();
    }
  };

  const ref = React.useRef(null);

  React.useEffect(() => {
    const currentRef = ref.current;

    const handleTouchStart = (e) => {
      // A move button needs its synthesized click, which preventDefault would suppress.
      if (e.target instanceof Element && e.target.closest('[data-move]')) return;
      e.preventDefault(); // Prevent the default touch event behavior
    };

    if (currentRef) {
      currentRef.addEventListener('touchstart', handleTouchStart, { passive: false });
    }

    return () => {
      if (currentRef) {
        currentRef.removeEventListener('touchstart', handleTouchStart);
      }
    };
  }, []);

  const setRefs = (element) => {
    ref.current = element;
    setDragRef(element);
    setDropRef(element);
  };

  log('[render], props: ', props);

  // A stable, content-independent handle onto this slot, used by placement-ordering.tsx
  // to focus the destination tile after a move commits — dnd-kit's own drag/drop ids
  // (dragId/dropId above) embed the currently-held choice's id, so they change identity
  // across the very move that needs to find them. A target slot's own identity is its
  // response-array position (`index`), which a move never changes; a choice/pool slot's
  // identity is its original choice id, which ordering.ts keeps on the tile even once
  // vacated. There's no equivalent stable identity for a plain reordering-mode spacer
  // ('empty' type — no targets/click-to-select there), so it's left untagged.
  const slotId = type === 'target' ? `target-${index}` : type === 'choice' ? `choice-${id}` : null;

  const dataTileId = slotId ? `${instanceId}:${slotId}` : undefined;

  // The tile does not move while it is dragged: the drag overlay draws the dragged copy.
  const style = {
    ...tileBoxStyle,
    ...(moveControls && {
      display: 'flex',
      flexDirection: moveControls.vertical ? 'row' : 'column',
      alignItems: 'stretch',
    }),
    pointerEvents: 'auto',
    cursor: disabled
      ? 'not-allowed'
      : (type === 'target' || isReturnSlotOfSelection) && hasSelection
        ? 'pointer'
        : isDragging
          ? 'grabbing'
          : 'grab',
  };

  // A tile with move buttons is reached through them, never itself: it takes the pointer drag only, and
  // not dnd-kit's own tab stop or keyboard pick-up, which a press of Space or Enter on a button would
  // otherwise bubble up into.
  // dnd-kit's attributes also point the tile at its pick-up instructions and call it "draggable", which a
  // screen reader reads after, or ahead of, what the spec has it say. The tile's label already says what to press.
  const { 'aria-describedby': _instructions, ...dragAttributes } = draggableAttributes(attributes);

  const dragProps = moveControls
    ? { onPointerDown: listeners?.onPointerDown, onTouchStart: listeners?.onTouchStart }
    : { ...listeners, ...dragAttributes };

  const contentStyle = moveControls ? { flex: 1, minWidth: 0, minHeight: 0, alignSelf: 'stretch' } : undefined;

  const content = (
    <TileContent
      label={label}
      id={id}
      empty={empty}
      index={index}
      guideIndex={guideIndex}
      isOver={showsHoverEffect}
      isGhost={isDragging}
      isSelected={isSelected}
      disabled={disabled}
      outcome={outcome}
      type={type}
    />
  );

  return (
    <div
      ref={setRefs}
      style={style}
      role={isNativeTabStop ? 'button' : undefined}
      tabIndex={isNativeTabStop ? 0 : undefined}
      onKeyDown={isNativeTabStop ? handleKeyDown : undefined}
      onClick={handleClick}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      data-tile-id={dataTileId}
      {...(draggable && !disabled ? dragProps : {})}
      // A tile with move buttons is not itself a control, so a label would sit on a div with no role
      {...(ariaLabel && !moveControls ? { 'aria-label': ariaLabel } : {})}
    >
      {moveControls && (
        <MoveButton
          earlier={moveControls.vertical}
          vertical={moveControls.vertical}
          label={moveControls.vertical ? moveControls.earlierLabel : moveControls.laterLabel}
          onMove={moveControls.onMove}
        />
      )}
      {moveControls ? <div style={contentStyle}>{content}</div> : content}
      {moveControls && (
        <MoveButton
          earlier={!moveControls.vertical}
          vertical={moveControls.vertical}
          label={moveControls.vertical ? moveControls.laterLabel : moveControls.earlierLabel}
          onMove={moveControls.onMove}
        />
      )}
    </div>
  );
};

Tile.propTypes = {
  id: PropTypes.any,
  label: PropTypes.string,
  isOver: PropTypes.bool,
  type: PropTypes.string,
  empty: PropTypes.bool,
  disabled: PropTypes.bool,
  outcome: PropTypes.string,
  index: PropTypes.number,
  guideIndex: PropTypes.number,
  instanceId: PropTypes.any,
  draggable: PropTypes.bool,
  tileIndex: PropTypes.number,
  selectedChoice: PropTypes.object,
  onChoiceClick: PropTypes.func,
  onPlacementClick: PropTypes.func,
  ariaLabel: PropTypes.string,
  // The buttons that move the tile one position, for an item without response areas
  moveControls: PropTypes.shape({
    vertical: PropTypes.bool,
    earlierLabel: PropTypes.string,
    laterLabel: PropTypes.string,
    onMove: PropTypes.func.isRequired,
  }),
};

export default Tile;
