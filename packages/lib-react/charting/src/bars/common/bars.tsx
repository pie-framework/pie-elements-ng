// @ts-nocheck

import React from 'react';
import PropTypes from 'prop-types';
import { Group } from '@visx/group';
import { Bar as VisxBar } from '@visx/shape';
import { styled } from '@mui/material/styles';
import { debug } from '@pie-element/shared-vendor';

import { color } from '@pie-lib/render-ui';
import { types } from '@pie-lib/plot';
import { bandKey } from '../../utils.js';
import DraggableHandle, { DragHandle } from '../../common/drag-handle.js';
import { DragHover } from '../../common/drag-hover.js';
import MarkSlider from '../../common/mark-slider.js';
import { CorrectCheckIcon } from './correct-check-icon.js';

const log = debug('pie-lib:chart:bars');
const histogramColors = [
  '#006699',
  '#F59B00',
  '#08916D',
  '#529EE0',
  '#52B7D8',
  '#D9A6C2',
  '#FFB03B',
  '#54A77B',
  '#E16032',
  '#4FD2D2',
  '#F0E442',
  '#E287B2',
];
const hoverHistogramColors = [
  '#003754',
  '#975616',
  '#00503B',
  '#225982',
  '#1F687D',
  '#825E6F',
  '#996428',
  '#255E44',
  '#8A331F',
  '#167A7A',
  '#91862D',
  '#894A65',
];

const calculateFillColor = (isHovered, barColor, index, hoverHistogramColors, allowRolloverEvent) => {
  if (isHovered && barColor && allowRolloverEvent) {
    return hoverHistogramColors[index % hoverHistogramColors.length];
  }
  if (isHovered && allowRolloverEvent) {
    return color.visualElementsColors.ROLLOVER_FILL_BAR_COLOR;
  }
  return barColor || null;
};

const StyledVisxBar: any = styled(VisxBar)(() => ({
  fill: color.defaults.TERTIARY,
}));

// how far above the bar's top its focus ring reaches, so a bar of no height still shows one
const FOCUS_HEADROOM = 10;

export class RawBar extends React.Component {
  static propTypes = {
    barColor: PropTypes.string,
    onChangeCategory: PropTypes.func,
    value: PropTypes.number,
    label: PropTypes.string,
    xBand: PropTypes.func,
    index: PropTypes.number.isRequired,
    graphProps: types.GraphPropsType.isRequired,
    interactive: PropTypes.bool,
    disabled: PropTypes.bool,
    correctness: PropTypes.shape({
      value: PropTypes.string,
      label: PropTypes.string,
    }),
    correctData: PropTypes.array,
    defineChart: PropTypes.bool,
    language: PropTypes.string,
  };

  constructor(props) {
    super(props);
    this.state = {
      dragValue: undefined,
      isHovered: false,
    };
    this.hover = new DragHover((isHovered) => this.setState({ isHovered }));
    this.mouseX = 0;
    this.mouseY = 0;
  }

  componentDidMount() {
    this.hover.attach();
    window.addEventListener('mousemove', this.handleMouseMove);
  }

  // disabling the mark replaces its slider group with a plain one, which remounts the drag handle in the middle of
  // a drag, so the end of the drag never reaches it and the value it was dragging is dropped here
  componentDidUpdate(prevProps) {
    if (this.props.disabled && !prevProps.disabled) {
      this.hover.stop();
      this.setDragValue(undefined);
    }
  }

  componentWillUnmount() {
    window.removeEventListener('mousemove', this.handleMouseMove);
    this.hover.dispose();
  }

  handleMouseMove: any = (e) => {
    this.mouseX = e.clientX;
    this.mouseY = e.clientY;

    this.hover.setInside(this.isMouseInsideSvgElement());
  };

  isMouseInsideSvgElement: any = () => {
    const gBoundingBox = this.gRef.getBoundingClientRect();
    return (
      this.mouseX >= gBoundingBox.left &&
      this.mouseX <= gBoundingBox.right &&
      this.mouseY >= gBoundingBox.top &&
      this.mouseY <= gBoundingBox.bottom
    );
  };

  handleMouseEnter = () => this.hover.setInside(true);

  handleMouseLeave = () => this.hover.setInside(false);

  dragStart: any = () => this.hover.start();

  setDragValue = (dragValue) => this.setState({ dragValue });

  // the change a drag and a key both commit through
  changeValue: any = (value) => {
    const { label, onChangeCategory } = this.props;

    onChangeCategory({ label, value });
  };

  dragStop: any = () => {
    const { dragValue } = this.state;
    const { disabled } = this.props;
    log('[dragStop]', dragValue);

    // a drag that was under way when the marks got disabled still ends, but its value is not an answer
    if (dragValue !== undefined && !disabled) {
      this.changeValue(dragValue);
    }

    this.setDragValue(undefined);
    this.hover.stop();
  };

