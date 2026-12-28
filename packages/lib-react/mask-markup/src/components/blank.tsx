// @ts-nocheck

import React, { useCallback, useEffect, useLayoutEffect, useReducer, useRef, useState } from 'react';
import PropTypes from 'prop-types';
import { renderMath } from '@pie-element/shared-math-rendering-mathjax';
import { debug } from '@pie-element/shared-utils';
import { useDraggable, useDroppable } from '@dnd-kit/core';
import { ANSWER_MASKING_CONTENT, ANSWER_MASKING_PLACED, draggableAttributes } from '@pie-lib/drag';
import { styled } from '@mui/material/styles';
import Chip from '@mui/material/Chip';
import classnames from 'clsx';
import { color } from '@pie-lib/render-ui';
import { describeBlank, describeChoiceTile, translatorFor } from '../announcements.js';
import { speakChoice } from '../choice-speech.js';
import { MATHJAX_IGNORE, visuallyHidden } from '../visually-hidden.js';
import { silenceUnnamedImages } from '../choice-html.js';
import { sanitizeModelHtml } from '@pie-element/shared-utils';

const log = debug('pie-lib:mask-markup:blank');

const StyledContent: any = styled('span')(({ dragged, over, selected, showsPointerCursor }) => ({
  border: `solid 0px ${color.primary()}`,
  // The named target takes the chip's box (WCAG 2.5.8); as a plain inline span it measured one text line.
  display: 'inline-flex',
  // An inline-flex box sits on its content's baseline, so a filled blank and an empty one would
  // land at different heights and the row would grow on the first drop.
  verticalAlign: 'middle',
  whiteSpace: 'nowrap',
  opacity: 1,
  cursor: 'default',
  ...(over && {
    whiteSpace: 'nowrap',
  }),
  ...((dragged || selected) && {
    opacity: 0.5,
  }),
  ...(showsPointerCursor && {
    '&:hover': {
      cursor: 'pointer',
    },
  }),
}));

const StyledDragHandle: any = styled('span')({
  display: 'inline-flex',
  touchAction: 'none',
  // A placed answer the answer eliminator blocks cannot be moved.
  '&[aria-disabled="true"]': { cursor: 'not-allowed' },
});

const StyledChip: any = styled(Chip)(() => ({
  backgroundColor: color.background(),
  border: `2px dashed ${color.text()}`,
  touchAction: 'none',
  color: color.text(),
  fontSize: 'inherit',
  // MUI 7's Chip sets a 1.5 line height; the legacy blank inherited normal, as its choices do.
  lineHeight: 'normal',
  maxWidth: '374px',
  position: 'relative',
  borderRadius: '3px',
  '&.over': {
    whiteSpace: 'nowrap',
    overflow: 'hidden',
  },
  '&.parentOver': {
    border: `1px solid ${color.borderDark()}`,
    backgroundColor: color.backgroundDark(),
  },
  '&.correct': {
    border: `solid 1px ${color.correct()}`,
  },
  '&.incorrect': {
    border: `solid 1px ${color.incorrect()}`,
  },
  '&.Mui-disabled': {
    opacity: 1,
  },
}));

const StyledChipLabel: any = styled('span')(() => ({
  whiteSpace: 'normal',
  // Added for touch devices, for image content.
  // This will prevent the context menu from appearing and not allowing other interactions with the image.
  // If interactions with the image in the token will be requested we should handle only the context Menu.
  pointerEvents: 'none',
  '& img': {
    display: 'block',
    padding: '2px 0',
  },
  // Remove default <p> margins to ensure consistent spacing across all wrapped content (p, span, div, math)
  // Padding for top and bottom will instead be controlled by the container for consistent layout
  // Ensures consistent behavior with pie-api-browser, where marginTop is already removed by a Bootstrap stylesheet
  '& p': {
    marginTop: '0',
    marginBottom: '0',
  },
  '& mjx-frac': {
    fontSize: '120% !important',
  },
  '& mjx-mn:has(~ mjx-mfrac), mjx-mfrac ~ mjx-mn': {
    fontSize: '120% !important',
  },
  '&.over': {
    whiteSpace: 'nowrap',
    overflow: 'hidden',
  },
  '&.hidden': {
    color: 'transparent',
    opacity: 0,
  },
  // The choice held over the blank, centred where it would land. The blank keeps its size meanwhile,
  // so a longer choice ends in an ellipsis.
  '&.dragged': {
    position: 'absolute',
    left: 12,
    right: 12,
    textAlign: 'center',
    textOverflow: 'ellipsis',
    top: '50%',
    transform: 'translateY(-50%)',
  },
}));

