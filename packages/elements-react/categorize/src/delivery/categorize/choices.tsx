// @ts-nocheck

import React from 'react';
import PropTypes from 'prop-types';
import { styled } from '@mui/material/styles';
import { uid } from '@pie-lib/drag';
import Choice, { ChoiceType } from './choice.js';
import DroppablePlaceholder from './droppable-placeholder.js';
import SummaryText from './summary-text.js';
import { sanitizeModelHtml } from '@pie-element/shared-utils';
import { catalogs } from '../../i18n/index.js';
export { ChoiceType };

const Wrapper: any = styled('div')({
  flex: 1,
});

const LabelHolder: any = styled('div')(({ theme }) => ({
  margin: '0 auto',
  textAlign: 'center',
  paddingTop: theme.spacing(1),
}));

export class Choices extends React.Component {
  static propTypes = {
    choices: PropTypes.arrayOf(
      PropTypes.oneOfType([PropTypes.shape(ChoiceType), PropTypes.shape({ empty: PropTypes.bool })]),
    ),
    model: PropTypes.shape({
      categoriesPerRow: PropTypes.number,
      choicesLabel: PropTypes.string,
    }),
    disabled: PropTypes.bool,
    onDropChoice: PropTypes.func,
    onRemoveChoice: PropTypes.func,
    correct: PropTypes.bool,
    selectedItem: PropTypes.object,
    onSelectClick: PropTypes.func,
    onPlacementClick: PropTypes.func,
    getChoiceLabel: PropTypes.func,
    getTargetLabel: PropTypes.func,
    shouldFocus: PropTypes.func,
    onChoiceBlur: PropTypes.func,
    uid: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
    /** The locale the pool's default name follows. */
    language: PropTypes.string,
    /** The ids of the choices the answer eliminator blocks. */
    eliminatedChoices: PropTypes.arrayOf(PropTypes.string),
    /** The answer eliminator's wording for each eliminated choice, by id. */
    eliminatedText: PropTypes.objectOf(PropTypes.string),
    /** Row 4, said in place: `before` the choices and `after` them. */
    summary: PropTypes.shape({ before: PropTypes.string, after: PropTypes.string }),
  };

  static defaultProps = {
    model: {
      categoriesPerRow: 1,
      choicesLabel: '',
    },
  };

  render() {
    const {
      choices = [],
      model,
      disabled,
      onDropChoice,
      onRemoveChoice,
      correct,
      selectedItem,
      onSelectClick,
      onPlacementClick,
      getChoiceLabel,
      getTargetLabel,
      shouldFocus,
      onChoiceBlur,
      uid: instanceId,
      language,
      eliminatedChoices = [],
      eliminatedText = {},
      summary,
    } = this.props;
    const hasLabel = !!model.choicesLabel && model.choicesLabel !== '';
    const labelId = hasLabel ? `categorize-${instanceId}-choices-label` : undefined;

    // The pool is a tab stop while a choice is selected, so it always has a name: the authored
    // choices label, else the catalog's.
    const defaultName = hasLabel ? undefined : catalogs.forLocale(language).t('choicesListA11y');

    return (
      <Wrapper>
        <DroppablePlaceholder
          id="choices-board"
          labelId={labelId}
          ariaLabel={defaultName}
          onDropChoice={onDropChoice}
          onRemoveChoice={onRemoveChoice}
          disabled={disabled}
          choiceBoard={true}
          correct={correct}
          selectedItem={selectedItem}
          onPlacementClick={onPlacementClick}
          getTargetLabel={getTargetLabel}
        >
          {hasLabel && <LabelHolder id={labelId} dangerouslySetInnerHTML={{ __html: sanitizeModelHtml(model.choicesLabel) }} />}
          {summary && <SummaryText>{summary.before}</SummaryText>}
          {choices.map((c, index) => {
            return c.empty ? (
              <div key={index} />
            ) : (
              <Choice
                disabled={disabled}
                blocked={eliminatedChoices.includes(String(c.id))}
                eliminatedText={eliminatedText[String(c.id)]}
                maskId={String(c.id)}
                key={index}
                extraStyle={{ maxWidth: `${95 / model.categoriesPerRow}%` }}
                selectedItem={selectedItem}
                onSelectClick={onSelectClick}
                getChoiceLabel={getChoiceLabel}
                shouldFocus={shouldFocus}
                onChoiceBlur={onChoiceBlur}
                {...c}
              />
            );
          })}
          {summary?.after && <SummaryText>{summary.after}</SummaryText>}
        </DroppablePlaceholder>
      </Wrapper>
    );
  }
}

export default uid.withUid(Choices);
