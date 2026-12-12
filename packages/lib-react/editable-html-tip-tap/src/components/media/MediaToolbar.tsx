// @ts-nocheck

import React from 'react';
import PropTypes from 'prop-types';
import { styled } from '@mui/material/styles';
import { color } from '@pie-lib/render-ui';

const StyledRoot: any = styled('span')(() => ({
  position: 'relative',
  bottom: '5px',
  left: 0,
  width: '100%',
  background: color.paper(),
  display: 'inline-flex',
  padding: '5px',
  boxShadow: `0px 4px 4px ${color.shadowAt(25)}`,
}));

const StyledEditContainer: any = styled('span')(() => ({
  cursor: 'pointer',
  flex: 3,
  border: `solid ${color.borderDark()}`,
  textAlign: 'right',
  borderWidth: '0 2px 0 0',
  marginRight: '5px',
  paddingRight: '5px',
}));

const StyledRemoveContainer: any = styled('span')({
  cursor: 'pointer',
});

class MediaToolbar extends React.Component {
  static propTypes = {
    onEdit: PropTypes.func,
    hideEdit: PropTypes.bool,
    onRemove: PropTypes.func,
  };

  render() {
    const { hideEdit, onEdit, onRemove } = this.props;

    return (
      <StyledRoot>
        {hideEdit ? null : <StyledEditContainer onClick={onEdit}>Edit Settings</StyledEditContainer>}
        <StyledRemoveContainer onClick={onRemove}>Remove</StyledRemoveContainer>
      </StyledRoot>
    );
  }
}

export default MediaToolbar;
