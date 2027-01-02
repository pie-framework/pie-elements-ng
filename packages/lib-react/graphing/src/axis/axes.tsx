// @ts-nocheck

import React from 'react';
import { Axis } from '@visx/axis';
import { types } from '@pie-lib/plot';
import PropTypes from 'prop-types';
import Arrow from './arrow.js';
import { styled } from '@mui/material/styles';
import {
  amountToIncreaseWidth,
  countWords,
  findLongestWord,
  getTickValues,
  Y_LABEL_GAP,
  Y_TICK_LENGTH,
  yLabelsReach,
} from '../utils.js';
import { color, Readable as ReadableImport } from '@pie-lib/render-ui';

function isRenderableReactInteropType(value: any) {
  return (
    typeof value === 'function' ||
    (typeof value === 'object' && value !== null && typeof value.$$typeof === 'symbol')
  );
}

function unwrapReactInteropSymbol(maybeSymbol: any, namedExport?: string) {
  if (!maybeSymbol) return maybeSymbol;
  if (isRenderableReactInteropType(maybeSymbol)) return maybeSymbol;
  if (isRenderableReactInteropType(maybeSymbol.default)) return maybeSymbol.default;
  if (namedExport && isRenderableReactInteropType(maybeSymbol[namedExport])) {
    return maybeSymbol[namedExport];
  }
  if (namedExport && isRenderableReactInteropType(maybeSymbol[namedExport]?.default)) {
    return maybeSymbol[namedExport].default;
  }
  return maybeSymbol;
}
import * as RenderUiNamespace from '@pie-lib/render-ui';
import { sanitizeModelHtml } from '@pie-element/shared-utils';
const renderUiNamespaceAny = RenderUiNamespace as any;
const renderUiDefaultMaybe = renderUiNamespaceAny['default'];
const renderUi =
  renderUiDefaultMaybe && typeof renderUiDefaultMaybe === 'object'
    ? renderUiDefaultMaybe
    : renderUiNamespaceAny;
const Readable = unwrapReactInteropSymbol(ReadableImport, 'Readable') || unwrapReactInteropSymbol(renderUi.Readable, 'Readable');
export const AxisPropTypes = {
  includeArrows: PropTypes.object,
  graphProps: PropTypes.object,
};

const AxisDefaultProps = {
  includeArrows: {
    left: true,
    right: true,
    up: true,
    down: true,
  },
};

const StyledArrow: any = styled(Arrow)(() => ({
  fill: color.defaults.PRIMARY,
}));


const StyledAxisLabelHolder: any = styled('div')(({ theme, centered }) => ({
  padding: 0,
  margin: 0,
  '* > *': {
    margin: 0,
    padding: 0,
  },
  '& p': {
    margin: 0,
  },
  fontSize: theme.typography.fontSize,
  ...(centered && { textAlign: 'center' }),
}));

const StyledAxesGroup: any = styled('g')(() => ({
  '& .visx-axis-line': {
    stroke: color.defaults.PRIMARY,
    strokeWidth: 3,
  },
  '& .visx-axis-tick': {
    fill: color.defaults.PRIMARY,
    '& line': {
      stroke: color.defaults.PRIMARY,
    },
  },
}));

const tickLabelStyles = {
  fontFamily: 'Roboto',
  fontSize: '14px',
  cursor: 'inherit',
};

// right-aligned just past the tick, so the labels line up whatever their digits, sign or locale; left to
// right even in a right-to-left item, where `end` would otherwise start them at the tick and run them across it
const yTickLabelProps = () => ({
  ...tickLabelStyles,
  textAnchor: 'end',
  style: { direction: 'ltr' },
  dy: 4,
  dx: -Y_LABEL_GAP,
  'data-pie-readable': false,
});

