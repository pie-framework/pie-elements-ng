// @ts-nocheck

import React from 'react';
import IconButton from '@mui/material/IconButton';
import Delete from '@mui/icons-material/Delete';
import { PIE_TOOLBAR__CLASS, TOOLBAR_BACKGROUND, TOOLBAR_SHADOW } from '../constants.js';
import { styled } from '@mui/material/styles';
import { DoneButton } from '../components/common/done-button.js';
import { useToolbarZoom } from '../utils/toolbar-zoom.js';

const StyledToolbar: any = styled('div', {
  shouldForwardProp: (prop) => !['showDone', 'toolbarAlignment', 'isFocused', 'autoWidth', 'isHidden'].includes(prop),
})(({ showDone, toolbarAlignment, isFocused, autoWidth, isHidden }) => ({
  position: 'absolute',
  zIndex: 10,
  cursor: 'pointer',
  justifyContent: 'space-between',
  background: TOOLBAR_BACKGROUND,
  minWidth: showDone ? '280px' : '265px',
  margin: '5px 0 0 0',
  padding: '2px',
  boxShadow: TOOLBAR_SHADOW,
  boxSizing: 'border-box',
  display: 'flex',
  opacity: 1,
  ...(toolbarAlignment === 'right' && {
    right: 0,
  }),
  ...(autoWidth
    ? {
        width: 'auto',
      }
    : {
        width: '100%',
      }),
  ...(isHidden && {
    visibility: 'hidden',
  }),
}));

const StyledIconButton: any = styled(IconButton)({
  width: '28px',
  height: '28px',
  padding: '4px',
  verticalAlign: 'top',
});

const SharedContainer: any = styled('div')({
  display: 'flex',
});

function CustomToolbarWrapper(props) {
  const { children, deletable, toolbarOpts, autoWidth, isFocused, doneButtonRef, onDelete, showDone, onDone, style } = props;
  const customStyles = toolbarOpts.minWidth !== undefined ? { minWidth: toolbarOpts.minWidth } : {};
  const toolbarZoom = useToolbarZoom();

  return (
    <StyledToolbar
      className={PIE_TOOLBAR__CLASS}
      showDone={showDone}
      toolbarAlignment={toolbarOpts.alignment}
      isFocused={toolbarOpts.alwaysVisible || isFocused}
      autoWidth={autoWidth}
      isHidden={toolbarOpts.isHidden === true}
      style={{ ...customStyles, ...style, ...toolbarZoom }}
    >
      {children}

      <SharedContainer>
        {deletable && (
          <StyledIconButton aria-label="Delete" onMouseDown={(e) => onDelete?.(e)}>
            <Delete />
          </StyledIconButton>
        )}
        {showDone && <DoneButton doneButtonRef={doneButtonRef} onClick={onDone} />}
      </SharedContainer>
    </StyledToolbar>
  );
}

export default CustomToolbarWrapper;
