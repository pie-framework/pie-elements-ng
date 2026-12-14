// @ts-nocheck

import React from 'react';
import PropTypes from 'prop-types';
import { ToolPropTypeFields } from '../shared/types.js';
import { chunk, initial, isEmpty } from '@pie-element/shared-lodash';
import DraggablePolygon from './polygon.js';
import { debug, invariant } from '@pie-element/shared-utils';
import { types } from '@pie-lib/plot';

import ReactDOM from 'react-dom';
import MarkLabel from '../../mark-label.js';
import RegionVerdict from '../shared/region-verdict.js';
import { equalPoints, getMiddleOfTwoPoints, getRightestPoints } from '../../utils.js';

const log = debug('pie-lib:graphing-solution-set:polygon');

export const buildLines = (points, closed) => {
  const expanded = points.reduce((acc, p, index) => {
    acc.push({ ...p, index });

    const isLast = index === points.length - 1;
    const next = isLast ? 0 : index + 1;

    acc.push({ ...points[next], index: next });

    return acc;
  }, []);

  const all = chunk(expanded, 2).map(([from, to]) => {
    return { from, to };
  });

  return closed ? all : initial(all);
};

export const swap = (arr, ...rest) => {
  const pairs = chunk(rest, 2);

  return pairs.reduce(
    (acc, pr) => {
      if (pr.length === 2) {
        let [e, replacement] = pr;

        invariant(Number.isFinite(e.index), 'Index must be defined');

        const index = e.index;
        // const i = acc.findIndex(pt => pt.x === e.x && pt.y === e.y);

        if (index >= 0) {
          acc.splice(index, 1, replacement);

          return acc;
        } else {
          return acc;
        }
      } else {
        return acc;
      }
    },
    [...arr],
  );
};

export class RawBaseComponent extends React.Component {
  static propTypes = {
    className: PropTypes.string,
    disabled: PropTypes.bool,
    correctness: PropTypes.string,
    points: PropTypes.arrayOf(types.PointType),
    closed: PropTypes.bool,
    isSolution: PropTypes.bool,
    coordinatesOnHover: PropTypes.bool,
    onChange: PropTypes.func.isRequired,
    onClosePolygon: PropTypes.func.isRequired,
    onDragStart: PropTypes.func,
    onDragStop: PropTypes.func,
    onClick: PropTypes.func,
    graphProps: types.GraphPropsType.isRequired,
    isToolActive: PropTypes.bool,
    middle: PropTypes.object,
    labelNode: PropTypes.object,
    labelModeEnabled: PropTypes.bool,
    language: PropTypes.string,
    onChangeLabelProps: PropTypes.func,
    onChangeProps: PropTypes.func,
  };

  static defaultProps = {
    points: [],
  };

  dragPoint: any = (index, from, to) => {
    log('[dragPoint] from, to:', from, to);
    const { onChange, points } = this.props;
    const update = [...points];
    const overlapPoint = !!(points || []).find((p) => equalPoints(p, to));

    if (equalPoints(from, to) || overlapPoint) {
      return;
    }

    if (points[index].label) {
      to.label = points[index].label;
    }

    update.splice(index, 1, to);
    onChange(update);
  };

  dragLine: any = (existing, next) => {
    log('[dragLine]: ', existing, next);
    const { onChange } = this.props;

    if (existing.from.label) {
      next.from.label = existing.from.label;
    }

    if (existing.to.label) {
      next.to.label = existing.to.label;
    }

    const points = swap(this.props.points, existing.from, next.from, existing.to, next.to);
    onChange(points);
  };

  dragPoly: any = (existing, next) => {
    log('[dragPoly] ', existing, next);
    const { onChange } = this.props;

    next.forEach((point, index) => {
      if (existing[index].label) {
        next[index].label = existing[index].label;
      }
    });

    onChange(next);
  };

  close: any = () => {
    const { points, onClosePolygon } = this.props;
    log('[close] ...');

    if (points.length >= 3) {
      onClosePolygon();
    } else {
      log('[close] - nope');
    }
  };

  labelChange: any = (point, index) => {
    const { points, onChangeProps } = this.props;
    const updatedPoint = { ...point };

    if (!point.label || isEmpty(point.label)) {
      delete updatedPoint.label;
    }

    const update = [...points];

    update.splice(index, 1, updatedPoint);
    onChangeProps(update);
  };

