// @ts-nocheck

import React, { useState } from 'react';
import { debug } from '@pie-element/shared-utils';
import PropTypes from 'prop-types';
import { useTheme } from '@mui/material/styles';
import { useDroppable } from '@dnd-kit/core';
import { PlaceHolder } from '@pie-lib/drag';
import { color } from '@pie-lib/render-ui';

const log = debug('@pie-ui:categorize:droppable-placeholder');

const DroppablePlaceholder = ({
  children,
  grid,
  disabled,
  choiceBoard,
  minRowHeight,
  id,
  labelId,
  ariaLabel,
  correct,
  selectedItem,
  onPlacementClick,
  getTargetLabel,
  unavailable = false,
}) => {
  const theme = useTheme();
  const [isHovered, setIsHovered] = useState(false);
  const { setNodeRef, isOver, active } = useDroppable({
    id,
    data: {
      itemType: 'categorize',
      categoryId: id,
    },
    disabled,
  });

  const hasSelection = !!selectedItem;
  // dnd-kit's own isOver only reflects real collision detection during an active drag, so
  // it stays false while a choice is merely click-selected. Track hovering locally and fold
  // it into the same isOver signal PlaceHolder already consumes, so hovering a drop target
  // while something is selected gets the exact same treatment as hovering it mid-drag —
  // one visual code path, no duplicated styling.
  //
  // While a drag is live that does not apply: a drag sets a selection too, and the category under the
  // pointer is not necessarily the one dnd-kit will drop into (it is picked from the overlay's rect,
  // not the pointer), so only dnd-kit's own answer counts — otherwise two categories light up at once.
  // That includes the category the choice was picked up from: it is the target only while the choice
  // touches nothing else (see categoriesFirst), and then it lights up to show that releasing keeps the
  // choice where it is.
  const isDragLive = !!active;
  const showsHoverEffect = isDragLive ? isOver : isOver || (hasSelection && isHovered && !disabled);

  // A category or the pool only takes a click or a key while a choice is selected, so only
  // then is it a tab stop — that's what makes "select a choice, Tab to a category, press
  // Enter" work. With nothing selected the tab path runs through the choices instead (see
  // choice.tsx), wherever they sit. The choices inside a target keep their own dnd-kit
  // node, so the target is a group (named while it is a tab stop, see `name`): a button would nest those choices,
  // and a button's children are presentational to assistive technology.
  const isNativeTabStop = !disabled && hasSelection;

  // A screen reader's browse mode turns ENTER into a click, so a learner there selects by click and then
  // tabs onto this target for real: its name then says what ENTER does here, as dnd-kit's region says it
  // for a keyboard drag (which is why a live drag leaves the name alone).
  const targetLabel = isNativeTabStop && !isDragLive ? getTargetLabel?.(selectedItem, id) : undefined;

  // While the item can be answered, the target has a name only while it is a tab stop. Otherwise focus lands
  // only on the choices inside it, and a screen reader says the name of a group as focus enters it, so each
  // choice was read after the category's label or the pool's, though its own name already says where it is
  // (rows 5, 6 and 12 to 14). It stays a group, which a focused target stays after a drop: a new role would
  // make a new object of it. In review (disabled) it keeps its name, as no choice inside it takes focus there
  // (see choice.tsx) and the hidden summaries that say what each box holds are off. Nor is it named while a
  // choice is carried (a live drag): focus stays on that choice, and VoiceOver in Chrome read the name the box
  // took then ("Choices list") before "Selected answer choice …".
  const name = (!isNativeTabStop || isDragLive) && !disabled
    ? {}
    : targetLabel
      ? { 'aria-label': targetLabel }
      : labelId
        ? { 'aria-labelledby': labelId }
        : { 'aria-label': ariaLabel };

  const handleClick = () => {
    if (disabled || unavailable || !selectedItem) return;

    onPlacementClick?.(id);
  };

  const handleKeyDown = (e) => {
    // Only react to a keydown that originated directly on this droppable container, not one
    // that bubbled up from a descendant (e.g. a Choice card placed inside a category, or any
    // choice inside the pool). A real dnd-kit keyboard drag never moves DOM focus off the
    // choice being dragged, so Tab-cycling to a different target and pressing Enter to drop
    // still fires the keydown on the original (still-focused) choice node, which bubbles
    // through React's synthetic event system up to this ancestor's onKeyDown before dnd-kit's
    // own document-level listener sees it. Without this guard, that bubbled Enter would be
    // misread as "place the current selection into ME" (the choice's own origin container)
    // and would synchronously cancel the real drag via placeSelectedItem's synthetic Escape,
    // short-circuiting the drop before dnd-kit ever processes the keypress.
    if (e.target !== e.currentTarget) return;

    if (e.code === 'Space' || e.code === 'Enter') {
      e.preventDefault();
      handleClick();
    }
  };

  // These lay out a category. The choice board keeps PlaceHolder's board styles: given
  // these, its tiles sat at the top of the board instead of its middle.
  const extraStyles = choiceBoard
    ? undefined
    : {
        padding: theme.spacing(0.5),
        borderRadius: theme.spacing(0.5),
        gridColumnGap: 0,
        gridRowGap: 0,
        display: 'flex',
        flexWrap: 'wrap',
        justifyContent: 'center',
        alignItems: 'center',
        alignContent: 'flex-start',
        width: '100%',
        height: '100%',
        ...(correct === false && {
          border: `solid 2px ${color.incorrect()}`,
        }),
        ...(correct === true && {
          border: `solid 2px ${color.correct()}`,
        }),
      };

  return (
    <div
      ref={setNodeRef}
      role="group"
      {...name}
      {...(unavailable && { 'aria-disabled': true })}
      tabIndex={isNativeTabStop ? 0 : -1}
      onClick={handleClick}
      onKeyDown={isNativeTabStop ? handleKeyDown : undefined}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      style={{
        flex: 1,
        minHeight: minRowHeight || '80px',
        position: 'relative',
        // No `touch-action` here, nor on the pool's board in @pie-lib/drag: a drop zone never starts
        // a drag, so on it a swipe scrolls the page and a pinch zooms it. The choices inside carry
        // their own (see choice.tsx).
        // Only a pointer while there is actually something to place here. `cursor` only
        // manifests on hover anyway, so this needs no separate :hover rule.
        ...(hasSelection && !disabled && { cursor: 'pointer' }),
      }}
    >
      <PlaceHolder
        isOver={showsHoverEffect}
        grid={grid}
        disabled={disabled}
        choiceBoard={choiceBoard}
        isCategorize
        extraStyles={extraStyles}
      >
        {children}
      </PlaceHolder>
    </div>
  );
};

DroppablePlaceholder.propTypes = {
  choiceBoard: PropTypes.bool,
  children: PropTypes.node.isRequired,
  grid: PropTypes.object,
  disabled: PropTypes.bool,
  minRowHeight: PropTypes.string,
  onDropChoice: PropTypes.func,
  id: PropTypes.string.isRequired,
  labelId: PropTypes.string,
  ariaLabel: PropTypes.string,
  correct: PropTypes.bool,
  selectedItem: PropTypes.object,
  onPlacementClick: PropTypes.func,
  /** Names the target while a choice is selected, from `(selectedItem, id)`; undefined keeps its label. */
  getTargetLabel: PropTypes.func,
  /** The target takes no choice, and says so: the answer eliminator's masking mode is on, and it is empty. */
  unavailable: PropTypes.bool,
};

export default DroppablePlaceholder;
