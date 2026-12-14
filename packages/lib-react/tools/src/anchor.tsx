// @ts-nocheck

import React from 'react';
import { styled } from '@mui/material/styles';
import { color } from '@pie-lib/render-ui';

const StyledAnchor: any = styled('div')({
  cursor: 'pointer',
  width: '20px',
  height: '20px',
  position: 'absolute',
  borderRadius: '10px',
  backgroundColor: `var(--ruler-bg, ${color.paper()})`,
  transition: 'background-color 200ms ease-in',
  border: `solid 1px var(--ruler-stroke, ${color.primaryDark()})`,
  '&:hover': {
    backgroundColor: `var(--ruler-bg-hover, ${color.primaryLight()})`,
  },
});

const Anchor = ({ ...props }) => <StyledAnchor {...props} />;

export default Anchor;
