// @ts-nocheck

import React from 'react';
import PropTypes from 'prop-types';
import { styled } from '@mui/material/styles';
import Box from '@mui/material/Box';
import { color } from '@pie-lib/render-ui';

import ChoiceInput, { STATE_COLOR } from './choice-input.js';

const ChoiceContainer: any = styled(Box, {
  shouldForwardProp: (prop) => prop !== 'noBorder' && prop !== 'horizontalLayout',
})(({ theme, noBorder, horizontalLayout }) => ({
  paddingTop: theme.spacing(2.5),
  paddingBottom: `calc(${theme.spacing(1)} + 2px)`,
  paddingLeft: `calc(${theme.spacing(1)} + 2px)`,
  paddingRight: `calc(${theme.spacing(1)} + 2px)`,
  /*
   * The separator between answer choices. MUI's grey[300] does not follow `--pie-*`,
   * so it stayed #e0e0e0 on every scheme -- about 1.1:1 against black-on-rose's own
   * background, which is where George reported it. `--pie-border` is stepped per
   * scheme and holds at least 3.23:1 everywhere.
   */
  borderBottom: noBorder ? 'none' : `1px solid ${color.border()}`,
  ...(horizontalLayout && {
    paddingRight: theme.spacing(2.5),
    '& label': {
      marginRight: theme.spacing(1),
    },
  }),
}));

/*
 * Each state's fill, text colour and outline are the theme's choice tokens. A token a host or a
 * colour scheme sets wins; where none is set the item's authored look applies, and then the
 * element's own. The light Base Theme sets none, so an authored look shows on a light page until
 * the host sets its own, and every colour scheme replaces it with the scheme's states.
 */

/*
 * A value only while `token` is set: on a custom property, a var() with no fallback leaves the
 * property unset when its token is, so a var() reading the property takes its own fallback.
 */
const whileSet = (token, value) => `color-mix(in srgb, ${value} 100%, var(${token}))`;
const WHILE_SET = {
  selectedFill: '--mc-selected-fill-set',
  hoverFill: '--mc-hover-fill-set',
  hoverOutline: '--mc-hover-outline-set',
};
const whileSetProperties = () => ({
  [WHILE_SET.selectedFill]: whileSet('--pie-choice-selected-bg', pageInk),
  [WHILE_SET.hoverFill]: whileSet('--pie-choice-hover-bg', pageInk),
  [WHILE_SET.hoverOutline]: whileSet('--pie-choice-hover-outline', 'transparent'),
});

/*
 * A stroke is an inset box-shadow, so no stroke width moves the content. An item that authors a
 * stroke and no fill for a state shows no fill unless the theme sets one.
 */
const stroke = (width, ink) => ({ boxShadow: `inset 0 0 0 ${width} ${ink}` });

/*
 * The selected outline, which takes the place of an authored selected stroke's colour where the
 * theme sets one. It also sits under the stroke, so the theme's outline is at least 2px wide
 * whatever width the item authors.
 */
const selectedOutline = (hasStroke) => {
  const outline = `inset 0 0 0 2px ${color.choiceSelectedOutline()}`;
  if (!hasStroke) return { boxShadow: outline };
  const authoredStroke = stroke(authored('selectedStrokeWidth'), color.choiceSelectedOutline(authored('selectedStroke')));
  return { boxShadow: `${authoredStroke.boxShadow}, ${outline}` };
};

// The hover outline, dashed as under forced colours. Where the theme sets one, it replaces an
// authored hover stroke.
const hoverOutline = (hasStroke) => ({
  outline: `2px dashed ${color.choiceHoverOutline()}`,
  outlineOffset: '-2px',
  ...(hasStroke &&
    stroke(authored('hoverStrokeWidth'), `var(${WHILE_SET.hoverOutline}, ${authored('hoverStroke')})`)),
});

/*
 * The state's text colour, which the label reads through STATE_COLOR and the rest of the answer
 * inherits. It pairs with the fill: over an authored fill it is the black or white measured against
 * that fill, and otherwise, a fill the theme sets included, the page ink unless the theme sets the
 * text too.
 */
