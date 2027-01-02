// @ts-nocheck

import React from 'react';
import PropTypes from 'prop-types';
import { styled } from '@mui/material/styles';
import { color } from '@pie-lib/render-ui';
import DragAndDropAnswer from './answer.js';
import { DroppablePlaceholder } from './droppable-placeholder.js';
import { availableAnswers, describeAvailableChoices, describeChoiceTile, describeFocusTarget } from './announcements.js';
import { visuallyHidden } from './visually-hidden.js';

const ChoicesContainer: any = styled('div')(({ theme }) => ({
  marginBottom: theme.spacing(2),
}));

export class ChoicesList extends React.Component {
  static propTypes = {
    session: PropTypes.object.isRequired,
    instanceId: PropTypes.string.isRequired,
    model: PropTypes.object.isRequired,
    disabled: PropTypes.bool.isRequired,
    onRemoveAnswer: PropTypes.func,
    selectedAnswer: PropTypes.object,
    onChoiceClick: PropTypes.func,
    onPlacementClick: PropTypes.func,
    /** Whether a choice selected by click can be put down in the pool by keyboard: the pool is then a tab stop. */
    poolStop: PropTypes.bool,
    t: PropTypes.func.isRequired,
    /** The answer-masking ids the answer eliminator blocks: a pool choice's is its id. */
    eliminatedChoices: PropTypes.arrayOf(PropTypes.string),
    /** The answer eliminator's wording for each eliminated choice, by id. */
    eliminatedText: PropTypes.objectOf(PropTypes.string),
  };

  // The pool's tab stop is gone once nothing is selected, and focus on it would drop to the page; it stays
  // while it has focus, named for the end of the pool.
  state = { stopHasFocus: false };

  stopRef = React.createRef<HTMLDivElement>();

  // A stop that leaves while it has focus, as when the item stops taking answers, gets no blur.
  componentDidUpdate() {
    if (this.state.stopHasFocus && !this.stopRef.current) {
      this.setState({ stopHasFocus: false });
    }
  }

  render() {
    const {
      model,
      disabled,
      session,
      instanceId,
      onRemoveAnswer,
      selectedAnswer,
      onChoiceClick,
      onPlacementClick,
      poolStop,
      t,
      eliminatedChoices = [],
      eliminatedText = {},
    } = this.props;
    const { config } = model;
    const value = session?.value || {};

    const filteredAnswers = availableAnswers(config, value).map((answer) => (
        <DragAndDropAnswer
          key={answer.id}
          instanceId={instanceId}
          draggable={true}
          disabled={disabled}
          session={session}
          type="choice"
          selectedAnswer={selectedAnswer}
          onSelectClick={onChoiceClick}
          ariaLabel={describeChoiceTile(t, config, answer.id)}
          blocked={eliminatedChoices.includes(String(answer.id))}
          eliminatedText={eliminatedText[String(answer.id)]}
          maskId={String(answer.id)}
          {...answer}
        />
      ));

    // Only a live interaction has choices left to move to.
    const available = disabled ? null : describeAvailableChoices(t, config, value);

    // What Enter does at the pool (rows 11 and 12), as a keyboard drag says on reaching it; the stop is named by it.
    const poolStopName =
      poolStop && selectedAnswer && !disabled
        ? describeFocusTarget(t, config, selectedAnswer, { type: 'choices-pool' })
        : undefined;
    const stopName = poolStopName ?? (this.state.stopHasFocus && available ? available.end : undefined);
    // The stop itself is invisible, so the pool it stands for shows the focus.
    const putDown = () => {
      if (!disabled && selectedAnswer) {
        onPlacementClick?.({ type: 'choices-pool' });
      }
    };

    return (
      <ChoicesContainer
        data-answer-pool
        style={
          this.state.stopHasFocus
            ? { outlineStyle: 'solid', outlineWidth: 2, outlineColor: color.keyboardFocusOutline(), outlineOffset: 2 }
            : undefined
        }
      >
        {available && <div style={visuallyHidden}>{available.count}</div>}
        {/* Before the choices, so Tab from the last drop area reaches the pool before a choice in it. */}
        {stopName && (
          <div
            ref={this.stopRef}
            role="button"
            tabIndex={0}
            aria-label={stopName}
            style={visuallyHidden}
            onFocus={() => this.setState({ stopHasFocus: true })}
            onBlur={(e) => {
              // The window losing focus blurs it while it stays the active element. Its own root says so:
              // the document sees only the host of a shadow root the item is rendered in.
              if ((e.currentTarget.getRootNode() as Document | ShadowRoot).activeElement !== e.currentTarget) {
                this.setState({ stopHasFocus: false });
              }
            }}
            // A screen reader's Enter can arrive as a click alone.
            onClick={putDown}
            onKeyDown={(e) => {
              if (e.code === 'Enter' || e.code === 'Space') {
                e.preventDefault();
                putDown();
              }
            }}
          />
        )}
        <DroppablePlaceholder
          id="choices-pool"
          disabled={disabled}
          onRemoveAnswer={onRemoveAnswer}
          onPlacementClick={onPlacementClick}
        >
          {filteredAnswers}
        </DroppablePlaceholder>
        {/* Row 5 ends after the last choice, so the choices are read between the count and the end. */}
        {available && <div style={visuallyHidden}>{available.end}</div>}
      </ChoicesContainer>
    );
  }
}

export default ChoicesList;
