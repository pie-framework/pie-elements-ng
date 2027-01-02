// @ts-nocheck

import React from 'react';
import { styled } from '@mui/material/styles';
import PropTypes from 'prop-types';
import { pointer, select } from 'd3-selection';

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
const renderUiNamespaceAny = RenderUiNamespace as any;
const renderUiDefaultMaybe = renderUiNamespaceAny['default'];
const renderUi =
  renderUiDefaultMaybe && typeof renderUiDefaultMaybe === 'object'
    ? renderUiDefaultMaybe
    : renderUiNamespaceAny;
const Readable = unwrapReactInteropSymbol(ReadableImport, 'Readable') || unwrapReactInteropSymbol(renderUi.Readable, 'Readable');
import EditableHtml from '@pie-lib/editable-html-tip-tap';
import { ChildrenType, GraphPropsType } from './types.js';
import Label from './label.js';
import { extractTextFromHTML, isEmptyObject, isEmptyString } from './utils.js';
import { sanitizeModelHtml } from '@pie-element/shared-utils';

const centerPlaceholder = {
  '& .ProseMirror p.is-editor-empty::before, & .ProseMirror div.is-editor-empty::before': {
    left: 0,
    right: 0,
    width: '100%',
    textAlign: 'center',
  },
};

const StyledRoot: any = styled('div')(() => ({
  border: `solid 1px ${color.primaryLight()}`,
  color: color.defaults.TEXT,
  // The plane stays white under every scheme until PIE-1575 decides it, so its fixed marks hold.
  backgroundColor: color.defaults.WHITE,
  // Off its handles the graph leaves a touch to the page: a swipe scrolls it, a pinch zooms it.
  // Each handle claims its own touch, since react-draggable cancels the touchstart on it (see
  // gridDraggable); touch-action could not, as Chrome ignores it inside an svg (PIE-1104).
  // `manipulation` only drops double-tap zoom, so two quick taps place two marks instead.
  touchAction: 'manipulation',
  position: 'relative',
  boxSizing: 'unset', // to override the default border-box in IBX that breaks the component width layout
}));

const Wrapper: any = styled('div')({
  display: 'flex',
  position: 'relative',
});

const DefineChartSvg: any = styled('svg')({
  paddingLeft: '50px',
  overflow: 'visible',
  boxSizing: 'content-box',
});

const ChartSvg: any = styled('svg')({
  overflow: 'visible',
  boxSizing: 'content-box',
});

const GraphBox: any = styled('g')({
  cursor: 'pointer',
  userSelect: 'none',
});

const GraphTitle: any = styled('div')(({ theme }) => ({
  color: color.defaults.TEXT,
  fontSize: theme.typography.fontSize + 2,
  padding: `${theme.spacing(1.5)} ${theme.spacing(0.5)} 0`,
  textAlign: 'center',
  '&.disabledTitle': {
    pointerEvents: 'none',
  },
  '&.rightMargin': {
    marginRight: '74px',
  },
  '& p': {
    margin: 0,
  },
  ...centerPlaceholder,
}));

const ChartTitle: any = styled('div')(({ theme }) => ({
  color: color.defaults.TEXT,
  fontSize: theme.typography.fontSize + 4,
  padding: `${theme.spacing(1.5)} ${theme.spacing(0.5)} 0`,
  textAlign: 'center',
  '&.disabledTitle': {
    pointerEvents: 'none',
  },
  '&.rightMargin': {
    marginRight: '74px',
  },
  '& p': {
    margin: 0,
  },
  ...centerPlaceholder,
}));

const TopPixelGuides: any = styled('div')({
  display: 'flex',
  paddingTop: '6px',
});

const TopPixelIndicator: any = styled('div')({
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  width: '100px',
  pointerEvents: 'none',
  userSelect: 'none',
});

const SidePixelGuides: any = styled('div')({
  width: '70px',
  display: 'flex',
  flexDirection: 'column',
  marginRight: '6px',
});

const SidePixelIndicator: any = styled('div')({
  textAlign: 'right',
  height: '20px',
  pointerEvents: 'none',
  userSelect: 'none',
  '&:not(:last-child)': {
    marginBottom: '80px',
  },
});

// How wide the rotated left label is drawn, its margin included: as an editor it is taller than as text.
const EDITABLE_LEFT_LABEL_WIDTH = 40;
const READ_ONLY_LEFT_LABEL_WIDTH = 30;
// the space kept between the left axis's labels and the left label, or the graph's border
const LEFT_AXIS_CLEARANCE = 4;

