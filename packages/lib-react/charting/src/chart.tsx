// @ts-nocheck

import React from 'react';
import PropTypes from 'prop-types';
import { styled } from '@mui/material/styles';
import { debug } from '@pie-element/shared-vendor';
import { cloneDeep } from '@pie-element/shared-lodash';

import { createGraphProps, Root } from '@pie-lib/plot';
import { AlertDialog } from '@pie-lib/config-ui';
import { createUniqueId } from '@pie-lib/render-ui';
import ChartGrid from './grid.js';
import ChartAxes from './axes.js';
import {
  dataToXBand,
  getDomainAndRangeByChartType,
  getGridLinesAndAxisByChartType,
  getTopPadding,
  textOf,
} from './utils.js';
import chartTypes from './chart-types.js';
import ActionsButton from './actions-button.js';
import { dynamicMessageKey } from '@pie-element/shared-i18n';
import { catalogs } from './i18n/index.js';

const log = debug('pie-lib:charts:chart');

const StyledChartContainer: any = styled('div')(() => ({
  width: 'min-content',
}));

// the chart svg's name and description, generated from the model: the title names the chart when
// there is one, and the description gives its type, its categories and the range of its values
export const chartAlternative = ({ title, chartType, categories, range, language, onLoad }) => {
  const i18n = catalogs.forLocale(language, onLoad);
  const type = i18n.t(dynamicMessageKey(`chartTypes.${chartType}`));
  const valueLabel = textOf(range.label);
  const values = valueLabel
    ? i18n.t('labelledValueRange', { label: valueLabel, min: range.min, max: range.max })
    : i18n.t('valueRange', { min: range.min, max: range.max });
  const categoryList =
    categories.length === 0
      ? i18n.t('categoriesNone')
      : i18n.plural('categories', {
          count: categories.length,
          categories: categories.map((c) => textOf(c.label)).join(', '),
        });

  return {
    ariaLabel: textOf(title) || type,
    ariaDescription: `${type}. ${categoryList} ${values}`,
  };
};

export class Chart extends React.Component {
  /** Re-renders once the language's catalog lands, for an element that did not preload it. */
  relabel = () => this.forceUpdate();

  constructor(props) {
    super(props);
    this.state = {
      dialog: {
        open: false,
      },
      actionsAnchorEl: null,
      // how much lower the rotated category labels reach than horizontal ones
      labelOverhang: 0,
      rangeLabelOverhang: 0,
    };
    this.maskUid = this.generateMaskId();
  }

  static propTypes = {
    className: PropTypes.string,
    chartType: PropTypes.string.isRequired,
    size: PropTypes.shape({
      width: PropTypes.number,
      height: PropTypes.number,
    }),
    domain: PropTypes.shape({
      label: PropTypes.string,
      min: PropTypes.number,
      max: PropTypes.number,
      axisLabel: PropTypes.string,
    }),
    data: PropTypes.arrayOf(PropTypes.shape({ label: PropTypes.string, value: PropTypes.number })),
    range: PropTypes.shape({
      label: PropTypes.string,
      min: PropTypes.number,
      max: PropTypes.number,
      step: PropTypes.number,
      labelStep: PropTypes.number,
      axisLabel: PropTypes.string,
    }),
    charts: PropTypes.array,
    labelsPlaceholders: PropTypes.object,
    title: PropTypes.string,
    titlePlaceholder: PropTypes.string,
    onDataChange: PropTypes.func,
    onChangeLabels: PropTypes.func,
    onChangeTitle: PropTypes.func,
    error: PropTypes.any,
    addCategoryEnabled: PropTypes.bool,
    showPixelGuides: PropTypes.bool,
    categoryDefaultLabel: PropTypes.string,
    categoryDefaults: PropTypes.object,
    defineChart: PropTypes.bool,
    disabled: PropTypes.bool,
    theme: PropTypes.object,
    chartingOptions: PropTypes.object,
    changeInteractiveEnabled: PropTypes.bool,
    changeEditableEnabled: PropTypes.bool,
    language: PropTypes.string,
    mathMlOptions: PropTypes.object,
    labelsCharactersLimit: PropTypes.number,
    correctData: PropTypes.arrayOf(
      PropTypes.shape({
        label: PropTypes.string,
        value: PropTypes.number,
      }),
    ),
  };

