// @ts-nocheck

import React from 'react';
import { styled } from '@mui/material/styles';
import classNames from 'clsx';
import PropTypes from 'prop-types';
import { color } from '@pie-lib/render-ui';

// --pie-white stays white under a dark theme; white keeps an answer slot opaque when no theme is set.
const slotBackground = color.v('pie')('background', color.defaults.WHITE);

const StyledPlaceholder: any = styled('div')(({ theme }) => ({
  '&.placeholder': {
    WebkitTouchCallout: 'none',
    WebkitUserSelect: 'none',
    KhtmlUserSelect: 'none',
    MozUserSelect: 'none',
    MsUserSelect: 'none',
    userSelect: 'none',
    width: '100%',
    height: '100%',
    background: slotBackground,
    transition: 'background-color 200ms linear, border-color 200ms linear',
    boxSizing: 'border-box',
    display: 'grid',
    gridRowGap: theme.spacing(1),
    gridColumnGap: theme.spacing(1),
    padding: theme.spacing(1),
    border: `2px dashed ${color.borderDark()}`,
  },
  '&.placeholderDisabled': {
    boxShadow: 'none',
    background: slotBackground,
  },
  '&.over': {
    border: `1px solid ${color.border()}`,
    backgroundColor: color.backgroundDark(),
  },
  // No `touch-action` on either board: the choices in a pool claim a touch themselves (match-list,
  // drag-in-the-blank, image-cloze-association and categorize set their own), so on the pool around
  // them a swipe scrolls the page and a pinch zooms it.
  '&.board': {
    padding: theme.spacing(1),
    display: 'flex',
    flexWrap: 'wrap',
    alignItems: 'center',
    minHeight: '100px',
    justifyContent: 'center',
    overflow: 'hidden',
    backgroundColor: color.surface(),
  },
  '&.categorizeBoard': {
    padding: theme.spacing(0.5),
    display: 'flex',
    flexWrap: 'wrap',
    alignItems: 'center',
    minHeight: '100px',
    justifyContent: 'center',
    overflow: 'hidden',
    backgroundColor: color.surface(),
  },
  '&.verticalPool': {
    display: 'flex',
    flexFlow: 'column wrap',
  },
}));

export const PlaceHolder = (props) => {
  const {
    children,
    className,
    isOver,
    type,
    grid,
    disabled,
    choiceBoard,
    isCategorize,
    isVerticalPool,
    minHeight,
    extraStyles,
  } = props;

  const names = classNames(
    'placeholder',
    disabled && 'placeholderDisabled',
    isOver && 'over',
    type,
    className,
  );

  const style = {};

  if (grid && grid.columns) {
    style.gridTemplateColumns = `repeat(${grid.columns}, 1fr)`;
  }

  if (grid && grid.rows) {
    const repeatValue = grid.rowsRepeatValue || '1fr';

    style.gridTemplateRows = `repeat(${grid.rows}, ${repeatValue})`;
  }

  // The "type" is only sent through placement-ordering / placeholder
  // It can be "choice" or "target"
  // We apply a different style for the "choice" type, except while a tile is over it: this inline
  // style would outrank the `over` class, and the slot must light up as a "target" one does
  // For any other type, use a dashed text-coloured border on the page background
  if (type === 'choice' && !isOver) {
    style.border = `1px solid ${color.borderDark()}`;
    style.background = color.surface();
  }

  const boardStyle = isCategorize ? 'categorizeBoard' : 'board';

  return (
    <StyledPlaceholder
      style={{ ...style, minHeight: minHeight, ...extraStyles }}
      className={classNames(choiceBoard ? boardStyle : names, isVerticalPool && 'verticalPool')}
    >
      {children}
    </StyledPlaceholder>
  );
};

PlaceHolder.propTypes = {
  choiceBoard: PropTypes.bool,
  grid: PropTypes.shape({
    columns: PropTypes.number,
    rows: PropTypes.number,
    // if a different value then 1fr is wanted
    rowsRepeatValue: PropTypes.string,
  }),
  children: PropTypes.oneOfType([PropTypes.arrayOf(PropTypes.node), PropTypes.node]).isRequired,
  className: PropTypes.string,
  isOver: PropTypes.bool,
  index: PropTypes.number,
  type: PropTypes.string,
  disabled: PropTypes.bool,
  isCategorize: PropTypes.bool,
  isVerticalPool: PropTypes.bool,
  minHeight: PropTypes.number,
};

export default PlaceHolder;
