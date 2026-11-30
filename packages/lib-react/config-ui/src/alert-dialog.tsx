// @ts-nocheck

import React from 'react';
import PropTypes from 'prop-types';
import { Button, Dialog, DialogActions, DialogContent, DialogContentText, DialogTitle } from '@mui/material';
import { styled } from '@mui/material/styles';

const StyledDialogTitle: any = styled(DialogTitle)(() => ({
  fontSize: 'max(1.25rem, 18px)',
}));

const StyledDialogContentText: any = styled(DialogContentText)(() => ({
  fontSize: 'max(1rem, 14px)',
}));

const AlertDialog = ({
  text,
  title,
  onClose,
  onConfirm,
  open,
  onCloseText = 'CANCEL',
  onConfirmText = 'OK',
  disableAutoFocus = false,
  disableEnforceFocus = false,
  disableRestoreFocus = false,
}) => {
  const textId = React.useId();

  return (
    // An alert dialog whose message is its description, so a screen reader reads the message, not only the title.
    <Dialog
      role="alertdialog"
      aria-describedby={text ? textId : undefined}
      open={open}
      disableAutoFocus={disableAutoFocus}
      disableEnforceFocus={disableEnforceFocus}
      disableRestoreFocus={disableRestoreFocus}
      onClose={onClose}
    >
      {title && <StyledDialogTitle>{title}</StyledDialogTitle>}
      {text && (
        <DialogContent>
          <StyledDialogContentText id={textId}>{text}</StyledDialogContentText>
        </DialogContent>
      )}
      <DialogActions>
        {onClose && (
          <Button onClick={onClose} color="primary">
            {onCloseText}
          </Button>
        )}
        {onConfirm && (
          <Button autoFocus onClick={onConfirm} color="primary">
            {onConfirmText}
          </Button>
        )}
      </DialogActions>
    </Dialog>
  );
};

AlertDialog.propTypes = {
  text: PropTypes.oneOfType([PropTypes.string, PropTypes.object]),
  title: PropTypes.string,
  onClose: PropTypes.func,
  onConfirm: PropTypes.func,
  open: PropTypes.bool,
  onConfirmText: PropTypes.string,
  onCloseText: PropTypes.string,
  disableAutoFocus: PropTypes.bool,
  disableEnforceFocus: PropTypes.bool,
  disableRestoreFocus: PropTypes.bool,
};

export default AlertDialog;