  static defaultProps = {
    size: {
      width: 480,
      height: 480,
    },
  };

  state = {
    charts: [
      chartTypes.Bar(),
      chartTypes.Histogram(),
      chartTypes.LineDot(),
      chartTypes.LineCross(),
      chartTypes.DotPlot(),
      chartTypes.LinePlot(),
    ],
    autoFocus: false,
  };

  generateMaskId() {
    return createUniqueId('chart');
  }

  setLabelOverhang = (labelOverhang) => this.setState({ labelOverhang });

  setRangeLabelOverhang = (rangeLabelOverhang) => this.setState({ rangeLabelOverhang });

  handleAlertDialog = (open, callback) =>
    this.setState(
      {
        dialog: { open },
      },
      callback,
    );

  getChart: any = () => {
    const charts = this.props.charts || this.state.charts;
    let { chartType } = this.props;
    let ChartComponent = null;
    let chart = null;

    if (chartType) {
      chart = charts && charts.find((chart) => chart.type === chartType);
      ChartComponent = chart && chart.Component;
    } else {
      chart = charts && charts[0];
      ChartComponent = chart && chart.Component;
      chartType = chart && chart.type;
    }

    return {
      type: chartType,
      ChartComponent,
    };
  };

  changeData: any = (data) => {
    const { onDataChange } = this.props;

    onDataChange(data);
  };

  changeCategory: any = (index, newCategory) => {
    const integerIndex = parseInt(index, 10);

    if (integerIndex >= 0) {
      const { data, onDataChange } = this.props;
      data[integerIndex] = {
        ...data[integerIndex],
        ...newCategory,
      };

      onDataChange(data);
    }
  };

  addCategory: any = () => {
    const { onDataChange, data, categoryDefaultLabel, defineChart, categoryDefaults, language } = this.props;
    const i18n = catalogs.forLocale(language);

    if ((data || []).length > 19) {
      this.setState({
        dialog: {
          open: true,
          title: i18n.t('warning'),
          text: i18n.plural('reachedLimit', { count: 20 }),
          onConfirm: () => this.handleAlertDialog(false),
        },
      });
    } else {
      this.setState({ autoFocus: true });
      onDataChange([
        ...data,
        {
          inDefineChart: defineChart,
          label: categoryDefaultLabel || i18n.t('newLabel'),
          value: 0,
          deletable: true,
          editable: categoryDefaults ? categoryDefaults?.editable : true,
          interactive: categoryDefaults ? categoryDefaults?.interactive : true,
        },
      ]);
    }
  };

  deleteCategory: any = (index) => {
    const { data, onDataChange } = this.props;

    if (typeof index !== 'number' || index < 0) {
      return;
    }

    if (data && data.length > 0) {
      onDataChange(data.filter((_, i) => i !== index));
    }
  };

  getFilteredCategories: any = () => {
    const { data, defineChart } = this.props;

    return data
      ? data.map((d) => ({
          ...d,
          deletable: defineChart || d.deletable,
        }))
      : [];
  };

  resetAutoFocus: any = () => {
    this.setState({ autoFocus: false });
  };

