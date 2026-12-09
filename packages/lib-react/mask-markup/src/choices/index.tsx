// @ts-nocheck

import React from 'react';
import PropTypes from 'prop-types';
import { findKey } from '@pie-element/shared-lodash';
import Choice from './choice.js';
import { DragDroppablePlaceholder } from '@pie-lib/drag';
import { describeAvailableChoices, translatorFor } from '../announcements.js';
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
    markup: PropTypes.string,
    language: PropTypes.string,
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
      // fit in rows beside the markup (PIE-1773).
      default:
        return {
          margin: 0,
          flex: '1 1 0',
          maxWidth: 'max-content',
        };
    }
  };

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
    const { disabled, duplicates, choices, value, instanceId, selectedItem, onSelectClick, language, markup } = this.props;
    const filteredChoices = choices.filter((c) => {
      if (duplicates === true) {
        return true;
      }
      const foundChoice = findKey(value, (v) => v === c.id);
      return foundChoice === undefined;
    });
    const elementStyle = { ...this.getStyleForWrapper(), minWidth: '100px' };
    // Only a live interaction has choices left to move to.
    const available = disabled
      ? null
      : describeAvailableChoices(
          translatorFor(language, () => this.forceUpdate()),
          { markup, duplicates, choices },
          value || {},
        );

    return (
      <div style={elementStyle} onClick={this.handlePoolClick}>
        {available && (
          <div className={MATHJAX_IGNORE} style={visuallyHidden}>
            {available.count}
          </div>
        )}
        <DragDroppablePlaceholder disabled={disabled} instanceId={instanceId}>
          {filteredChoices.map((c, index) => (
            <Choice
              key={`${c.value}-${index}`}
              disabled={disabled}
              choice={c}
              instanceId={instanceId}
              selectedItem={selectedItem}
              onSelectClick={onSelectClick}
              language={language}
            />
          ))}
        </DragDroppablePlaceholder>
        {available && (
          <div className={MATHJAX_IGNORE} style={visuallyHidden}>
            {available.end}
          </div>
        )}
      </div>
    );
  }
}
