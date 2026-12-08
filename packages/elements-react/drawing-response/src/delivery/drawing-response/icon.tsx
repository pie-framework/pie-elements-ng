// @ts-nocheck

import React from 'react';
import PropTypes from 'prop-types';

import {
  mdiCircle,
  mdiCursorDefault,
  mdiEraser,
  mdiFormatColorFill,
  mdiFormatColorText,
  mdiMinus,
  mdiPencil,
  mdiRectangle,
} from './copied/mdi/paths.js';

const IconWrapper = ({ path }) => {
  let iconPath;

  switch (path) {
    case 'mdiPencil':
      iconPath = mdiPencil;
      break;
    case 'mdiMinus':
      iconPath = mdiMinus;
      break;
    case 'mdiCircle':
      iconPath = mdiCircle;
      break;
    case 'mdiRectangle':
      iconPath = mdiRectangle;
      break;
    case 'mdiFormatColorText':
      iconPath = mdiFormatColorText;
      break;
    case 'mdiFormatColorFill':
      iconPath = mdiFormatColorFill;
      break;
    case 'mdiEraser':
      iconPath = mdiEraser;
      break;
    default:
      iconPath = mdiCursorDefault;
      break;
  }

  // The markup @mdi/react rendered for size 0.8; its flips and half turn cancel out, so no transform.
  return (
    <svg viewBox="0 0 24 24" style={{ width: '1.2rem', height: '1.2rem' }} role="presentation">
      <path d={iconPath} style={{ fill: '#2B3963' }} />
    </svg>
  );
};

IconWrapper.propTypes = {
  path: PropTypes.string.isRequired,
};

export default IconWrapper;
