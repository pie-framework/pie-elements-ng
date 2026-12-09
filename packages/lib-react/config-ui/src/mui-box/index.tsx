// @ts-nocheck

import React from 'react';
import PropTypes from 'prop-types';
import { styled } from '@mui/material/styles';
import { color } from '@pie-lib/render-ui';

const StyledMuiBox: any = styled('div')(({ theme, focused }) => {
  return {
    paddingTop: theme.spacing(1),
    paddingBottom: theme.spacing(1),
    position: 'relative',
    '&:before': {
      left: 0,
      right: 0,
      bottom: 0,
      height: '1px',
      content: '""',
      position: 'absolute',
      transition: 'background-color 200ms cubic-bezier(0.4, 0, 0.2, 1) 0ms',
      pointerEvents: 'none',
      backgroundColor: color.borderDark(),
    },
    '&:hover:before': {
      height: '2px',
    },
    '&:after': {
      left: 0,
      right: 0,
      bottom: 0,
      height: '2px',
      content: '""',
      position: 'absolute',
      transform: focused ? 'scaleX(1)' : 'scaleX(0)',
      transition: 'transform 200ms cubic-bezier(0.0, 0, 0.2, 1) 0ms',
      pointerEvents: 'none',
      backgroundColor: color.primary(),
    },
  };
});

const MuiBox = ({ children, focused }) => {
  return <StyledMuiBox focused={focused}>{children}</StyledMuiBox>;
};

MuiBox.propTypes = {
  children: PropTypes.oneOfType([PropTypes.arrayOf(PropTypes.node), PropTypes.node]).isRequired,
  focused: PropTypes.bool.isRequired,
};

export default MuiBox;