/**
 * How much the left padding has to grow for left axis labels reaching `reach` px left of the plot to
 * clear the left label: the plot starts `leftPadding + plotOffset` px in, and the left label takes
 * `leftLabelWidth` of that.
 */
type LeftAxisPadding = {
  reach?: number;
  leftPadding: number;
  plotOffset?: number;
  leftLabelWidth?: number;
};

const leftAxisLabelsExtraPadding = ({ reach, leftPadding, plotOffset = 0, leftLabelWidth = 0 }: LeftAxisPadding): number =>
  reach == null
    ? 0
    : Math.max(0, Math.ceil(reach - (leftPadding + plotOffset - leftLabelWidth - LEFT_AXIS_CLEARANCE)));

export class Root extends React.Component {
  constructor(props) {
    super(props);
    this.state = {
      titleHeight: 0,
    };
    this.resizeObserver = null;
    // random, because charting, graphing and graphing-solution-set each bundle their own copy of this module
    this.descriptionId = `plot-description-${Math.random().toString(36).slice(2, 10)}`;
  }

  static propTypes = {
    title: PropTypes.string,
    children: ChildrenType,
    defineChart: PropTypes.bool,
    disabledLabels: PropTypes.bool,
    disabledTitle: PropTypes.bool,
    graphProps: GraphPropsType.isRequired,
    isChart: PropTypes.bool,
    labels: PropTypes.object,
    labelsPlaceholders: PropTypes.object,
    onChangeTitle: PropTypes.func,
    onMouseMove: PropTypes.func,
    showLabels: PropTypes.bool,
    showTitle: PropTypes.bool,
    showPixelGuides: PropTypes.bool,
    rootRef: PropTypes.func,
    onChangeLabels: PropTypes.func,
    titlePlaceholder: PropTypes.string,
    mathMlOptions: PropTypes.object,
    labelsCharactersLimit: PropTypes.number,
    ariaLabel: PropTypes.string,
    ariaDescription: PropTypes.string,
    // room the left axis's labels need beyond the default left padding, so they clear the left label
    leftAxisOverhang: PropTypes.number,
    // how far left of the plot the left axis's labels reach; the left padding grows until they clear the left label
    leftAxisReach: PropTypes.number,
  };

  mouseMove: any = (g, event) => {
    const { graphProps, onMouseMove } = this.props;

    if (!onMouseMove) {
      return;
    }

    const { scale, snap } = graphProps;
    const coords = pointer(event, g.node());
    const x = scale.x.invert(coords[0]);
    const y = scale.y.invert(coords[1]);

    const snapped = {
      x: snap.x(x),
      y: snap.y(y),
    };

    onMouseMove(snapped);
  };

  componentDidMount() {
    const g = select(this.g);
    g.on('mousemove', this.mouseMove.bind(this, g));
    this.measureTitleHeight();
    this.setupVisibilityObserver();
  }

  componentWillUnmount() {
    const g = select(this.g);
    g.on('mousemove', null);
    this.cleanupVisibilityObserver();
  }

  componentDidUpdate(prevProps) {
    if (prevProps.title !== this.props.title) {
      this.measureTitleHeight();
    }
  }

  onChangeLabel: any = (newValue, side) => {
    const { labels, onChangeLabels, isChart } = this.props;

    if (!onChangeLabels) {
      return;
    }

    if (isChart) {
      if (side === 'left') {
        onChangeLabels('range', newValue);
      } else {
        onChangeLabels('domain', newValue);
      }

      return;
    }

    onChangeLabels({
      ...labels,
      [side]: newValue,
    });
  };

  measureTitleHeight: any = () => {
    const titleElement = this.titleRef;
    if (titleElement) {
      const titleHeight = titleElement.clientHeight;
      this.setState({ titleHeight, prevTitle: this.props.title });

      if (!this.resizeObserver && typeof ResizeObserver !== 'undefined') {
        this.setupVisibilityObserver();
      }
    }
  };

  handleKeyDown: any = () => {
    setTimeout(() => {
      this.measureTitleHeight();
    }, 0);
  };

  // handle edge case where chart is hidden with display:none and then shown with display:block
  setupVisibilityObserver: any = () => {
    if (typeof ResizeObserver !== 'undefined' && this.titleRef) {
      this.resizeObserver = new ResizeObserver((entries) => {
        for (let entry of entries) {
          const { width, height } = entry.contentRect;
          // trigger if element becomes visible and we haven't measured this height yet
          if (width > 0 && height > 0) {
            setTimeout(() => {
              this.measureTitleHeight();
            }, 10);
            break;
          }
        }
      });

      this.resizeObserver.observe(this.titleRef);
    }
  };