  render() {
    const {
      domain = {},
      range = {},
      chartingOptions,
      size,
      title,
      onChangeTitle,
      onChangeLabels,
      labelsPlaceholders,
      titlePlaceholder,
      addCategoryEnabled,
      changeInteractiveEnabled,
      changeEditableEnabled,
      showPixelGuides,
      error,
      mathMlOptions = {},
      language,
      labelsCharactersLimit,
      correctData,
      disabled,
    } = this.props;
    let { chartType } = this.props;

    const { dialog } = this.state;
    const defineChart = this.props.defineChart || false;

    const { width, height } = size || {};
    const labels = { left: range?.label || '', bottom: domain?.label || '' };

    const { type, ChartComponent } = this.getChart();
    const categories = this.getFilteredCategories();

    const correctValues = getDomainAndRangeByChartType(domain, range, chartType);
    const { ariaLabel, ariaDescription } = chartAlternative({
      title,
      chartType: type,
      categories,
      range: { ...correctValues.range, label: range.label },
      language,
      onLoad: this.relabel,
    });

    const { verticalLines, horizontalLines, leftAxis } = getGridLinesAndAxisByChartType(correctValues.range, chartType);
    const common = {
      graphProps: createGraphProps(correctValues.domain, correctValues.range, size, () => this.rootNode),
    };

    log('[render] common:', common);

    const maskSize = { x: -10, y: -75, width: width + 20, height: height + 130 };
    const { scale } = common.graphProps;
    const xBand = dataToXBand(scale.x, categories, width, chartType);

    const bandWidth = xBand.bandwidth();
    // for chartType "line", bandWidth will be 0, so we have to calculate it
    const barWidth = bandWidth || scale.x(correctValues.domain.max) / categories.length;
    const increaseHeight = defineChart ? 160 : 60;

    // if there are many categories, we have to rotate their names in order to fit
    // and we have to add extra value on top of some items; rotated names need at least the room they reach down
    const top = Math.max(getTopPadding(barWidth), this.state.labelOverhang);
    const rootCommon = cloneDeep(common);
    rootCommon.graphProps.size.height += top + increaseHeight;

    // for plot evaluations we need extra space because we render correctness icon below x axis
    const isPlotEvaluation = (chartType === 'dotPlot' || chartType === 'linePlot') && correctData?.length;
    const needsExtraHeight = isPlotEvaluation && labels.bottom;

    if (needsExtraHeight) {
      rootCommon.graphProps.size.height += 25;
    }

    return (
      <StyledChartContainer>
        <Root
          title={title}
          onChangeTitle={onChangeTitle}
          disabledTitle={!defineChart}
          showTitle={true}
          showLabels={true}
          labels={labels}
          onChangeLabels={onChangeLabels}
          labelsPlaceholders={labelsPlaceholders}
          titlePlaceholder={titlePlaceholder}
          defineChart={defineChart}
          disabledLabels={!defineChart}
          isChart={true}
          showPixelGuides={showPixelGuides}
          rootRef={(r) => (this.rootNode = r)}
          mathMlOptions={mathMlOptions}
          labelsCharactersLimit={labelsCharactersLimit}
          ariaLabel={ariaLabel}
          ariaDescription={ariaDescription}
          leftAxisOverhang={this.state.rangeLabelOverhang}
          {...rootCommon}
        >
          <ChartGrid {...common} xBand={xBand} rowTickValues={horizontalLines} columnTickValues={verticalLines} />
          <ChartAxes
            autoFocus={this.state.autoFocus}
            onAutoFocusUsed={this.resetAutoFocus}
            {...common}
            defineChart={defineChart}
            categories={categories}
            xBand={xBand}
            leftAxis={leftAxis}
            onChange={this.changeData}
            onChangeCategory={this.changeCategory}
            chartingOptions={chartingOptions}
            changeInteractiveEnabled={changeInteractiveEnabled}
            changeEditableEnabled={changeEditableEnabled}
            top={top}
            error={error}
            showCorrectness={chartType === 'linePlot' || chartType === 'dotPlot'}
            language={language}
            onLabelOverhang={this.setLabelOverhang}
            onRangeLabelOverhang={this.setRangeLabelOverhang}
          />
          {addCategoryEnabled ? (
            <foreignObject x={width} y={height - 16} width={width} height={height}>
              <div xmlns="http://www.w3.org/1999/xhtml" style={{ display: 'flex', justifyContent: 'flex-start' }}>
                <ActionsButton
                  categories={categories}
                  addCategory={this.addCategory}
                  deleteCategory={this.deleteCategory}
                  language={language}
                />
              </div>
            </foreignObject>
          ) : null}
          <mask id={`${this.maskUid}`}>
            <rect {...maskSize} fill="white" />
          </mask>
          <g mask={`url('#${this.maskUid}')`}>
            {ChartComponent && (
              <ChartComponent
                {...common}
                data={categories}
                height={rootCommon.graphProps.size.height}
                defineChart={defineChart}
                onChange={this.changeData}
                onChangeCategory={this.changeCategory}
                correctData={correctData}
                disabled={disabled}
                language={language}
              />
            )}
          </g>
        </Root>
        <AlertDialog
          open={dialog.open}
          title={dialog.title}
          text={dialog.text}
          onClose={dialog.onClose}
          onConfirm={dialog.onConfirm}
        />
      </StyledChartContainer>
    );
  }
}

export default Chart;
