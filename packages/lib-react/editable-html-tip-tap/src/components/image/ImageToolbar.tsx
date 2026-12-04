// @ts-nocheck

import PropTypes from 'prop-types';
import React from 'react';
import { debug } from '@pie-element/shared-vendor';
import { createRoot } from 'react-dom/client';
import { styled } from '@mui/material/styles';

import AltDialog from './AltDialog.js';
import { MarkButton } from '../common/toolbar-buttons.js';

const log = debug('@pie-lib:editable-html:plugins:image:image-toolbar');

const StyledHolder: any = styled('div')(({ theme }) => ({
  paddingLeft: theme.spacing.unit,
  display: 'flex',
  alignItems: 'center',
}));

const StyledAltText: any = styled('span', {
  shouldForwardProp: (prop) => !['disabled', 'hasAlignmentButtons'].includes(prop),
})(({ disabled, hasAlignmentButtons }) => ({
  ...(disabled && {
    opacity: 0.5,
  }),
  ...(hasAlignmentButtons && {
    borderLeft: '1px solid grey',
    paddingLeft: 8,
    marginLeft: 4,
  }),
}));

const AlignmentButton = ({ alignment, active, onClick }) => {
  return (
    <MarkButton active={active} onToggle={() => onClick(alignment)} label={alignment}>
      {alignment}
    </MarkButton>
  );
};

AlignmentButton.propTypes = {
  alignment: PropTypes.string.isRequired,
  active: PropTypes.bool.isRequired,
  onClick: PropTypes.func.isRequired,
};

export class ImageToolbar extends React.Component {
  static propTypes = {
    onChange: PropTypes.func.isRequired,
    alignment: PropTypes.string,
    alt: PropTypes.string,
    imageLoaded: PropTypes.bool,
    disableImageAlignmentButtons: PropTypes.bool,
  };

  onAltTextDone: any = (newAlt) => {
    log('[onAltTextDone]: alt:', newAlt);

    this.props.onChange({ alt: newAlt }, true);
  };

  onAlignmentClick: any = (alignment) => {
    log('[onAlignmentClick]: alignment:', alignment);
    this.props.onChange({ alignment });
  };

  renderDialog: any = () => {
    const { alt } = this.props;
    const popoverEl = document.createElement('div');
    const root = createRoot(popoverEl);

    // Unmounting runs MUI's modal cleanup, which lifts the aria-hidden it put on the rest of the page.
    const close = () => {
      root.unmount();
      popoverEl.remove();
    };

    root.render(<AltDialog alt={alt} onDone={this.onAltTextDone} onClose={close} />);

    document.body.appendChild(popoverEl);
  };

  render() {
    const { alignment, imageLoaded, disableImageAlignmentButtons } = this.props;
    return (
      <StyledHolder>
        {!disableImageAlignmentButtons && (
          <>
            <AlignmentButton alignment={'left'} active={alignment === 'left'} onClick={this.onAlignmentClick} />
            <AlignmentButton alignment={'center'} active={alignment === 'center'} onClick={this.onAlignmentClick} />
            <AlignmentButton alignment={'right'} active={alignment === 'right'} onClick={this.onAlignmentClick} />
          </>
        )}
        <StyledAltText
          disabled={!imageLoaded}
          hasAlignmentButtons={!disableImageAlignmentButtons}
          onMouseDown={(event) => imageLoaded && this.renderDialog(event)}
        >
          Alt text
        </StyledAltText>
      </StyledHolder>
    );
  }
}

export default ImageToolbar;