export const sharedValues = (
  firstNegativeX,
  firstNegativeY,
  distanceFromOriginToFirstNegativeX,
  distanceFromOriginToFirstNegativeY,
  deltaAllowance,
  dy,
) => {
  let result = [];

  if (
    firstNegativeX === firstNegativeY &&
    distanceFromOriginToFirstNegativeX - deltaAllowance < distanceFromOriginToFirstNegativeY &&
    distanceFromOriginToFirstNegativeY < distanceFromOriginToFirstNegativeX + deltaAllowance &&
    distanceFromOriginToFirstNegativeX - deltaAllowance < dy &&
    dy < distanceFromOriginToFirstNegativeX + deltaAllowance
  ) {
    result.push(firstNegativeX);
  }

  return result;
};

/** Where an axis crosses the other one: zero when it is in view, otherwise the nearest edge. */
export const axisPosition = ({ min, max }) => Math.min(Math.max(0, min), max);

export const firstNegativeValue = (interval) => (interval || []).find((element) => element < 0);

/** What yAxisLabelsOverhang reads of the graph's props. */
type YAxisGraphProps = {
  scale: { x: (value: number) => number };
  domain: { min: number; max: number };
  range: { min: number; max: number; step?: number; labelStep?: number };
};

/** How far left of the plot the y-axis labels reach; negative when they fit inside it. */
export const yAxisLabelsOverhang = ({ scale, domain, range }: YAxisGraphProps): number => {
  const labelled = getTickValues({ ...range, step: range.labelStep }).filter((value) => value !== 0);

  return yLabelsReach(labelled) - scale.x(axisPosition(domain));
};

export class RawXAxis extends React.Component {
  static propTypes = {
    ...AxisPropTypes,
    graphProps: types.GraphPropsType.isRequired,
  };
  static defaultProps = AxisDefaultProps;

  render() {
    const { includeArrows, graphProps, columnTicksValues, skipValues, distanceFromOriginToFirstNegativeY, dy } =
      this.props;
    const { scale, domain, size, range } = graphProps || {};

    const labelProps = (label) => {
      const y = skipValues && skipValues[0] === label ? distanceFromOriginToFirstNegativeY + 4 : dy;

      return {
        ...tickLabelStyles,
        textAnchor: 'middle',
        y: y,
        dx: label === 0 ? -10 : 0,
        dy: label === 0 ? -7 : 0,
      };
    };

    const axisY = axisPosition(range);
    const necessaryRows = countWords(domain.axisLabel);
    const longestWord = findLongestWord(domain.axisLabel);
    const necessaryWidth = amountToIncreaseWidth(longestWord) + 2;

    return (
      <StyledAxesGroup>
        <Axis
          scale={scale.x}
          top={scale.y(axisY)}
          left={0}
          label={domain.label}
          rangePadding={8}
          tickFormat={(value) => value}
          tickLabelProps={labelProps}
          tickValues={columnTicksValues}
          hideZero={!(domain.labelStep || range.labelStep) && domain.min <= 0}
        />
        {includeArrows && includeArrows.left && <StyledArrow direction="left" x={domain.min} y={axisY} scale={scale} />}
        {includeArrows && includeArrows.right && <StyledArrow direction="right" x={domain.max} y={axisY} scale={scale} />}
        {domain.axisLabel && (
          <foreignObject x={size.width + 17} y={scale.y(axisY) - 9} width={necessaryWidth} height={20 * necessaryRows}>
            <Readable false>
              <StyledAxisLabelHolder dangerouslySetInnerHTML={{ __html: sanitizeModelHtml(domain.axisLabel) }} />
            </Readable>
          </foreignObject>
        )}
      </StyledAxesGroup>
    );
  }
}

const XAxis = RawXAxis;

export class RawYAxis extends React.Component {
  static propTypes = {
    ...AxisPropTypes,
    graphProps: types.GraphPropsType.isRequired,
  };
  static defaultProps = AxisDefaultProps;

