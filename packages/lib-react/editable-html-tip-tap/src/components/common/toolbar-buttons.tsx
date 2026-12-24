// @ts-nocheck

import React from 'react';
import { debug } from '@pie-element/shared-utils';
import { styled } from '@mui/material/styles';
import PropTypes from 'prop-types';
import { color } from '@pie-lib/render-ui';
import { TOOLBAR_INK, TOOLBAR_PRESSED_FORCED_COLORS, TOOLBAR_PRESSED_RING } from '../../constants.js';

const focusRing = { outline: `2px solid ${color.buttonFocusOutline()}` };

const StyledButton: any = styled('button', {
  shouldForwardProp: (prop) => !['active', 'disabled', 'extraStyles'].includes(prop),
})(({ active, disabled }) => ({
  color: disabled ? color.disabled() : TOOLBAR_INK,
  display: 'inline-flex',
  padding: '2px',
  background: 'none',
  border: 'none',
  cursor: disabled ? 'not-allowed' : 'pointer',
  // previously we had implicit 24×24 icon rendering for mui svg icons, but now we need to explicitly set the size to 24×24 to match the previous behavior
  '& svg': {
    width: '24px',
    height: '24px',
  },
  '&:focus': focusRing,
  ...(disabled ? { opacity: 0.7 } : { '&:hover': focusRing }),
  // Text buttons show the ring alone: text on the pressed fill is under 4.5:1.
  ...(active && !disabled && { boxShadow: TOOLBAR_PRESSED_RING, borderRadius: '4px', ...TOOLBAR_PRESSED_FORCED_COLORS }),
}));

const log = debug('pie-elements:editable-html:raw-button');

export class RawButton extends React.Component {
  static propTypes = {
    onClick: PropTypes.func.isRequired,
    children: PropTypes.oneOfType([PropTypes.arrayOf(PropTypes.node), PropTypes.node]).isRequired,
    active: PropTypes.bool,
    disabled: PropTypes.bool,
    extraStyles: PropTypes.object,
  };

  constructor(props) {
    super(props);
  }

  onClick: any = (e) => {
    log('[onClick]');
    e.preventDefault();
    const { onClick } = this.props;
    onClick(e);
  };

  onKeyDown: any = (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      log('[onKeyDown]');
      e.preventDefault();
      const { onClick } = this.props;
      onClick(e);
    }
  };

  render() {
    const { active, children, disabled, extraStyles, ariaLabel } = this.props;

    return (
      <StyledButton
        style={extraStyles}
        active={active}
        disabled={disabled}
        onMouseDown={this.onClick}
        onKeyDown={this.onKeyDown}
        aria-label={ariaLabel}
        aria-pressed={active}
        tabIndex={0}
      >
        {children}
      </StyledButton>
    );
  }
}

export const Button = RawButton;

export class RawMarkButton extends React.Component {
  static propTypes = {
    onToggle: PropTypes.func.isRequired,
    mark: PropTypes.string,
    label: PropTypes.string.isRequired,
    children: PropTypes.oneOfType([PropTypes.arrayOf(PropTypes.node), PropTypes.node]).isRequired,
    active: PropTypes.bool,
  };

  constructor(props) {
    super(props);
  }

  onToggle: any = (e) => {
    e.preventDefault();
    this.props.onToggle(this.props.mark);
  };

  onKeyDown: any = (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      this.props.onToggle(this.props.mark);
    }
  };

  render() {
    const { children, active, label } = this.props;

    return (
      <StyledButton
        active={active}
        onMouseDown={this.onToggle}
        aria-pressed={active}
        onKeyDown={this.onKeyDown}
        aria-label={label}
        tabIndex={0}
      >
        {children}
      </StyledButton>
    );
  }
}

export const MarkButton = RawMarkButton;