function BlankContent({
  disabled,
  choice,
  isOver,
  isDragging,
  dragItem,
  correct,
  emptyResponseAreaWidth = 0,
  emptyResponseAreaHeight = 0,
}) {
  const rootRef = useRef(null);
  const spanRef = useRef(null);
  const frozenRef = useRef(null); // to use during dragging to prevent flickering
  const measuringRef = useRef(false); // guard against ResizeObserver feedback loops
  const [dimensions, setDimensions] = useState({ height: 0, width: 0 });

  const handleImageLoad = () => {
    updateDimensions();
  };

  const handleElements = () => {
    const imageElement = spanRef.current?.querySelector('img');
    if (imageElement) {
      imageElement.onload = handleImageLoad;
    } else {
      setTimeout(() => {
        updateDimensions();
      }, 300);
    }
  };

  const getMeasureNode = () => {
    if (!spanRef.current) {
      return null;
    }

    const mjx = spanRef.current.querySelector('mjx-container');

    if (mjx && spanRef.current.parentElement) {
      return spanRef.current.parentElement;
    }

    const img = spanRef.current.querySelector('img');

    if (img) {
      // If there's text alongside the image, measure the full span to capture both dimensions
      const hasTextContent = spanRef.current.textContent.trim().length > 0;

      return hasTextContent ? spanRef.current : img;
    }

    return spanRef.current;
  };

  const updateDimensions = () => {
    if (spanRef.current && rootRef.current && !measuringRef.current) {
      measuringRef.current = true;
      // Temporarily set rootRef width to 'auto' for natural measurement
      rootRef.current.style.width = 'auto';
      rootRef.current.style.height = 'auto';
      rootRef.current.offsetHeight;

      const measureNode = getMeasureNode();
      const node = measureNode || spanRef.current;
      const rect = node.getBoundingClientRect();
      const width = node.offsetWidth || rect.width || 0;
      const height = Math.max(
        node.offsetHeight || 0,
        rect.height || 0,
        node.scrollHeight || 0,
        spanRef.current.scrollHeight || 0,
      );

      const PADDING = 12;
      const BORDER_WIDTH = 2;
      const ADDITIONAL_SPACE = 1;
      // padding and border on each side
      const widthWithPadding = width + 2 * PADDING + 2 * BORDER_WIDTH + ADDITIONAL_SPACE;
      // padding and border on top and bottom
      const heightWithPadding = height + 2 * PADDING + 2 * BORDER_WIDTH + ADDITIONAL_SPACE;

      const responseAreaWidth = parseFloat(emptyResponseAreaWidth) || 0;
      const responseAreaHeight = parseFloat(emptyResponseAreaHeight) || 0;

      const adjustedWidth = widthWithPadding <= responseAreaWidth ? responseAreaWidth : widthWithPadding;
      const adjustedHeight = heightWithPadding <= responseAreaHeight ? responseAreaHeight : heightWithPadding;

      setDimensions((prevState) => ({
        width: adjustedWidth > responseAreaWidth ? adjustedWidth : prevState.width,
        height: adjustedHeight > responseAreaHeight ? adjustedHeight : prevState.height,
      }));

      const nextWidth = `${adjustedWidth}px`;
      const nextHeight = `${adjustedHeight}px`;
      if (rootRef.current.style.width !== nextWidth) {
        rootRef.current.style.width = nextWidth;
      }
      if (rootRef.current.style.height !== nextHeight) {
        rootRef.current.style.height = nextHeight;
      }
      measuringRef.current = false;
    }
  };

  const getRootDimensions = () => {
    // Handle potential non-numeric values
    const responseAreaWidth = !isNaN(parseFloat(emptyResponseAreaWidth)) ? parseFloat(emptyResponseAreaWidth) : 0;
    const responseAreaHeight = !isNaN(parseFloat(emptyResponseAreaHeight)) ? parseFloat(emptyResponseAreaHeight) : 0;

    const rootStyle = {
      height: dimensions.height || responseAreaHeight,
      width: dimensions.width || responseAreaWidth,
    };

    // add minWidth, minHeight if width and height are not defined
    return {
      ...rootStyle,
      ...(responseAreaWidth ? {} : { minWidth: 90 }),
      ...(responseAreaHeight ? {} : { minHeight: 32 }),
    };
  };

  useEffect(() => {
    handleElements();
  }, []);

  // Re-measure when the element first becomes visible — covers the tabbed-view case
  // where the initial measurement happened while the tab was hidden (size 0).
  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined' || !rootRef.current) return undefined;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) updateDimensions();
      },
      { threshold: 0 },
    );
    io.observe(rootRef.current);
    return () => io.disconnect();
  }, []);

  // Render math for the placeholder/preview when dragging over
  useEffect(() => {
    if (rootRef.current) {
      renderMath(rootRef.current);
    }
  }, [correct, isOver, dragItem?.choice?.value]);

  useEffect(() => {
    if (!choice) {
      setDimensions({ height: 0, width: 0 });
      return;
    }
    handleElements();
  }, [choice?.value]);

  useEffect(() => {
    if (!isOver && !isDragging) {
      const { offsetWidth, offsetHeight } = rootRef.current;
      // Rendered hidden (display: none), as Quiz Engine first renders an item, the blank measures 0.
      // Saving that would collapse it the first time a choice is held over it, so keep no size and
      // let the drag use the blank's own.
      frozenRef.current = offsetWidth ? { width: offsetWidth, height: offsetHeight } : null;
    }
  }, [choice, isOver, isDragging]);

  const draggedLabel = dragItem && isOver && dragItem.choice && dragItem.choice.value;
  const label = choice && choice.value;

  // Before the blank is painted or read; its HTML is only drawn again when what it shows changes.
  useLayoutEffect(() => {
    silenceUnnamedImages(rootRef.current);
  }, [label, draggedLabel]);
  const style =
    (isOver || isDragging) && frozenRef.current
      ? {
          width: frozenRef.current.width,
          height: frozenRef.current.height,
        }
      : getRootDimensions();

  return (
    <StyledChip
      clickable={false}
      disabled={disabled}
      ref={rootRef}
      component="span"
      label={
        <React.Fragment>
          <StyledChipLabel
            ref={spanRef}
            draggable={true}
            className={classnames({
              over: isOver,
              hidden: draggedLabel,
            })}
            dangerouslySetInnerHTML={{ __html: sanitizeModelHtml(label) }}
          />
          {draggedLabel && (
            <StyledChipLabel
              draggable={true}
              className={classnames({
                over: isOver,
                dragged: true,
              })}
              dangerouslySetInnerHTML={{ __html: sanitizeModelHtml(draggedLabel) }}
            />
          )}
        </React.Fragment>
      }
      className={classnames({
        over: isOver,
        parentOver: isOver,
        correct: correct !== undefined && correct,
        incorrect: correct !== undefined && !correct,
      })}
      variant={disabled ? 'outlined' : undefined}
      style={style}
    />
  );
}