const stateColor = (token, ink, hasFill) => {
  const value = token(hasFill ? `var(${WHILE_SET[`${ink}Fill`]}, var(${AUTHORED[`${ink}Ink`]}, ${pageInk}))` : undefined);
  return { color: value, [STATE_COLOR]: value };
};

/*
 * Black or white, whichever has more contrast with an authored fill, so the answer holds on it
 * whatever the page. The browser's canvas parses the colour. The page ink stands without a canvas,
 * for a fill the canvas leaves as a function rather than a hex value, whose look may depend on what
 * lies behind it, and for one that resolves against the element rather than a detached canvas.
 */
const ELEMENT_RELATIVE =
  /\b(currentcolor|light-dark|canvas|canvastext|linktext|visitedtext|activetext|buttonface|buttontext|buttonborder|field|fieldtext|highlight|highlighttext|selecteditem|selecteditemtext|mark|marktext|graytext|accentcolor|accentcolortext|activeborder|activecaption|appworkspace|background|buttonhighlight|buttonshadow|captiontext|inactiveborder|inactivecaption|inactivecaptiontext|infobackground|infotext|menu|menutext|scrollbar|threeddarkshadow|threedface|threedhighlight|threedlightshadow|threedshadow|window|windowframe|windowtext)\b/i;
