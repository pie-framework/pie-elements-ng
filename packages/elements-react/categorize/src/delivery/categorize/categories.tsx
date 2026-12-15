// @ts-nocheck

import React from 'react';
import PropTypes from 'prop-types';
import { styled } from '@mui/material/styles';
import { uid } from '@pie-lib/drag';
import { color } from '@pie-lib/render-ui';

import GridContent from './grid-content.js';
import Category, { CategoryType } from './category.js';
import { sanitizeModelHtml, wrapBareFlexText } from '@pie-element/shared-utils';

export { CategoryType };

export class Categories extends React.Component {
  static propTypes = {
    categories: PropTypes.arrayOf(PropTypes.shape(CategoryType)),
    model: PropTypes.shape({
      categoriesPerRow: PropTypes.number,
    }),
    disabled: PropTypes.bool,
    onDropChoice: PropTypes.func.isRequired,
    onRemoveChoice: PropTypes.func.isRequired,
    rowLabels: PropTypes.array,
    selectedItem: PropTypes.object,
    onSelectClick: PropTypes.func,
    onPlacementClick: PropTypes.func,
    getChoiceLabel: PropTypes.func,
    getTargetLabel: PropTypes.func,
    shouldFocus: PropTypes.func,
    onChoiceBlur: PropTypes.func,
    eliminatedChoices: PropTypes.arrayOf(PropTypes.string),
    /** Whether the answer eliminator's masking mode is on. */
    maskingMode: PropTypes.bool,
    /** Row 3 for each category, by id, said in place around its choices; omitted when nothing is said. */
    summaries: PropTypes.object,
    /** For each row of a matrix, whether the summaries say its label, so the visible one is not read too. */
    rowLabelsSaid: PropTypes.arrayOf(PropTypes.bool),
    uid: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
  };

  static defaultProps = {
    model: {
      categoriesPerRow: 1,
    },
  };

  render() {
    const {
      categories,
      model,
      disabled,
      onDropChoice,
      onRemoveChoice,
      rowLabels,
      selectedItem,
      onSelectClick,
      onPlacementClick,
      getChoiceLabel,
      getTargetLabel,
      shouldFocus,
      onChoiceBlur,
      eliminatedChoices,
      maskingMode,
      summaries,
      rowLabelsSaid,
      uid: instanceId,
    } = this.props;
    const { categoriesPerRow, minRowHeight } = model;

    // split categories into an array of arrays (inner array),
    // where each inner array represents how many categories should be displayed on one row
    const chunkedCategories = [];
    const cats = categories || [];
    for (let i = 0; i < cats.length; i += categoriesPerRow) {
      chunkedCategories.push(cats.slice(i, i + categoriesPerRow));
    }

    const hasNonEmptyString = (array) => {
      let found = false;

      (array || []).forEach((element) => {
        if (typeof element === 'string' && element.trim() !== '' && element.trim() !== '<div></div>') {
          found = true;
        }
      });

      return found;
    };

    return (
      <GridContent
        columns={categoriesPerRow}
        rows={Math.ceil(categories.length / categoriesPerRow) * 2}
        extraStyle={{ flex: 1 }}
      >
        {chunkedCategories.map((cat, rowIndex) => {
          let items = [];

          // for each inner array of categories, create a row with category titles
          // first cell of row has to be the row label
          cat.forEach((c, columnIndex) => {
            const labelId = `categorize-${instanceId}-category-label-${rowIndex}-${columnIndex}`;
            const summary = summaries?.[c.id];

            items.push(
              <div style={{ display: 'flex' }}>
                {columnIndex === 0 && hasNonEmptyString(rowLabels) ? (
                  <StyledRowLabel
                    key={rowIndex}
                    // The summary of each cell in the row says the row label, so it is not read twice.
                    aria-hidden={rowLabelsSaid?.[rowIndex] || undefined}
                    dangerouslySetInnerHTML={{
                      __html: wrapBareFlexText(sanitizeModelHtml(rowLabels[rowIndex]), 'row-label-text'),
                    }}
                  />
                ) : null}
                <StyledCategoryWrapper>
                  <StyledLabel
                    key={`category-label-${rowIndex}-${columnIndex}`}
                    id={labelId}
                    // The category's summary says its label; the target still takes its name from here.
                    aria-hidden={summary?.saysLabel || undefined}
                    dangerouslySetInnerHTML={{ __html: sanitizeModelHtml(c.label) }}
                  />

                  <Category
                    minRowHeight={minRowHeight}
                    labelId={labelId}
                    onDropChoice={(h) => onDropChoice(c.id, h)}
                    onRemoveChoice={onRemoveChoice}
                    disabled={disabled}
                    key={`category-element-${rowIndex}-${columnIndex}`}
                    selectedItem={selectedItem}
                    onSelectClick={onSelectClick}
                    onPlacementClick={onPlacementClick}
                    getTargetLabel={getTargetLabel}
                    getChoiceLabel={getChoiceLabel}
                    shouldFocus={shouldFocus}
                    onChoiceBlur={onChoiceBlur}
                    eliminatedChoices={eliminatedChoices}
                    maskingMode={maskingMode}
                    summary={summary}
                    {...c}
                  />
                </StyledCategoryWrapper>
              </div>,
            );
          });

          // if the last row has fewer categories than max on a row, fill the spaces with divs
          items = items.concat(
            Array(categoriesPerRow - cat.length)
              .fill(<div />)
              .map((value, index) => <div key={`fill-space-final-${index}`} />),
          );

          return items;
        })}
      </GridContent>
    );
  }
}

const StyledLabel: any = styled('div')(({ theme }) => ({
  color: color.text(),
  backgroundColor: color.background(),
  textAlign: 'center',
  paddingTop: theme.spacing(1),
}));

const StyledRowLabel: any = styled('div')({
  alignItems: 'center',
  display: 'flex',
  justifyContent: 'center',
  flex: 0.5,
  marginRight: '12px',
});

const StyledCategoryWrapper: any = styled('div')({
  display: 'flex',
  flex: '2',
  flexDirection: 'column',
});

export default uid.withUid(Categories);