  cleanupVisibilityObserver: any = () => {
    if (this.resizeObserver) {
      this.resizeObserver.disconnect();
      this.resizeObserver = null;
    }
  };

  render() {
    const {
      disabledTitle,
      disabledLabels,
      labels,
      labelsPlaceholders,
      titlePlaceholder,
      graphProps,
      children,
      defineChart,
      onChangeTitle,
      isChart,
      showLabels,
      showPixelGuides,
      showTitle,
      title,
      rootRef,
      mathMlOptions = {},
      labelsCharactersLimit,
      ariaLabel,
      ariaDescription,
      leftAxisOverhang = 0,
      leftAxisReach,
    } = this.props;
    const {
      size: { width = 500, height = 500 },
      domain,
      range,
    } = graphProps;

    const topPadding = 40;
    const defaultLeftPadding =
      (isEmptyString(extractTextFromHTML(labels?.left)) && isEmptyObject(labelsPlaceholders) ? 48 : 70) +
      leftAxisOverhang;
    // the left label is hidden when it is read-only and empty, see Label
    const leftLabelHidden = disabledLabels && !isChart && isEmptyString(extractTextFromHTML(labels?.left));
    const leftLabelWidth =
      !showLabels || leftLabelHidden ? 0 : disabledLabels ? READ_ONLY_LEFT_LABEL_WIDTH : EDITABLE_LEFT_LABEL_WIDTH;
    const leftAxisRoom = leftAxisLabelsExtraPadding({
      reach: leftAxisReach,
      leftPadding: defaultLeftPadding,
      plotOffset: domain.padding || 0,
      leftLabelWidth,
    });
    const leftPadding = defaultLeftPadding + leftAxisRoom;
    const rightPadding =
      isEmptyString(extractTextFromHTML(labels?.right)) && isEmptyObject(labelsPlaceholders) ? 48 : 70;
    const finalWidth = width + leftPadding + rightPadding + (domain.padding || 0) * 2;
    const finalHeight = height + topPadding * 2 + (range.padding || 0) * 2;

    const activeTitlePlugins = [
      'bold',
      'italic',
      'underline',
      'superscript',
      'subscript',
      'strikethrough',
      'math',
      // 'languageCharacters'
    ];

    const actualHeight = defineChart && showPixelGuides ? height - 160 : height;
    const nbOfVerticalLines = parseInt(width / 100);
    const nbOfHorizontalLines = parseInt(actualHeight / 100);
    const sideGridlinesPadding = parseInt(actualHeight % 100);
    const { titleHeight } = this.state;

    // a group, because an img would hide the interactive marks inside it
    const svgProps = {
      ...(ariaLabel && { role: 'group', 'aria-label': ariaLabel }),
      ...(ariaDescription && { 'aria-describedby': this.descriptionId }),
    };
    const description = ariaDescription ? <desc id={this.descriptionId}>{ariaDescription}</desc> : null;

    return (
      <StyledRoot>
        {showPixelGuides && (
          <TopPixelGuides style={{ marginLeft: (isChart ? 80 : showLabels ? 30 : 10) + leftAxisRoom }}>
            {[...Array(nbOfVerticalLines + 1).keys()].map((value) => (
              <Readable false key={`top-guide-${value}`}>
                <TopPixelIndicator>
                  <div>{value * 100}px</div>
                  <div>|</div>
                </TopPixelIndicator>
              </Readable>
            ))}
          </TopPixelGuides>
        )}
        {showTitle &&
          (disabledTitle ? (
            <div
              ref={(r) => (this.titleRef = r)}
              style={{
                ...(isChart && { width: finalWidth }),
                ...(isEmptyString(extractTextFromHTML(title)) && { display: 'none' }),
              }}
            >
              {isChart ? (
                <ChartTitle className="disabledTitle" dangerouslySetInnerHTML={{ __html: sanitizeModelHtml(title) }} />
              ) : (
                <GraphTitle className="disabledTitle" dangerouslySetInnerHTML={{ __html: sanitizeModelHtml(title) }} />
              )}
            </div>
          ) : (
            <div ref={(r) => (this.titleRef = r)}>
              {isChart ? (
                <ChartTitle className={showPixelGuides ? 'rightMargin' : ''}>
                  <EditableHtml
                    {...(isChart && {
                      width: finalWidth,
                    })}
                    markup={title || ''}
                    onChange={onChangeTitle}
                    placeholder={
                      (defineChart && titlePlaceholder) ||
                      (!disabledTitle && 'Click here to add a title for this graph')
                    }
                    toolbarOpts={{ noPadding: true, noBorder: true }}
                    activePlugins={activeTitlePlugins}
                    disableScrollbar
                    onKeyDown={this.handleKeyDown}
                  />
                </ChartTitle>
              ) : (
                <GraphTitle className={showPixelGuides ? 'rightMargin' : ''}>
                  <EditableHtml
                    {...(isChart && {
                      width: finalWidth,
                    })}
                    markup={title || ''}
                    onChange={onChangeTitle}
                    placeholder={
                      (defineChart && titlePlaceholder) ||
                      (!disabledTitle && 'Click here to add a title for this graph')
                    }
                    toolbarOpts={{ noPadding: true, noBorder: true }}
                    activePlugins={activeTitlePlugins}
                    disableScrollbar
                    onKeyDown={this.handleKeyDown}
                  />
                </GraphTitle>
              )}
            </div>
          ))}
        {showLabels && !isChart && (
          <Label
            side="top"
            text={labels.top}
            disabledLabel={disabledLabels}
            placeholder={labelsPlaceholders?.top}
            graphHeight={finalHeight}
            graphWidth={finalWidth}
            onChange={(value) => this.onChangeLabel(value, 'top')}
            mathMlOptions={mathMlOptions}
            preventNewLines={true}
            charactersLimit={labelsCharactersLimit}
          />
        )}
        <Wrapper>
          {showLabels && (
            <Label
              side="left"
              text={labels.left}
              disabledLabel={disabledLabels}
              placeholder={labelsPlaceholders?.left}
              graphHeight={finalHeight}
              graphWidth={finalWidth}
              isChartLeftLabel={isChart && !defineChart}
              isDefineChartLeftLabel={isChart && defineChart}
              onChange={(value) => this.onChangeLabel(value, 'left')}
              mathMlOptions={mathMlOptions}
              preventNewLines={true}
              charactersLimit={labelsCharactersLimit}
            />
          )}
          {defineChart ? (
            <DefineChartSvg width={finalWidth} height={finalHeight} {...svgProps}>
              {description}
              <GraphBox
                ref={(r) => {
                  this.g = r;
                  if (rootRef) {
                    rootRef(r);
                  }
                }}
                transform={`translate(${leftPadding + (domain.padding || 0)}, ${topPadding + (range.padding || 0)})`}
              >
                {children}
              </GraphBox>
            </DefineChartSvg>
          ) : (
            <ChartSvg width={finalWidth} height={finalHeight} {...svgProps}>
              {description}
              <GraphBox
                ref={(r) => {
                  this.g = r;
                  if (rootRef) {
                    rootRef(r);
                  }
                }}
                transform={`translate(${leftPadding + (domain.padding || 0)}, ${topPadding + (range.padding || 0)})`}
              >
                {children}
              </GraphBox>
            </ChartSvg>
          )}
          {showLabels && !isChart && (
            <Label
              side="right"
              text={labels.right}
              disabledLabel={disabledLabels}
              placeholder={labelsPlaceholders?.right}
              graphHeight={finalHeight}
              graphWidth={finalWidth}
              onChange={(value) => this.onChangeLabel(value, 'right')}
              mathMlOptions={mathMlOptions}
              preventNewLines={true}
              charactersLimit={labelsCharactersLimit}
            />
          )}
          {showPixelGuides && (
            <SidePixelGuides
              style={{
                paddingTop: sideGridlinesPadding,
                marginTop: 31,
              }}
            >
              {[...Array(nbOfHorizontalLines + 1).keys()].reverse().map((value) => (
                <Readable false key={`top-guide-${value}`}>
                  <SidePixelIndicator>━ {value * 100}px</SidePixelIndicator>
                </Readable>
              ))}
            </SidePixelGuides>
          )}
        </Wrapper>
        {showLabels && (
          <Label
            side="bottom"
            text={labels.bottom}
            disabledLabel={disabledLabels}
            placeholder={labelsPlaceholders?.bottom}
            graphHeight={finalHeight}
            graphWidth={finalWidth}
            titleHeight={titleHeight}
            isChartBottomLabel={isChart && !defineChart}
            isDefineChartBottomLabel={isChart && defineChart}
            onChange={(value) => this.onChangeLabel(value, 'bottom')}
            mathMlOptions={mathMlOptions}
            preventNewLines={true}
            charactersLimit={labelsCharactersLimit}
          />
        )}
      </StyledRoot>
    );
  }
}

export default Root;