  render() {
    const { includeArrows, graphProps, skipValues, rowTickValues } = this.props;
    const { scale, domain, range, size } = graphProps || {};
    const axisX = axisPosition(domain);

    const necessaryWidth = range.axisLabel ? amountToIncreaseWidth(range.axisLabel.length) : 0;

    const customTickFormat = (value) => (skipValues && skipValues.indexOf(value) >= 0 ? '' : value);

    return (
      <StyledAxesGroup>
        <Axis
          orientation={'left'}
          scale={scale.y}
          top={0}
          height={size.height}
          left={scale.x(axisX)}
          label={range.label}
          labelProps={{ 'data-pie-readable': false }}
          rangePadding={8}
          tickLength={Y_TICK_LENGTH}
          tickFormat={customTickFormat}
          tickLabelProps={yTickLabelProps}
          hideZero={true}
          tickTextAnchor={'bottom'}
          tickValues={rowTickValues}
        />
        {includeArrows && includeArrows.down && <StyledArrow direction="down" x={axisX} y={range.min} scale={scale} />}
        {includeArrows && includeArrows.up && <StyledArrow direction="up" x={axisX} y={range.max} scale={scale} />}
        {range.axisLabel && (
          <foreignObject x={scale.x(axisX) - necessaryWidth / 2} y={-33} width={necessaryWidth} height="20">
            <Readable false>
              <StyledAxisLabelHolder centered dangerouslySetInnerHTML={{ __html: sanitizeModelHtml(range.axisLabel) }} />
            </Readable>
          </foreignObject>
        )}
      </StyledAxesGroup>
    );
  }
}

const YAxis = RawYAxis;

export default class Axes extends React.Component {
  static propTypes = {
    ...AxisPropTypes,
    graphProps: types.GraphPropsType.isRequired,
  };
  static defaultProps = AxisDefaultProps;

  xValues: any = () => {
    const { graphProps } = this.props;
    const { scale, domain } = graphProps || {};

    if (!domain || !scale) {
      return;
    }

    const ticks = getTickValues({ ...domain, step: domain.labelStep });
    const negative = firstNegativeValue(ticks);

    return {
      columnTicksValues: ticks,
      firstNegativeX: negative,
      distanceFromOriginToFirstNegativeX: Math.abs(scale.y(0) - scale.y(negative)),
    };
  };

  yValues: any = () => {
    const { graphProps } = this.props;
    const { scale, range } = graphProps || {};

    if (!range || !scale) {
      return;
    }

    const ticks = getTickValues({ ...range, step: range.labelStep });
    const negative = firstNegativeValue(ticks);

    return {
      rowTickValues: ticks,
      firstNegativeY: negative,
      distanceFromOriginToFirstNegativeY: Math.abs(scale.x(0) - scale.x(negative)),
    };
  };

  render() {
    const { graphProps } = this.props;
    const { domain, range } = graphProps || {};
    const { columnTicksValues, firstNegativeX, distanceFromOriginToFirstNegativeX } = this.xValues();
    const { rowTickValues, firstNegativeY, distanceFromOriginToFirstNegativeY } = this.yValues();
    const deltaAllowance = 6;
    const dy = 25;

    const skipValues = sharedValues(
      firstNegativeX,
      firstNegativeY,
      distanceFromOriginToFirstNegativeX,
      distanceFromOriginToFirstNegativeY,
      deltaAllowance,
      dy,
    );

    // when the origin is out of view, each axis is pinned to the nearest edge (see axisPosition)
    return (
      <StyledAxesGroup>
        <XAxis
          {...this.props}
          skipValues={skipValues}
          columnTicksValues={columnTicksValues}
          distanceFromOriginToFirstNegativeY={distanceFromOriginToFirstNegativeY}
          dy={dy}
        />
        <YAxis
          {...this.props}
          skipValues={skipValues}
          rowTickValues={rowTickValues}
          distanceFromOriginToFirstNegativeX={distanceFromOriginToFirstNegativeX}
        />
      </StyledAxesGroup>
    );
  }
}
