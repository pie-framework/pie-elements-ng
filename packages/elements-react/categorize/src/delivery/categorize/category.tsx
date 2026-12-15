// @ts-nocheck

import React from 'react';
import PropTypes from 'prop-types';
import { styled } from '@mui/material/styles';
import { placedAnswerMaskingId } from '@pie-lib/drag';

import Choice from './choice.js';
import PlaceHolder from './droppable-placeholder.js';
import SummaryText from './summary-text.js';

export const CategoryType = {
  id: PropTypes.string.isRequired,
  categoryId: PropTypes.string,
};

export class Category extends React.Component {
  static propTypes = {
    ...CategoryType,
    className: PropTypes.string,
    disabled: PropTypes.bool,
    onDropChoice: PropTypes.func,
    onRemoveChoice: PropTypes.func,
    minRowHeight: PropTypes.string,
    labelId: PropTypes.string,
    selectedItem: PropTypes.object,
    onSelectClick: PropTypes.func,
    onPlacementClick: PropTypes.func,
    getChoiceLabel: PropTypes.func,
    getTargetLabel: PropTypes.func,
    shouldFocus: PropTypes.func,
    onChoiceBlur: PropTypes.func,
    /** The answer-masking ids the answer eliminator blocks; a placed choice's comes from `placedAnswerMaskingId`. */
    eliminatedChoices: PropTypes.arrayOf(PropTypes.string),
    /** Whether the answer eliminator's masking mode is on: the category takes no choice, and says so while empty. */
    maskingMode: PropTypes.bool,
    /** Row 3, said in place: `before` the choices and `after` them. */
    summary: PropTypes.shape({ before: PropTypes.string, after: PropTypes.string }),
  };

  static defaultProps = {};

  render() {
    const {
      className,
      choices = [],
      disabled,
      onDropChoice,
      onRemoveChoice,
      id,
      correct,
      minRowHeight,
      labelId,
      selectedItem,
      onSelectClick,
      onPlacementClick,
      getChoiceLabel,
      getTargetLabel,
      shouldFocus,
      onChoiceBlur,
      eliminatedChoices = [],
      maskingMode = false,
      summary,
    } = this.props;

    return (
      // Category ids come from the model and repeat across items, so they mark the element as data.
      <StyledDiv className={className} data-category-id={id}>
        <PlaceHolder
          id={id}
          labelId={labelId}
          onDropChoice={onDropChoice}
          disabled={disabled}
          correct={correct}
          minRowHeight={minRowHeight}
          selectedItem={selectedItem}
          onPlacementClick={onPlacementClick}
          getTargetLabel={getTargetLabel}
          unavailable={maskingMode && choices.length === 0}
        >
          {summary && <SummaryText>{summary.before}</SummaryText>}
          {choices.map((c, index) => {
            const placedMaskId = placedAnswerMaskingId(id, index);
            return (
              <Choice
                onRemoveChoice={onRemoveChoice}
                disabled={disabled}
                blocked={eliminatedChoices.includes(placedMaskId)}
                placedMaskId={placedMaskId}
                key={index}
                choiceIndex={index}
                categoryId={id}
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
        </PlaceHolder>
      </StyledDiv>
    );
  }
}

const StyledDiv: any = styled('div')(({ theme }) => ({
  display: 'flex',
  flexDirection: 'column',
  flex: 2,
}));

export default Category;
