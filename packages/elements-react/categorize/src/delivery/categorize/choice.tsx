// @ts-nocheck

import React from 'react';
import { debug } from '@pie-element/shared-utils';
import PropTypes from 'prop-types';
import { styled } from '@mui/material/styles';
import { useDraggable } from '@dnd-kit/core';
import {
  ANSWER_MASKING_CONTENT,
  ANSWER_MASKING_ID,
  ANSWER_MASKING_PLACED,
  EliminatedText,
  draggableAttributes,
  isWebKit,
  uid,
  withEliminatedText,
} from '@pie-lib/drag';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import { color } from '@pie-lib/render-ui';
import { sanitizeModelHtml } from '@pie-element/shared-utils';
import { renderMath } from '@pie-element/shared-math-rendering-mathjax';

const log = debug('@pie-ui:categorize:choice');

/** How long after a keyboard drop the tile that landed takes focus in Safari's engine (see `wantsFocus`). */
export const FOCUS_AFTER_DROP_MS = 150;

export const ChoiceType = {
  content: PropTypes.string.isRequired,
  id: PropTypes.string,
};

const ChoiceContainer: any = styled('div', {
  shouldForwardProp: (prop) => !['isDragging', 'disabled', 'correct', 'isSelected'].includes(prop),
})(({ isDragging, disabled, correct, isSelected }) => ({
  direction: 'initial',
  cursor: disabled ? 'not-allowed' : isDragging ? 'move' : 'pointer',
  width: '100%',
  borderRadius: '6px',
  ...(isSelected && {
    border: `solid 2px ${color.buttonFocusOutline()}`,
  }),
  ...(correct === true && {
    border: `solid 2px ${color.correct()}`,
  }),
  ...(correct === false && {
    border: `solid 2px ${color.incorrect()}`,
  }),
}));

const StyledCard: any = styled(Card, {
  shouldForwardProp: (prop) => prop !== 'isSelected',
})(({ isSelected }) => ({
  color: color.text(),
  backgroundColor: color.background(),
  width: '100%',
  opacity: isSelected ? 0.5 : 1,
}));

const StyledCardContent: any = styled(CardContent)(({ theme }) => ({
  color: color.text(),
  // White keeps the card opaque when no theme is set.
  backgroundColor: color.v('pie')('background', color.defaults.WHITE),
  '&:last-child': {
    paddingBottom: theme.spacing(2),
  },
  borderRadius: '4px',
  border: '1px solid',
  '& p': {
    margin: '0px',
  },
}));

export class Layout extends React.Component {
  static propTypes = {
    ...ChoiceType,
    disabled: PropTypes.bool,
    correct: PropTypes.bool,
    isDragging: PropTypes.bool,
    isSelected: PropTypes.bool,
  };
  static defaultProps = {};

  contentRef = React.createRef();

  // Each choice typesets its own math. The pool and the categories key their choices by position, so
  // when a choice leaves a category React gives its element to the choice after it and writes that
  // choice's untypeset content into it. The element's own mutation observer would typeset it, but it is
  // paused for the whole of a drag and blind for a moment after each render, so a choice redrawn then
  // kept its raw TeX.
  componentDidMount() {
    this.typesetContent();
  }

  componentDidUpdate(prevProps) {
    if (prevProps.content !== this.props.content) {
      this.typesetContent();
    }
  }

  typesetContent() {
    if (this.contentRef.current) {
      renderMath(this.contentRef.current);
    }
  }

  render() {
    const { content, isDragging, disabled, correct, isSelected, showsSelectionBorder } = this.props;

    return (
      <ChoiceContainer
        isDragging={isDragging}
        disabled={disabled}
        correct={correct}
        isSelected={isSelected}
      >
        <StyledCard isSelected={isSelected}>
          <StyledCardContent
            ref={this.contentRef}
            {...{ [ANSWER_MASKING_CONTENT]: '' }}
            dangerouslySetInnerHTML={{ __html: sanitizeModelHtml(content) }}
          />
        </StyledCard>
      </ChoiceContainer>
    );
  }
}

