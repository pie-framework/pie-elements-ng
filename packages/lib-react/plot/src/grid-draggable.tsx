// @ts-nocheck

import React from 'react';
import PropTypes from 'prop-types';
import { GraphPropsType } from './types.js';
import { DraggableCore } from './draggable.js';
import * as utils from './utils.js';
import { isFunction } from '@pie-element/shared-lodash';
import { debug, invariant } from '@pie-element/shared-utils';
import { pointer } from 'd3-selection';

const log = debug('pie-lib:plot:grid-draggable');

export const deltaFn = (scale, snap, val) => (delta) => {
  const normalized = delta + scale(0);
  const inverted = scale.invert(normalized);

  const fixDecimalsArithmetic = (snap(val + inverted).toFixed(4) * 1000) / 1000;

  return fixDecimalsArithmetic;
};

/**
 * A read-only graph provides `true` to stop every mark under it from being dragged. Unlike the
 * `disabled` prop it leaves the marks as they look: they only stop moving.
 */
export const DragLockContext = React.createContext(false);

/**
 * Creates a Component that is draggable, within a bounded grid.
 * @param {*} opts
 */
export const gridDraggable = (opts) => (Comp) => {
  invariant(
    !!opts && isFunction(opts.fromDelta) && isFunction(opts.bounds) && isFunction(opts.anchorPoint),
    'You must supply an object with: { anchorPoint: Function, fromDelta: Function, bounds: Function }',
  );

  // DraggableCore needs a DOM node for its touchstart listener, and finds one with
  // ReactDOM.findDOMNode unless it gets a nodeRef; React 19 removes findDOMNode. The <g> supplies
  // that node, and the mouse and touch-end handlers DraggableCore clones onto its child still
  // reach Comp, so the mouse drag target stays where Comp puts it.
  const DragNode = ({ dragNodeRef, ...props }) => (
    <g ref={dragNodeRef}>
      <Comp {...props} />
    </g>
  );

  return class GridDraggable extends React.Component {
    static contextType = DragLockContext;

    static propTypes = {
      disabled: PropTypes.bool,
      onDragStart: PropTypes.func,
      onDrag: PropTypes.func,
      onDragStop: PropTypes.func,
      onClick: PropTypes.func,
      onMove: PropTypes.func,
      graphProps: GraphPropsType.isRequired,
    };

    nodeRef = React.createRef();
    coreRef = React.createRef();

    constructor(props) {
      super(props);
      this.state = {
        dragging: false,
      };
    }

    componentWillUnmount() {
      this.stopWatchingTouchCancel();
    }

    // whether this handle may not be dragged, for being disabled or for being under a lock
    isLocked: any = () => !!(this.props.disabled || this.context);

    /**
     * Whether a finger on this mark moves it, and so takes the touch from the page. One that does
     * not (disabled, locked, or with no `onDrag`, like graphing-solution-set's sections) leaves a
     * swipe or a pinch on it to the page; a tap on it still arrives, as the mouse events a browser
     * sends after a touch nobody cancelled.
     */
    claimsTouch: any = () => !!this.props.onDrag && !this.isLocked();

    /**
     * react-draggable ends a touch drag on `touchend` only, so a touch the system cancels (an edge
     * swipe, a palm, a second finger it takes for a pinch) would leave the drag running: the mark
     * drawn where the finger was, and never committed. End it there, as if the finger had lifted.
     */
    onTouchCancel: any = (e) => {
      this._cancelled = true;
      try {
        // finds the drag's own touch in `changedTouches`, and does nothing for any other
        this.coreRef.current?.handleDragStop(e);
      } finally {
        this._cancelled = false;
      }
    };

    stopWatchingTouchCancel: any = () => {
      this._touchDocument?.removeEventListener('touchcancel', this.onTouchCancel);
      this._touchDocument = null;
    };

    grid: any = () => {
      const { graphProps } = this.props;
      const { scale, domain, range } = graphProps;
      return {
        x: scale.x(domain.step) - scale.x(0),
        y: scale.y(range.step) - scale.y(0),
      };
    };
    onStart: any = (e) => {
      const { onDragStart } = this.props;

      if (e.type === 'touchstart') {
        // Returning false keeps react-draggable from starting a drag. A touch on a mark that does
        // not claim it is the page's. One whose touchstart cannot be cancelled is too: the browser
        // sends those while a scroll is still coasting, and a drag under it would move the mark
        // and the page together.
        if (!this.claimsTouch() || !e.cancelable) {
          return false;
        }
        this.stopWatchingTouchCancel();
        this._touchDocument = e.target.ownerDocument;
        this._touchDocument.addEventListener('touchcancel', this.onTouchCancel);
      }

      if (document.activeElement) {
        document.activeElement.blur();
      }
      this._didDrag = false;
      // react-draggable reports each delta since the previous event, and the owner re-anchors
      // on the value it was handed. Keep the props the drag began with and the movement since,
      // so every event is applied against one fixed anchor and none can be lost.
      this._startProps = this.props;
      this._bounds = this.getScaledBounds(this.props);
      this._total = { x: 0, y: 0 };
      this.setState({ dragging: true });

      // Intercept the native 'click' event that the browser fires after mouseup.
      // We use a one-time capture-phase listener so we can suppress it when a
      // real drag occurred, preventing Bg's d3 click listener from creating a new mark.
      const target = e.target;
      const onNativeClick = (clickEvent) => {
        target.removeEventListener('click', onNativeClick, true);
        if (this._didDrag) {
          clickEvent.stopPropagation();
          clickEvent.preventDefault();
        }
      };
      target.addEventListener('click', onNativeClick, true);

      // a locked handle is not dragged, so it reports no drag; one that was reported is always reported
      // as ended (see onStop), even if it is locked in the middle of the drag
      this._reportedStart = !!onDragStart && !this.isLocked();

      if (this._reportedStart) {
        onDragStart();
      }
    };
    position: any = (props = this.props) => {
      const { x, y } = opts.anchorPoint(props);
      const { graphProps } = this.props;
      const { scale, snap } = graphProps;

      return {
        anchorPoint: {
          x,
          y,
        },
        x: deltaFn(scale.x, snap.x, x),
        y: deltaFn(scale.y, snap.y, y),
      };
    };

    getScaledBounds: any = (props = this.props) => {
      const bounds = opts.bounds(props, props.graphProps);
      log('bounds: ', bounds);
      // bounds are in domain/range units, so convert with the pixels in one unit, not in one step
      const { scale } = props.graphProps;
      const unit = { x: scale.x(1) - scale.x(0), y: scale.y(1) - scale.y(0) };

      let scaled = {
        left: bounds.left * unit.x,
        right: bounds.right * unit.x,
        top: bounds.top * unit.y,
        bottom: bounds.bottom * unit.y,
      };

      // Normalize the bounds so that left and top are <= 0 and right and bottom are >= 0. Y also compensates
      // for the inverted Y scale (range.max -> 0, range.min -> size.height).
      scaled = {
        left: Math.min(0, scaled.left),
        right: Math.max(0, scaled.right),
        top: Math.min(0, scaled.top),
        bottom: Math.abs(scaled.bottom),
      };

      log('[getScaledBounds]: ', scaled);
      return scaled;
    };

    onDrag: any = (e, dd) => {
      const { onDrag } = this.props;

      // Track drag movement BEFORE any early returns so that onStop always
      // knows a real drag occurred, even when onDrag prop is absent or disabled.
      if (Math.abs(dd.deltaX) > 1 || Math.abs(dd.deltaY) > 1) {
        this._didDrag = true;
      }

      if (!onDrag || this.isLocked()) {
        return;
      }

      const startProps = this._startProps || this.props;
      const total = this._total || { x: 0, y: 0 };
      total.x += dd.deltaX;
      total.y += dd.deltaY;
      this._total = total;

      // Keep the handle at the edge of the domain/range rather than ignoring movement past it:
      // the pointer leaving the axes (or a fast flick) must not desynchronise handle and cursor.
      const bounds = this._bounds || this.getScaledBounds(startProps);
      const clamp = (v, lo, hi) => Math.min(Math.max(v, lo), hi);
      const dragArg = this.applyDelta(
        {
          x: clamp(total.x, bounds.left, bounds.right),
          y: clamp(total.y, bounds.top, bounds.bottom),
        },
        startProps,
      );

      if (dragArg !== undefined && dragArg !== null) {
        onDrag(dragArg);
      }
    };

    getDelta: any = (point, props) => {
      const pos = this.position(props);

      const p = {
        x: pos.x(point.x),
        y: pos.y(point.y),
      };

      return utils.getDelta(pos.anchorPoint, p);
    };

    applyDelta: any = (point, props = this.props) => {
      const delta = this.getDelta(point, props);
      log('[applyDelta] delta:', delta);
      return opts.fromDelta(props, delta);
    };

    /**
     * Must not return false. react-draggable v4 treats a false return as "keep dragging"
     * and bails out of handleDragStop before it detaches the document mousemove/mouseup
     * listeners, so the handle would keep following the pointer after release - and every
     * previously dragged handle would move along with the next one. (v3 ignored the
     * return value and always detached, which is why returning false used to look inert.)
     */
    onStop: any = (e, dd) => {
      log('[onStop] dd:', dd);
      const { onDragStop, onClick, disabled } = this.props;

      if (onDragStop && this._reportedStart) {
        onDragStop();
      }

      this._reportedStart = false;
      this._startProps = null;
      this._bounds = null;
      this._total = null;
      this.stopWatchingTouchCancel();

      log('[onStop] lastX/Y: ', dd.lastX, dd.lastY);
      // A cancelled touch was no tap, however little it moved. react-draggable 5 ends one itself,
      // before onTouchCancel can set the flag, so the event type has to tell.
      const isClick = !this._didDrag && !this._cancelled && e?.type !== 'touchcancel';

      if (isClick) {
        // For non-disabled marks, stop propagation so the Bg d3 listener
        // doesn't also create a new mark on top of this one.
        // Disabled/background marks allow propagation so Bg can handle the click.
        if (!disabled && typeof e?.stopPropagation === 'function') {
          e.stopPropagation();
        }

        if (onClick) {
          log('call onClick');
          this.setState({ dragging: false });
          const { graphProps } = this.props;
          const { scale, snap } = graphProps;
          try {
            const [rawX, rawY] = pointer(e, e.target);
            let x = scale.x.invert(rawX);
            let y = scale.y.invert(rawY);
            x = snap.x(x);
            y = snap.y(y);
            onClick({ x, y });
          } catch (_) {
            // pointer() can fail on SVG elements (e.g. <circle>) that lack a valid
            // coordinate transform. Label-mode callbacks use props data, not coords.
            onClick({});
          }
        }

        this.setState({ dragging: false });
        return;
      }

      this.setState({ dragging: false });
    };

    render() {
      // we extract onClick here to prevent it from being passed to the DraggableCore
      // and to prevent it from being included in the ...rest that gets passed to the Comp
      // because otherwise it is called on every drag event
      // eslint-disable-next-line no-unused-vars
      const { disabled, onClick, ...rest } = this.props;
      const grid = this.grid();

      // Prevent the text-select icon from rendering. DraggableCore invokes this same
      // `onMouseDown` prop for BOTH a real mousedown (a React SyntheticEvent, wrapping
      // the native event under `.nativeEvent`) and a touchstart (added via a plain
      // native addEventListener, so `e` IS the native event directly, with no
      // `.nativeEvent` wrapper) - see react-draggable's DraggableCore.handleDragStart,
      // which calls `this.props.onMouseDown(e)` from both its onMouseDown and
      // onTouchStart handlers. Reaching for `e.nativeEvent.preventDefault()`
      // unconditionally threw on every touchstart (`e.nativeEvent` is undefined),
      // which aborted handleDragStart before it could attach DraggableCore's own
      // move/end listeners - the drag silently never started on touch devices
      // (PIE-1074). Falling back to `e` itself when `.nativeEvent` is absent handles
      // both cases, and calling preventDefault() on the touchstart is itself required
      // for the browser to keep routing the gesture to us instead of hijacking it as a
      // page scroll after the first uncancelled touchmove. A mark that does not claim the touch
      // leaves it uncancelled, for the page to scroll or zoom (see claimsTouch).
      const claimsTouch = this.claimsTouch();
      const onMouseDown = (e) => {
        if (e.type === 'touchstart' && !claimsTouch) return;
        (e.nativeEvent || e).preventDefault();
      };

      // set by onStart and cleared by onStop, not read off the pointer: a touch has no clientX, and a mouse
      // at x = 0 reads as not dragging
      const isDragging = !!this.state?.dragging;

      return (
        <DraggableCore
          ref={this.coreRef}
          nodeRef={this.nodeRef}
          // react-draggable cancels a touchstart itself unless told not to
          allowMobileScroll={!claimsTouch}
          onMouseDown={onMouseDown}
          onStart={this.onStart}
          onDrag={this.onDrag}
          onStop={this.onStop}
          axis={opts.axis || 'both'}
          grid={[grid.x, grid.y]}
        >
          <DragNode
            dragNodeRef={this.nodeRef}
            {...rest}
            disabled={disabled}
            isDragging={isDragging}
            onClick={isDragging ? undefined : onClick}
          />
        </DraggableCore>
      );
    }
  };
};