  clickPoint: any = (point, index, data) => {
    const { closed, disabled, onClick, isToolActive, labelModeEnabled, onChangeProps, onChangeLabelProps, points } =
      this.props;

    if (labelModeEnabled) {
      if (disabled) {
        return;
      }

      if (points && index === points.length) {
        const { a, b } = getRightestPoints(points);
        const middle = { label: '', ...point, ...getMiddleOfTwoPoints(a, b) };

        onChangeLabelProps(middle);
      } else {
        const update = [...points];

        update.splice(index, 1, { label: '', ...point });
        onChangeProps(update);
      }

      if (this.input[index]) {
        this.input[index].focus();
      }

      return;
    }

    if (isToolActive && !closed && index === 0) {
      this.close();
      return;
    }

    onClick(point || data);
  };

  // IMPORTANT, do not remove
  input = {};

  render() {
    const {
      closed,
      graphProps,
      onChangeLabelProps,
      points,
      middle,
      labelNode,
      labelModeEnabled,
      language,
      correctness,
      isSolution = false,
    } = this.props;
    const polygonLabelIndex = (points && points.length) || 0;
    let polygonLabelNode = null;

    if (labelNode && middle && Object.prototype.hasOwnProperty.call(middle, 'label')) {
      polygonLabelNode = ReactDOM.createPortal(
        <MarkLabel
          inputRef={(r) => (this.input[polygonLabelIndex] = r)}
          disabled={!labelModeEnabled}
          mark={middle}
          graphProps={graphProps}
          language={language}
          onChange={(label) => onChangeLabelProps({ ...middle, label })}
        />,
        labelNode,
      );
    }
    return (
      <g>
        <React.Fragment>
          <DraggablePolygon
            points={points}
            closed={closed}
            isSolution={isSolution}
            correctness={correctness}
            graphProps={graphProps}
            onClick={this.clickPoint.bind(this, middle, polygonLabelIndex)}
          />
          {correctness && <RegionVerdict points={points} correctness={correctness} graphProps={graphProps} language={language} />}
          {polygonLabelNode}
        </React.Fragment>
      </g>
    );
  }
}

export const BaseComponent = RawBaseComponent;

export default class Component extends React.Component {
  static propTypes = {
    ...ToolPropTypeFields,
    graphProps: types.GraphPropsType.isRequired,
  };

  static defaultProps = {};

  constructor(props) {
    super(props);
    this.state = {};
  }

  change: any = (points) => {
    const {
      mark: { middle },
    } = this.props;
    const mark = { ...this.state.mark, points };

    if (middle) {
      const { a, b } = getRightestPoints(points);

      mark.middle = { ...middle, ...getMiddleOfTwoPoints(a, b) };
    }

    this.setState({ mark });
  };

  changeProps: any = (points) => {
    const mark = { ...this.props.mark, points };

    this.props.onChange(this.props.mark, mark);
  };

  changeLabelProps: any = (point) => {
    const { mark, onChange } = this.props;
    const middle = { ...mark.middle, ...point };

    onChange(mark, { ...mark, middle });
  };

  closePolygon: any = () => {
    log('[closePolygon] ...');
    const { onComplete, mark } = this.props;
    const update = { ...mark, closed: true };

    onComplete(mark, update);
  };

  dragStart = () => this.setState({ mark: this.props.mark });

  dragStop: any = () => {
    const { onChange } = this.props;
    const m = { ...this.state.mark };

    this.setState({ mark: undefined }, () => {
      onChange(this.props.mark, m);
    });
  };

  render() {
    const { coordinatesOnHover, mark, graphProps, onClick, isToolActive, labelNode, labelModeEnabled, language } =
      this.props;
    const { mark: stateMark } = this.state;

    return (
      <BaseComponent
        {...(stateMark || mark)}
        coordinatesOnHover={coordinatesOnHover}
        onChange={this.change}
        onChangeLabelProps={this.changeLabelProps}
        onChangeProps={this.changeProps}
        onClosePolygon={this.closePolygon}
        onDragStart={this.dragStart}
        onDragStop={this.dragStop}
        onClick={onClick}
        graphProps={graphProps}
        isToolActive={isToolActive}
        labelNode={labelNode}
        labelModeEnabled={labelModeEnabled}
        language={language}
      />
    );
  }
}