let canvas;
const parsed = (context, fill, sentinel) => {
  context.fillStyle = sentinel;
  context.fillStyle = fill;
  return context.fillStyle;
};
const inkOn = (fill) => {
  if (ELEMENT_RELATIVE.test(fill)) return undefined;
  let context = null;
  try {
    canvas ??= typeof document === 'undefined' ? null : document.createElement('canvas');
    context = canvas?.getContext('2d') ?? null;
  } catch {
    context = null;
  }
  if (!context) return undefined;
  // A value the canvas cannot parse leaves the sentinel, so two that differ expose it.
  const value = parsed(context, fill, '#000');
  if (value !== parsed(context, fill, '#fff')) return undefined;
  const hex = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(value);
  if (!hex) return undefined;
  const [r, g, b] = hex.slice(1).map((channel) => {
    const c = parseInt(channel, 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  // At this luminance black and white have the same contrast.
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.179 ? '#000' : '#fff';
};

const stateFill = (token, fill, hasFill, hasStroke, unfilled = 'transparent') => {
  if (hasFill) return token(fill);
  return hasStroke ? token(unfilled) : token();
};

/*
 * Content in a state reads the state's colours as its own: its ink tokens, emphasis and annotation
 * underline follow the state's text colour and its page tokens the state's fill, as pie-players
 * inverts content inside an authored shade, so a rule or a page-coloured box inside the answer
 * holds on an inverted fill. Images,
 * tables and inline drawings carry colours no token reaches, so each keeps the page's surface and
 * ink, and an image the backing it takes on a dark page. The page is captured on the box, outside
 * the content, so the swap reads it without a cycle. MathJax output follows the text colour.
 */
const PAGE = '--mc-page';
const PAGE_INK = '--mc-page-ink';
const STATE_FILL = '--mc-state-fill';
const page = `var(${PAGE})`;
const pageInk = `var(${PAGE_INK})`;

const stateContent = (state) => ({
  [`${state} :is(.prompt-label, .rationale)`]: {
    '--pie-text': 'currentColor',
    '--pie-black': 'currentColor',
    '--pie-border': 'currentColor',
    '--pie-content-emphasis': 'currentColor',
    '--pie-annotation-underline': 'currentColor',
    '--pie-annotation-underline-dark': 'currentColor',
    '--pie-annotation-highlight-color': pageInk,
    '--pie-background': `var(${STATE_FILL})`,
    '--pie-white': `var(${STATE_FILL})`,
    '& :is(table, svg:not(mjx-container svg))': {
      backgroundColor: page,
      color: pageInk,
      '--pie-background': page,
      '--pie-white': page,
    },
    '& img': {
      backgroundColor: `light-dark(${page}, #fff)`,
      color: `light-dark(${pageInk}, Canvas)`,
    },
    // Under a scheme pie-theme drops or inverts an image's authored fill with !important, for the
    // page around it. In a state the page is the state's fill, so the image keeps the page's backing.
    '[data-color-scheme] & img[data-pie-authored-fill]': {
      backgroundColor: `light-dark(${page}, #fff) !important`,
      color: `light-dark(${pageInk}, Canvas) !important`,
    },
  },
});

const authoredText = (value) => (typeof value === 'string' || typeof value === 'number' ? String(value).trim() : '');

/*
 * A colour the browser cannot parse counts as unset, so the unauthored look applies in its place.
 * CSS-wide keywords and substitution functions are refused too: on a custom property they would
 * pull in a value from the page around the element. So is any escape, which spells either one past
 * the check and no colour needs.
 */
const CSS_WIDE_KEYWORDS = new Set(['initial', 'inherit', 'unset', 'revert', 'revert-layer']);

const isAuthoredColor = (value) => {
  const text = authoredText(value);

  if (text === '' || text.includes('\\') || CSS_WIDE_KEYWORDS.has(text.toLowerCase()) || /\b(var|attr|env)\(/i.test(text)) {
    return false;
  }
  return typeof CSS === 'undefined' || typeof CSS.supports !== 'function' || CSS.supports('color', text);
};

// Box-shadow takes lengths only, so the border-width keywords map to Chromium's widths.
const STROKE_KEYWORDS = { thin: '1px', medium: '3px', thick: '5px' };
const NUMBER = /^(\d+(\.\d+)?|\.\d+)$/;
const LENGTH = /^(\d+(\.\d+)?|\.\d+)(px|em|rem|ex|ch|pt|pc|cm|mm|q|in|vw|vh|vmin|vmax)$/i;

// A single length only: the width sits at the top level of box-shadow, where a list adds shadows.
const normalizeStrokeWidth = (width) => {
  const text = authoredText(width);
  const keyword = STROKE_KEYWORDS[text.toLowerCase()];

  if (keyword) return keyword;
  if (NUMBER.test(text)) return `${text}px`;
  return LENGTH.test(text) ? text : '2px';
};

/*
 * The authored values reach the box as custom properties on its inline style, and the stylesheet
 * reads them through var(): emotion interpolates a value into the rule unescaped, so an authored
 * string there could close the rule and add rules of its own to the page.
 */
const AUTHORED = {
  selectedFill: '--mc-selected-fill',
  selectedStroke: '--mc-selected-stroke',
  selectedStrokeWidth: '--mc-selected-stroke-width',
  hoverFill: '--mc-hover-fill',
  hoverStroke: '--mc-hover-stroke',
  hoverStrokeWidth: '--mc-hover-stroke-width',
  selectedInk: '--mc-selected-ink',
  hoverInk: '--mc-hover-ink',
};
const authored = (name) => `var(${AUTHORED[name]})`;

const STATE_PROPS = new Set(['checked', 'disabled', 'selectedFill', 'selectedStroke', 'hoverFill', 'hoverStroke']);

// A control of the box's own does its own job, so hovering it does not light up the answer. The
// exclusion is a rule of its own after the hover, so a browser without :has() still shows the hover.
const OWN_CONTROLS = 'button, a, select, textarea, audio, video, [role="button"]';
const HOVER = '&:hover';
const OWN_CONTROL_HOVER = `&:hover:has(:is(${OWN_CONTROLS}):hover)`;
const ANSWER_HOVER = `&:hover:not(:has(:is(${OWN_CONTROLS}):hover))`;

/*
 * The answer box. Hover is CSS, under (hover: hover), so a tap on a touch screen leaves no hover
 * behind, and it shows on every enabled answer that is not selected. Each state paints its fill,
 * text colour and outline; the radio button or checkbox keeps a page-coloured surface of its own,
 * so it holds its contrast on any fill. Forced colours repaint the fills and drop the strokes, so
 * the box restates both states as outlines in system colours. Corners are rounded only under an
 * authored stroke, as the dividers between answers run square.
 */
// The flags say which looks the item authors; the values themselves come from AUTHORED.
export const choiceBoxStyles = ({ checked, disabled, selectedFill, selectedStroke, hoverFill, hoverStroke }) => ({
  [PAGE]: color.background(),
  [PAGE_INK]: color.text(),
  ...whileSetProperties(),
  ...((selectedStroke || hoverStroke) && { borderRadius: '8px' }),
  ...(!disabled && { cursor: 'pointer' }),
  ...(checked && {
    backgroundColor: stateFill(color.choiceSelectedBg, authored('selectedFill'), selectedFill, selectedStroke),
    [STATE_FILL]: stateFill(color.choiceSelectedBg, authored('selectedFill'), selectedFill, selectedStroke, page),
    ...stateColor(color.choiceSelectedColor, 'selected', selectedFill),
    ...selectedOutline(selectedStroke),
    ...stateContent('&'),
  }),
  ...(!checked &&
    !disabled && {
      '@media (hover: hover)': {
        [HOVER]: {
          backgroundColor: stateFill(color.choiceHoverBg, authored('hoverFill'), hoverFill, hoverStroke),
          [STATE_FILL]: stateFill(color.choiceHoverBg, authored('hoverFill'), hoverFill, hoverStroke, page),
          ...stateColor(color.choiceHoverColor, 'hover', hoverFill),
          ...hoverOutline(hoverStroke),
        },
        ...stateContent(ANSWER_HOVER),
        [OWN_CONTROL_HOVER]: {
          backgroundColor: 'transparent',
          boxShadow: 'none',
          outline: 'none',
          color: 'inherit',
          [STATE_COLOR]: 'initial',
        },
      },
    }),
  '@media (forced-colors: active)': {
    ...(checked && { outline: '3px solid Highlight', outlineOffset: '-3px' }),
  },
  ...(!checked &&
    !disabled && {
      '@media (hover: hover) and (forced-colors: active)': {
        [HOVER]: { outline: '2px dashed CanvasText', outlineOffset: '-2px' },
        [OWN_CONTROL_HOVER]: { outline: 'none' },
      },
    }),
});

const ChoiceBox: any = styled('div', {
  shouldForwardProp: (prop) => !STATE_PROPS.has(prop),
})(choiceBoxStyles);

/*
 * What a click in the answer box leaves to itself: the label and the input pick the choice on
 * their own, and a control in the box, such as the answer eliminator's toggle, does its own job.
 */
const OWN_CLICK_TARGETS = `label, input, ${OWN_CONTROLS}`;

export class Choice extends React.Component {
  static propTypes = {};

  onChange: any = (choice) => {
    const { disabled, onChoiceChanged } = this.props;

    if (!disabled) {
      onChoiceChanged(choice);
    }
  };

  // A click anywhere in the answer box picks the choice, as in LSY, not only one on its radio
  // button or text (PIE-1549). It goes through the input, as a click on the label does.
  handleBoxClick: any = (event) => {
    if (this.props.disabled || event.target.closest?.(OWN_CLICK_TARGETS)) {
      return;
    }

    const input = event.currentTarget.querySelector('input[type="radio"], input[type="checkbox"]');

    if (input) {
      input.focus({ preventScroll: true });
      input.click();
    }
  };

  render() {
    const {
      choice,
      index,
      choicesLength,
      showCorrect,
      isEvaluateMode,
      choiceMode,
      disabled,
      checked,
      correctness,
      displayKey,
      choicesLayout,
      gridColumns,
      isSelectionButtonBelow,
      selectedAnswerBackgroundColor,
      selectedAnswerStrokeColor,
      selectedAnswerStrokeWidth,
      hoverAnswerBackgroundColor,
      hoverAnswerStrokeColor,
      hoverAnswerStrokeWidth,
      tagName,
      pickTheAnswerBelow,
      choiceName,
    } = this.props;

    const choiceClass = index === choicesLength - 1 ? 'choice last' : 'choice';

    const feedback = !isEvaluateMode || showCorrect ? '' : choice.feedback;

    const choiceProps = {
      ...choice,
      checked,
      choiceMode,
      disabled,
      feedback,
      correctness,
      displayKey,
      index,
      choicesLayout,
      gridColumns,
      onChange: this.onChange,
      isEvaluateMode,
      isSelectionButtonBelow,
      tagName,
      pickTheAnswerBelow,
      choiceName,
    };

    const hasSelectedFill = isAuthoredColor(selectedAnswerBackgroundColor);
    const hasSelectedStroke = isAuthoredColor(selectedAnswerStrokeColor);
    const hasHoverFill = isAuthoredColor(hoverAnswerBackgroundColor);
    const hasHoverStroke = isAuthoredColor(hoverAnswerStrokeColor);
    const hasStroke = hasSelectedStroke || hasHoverStroke;

    const selectedInk = hasSelectedFill && inkOn(authoredText(selectedAnswerBackgroundColor));
    const hoverInk = hasHoverFill && inkOn(authoredText(hoverAnswerBackgroundColor));
    const authoredStyle = {
      ...(hasSelectedFill && { [AUTHORED.selectedFill]: authoredText(selectedAnswerBackgroundColor) }),
      ...(selectedInk && { [AUTHORED.selectedInk]: selectedInk }),
      ...(hasSelectedStroke && {
        [AUTHORED.selectedStroke]: authoredText(selectedAnswerStrokeColor),
        [AUTHORED.selectedStrokeWidth]: normalizeStrokeWidth(selectedAnswerStrokeWidth),
      }),
      ...(hasHoverFill && { [AUTHORED.hoverFill]: authoredText(hoverAnswerBackgroundColor) }),
      ...(hoverInk && { [AUTHORED.hoverInk]: hoverInk }),
      ...(hasHoverStroke && {
        [AUTHORED.hoverStroke]: authoredText(hoverAnswerStrokeColor),
        [AUTHORED.hoverStrokeWidth]: normalizeStrokeWidth(hoverAnswerStrokeWidth),
      }),
    };

    const noBorder = index === choicesLength - 1 || choicesLayout !== 'vertical' || hasStroke;
    const horizontalLayout = choicesLayout === 'horizontal';

    return (
      <ChoiceBox
        className={choiceClass}
        key={index}
        checked={checked}
        disabled={disabled}
        selectedFill={hasSelectedFill}
        selectedStroke={hasSelectedStroke}
        hoverFill={hasHoverFill}
        hoverStroke={hasHoverStroke}
        style={authoredStyle}
        onClick={this.handleBoxClick}
      >
        <ChoiceContainer component="div" noBorder={noBorder} horizontalLayout={horizontalLayout}>
          <ChoiceInput {...choiceProps} />
        </ChoiceContainer>
      </ChoiceBox>
    );
  }
}

Choice.propTypes = {
  choiceMode: PropTypes.oneOf(['radio', 'checkbox']),
  choice: PropTypes.object,
  disabled: PropTypes.bool.isRequired,
  onChoiceChanged: PropTypes.func,
  index: PropTypes.number,
  choicesLength: PropTypes.number,
  showCorrect: PropTypes.bool,
  isEvaluateMode: PropTypes.bool,
  checked: PropTypes.bool,
  correctness: PropTypes.string,
  displayKey: PropTypes.string,
  choicesLayout: PropTypes.oneOf(['vertical', 'grid', 'horizontal']),
  gridColumns: PropTypes.string,
  selectedAnswerBackgroundColor: PropTypes.string,
  selectedAnswerStrokeColor: PropTypes.string,
  selectedAnswerStrokeWidth: PropTypes.string,
  hoverAnswerBackgroundColor: PropTypes.string,
  hoverAnswerStrokeColor: PropTypes.string,
  hoverAnswerStrokeWidth: PropTypes.string,
  tagName: PropTypes.string,
  isSelectionButtonBelow: PropTypes.bool,
  pickTheAnswerBelow: PropTypes.string,
  choiceName: PropTypes.string,
};

export default Choice;
