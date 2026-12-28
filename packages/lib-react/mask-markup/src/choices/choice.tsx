// @ts-nocheck

import React, { useEffect, useLayoutEffect, useReducer, useRef } from 'react';
import PropTypes from 'prop-types';
import { useDraggable } from '@dnd-kit/core';
import {
  ANSWER_MASKING_CONTENT,
  ANSWER_MASKING_ID,
  EliminatedText,
  draggableAttributes,
  withEliminatedText,
} from '@pie-lib/drag';
import { styled } from '@mui/material/styles';
import Chip from '@mui/material/Chip';
import { renderMath } from '@pie-element/shared-math-rendering-mathjax';
import { color } from '@pie-lib/render-ui';
import { sanitizeModelHtml } from '@pie-element/shared-utils';
import { describeChoiceTile, describeUnnamedImage, translatorFor } from '../announcements.js';
import { silenceUnnamedImages } from '../choice-html.js';

export const DRAG_TYPE = 'MaskBlank';

const StyledChoice: any = styled('span')(({ theme, disabled, dragOverlay }) => ({
  border: `solid 0px ${theme.palette.primary.main}`,
  // The drag overlay is sized without this margin, so its copy takes none, or its text wraps.
  margin: dragOverlay ? 0 : theme.spacing(0.5),
  transform: 'translate(0, 0)',
  display: 'inline-flex',
  // A choice that cannot be dragged, such as one the answer eliminator blocks, says so to the pointer.
  '&[aria-disabled="true"]': { cursor: 'not-allowed' },
  // A finger on the choice drags it; the board around it leaves the touch to the page. A choice
  // that cannot be dragged leaves it to the page too.
  touchAction: disabled ? 'auto' : 'none',
}));

// What the answer eliminator puts its toggle in, beside the draggable tile: inside the tile the
// toggle would be part of what drags and selects. It takes the tile's margin, so a mask laid over
// it covers the tile alone.
const StyledMaskContainer: any = styled('span')(({ theme }) => ({
  display: 'inline-flex',
  alignItems: 'center',
  margin: theme.spacing(0.5),
  // Forced colours dash the hatch's outline, which lands on the chip's solid border here, so the
  // border is dashed with it.
  '@media (forced-colors: active)': {
    '&.pie-answer-eliminator-hatched[data-pie-answer-eliminated="true"] .MuiChip-root': { borderStyle: 'dashed' },
  },
}));

const StyledChip: any = styled(Chip)(({selected}) => ({
  // White keeps the chip opaque when no theme is set; a selected chip is tinted, so it differs from one that
  // only has keyboard focus by more than a hairline. The tint and the text on it are the theme's selected-choice
  // pair, which mixes the text into the page by default: `primary-light` is unrelated to the text colour and
  // was unreadable under the dark theme and several colour schemes.
  backgroundColor: selected ? color.choiceSelectedBg() : color.v('pie')('background', color.defaults.WHITE),
  // A selected chip has a thick ring, drawn as an outline inside the border so selecting keeps the chip's
  // size, which a drag holds. An outline, unlike a box shadow, survives forced colours. Its opacity is
  // left alone: dimming the text would lower its contrast.
  border: `1px solid ${selected ? color.buttonFocusOutline() : color.text()}`,
  ...(selected && {
    outline: `3px solid ${color.buttonFocusOutline()}`,
    outlineOffset: '-3px',
  }),
  color: selected ? color.choiceSelectedColor() : color.text(),
  alignItems: 'center',
  display: 'inline-flex',
  height: 'initial',
  minHeight: '32px',
  fontSize: 'inherit',
  // MUI 7's Chip sets a 1.5 line height; the legacy tile inherited normal, and text tiles grew.
  lineHeight: 'normal',
  whiteSpace: 'pre-wrap',
  maxWidth: '374px',
  // Added for touch devices, for image content.
  // This will prevent the context menu from appearing and not allowing other interactions with the image.
  // If interactions with the image in the token will be requested we should handle only the context Menu.
  pointerEvents: 'none',
  borderRadius: '3px',
  paddingTop: '12px',
  paddingBottom: '12px',

  '&.Mui-disabled': {
    opacity: 1,
  },
}));

const StyledChipLabel: any = styled('span')(() => ({
  whiteSpace: 'normal',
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
}));