  dragValue: any = (existing, next) => {
    log('[dragValue] next:', next);

    this.setDragValue(next);
  };

  render() {
    const {
      graphProps,
      value,
      label,
      xBand,
      index,
      interactive,
      disabled,
      correctness,
      barColor,
      defineChart,
      correctData,
      language,
    } = this.props;
    const { scale, range } = graphProps;
    const { dragValue, isHovered } = this.state;

    const allowRolloverEvent = interactive && !correctness;
    const fillColor = calculateFillColor(isHovered, barColor, index, hoverHistogramColors, allowRolloverEvent);
    const v = Number.isFinite(dragValue) ? dragValue : value;
    const barWidth = xBand.bandwidth();
    const barHeight = scale.y(range.max - v);
    const barX = xBand(bandKey({ label }, index));
    const rawY = range.max - v;
    const yy = range.max - rawY;
    const correctValue = correctData ? correctData.find((d) => d.label === label) : null;

    const Component = interactive ? DraggableHandle : DragHandle;
    const isHistogram = !!barColor;

    return (
      <MarkSlider
        ref={(ref) => (this.gRef = ref)}
        onMouseEnter={this.handleMouseEnter}
        onMouseLeave={this.handleMouseLeave}
        onTouchStart={this.handleMouseEnter}
        onTouchEnd={this.handleMouseLeave}
        enabled={interactive && !disabled}
        label={label}
        index={index}
        value={v}
        graphProps={graphProps}
        language={language}
        focusBox={{
          x: barX,
          y: scale.y(yy) - FOCUS_HEADROOM,
          width: barWidth,
          height: Math.max(0, barHeight) + FOCUS_HEADROOM,
        }}
        onChange={this.changeValue}
      >
        <StyledVisxBar x={barX} y={scale.y(yy)} width={barWidth} height={barHeight} style={{ fill: fillColor }} />
        {correctness &&
          correctness.value === 'incorrect' &&
          (() => {
            const correctVal = parseFloat(correctValue && correctValue.value);
            if (isNaN(correctVal)) return null;
            const correctPxHeight = scale.y(range.max - correctVal);
            const actualPxHeight = barHeight;
            const diffPx = Math.abs(correctPxHeight - actualPxHeight);
            const yDiff = scale.y(correctVal);
            const indicatorBarColor = correctPxHeight > actualPxHeight ? color.borderGray() : color.defaults.WHITE;
            const yToRender = correctPxHeight > actualPxHeight ? yDiff : yDiff - diffPx;

            return (
              <>
                <StyledVisxBar
                  x={barX + 2}
                  y={yToRender}
                  width={barWidth - 4}
                  height={diffPx}
                  style={{ stroke: indicatorBarColor, strokeWidth: 2, strokeDasharray: '5,2', fill: 'none' }}
                />
                <foreignObject x={barX + barWidth - (isHistogram ? 24 : 14)} y={yDiff - 12} width={24} height={24}>
                  <CorrectCheckIcon dashColor={indicatorBarColor} />
                </foreignObject>
              </>
            );
          })()}
        <Component
          x={barX}
          y={v}
          defineChart={defineChart}
          interactive={interactive}
          disabled={disabled}
          width={barWidth}
          onDragStart={this.dragStart}
          onDrag={(v) => this.dragValue(value, v)}
          onDragStop={this.dragStop}
          graphProps={graphProps}
          correctness={correctness}
          isHovered={isHovered}
          color={fillColor}
        />
      </MarkSlider>
    );
  }
}

const Bar = RawBar;

export class Bars extends React.Component {
  static propTypes = {
    data: PropTypes.array,
    correctData: PropTypes.array,
    onChangeCategory: PropTypes.func,
    defineChart: PropTypes.bool,
    xBand: PropTypes.func,
    graphProps: types.GraphPropsType.isRequired,
    histogram: PropTypes.bool,
    language: PropTypes.string,
  };

  render() {
    const { data, graphProps, xBand, onChangeCategory, defineChart, histogram, correctData, disabled, language } =
      this.props;

    return (
      <Group>
        {(data || []).map((d, index) => (
          <Bar
            value={d.value}
            interactive={defineChart || d.interactive}
            defineChart={defineChart}
            disabled={disabled}
            label={d.label}
            xBand={xBand}
            index={index}
            // the value stays out of the key, so a change keeps the bar mounted and focused
            key={`bar-${d.label}-${index}`}
            onChangeCategory={(category) => onChangeCategory(index, category)}
            graphProps={graphProps}
            correctness={d.correctness}
            correctData={correctData}
            language={language}
            barColor={
              histogram &&
              (histogramColors[index] ? histogramColors[index] : histogramColors[index % histogramColors.length])
            }
          />
        ))}
      </Group>
    );
  }
}

export default Bars;
