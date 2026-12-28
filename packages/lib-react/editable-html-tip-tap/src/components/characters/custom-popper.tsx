// @ts-nocheck

import React from 'react';
import { styled } from '@mui/material/styles';
import Popper from '@mui/material/Popper';
import Typography from '@mui/material/Typography';
import { color } from '@pie-lib/render-ui';
import { useToolbarZoom } from '../../utils/toolbar-zoom.js';

const StyledPopper: any = styled(Popper)({
  pointerEvents: 'none',
  zIndex: 99999,
});

// The preview is zoomed inside the popper, not the popper itself, which the popper places in the
// window's pixels. It sets its text colour with its background: in `<body>` it would take the page's,
// which a dark scheme makes light, on a white fill.
const Preview: any = styled('div')({
  background: color.paper(),
  color: color.text(),
  padding: '10px',
});

const StyledTypography: any = styled(Typography)({
  fontSize: 50,
  textAlign: 'center',
});

// A character's preview grows with browser zoom and holds its 200% size past it, as the toolbar's
// tooltips do (PIE-1867).
const CustomPopper = ({ children, ...props }) => {
  const zoom = useToolbarZoom();

  return (
    <StyledPopper
      id="mouse-over-popover"
      open
      anchorOrigin={{
        vertical: 'bottom',
        horizontal: 'left',
      }}
      transformOrigin={{
        vertical: 'top',
        horizontal: 'left',
      }}
      disableRestoreFocus
      disableAutoFocus
      {...props}
    >
      <Preview style={zoom}>
        <StyledTypography>{children}</StyledTypography>
      </Preview>
    </StyledPopper>
  );
};

export default CustomPopper;
