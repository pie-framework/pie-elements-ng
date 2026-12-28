// @ts-nocheck

import React from 'react';
import PropTypes from 'prop-types';
import { findKey } from '@pie-element/shared-lodash';
import { color } from '@pie-lib/render-ui';
import Choice from './choice.js';
import { DragDroppablePlaceholder } from '@pie-lib/drag';
import { describeAvailableChoices, describeFocusTarget, positionAmong, translatorFor } from '../announcements.js';
import { MATHJAX_IGNORE, visuallyHidden } from '../visually-hidden.js';

export default class Choices extends React.Component {
  static propTypes = {
    disabled: PropTypes.bool,
    duplicates: PropTypes.bool,
    choices: PropTypes.arrayOf(PropTypes.shape({ label: PropTypes.string, value: PropTypes.string })),
    value: PropTypes.object,
    choicePosition: PropTypes.string.isRequired,
    instanceId: PropTypes.string, // Added for drag isolation
    selectedItem: PropTypes.object,
    onSelectClick: PropTypes.func,
    onPlacementClick: PropTypes.func,
    /** Whether a choice selected by click can be put down in the pool by keyboard: the pool is then a tab stop. */
    poolStop: PropTypes.bool,
    markup: PropTypes.string,
    language: PropTypes.string,
    /** The ids of the choices the answer eliminator blocks. */
    eliminatedChoices: PropTypes.arrayOf(PropTypes.string),
    /** The answer eliminator's wording for each eliminated choice, by id. */
    eliminatedText: PropTypes.objectOf(PropTypes.string),
  };

  getStyleForWrapper: any = () => {
    const { choicePosition } = this.props;

    switch (choicePosition) {
      case 'above':
        return {
          margin: '0 0 40px 0',
        };

      case 'below':
        return {
          margin: '40px 0 0 0',
        };

      // Beside the markup the row's gap spaces the two, so it holds whether or not the row wraps.
      // The pool claims only its minimum width when the row decides whether it fits beside the
      // markup, then grows up to its chips' one-row width: a pool that claimed that width would
      // drop onto a line of its own beside a short sentence at desktop width, where its chips
      // fit in rows beside the markup (PIE-1773). Its minimum is its widest choice, which can't
      // wrap inside its chip: a narrower pool let a long word spill out of it and out of the
      // column, where the row now wraps instead. The board inside keeps the 100px floor.
      default:
        return {
          margin: 0,
          flex: '1 1 0',
          minWidth: 'min-content',
          maxWidth: 'max-content',
        };
    }
  };

  isBesideMarkup: any = () => {
    const { choicePosition } = this.props;

    return choicePosition !== 'above' && choicePosition !== 'below';
  };

  // The pool's tab stop is gone once nothing is selected, and focus on it would drop to the page; it stays
  // while it has focus (as a blank does after it is filled), named for the end of the pool.
  state = { stopHasFocus: false };

  handlePoolClick: any = () => {
    const { disabled, selectedItem, onPlacementClick } = this.props;

    if (disabled) return;

    if (selectedItem) {
      // `undefined` targetId means "the choice board" — drag-in-the-blank.jsx's
      // commitPlacement routes it to removing the item from wherever it currently is.
      onPlacementClick?.(undefined);
    }

    // Pool background clicked with nothing selected: nothing to place.
  };

  render() {
    const {
      disabled,
      duplicates,
      choices,
      value,
      instanceId,
      selectedItem,
      onSelectClick,
      poolStop,
      language,
      markup,
      eliminatedChoices = [],
      eliminatedText = {},
    } = this.props;
    const filteredChoices = choices.filter((c) => {
      if (duplicates === true) {
        return true;
      }
      const foundChoice = findKey(value, (v) => v === c.id);
      return foundChoice === undefined;
    });
    const besideMarkup = this.isBesideMarkup();
    const elementStyle = {
      minWidth: '100px',
      ...this.getStyleForWrapper(),
      // The pool's tab stop is hidden, so focus on it shows on the pool it puts the choice down in.
      ...(this.state.stopHasFocus && !disabled && {
        outline: `3px solid ${color.buttonFocusOutline()}`,
        outlineOffset: '2px',
      }),
    };
    // Only a live interaction has choices left to move to.
    const available = disabled
      ? null
      : describeAvailableChoices(
          translatorFor(language, () => this.forceUpdate()),
          { markup, duplicates, choices },
          value || {},
        );

    // What Enter does at the pool, as a keyboard drag says on reaching it; the stop is named by it.
    const poolStopName =
      poolStop && selectedItem && !disabled
        ? describeFocusTarget(
            translatorFor(language, () => this.forceUpdate()),
            { markup, duplicates, choices },
            selectedItem,
            { toChoiceBoard: true },
          )
        : undefined;

    const board = (
      <DragDroppablePlaceholder disabled={disabled} instanceId={instanceId}>
        {filteredChoices.map((c, index) => (
          <Choice
            key={`${c.value}-${index}`}
            disabled={disabled}
            blocked={eliminatedChoices.includes(String(c.id))}
            eliminatedText={eliminatedText[String(c.id)]}
            maskId={String(c.id)}
            position={positionAmong(choices, c.id)}
            choice={c}
            instanceId={instanceId}
            selectedItem={selectedItem}
            onSelectClick={onSelectClick}
            language={language}
          />
        ))}
      </DragDroppablePlaceholder>
    );

    return (
      <div style={elementStyle} onClick={this.handlePoolClick}>
        {available && (
          <div className={MATHJAX_IGNORE} style={visuallyHidden}>
            {available.count}
          </div>
        )}
        {besideMarkup ? <div style={{ minWidth: '100px' }}>{board}</div> : board}
        {available && (
          <div className={MATHJAX_IGNORE} style={visuallyHidden}>
            {available.end}
          </div>
        )}
        {(poolStopName || (this.state.stopHasFocus && available)) && (
          <div
            role="button"
            tabIndex={0}
            aria-label={poolStopName ?? available.end}
            style={visuallyHidden}
            onFocus={() => this.setState({ stopHasFocus: true })}
            onBlur={(e) => {
              // The window losing focus blurs it while it stays the active element.
              if (e.currentTarget.ownerDocument.activeElement !== e.currentTarget) {
                this.setState({ stopHasFocus: false });
              }
            }}
            onKeyDown={(e) => {
              if (e.code === 'Enter' || e.code === 'Space') {
                e.preventDefault();
                this.handlePoolClick();
              }
            }}
          />
        )}
      </div>
    );
  }
}