export default function Choice({
  choice,
  disabled,
  blocked = false,
  eliminatedText,
  maskId,
  position,
  instanceId,
  selectedItem,
  onSelectClick,
  language,
  dragOverlay,
}) {
  const rootRef = useRef(null);
  // Re-renders once the language's catalog lands, for an element that did not preload it.
  const [, relabel] = useReducer((n) => n + 1, 0);

  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: `choice-${choice.id}`,
    data: { choice, instanceId, fromChoice: true, type: DRAG_TYPE },
    disabled: disabled || blocked,
  });

  // Before the tile is painted or read; its HTML is only drawn again when the choice changes.
  useLayoutEffect(() => {
    silenceUnnamedImages(rootRef.current);
  }, [choice.value]);

  useEffect(() => {
    let mounted = true;

    // Math is spoken once the math renderer has started, so the tile is named again when its math has rendered.
    Promise.resolve(renderMath(rootRef.current)).then(() => mounted && relabel());

    return () => {
      mounted = false;
    };
  }, [choice.value]);

  // dnd-kit calls the focused tile "draggable"; it is an answer choice, named with its math spoken. A disabled
  // tile is named by its content, which an image without alt text no longer gives it, so it has its position.
  const t = translatorFor(language, relabel);
  const tileName = disabled ? describeUnnamedImage(t, choice, position) : describeChoiceTile(t, choice, undefined, position);
  const tileA11y = tileName ? { 'aria-label': withEliminatedText(tileName, eliminatedText) } : {};

  const isSelected = !!selectedItem && selectedItem.fromChoice === true && selectedItem.choice.id === choice.id;

  const handleClick = (e) => {
    if (disabled) return;

    e.stopPropagation();
    // A choice the answer eliminator blocks cannot be picked up, by a click as by a drag.
    if (blocked) return;
    onSelectClick?.({ choice, instanceId, fromChoice: true, type: DRAG_TYPE });
  };

  // A drag holds the token at its size, rounded up: `offsetWidth` can round down and wrap its text.
  const rect = isDragging ? rootRef.current?.getBoundingClientRect() : undefined;
  const masked = maskId !== undefined && !dragOverlay;

  const tile = (
    <StyledChoice
      ref={setNodeRef}
      style={{
        ...(isDragging && {
          width: rect?.width ? Math.ceil(rect.width) : 90, // min-width of chip is 90px, so if we don't have the width, we can use 90px as a fallback
          height: rect?.height ? Math.ceil(rect.height) : 32, // min-height of chip is 32px, so if we don't have the height, we can use 32px as a fallback
        }),
        // Its container holds the margin.
        ...(masked && { margin: 0 }),
      }}
      disabled={disabled || blocked}
      selected={isSelected}
      dragOverlay={dragOverlay}
      onClick={handleClick}
      {...listeners}
      {...draggableAttributes(attributes)}
      {...tileA11y}
    >
      <StyledChip
        clickable={false}
        disabled={disabled}
        selected={isSelected}
        ref={rootRef}
        label={
          <StyledChipLabel
            {...{ [ANSWER_MASKING_CONTENT]: '' }}
            dangerouslySetInnerHTML={{ __html: sanitizeModelHtml(choice.value) }}
          />
        }
      />
      {!tileA11y['aria-label'] && <EliminatedText text={eliminatedText} />}
    </StyledChoice>
  );

  // A tile in the choices pool, which the answer eliminator can mask, is found by its `maskId`.
  return masked ? <StyledMaskContainer {...{ [ANSWER_MASKING_ID]: maskId }}>{tile}</StyledMaskContainer> : tile;
}

Choice.propTypes = {
  choice: PropTypes.object.isRequired,
  disabled: PropTypes.bool,
  /** Whether the answer eliminator blocks the choice: it cannot be dragged or selected. */
  blocked: PropTypes.bool,
  /** The answer eliminator's wording for the choice while it is eliminated, which names its tile. */
  eliminatedText: PropTypes.string,
  /** The choice's answer-masking id, for a tile in the choices pool. */
  maskId: PropTypes.string,
  /** Its position among the choices, from 1, which names a tile with nothing to say (an image without alt text). */
  position: PropTypes.number,
  instanceId: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
  selectedItem: PropTypes.object,
  onSelectClick: PropTypes.func,
  language: PropTypes.string,
  // The copy dnd-kit's drag overlay draws under the pointer.
  dragOverlay: PropTypes.bool,
};
