// @ts-nocheck

import React from 'react';
import { styled } from '@mui/material/styles';
import PropTypes from 'prop-types';
import { color } from '@pie-lib/render-ui';

const BaseLine = styled('line')({
  strokeWidth: 2,
  stroke: color.primary(),
});

export function Line({ y, width }) {
  return <BaseLine x1={0} y1={y} x2={width} y2={y} />;
}

Line.propTypes = {
  y: PropTypes.number.isRequired,
  width: PropTypes.number.isRequired,
};

export default Line;