BlankContent.propTypes = {
  id: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
  disabled: PropTypes.bool,
  duplicates: PropTypes.bool,
  choice: PropTypes.object,
  isOver: PropTypes.bool,
  dragItem: PropTypes.object,
  correct: PropTypes.bool,
  onChange: PropTypes.func,
  emptyResponseAreaWidth: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
  emptyResponseAreaHeight: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
  instanceId: PropTypes.string,
};

// New functional component using @dnd-kit hooks
function DragDropBlank({
  id,
  disabled,
  duplicates,
  choice,
  correct,
  onChange,
  emptyResponseAreaWidth = 0,
  emptyResponseAreaHeight = 0,
  instanceId,
  language,
  selectedItem,
  onSelectClick,
  onPlacementClick,
  onTargetFocus,
  blocked = false,
  unavailable = false,
  maskId,
  position,
}) {
  const [isHovered, setIsHovered] = useState(false);
  // Re-renders once the language's catalog lands, for an element that did not preload it.
  const [, relabel] = useReducer((n) => n + 1, 0);

  const dragData = {
    id,
    choice,
    instanceId,
    fromChoice: false, // This is from a blank, not from choices
    type: 'MaskBlank',
  };

  // A keyboard or click placement fills the blank that has focus. Turning that focused button into a
  // non-interactive element made VoiceOver drop its focus to the page and read the page's name instead of the
  // placement. So a blank that held focus when it was filled stays a button, and the tab stop, until focus
  // leaves it (see `isNativeTabStop`).
  const [holdsFocus, setHoldsFocus] = useState(false);
  const pointerFocus = useRef(false);

  // Setup draggable functionality
  const {
    attributes: dragAttributes,
    listeners: dragListeners,
    setNodeRef: setDragNodeRef,
    isDragging,
  } = useDraggable({
    id: `mask-blank-drag-${id}`,
    disabled: disabled || !choice || blocked,
    data: dragData,
    // dnd-kit's own `attributes` default tabIndex to 0 unconditionally, even when
    // `disabled` — so a non-draggable (empty) blank stays a native Tab stop of its own.
    // For a drop-zone (droppable blank), that duplicates the outer wrapper's own tab stop
    // (see isNativeTabStop below) at the exact same position, so Tab/Shift+Tab has to
    // pass through both to move anywhere visibly, making every other press look like a
    // no-op. Drop it out of the tab order here whenever it isn't independently
    // reachable/interactive, leaving the outer wrapper (for an empty blank) or
    // nothing (for a disabled blank) as the sole stop.
    attributes: {
      // A blank that holds focus is the one tab stop, as its answer is not tabbable beside it.
      tabIndex: choice && !disabled && !holdsFocus ? 0 : -1,
    },
  });

  // The placed tile, to wait on its math: until the math renderer has started, math cannot be spoken, so
  // the tile and the blank keep their plain names and are named again once the math has rendered.
  const tileRef = useRef(null);
  const setTileRef = useCallback(
    (node) => {
      tileRef.current = node;
      setDragNodeRef(node);
    },
    [setDragNodeRef],
  );
  const awaitsSpeech = !!choice && !speakChoice(choice.value).complete;

  useEffect(() => {
    if (!awaitsSpeech || !tileRef.current) return undefined;

    let mounted = true;

    Promise.resolve(renderMath(tileRef.current)).then(() => mounted && relabel());

    return () => {
      mounted = false;
    };
  }, [awaitsSpeech, choice?.value]);

  // Setup droppable functionality
  const {
    setNodeRef: setDropNodeRef,
    isOver,
    active: dragItem,
  } = useDroppable({
    id: `mask-blank-drop-${id}`,
    data: {
      id: id,
      accepts: ['MaskBlank'],
      instanceId: instanceId,
    },
  });

  const isSelected = !!selectedItem && selectedItem.fromChoice === false && selectedItem.id === id;

  const handleClick = (e?) => {
    pointerFocus.current = false;

    // The answer eliminator's masking mode blocks a placed answer: it can be neither picked up nor
    // replaced until the mode is off.
    if (disabled || blocked || unavailable) return;

    if (isSelected) {
      // Clicking this blank's already-selected content again deselects it.
      onSelectClick?.(dragData);
    } else if (selectedItem) {
      // Something else is selected — place it here, whether this blank is currently
      // empty or already filled (the same commitPlacement logic drag-and-drop uses).
      // Only an empty blank changes role when it is filled; a filled one keeps its answer's own focus.
      if (!choice && e?.currentTarget && e.currentTarget === e.currentTarget.ownerDocument.activeElement) {
        setHoldsFocus(true);
      }

      onPlacementClick?.(id);
    } else if (choice) {
      // Nothing selected yet, and this blank holds an answer — select it for moving
      // elsewhere, the same way Tab+Space/Enter does.
      onSelectClick?.(dragData);
    }

    // Empty blank clicked with nothing selected: nothing to place or select.
  };

  // An empty blank isn't draggable, so dnd-kit's own attributes (only applied to the
  // inner node, and only when draggable) never make it tabbable — this outer wrapper
  // needs its own focus/activation handling so "select a choice, then Tab to a blank
  // and press Space/Enter" works even when the blank is empty. This is independent of,
  // and doesn't change, the existing in-drag Tab-cycling (that's driven by an active
  // dnd-kit drag, not native focus).
  //
  // Only made a native Tab stop when NOT draggable (i.e. empty): when the blank is
  // filled, the inner node is already independently tabbable via dnd-kit's own
  // attributes for the existing pick-up-to-move gesture, and adding a second, outer Tab
  // stop for the same visual chip would add an extra stop to the existing Tab order —
  // the same double-tab-stop bug already found and fixed once in match-list/image-
  // cloze-association's equivalent code.
  // A group when it is no tab stop, named by its position in every state: a keyboard placement turns
  // the focused button into a group, and focus stays on it. Blank ids are the authored {{n}}
  // placeholders, numbered from 0.
  const isNativeTabStop = !disabled && (!choice || holdsFocus);
  const isInnerDraggable = !!choice && !disabled;

  const handleKeyDown = (e) => {
    if (e.code === 'Space' || e.code === 'Enter') {
      e.preventDefault();
      handleClick(e);
    }
  };

  // With a choice selected by click, Enter on a filled blank puts the choice here, as its announcement says;
  // otherwise dnd-kit's keyboard sensor would pick up the answer already in the blank. A live drag and the
  // blank's own selected answer keep dnd-kit's handling.
  const handleDragHandleKeyDown = (e) => {
    const placesSelectedChoice =
      !!selectedItem && !isSelected && !dragItem && !isNativeTabStop && isInnerDraggable && !blocked && !unavailable;

    if (placesSelectedChoice && (e.code === 'Space' || e.code === 'Enter')) {
      e.preventDefault();
      e.stopPropagation();
      handleClick(e);
      return;
    }

    dragListeners?.onKeyDown?.(e);
  };

  const t = translatorFor(language, relabel);
  // A blank says what it holds, an image by its alt text and math spoken, and one with nothing to say (an
  // image without alt text) by its position; until its math has rendered it keeps its plain name and the
  // content speaks.
  const blankName = describeBlank(t, id, choice, position) ?? t('blank', { index: Number(id) + 1 });
  // dnd-kit calls the focused tile "draggable"; it is an answer choice in a blank.
  const tileName = isInnerDraggable ? describeChoiceTile(t, choice, id, position) : undefined;
  const tileA11y = tileName ? { 'aria-label': tileName } : {};

  const hasSelection = !!selectedItem;
  // While a drag is live, dnd-kit's `isOver` is the only authority on which blank will receive the
  // drop: it is picked by rectIntersection against the overlay, not by the pointer. A drag also sets
  // a selection (see DragInTheBlank.handleDragStart), so letting pointer hover count here would
  // light up the blank under the pointer as well as the one dnd-kit chose, and only one of them
  // actually takes the drop. Pointer hover only signals receptiveness for click-to-place.
  const showsHoverEffect = !!dragItem ? isOver : isOver || (hasSelection && isHovered && !disabled);

  return (
    <StyledContent
      ref={setDropNodeRef}
      {...(maskId !== undefined && { [ANSWER_MASKING_PLACED]: maskId })}
      // Only a button is named here. A filled blank's name is hidden text before its answer (below): as a
      // group's name it was read again, with "group", whenever focus entered the answer inside it.
      {...(isNativeTabStop ? { role: 'button', 'aria-label': blankName } : {})}
      {...(unavailable && { 'aria-disabled': true })}
      data-pie-blank-id={id}
      tabIndex={isNativeTabStop ? 0 : -1}
      onClick={handleClick}
      onKeyDown={isNativeTabStop ? handleKeyDown : undefined}
      onMouseDown={() => {
        pointerFocus.current = true;
      }}
      onFocus={() => {
        // Focus a pointer gave is not a key arriving at the blank, and its click says what it did.
        if (pointerFocus.current) {
          pointerFocus.current = false;
          return;
        }

        onTargetFocus?.(id);
      }}
      onBlur={(e) => {
        // The window losing focus blurs the element with no `relatedTarget` while it stays the active one, and
        // it takes focus again as it was; only focus moving elsewhere ends the hold.
        if (holdsFocus && !e.currentTarget.contains(e.relatedTarget) && e.currentTarget.ownerDocument.activeElement !== e.currentTarget) {
          setHoldsFocus(false);
        }
      }}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      dragged={isDragging}
      over={showsHoverEffect}
      selected={isSelected}
      showsPointerCursor={hasSelection && !disabled}
    >
      {!isNativeTabStop && (
        <span className={MATHJAX_IGNORE} style={visuallyHidden}>
          {blankName}
        </span>
      )}
      <StyledDragHandle
        ref={setTileRef}
        {...(maskId !== undefined && { [ANSWER_MASKING_CONTENT]: '' })}
        {...(isInnerDraggable ? { ...draggableAttributes(dragAttributes), ...tileA11y } : {})}
        {...dragListeners}
        onKeyDown={handleDragHandleKeyDown}
      >
        <BlankContent
          id={id}
          disabled={disabled}
          duplicates={duplicates}
          choice={choice}
          isOver={showsHoverEffect}
          dragItem={dragItem?.data?.current}
          correct={correct}
          onChange={onChange}
          emptyResponseAreaWidth={emptyResponseAreaWidth}
          emptyResponseAreaHeight={emptyResponseAreaHeight}
          instanceId={instanceId}
        />
      </StyledDragHandle>
    </StyledContent>
  );
}

DragDropBlank.propTypes = {
  id: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
  disabled: PropTypes.bool,
  duplicates: PropTypes.bool,
  choice: PropTypes.object,
  correct: PropTypes.bool,
  onChange: PropTypes.func,
  emptyResponseAreaWidth: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
  emptyResponseAreaHeight: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
  instanceId: PropTypes.string,
  language: PropTypes.string,
  selectedItem: PropTypes.object,
  onSelectClick: PropTypes.func,
  onPlacementClick: PropTypes.func,
  onTargetFocus: PropTypes.func,
  /** Whether the answer eliminator's masking mode blocks the placed answer: it cannot be moved. */
  blocked: PropTypes.bool,
  /** The blank takes no answer, and says so: the answer eliminator's masking mode is on, and it is empty. */
  unavailable: PropTypes.bool,
  /** The placed answer's answer-masking id, for a filled blank. */
  maskId: PropTypes.string,
  /** The placed answer's position among the choices, from 1, which names one with nothing to say. */
  position: PropTypes.number,
};

export default DragDropBlank;