const DraggableChoice = ({
  id,
  content,
  disabled,
  blocked = false,
  eliminatedText,
  maskId,
  placedMaskId,
  correct,
  extraStyle,
  categoryId,
  choiceIndex,
  selectedItem,
  onSelectClick,
  getChoiceLabel,
  shouldFocus,
  onChoiceBlur,
}) => {
  // Generate unique draggable ID for each instance
  // If in choices board (categoryId is undefined), use 'board' suffix
  // If in a category, include categoryId and choiceIndex to make it unique
  const draggableId = categoryId !== undefined ? `choice-${id}-${categoryId}-${choiceIndex}` : `choice-${id}-board`;

  // Built once and reused for both dnd-kit's own data and the click handler below, so a
  // click carries exactly the same shape dnd-kit's onDragStart/onDragEnd would.
  const dragData = {
    id,
    categoryId,
    choiceIndex,
    value: content,
    itemType: 'categorize',
    type: 'choice',
  };

  // While a choice is selected the tab path runs through the categories and the pool, the
  // places it can go, so no choice is a tab stop; with nothing selected every choice is, in
  // the pool or in a category, and the targets are not (see droppable-placeholder.tsx). A
  // keyboard drag moves between targets on Tab itself (keyboard-coordinates.ts), so this
  // governs the path a click selection leaves. A disabled choice, in review, is no tab stop at
  // all, as a disabled control is not: nothing can be done with it, and a screen reader reaches
  // it by reading. Focus then never enters a category or the pool, which keep their names there.
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: draggableId,
    data: dragData,
    disabled: disabled || blocked,
    attributes: { tabIndex: disabled || selectedItem ? -1 : 0 },
  });

  // A disabled or eliminated choice cannot be selected, so it is not told how ("Press ENTER to select.").
  const { 'aria-describedby': describedBy, ...tileAttributes } = draggableAttributes(attributes);

  const isSelected =
    !!selectedItem &&
    selectedItem.id === id &&
    selectedItem.categoryId === categoryId &&
    selectedItem.choiceIndex === choiceIndex;

  // Not memoized: the name follows the item's language, its categories' labels and what a drop just did.
  const label = getChoiceLabel?.({ id, value: content, categoryId, choiceIndex });

  // After a keyboard drop the choice lands in a new element, so focus would otherwise fall to the page.
  const nodeRef = React.useRef(null);
  const wantsFocus = !!shouldFocus?.({ id, categoryId, choiceIndex });

  // In Safari's engine, after a short wait: the tile that had focus is gone, and VoiceOver there, given the new
  // tile before it has noticed, often stays on the one that is gone and says nothing of the drop. Elsewhere the
  // wait would only let a screen reader say the page ("web content") first, so focus moves at once.
  React.useEffect(() => {
    if (!wantsFocus) {
      return undefined;
    }

    if (!isWebKit()) {
      nodeRef.current?.focus();

      return undefined;
    }

    const timer = setTimeout(() => nodeRef.current?.focus(), FOCUS_AFTER_DROP_MS);

    return () => clearTimeout(timer);
  }, [wantsFocus]);

  const handleClick = (e) => {
    if (disabled) return;

    // A choice the answer eliminator blocks cannot be picked up, by a click as by a drag. A placed
    // choice is blocked only in the masking mode, which blocks every choice, so nothing is selected
    // for the click to place.
    if (blocked) {
      e.stopPropagation();
      return;
    }

    if (isSelected) {
      // Clicking the already-selected choice again deselects it.
      e.stopPropagation();
      onSelectClick?.(dragData);
      return;
    }

    if (selectedItem && categoryId !== undefined) {
      // A different item is selected and this choice sits inside a category. Let the click
      // bubble to the enclosing category droppable, which places the selection into that
      // category — identical to clicking the category's background. Handling it here would
      // duplicate that placement routing.
      return;
    }

    // Nothing selected, or this is a pool choice (pool choices are never placement
    // targets): select it for moving.
    e.stopPropagation();
    onSelectClick?.(dragData);
  };

  // dnd-kit's PointerSensor needs `touch-action: none` on what a finger picks up, or the browser
  // claims the touch as a page pan and cancels the drag. The choice carries it, not the categories
  // or the pool around it, which never start a drag (see droppable-placeholder.tsx), so nothing
  // else supplies it. A disabled choice never drags and leaves the page its gestures.
  const tile = (
    <div
      ref={(node) => {
        nodeRef.current = node;
        setNodeRef(node);
      }}
      style={{
        // A pool choice's container holds the margin, so a mask laid over it covers the tile alone.
        margin: maskId === undefined ? '4px' : 0,
        ...(!disabled && !blocked && { touchAction: 'none' }),
        ...(maskId === undefined && extraStyle),
      }}
      {...(placedMaskId !== undefined && { [ANSWER_MASKING_PLACED]: placedMaskId })}
      onClick={handleClick}
      onBlur={() => onChoiceBlur?.({ id, categoryId, choiceIndex })}
      {...listeners}
      {...tileAttributes}
      aria-describedby={disabled || blocked ? undefined : describedBy}
      // The name says what the tile is: "Answer choice: …", and after a keyboard drop what the drop did.
      aria-label={withEliminatedText(label, eliminatedText)}
    >
      <Layout
        id={id}
        content={content}
        disabled={disabled || blocked}
        correct={correct}
        isDragging={isDragging}
        isSelected={isSelected}
      />
      {!label && <EliminatedText text={eliminatedText} />}
    </div>
  );

  // A pool choice, which the answer eliminator can mask, is found by its `maskId`, and its toggle goes
  // beside the tile, which takes the width the pool gives each choice.
  return maskId === undefined ? (
    tile
  ) : (
    <div {...{ [ANSWER_MASKING_ID]: maskId }} style={{ display: 'flex', alignItems: 'center', margin: '4px', ...extraStyle }}>
      {tile}
    </div>
  );
};

DraggableChoice.propTypes = {
  ...ChoiceType,
  extraStyle: PropTypes.object,
  /** Whether the answer eliminator blocks the choice: it cannot be dragged or selected. */
  blocked: PropTypes.bool,
  /** The answer eliminator's wording for the choice while it is eliminated, which names its tile. */
  eliminatedText: PropTypes.string,
  /** The choice's answer-masking id, for a choice in the pool. */
  maskId: PropTypes.string,
  /** The answer-masking id of a choice placed in a category, from `placedAnswerMaskingId`. */
  placedMaskId: PropTypes.string,
  categoryId: PropTypes.string,
  choiceIndex: PropTypes.number,
  onRemoveChoice: PropTypes.func,
  selectedItem: PropTypes.object,
  onSelectClick: PropTypes.func,
  /** Names a tile for a screen reader, from `{ id, value, categoryId }`; undefined leaves it to its content. */
  getChoiceLabel: PropTypes.func,
  /** Whether this tile is the one a keyboard drop just landed on, which takes focus. */
  shouldFocus: PropTypes.func,
  /** Told when this tile loses focus, from `{ id, categoryId, choiceIndex }`, so the drop's result leaves its name. */
  onChoiceBlur: PropTypes.func,
};

export default uid.withUid(DraggableChoice);
