// @ts-nocheck

import FormControlLabel from '@mui/material/FormControlLabel';
import React from 'react';
import PropTypes from 'prop-types';
import { styled } from '@mui/material/styles';
import Box from '@mui/material/Box';
import Checkbox from '@mui/material/Checkbox';
import { Feedback as FeedbackImport, color, createUniqueId, hasTextAlternative, PreviewPrompt as PreviewPromptImport } from '@pie-lib/render-ui';
import { isComposingKeyEvent } from '@pie-element/shared-utils';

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
const PreviewPrompt = unwrapReactInteropSymbol(PreviewPromptImport, 'PreviewPrompt') || unwrapReactInteropSymbol(renderUi.PreviewPrompt, 'PreviewPrompt');
const Feedback = unwrapReactInteropSymbol(FeedbackImport, 'Feedback') || unwrapReactInteropSymbol(renderUi.Feedback, 'Feedback');
import Radio from '@mui/material/Radio';
import classNames from 'clsx';

import FeedbackTick from './feedback-tick.js';

const MATH_MARKERS = ['<math', '\\(', '\\[', 'data-latex', 'data-raw', '<mjx-container'];

/**
 * What a choice's label holds that its accessible name cannot carry as text: browsers leave MathML
 * out of a name, a table read as a name is a run of cells, and an image is named by its alt text.
 */
const labelContent = (label) => {
  const html = typeof label === 'string' ? label : '';
  return {
    math: MATH_MARKERS.some((marker) => html.includes(marker)),
    table: html.includes('<table'),
    image: html.includes('<img'),
    nameless: !hasTextAlternative(html),
  };
};

const CLASS_NAME = 'multiple-choice-component';

// The text colour of the answer's state, which the answer box sets while it is hovered or selected.
export const STATE_COLOR = '--mc-state-color';
const stateColor = () => `var(${STATE_COLOR}, ${color.text()})`;

// The control's own surface, in the page colour, so it keeps its contrast on the state's fill.
const ownSurface = (radius) => ({ backgroundColor: color.background(), borderRadius: radius });

/*
 * The row, the holder and the label paint no background: the element's main container paints
 * --pie-background behind them, and a fill of their own covers the choice's selected or hover
 * fill, leaving it as a frame around an opaque box.
 */
const Row: any = styled(Box)({
  display: 'flex',
  alignItems: 'center',
});

const CheckboxHolder: any = styled(Box)({
  display: 'flex',
  alignItems: 'center',
  flex: 1,
  '& .MuiFormControlLabel-root': {
    marginLeft: '-14px', // to be consistent to previous versions before MUI v5 upgrade
  },
  '& label': {
    color: stateColor(),
    '& > span': {
      fontSize: 'inherit',
    },
    '& > .MuiButtonBase-root': {
      padding: '12px', // to be consistent to previous versions before MUI v5 upgrade
    },
  },
});

const BelowSelectionComponent: any = styled('span')({
  display: 'flex',
  alignItems: 'center',
  '& > span': {
    // Pulls the control's padding in a little, keeping it round and its focus ring clear of the
    // answer box's 3px forced-colours selected outline.
    marginLeft: '-2px',
  },
});

const SrOnly: any = styled('span')({
  position: 'absolute',
  width: '1px',
  height: '1px',
  margin: '-1px',
  padding: '0',
  border: '0',
  overflow: 'hidden',
  clip: 'rect(0 0 0 0)',
  clipPath: 'inset(50%)',
  whiteSpace: 'nowrap',
});

export const StyledFormControlLabel: any = styled(FormControlLabel)({
  '& .MuiFormControlLabel-label': {
    color: `${stateColor()} !important`,
    letterSpacing: 'normal',
  },
  '&.Mui-disabled *': {
    cursor: 'not-allowed !important',
  },
});

const colorStyle = (varName, fallback) => ({
  [`&.${CLASS_NAME}`]: {
    color: `var(--choice-input-${varName}, ${fallback}) !important`,
  },
});

const getInputStyles = (correctness) => {
  const key = (k) => (correctness ? `${correctness}-${k}` : k);

  return {
    [key('root')]: {
      ...colorStyle('color', color.text()),
      ...(correctness === 'correct' ? colorStyle('correct-color', color.text()) : {}),
      ...(correctness === 'incorrect' ? colorStyle('incorrect-color', color.incorrect()) : {}),
    },
    [key('checked')]: {
      ...(correctness === 'correct' ? colorStyle('correct-selected-color', color.correct()) : {}),
      ...(correctness === 'incorrect' ? colorStyle('incorrect-checked', color.incorrect()) : {}),
      ...(!correctness ? colorStyle('selected-color', color.primary()) : {}),
    },
    [key('disabled')]: {
      ...colorStyle('disabled-color', color.text()),
      ...(correctness === 'correct' ? colorStyle('correct-disabled-color', color.disabled()) : {}),
      ...(correctness === 'incorrect' ? colorStyle('incorrect-disabled-color', color.disabled()) : {}),
      opacity: 0.6,
      cursor: 'not-allowed !important',
      pointerEvents: 'initial !important',
    },
    // The keyboard ring, with a band inside it in the state's text colour, which holds on the
    // state's fill where the ring alone may not. Outside a state the band is transparent. The
    // offset keeps the MUI theme's ButtonBase ring offset, 2px, from moving the ring off the band.
    focusVisibleUnchecked: {
      outline: `2px solid ${color.keyboardFocusOutline()}`,
      outlineOffset: 0,
      boxShadow: `inset 0 0 0 2px var(${STATE_COLOR}, transparent)`,
      backgroundColor: 'transparent',
    },
    focusVisibleChecked: {
      outline: `2px solid ${color.keyboardFocusOutline()}`,
      outlineOffset: 0,
      boxShadow: `inset 0 0 0 2px var(${STATE_COLOR}, transparent)`,
      backgroundColor: 'transparent',
    },
  };
};

const StyledCheckboxBase: any = styled(Checkbox, {
  shouldForwardProp: (prop) => prop !== 'correctness',
})(({ correctness }) => {
  const styles = getInputStyles(correctness);
  const key = (k) => (correctness ? `${correctness}-${k}` : k);

  return {
    [`&.${CLASS_NAME}`]: {
      ...styles[key('root')],
      '& > svg': ownSurface('4px'),
      '&.Mui-checked': styles[key('checked')],
      '&.Mui-disabled': correctness ? {} : styles[key('disabled')],
      '@media (hover: hover)': {
        '&:hover:not(.Mui-disabled) svg': {
          boxShadow: `0px 0px 0px 2px ${color.focusOutline()}`,
          borderRadius: '4px',
        },
      },
    },
    '&.Mui-focusVisible': {
      '&:not(.Mui-checked)': styles.focusVisibleUnchecked,
      '&.Mui-checked': styles.focusVisibleChecked,
    },
  };
});

export const StyledCheckbox = (props) => {
  const { correctness, checked, onChange, disabled, value, id, onKeyDown, inputRef, ariaLabelledBy } = props;

  const miniProps = { checked, onChange, disabled, value };

  return (
    <StyledCheckboxBase
      id={id}
      slotProps={{ input: { ref: inputRef, 'aria-labelledby': ariaLabelledBy } }}
      onKeyDown={onKeyDown}
      disableRipple
      {...miniProps}
      correctness={correctness}
      className={CLASS_NAME}
    />
  );
};

const StyledRadioBase: any = styled(Radio, {
  shouldForwardProp: (prop) => prop !== 'correctness',
})(({ correctness }) => {
  const styles = getInputStyles(correctness);
  const key = (k) => (correctness ? `${correctness}-${k}` : k);

  return {
    [`&.${CLASS_NAME}`]: {
      ...styles[key('root')],
      // The icon's root, which holds the ring and the dot.
      '& > span:not(.MuiTouchRipple-root)': ownSurface('50%'),
      '&.Mui-checked': styles[key('checked')],
      '&.Mui-disabled': correctness ? {} : styles[key('disabled')],
      '&.Mui-focusVisible:not(.Mui-checked)': styles.focusVisibleUnchecked,
      '&.Mui-focusVisible.Mui-checked': styles.focusVisibleChecked,
      '@media (hover: hover)': {
        '&:hover:not(.Mui-disabled) svg': {
          boxShadow: `0px 0px 0px 2px ${color.focusOutline()}`,
          borderRadius: '50%',
        },
      },
    },
    '&.Mui-focusVisible': {
      '& input': { outline: 0 },
      '& .MuiTouchRipple-root': { display: 'none' },
    },
  };
});

export const StyledRadio = (props) => {
  const { correctness, checked, onChange, disabled, value, id, tagName, onKeyDown, inputRef, ariaLabelledBy } = props;

  const miniProps = { checked, onChange, disabled, value };

  return (
    <StyledRadioBase
      id={id}
      slotProps={{ input: { ref: inputRef, 'aria-labelledby': ariaLabelledBy } }}
      onKeyDown={onKeyDown}
      disableRipple
      {...miniProps}
      correctness={correctness}
      className={CLASS_NAME}
      name={tagName}
    />
  );
};

export class ChoiceInput extends React.Component {
  static propTypes = {
    choiceMode: PropTypes.oneOf(['radio', 'checkbox']),
    displayKey: PropTypes.string,
    checked: PropTypes.bool.isRequired,
    correctness: PropTypes.string,
    disabled: PropTypes.bool.isRequired,
    feedback: PropTypes.string,
    // `lang` and `dir` of a default feedback rendered in the chrome language.
    feedbackLanguage: PropTypes.shape({ lang: PropTypes.string, dir: PropTypes.string }),
    label: PropTypes.string.isRequired,
    rationale: PropTypes.string,
    onChange: PropTypes.func.isRequired,
    value: PropTypes.string.isRequired,
    className: PropTypes.string,
    tagName: PropTypes.string,
    hideTick: PropTypes.bool,
    isEvaluateMode: PropTypes.bool,
    choicesLayout: PropTypes.oneOf(['vertical', 'grid', 'horizontal']),
    isSelectionButtonBelow: PropTypes.bool,
    // The choice's position, the hidden key of a math choice that has no key.
    index: PropTypes.number,
    // The translated note a math choice's name ends with.
    pickTheAnswerBelow: PropTypes.string,
    choiceName: PropTypes.string,
  };

  static defaultProps = {
    rationale: null,
    checked: false,
    isEvaluateMode: false,
  };

  constructor(props) {
    super(props);
    this.onToggleChoice = this.onToggleChoice.bind(this);
    this.choiceId = createUniqueId('choice');
    this.descId = `${this.choiceId}-desc`;
    this.noteId = `${this.choiceId}-note`;
  }

  onToggleChoice(event) {
    this.props.onChange(event);
  }

  handleKeyDown: any = (event) => {
    const { choiceMode } = this.props;

    // Enter picks the focused choice as Space does, as docs/ACCESSIBILITY.md describes, where a
    // native radio or checkbox takes only Space (PIE-1628). It clicks the input, so the change it
    // fires goes through the max-selections check, and a checked radio stays checked.
    if (event.key === 'Enter' && !isComposingKeyEvent(event)) {
      const input = event.currentTarget.querySelector('input');

      if (input) {
        event.preventDefault();
        input.click();
      }

      return;
    }

    if (choiceMode !== 'checkbox') return;

    const isArrowDown = event.key === 'ArrowDown';
    const isArrowUp = event.key === 'ArrowUp';

    if (!isArrowDown && !isArrowUp) return;

    event.preventDefault();

    const currentEl = document.getElementById(this.choiceId);
    if (!currentEl) return;

    const fieldset = currentEl.closest('fieldset');
    if (!fieldset) return;

    const groupCheckboxes = Array.from(fieldset.querySelectorAll('input[type="checkbox"]'));

    const currentIndex = groupCheckboxes.findIndex((el) => el === currentEl);
    if (currentIndex === -1) return;

    const nextIndex = isArrowDown ? currentIndex + 1 : currentIndex - 1;
    const nextEl = groupCheckboxes[nextIndex];

    if (nextEl) {
      nextEl.focus();
    }
  };

  render() {
    const {
      choiceMode,
      disabled,
      displayKey,
      feedback,
      feedbackLanguage,
      label,
      correctness,
      className,
      rationale,
      hideTick,
      isEvaluateMode,
      choicesLayout,
      value,
      checked,
      tagName,
      isSelectionButtonBelow,
      index,
      pickTheAnswerBelow,
      choiceName,
    } = this.props;

    const Tag = choiceMode === 'checkbox' ? StyledCheckbox : StyledRadio;
    const classSuffix = choiceMode === 'checkbox' ? 'checkbox' : 'radio-button';

    const holderSx = {
      ...(choicesLayout === 'horizontal' && {
        [`& .${CLASS_NAME}`]: {
          padding: '8px',
          margin: '4px 0 4px 4px',
        },
      }),
      ...(!isSelectionButtonBelow && choicesLayout !== 'vertical' && {
        // Side by side, the -14px would reach past the box's 10px padding into the answer before,
        // where a click picks this answer under that answer's hover.
        '& > .MuiFormControlLabel-root': {
          marginLeft: '-10px',
        },
      }),
      ...(isSelectionButtonBelow && {
        // The -14px margin offsets a control placed before its label; above the control the label
        // would start outside the answer box. A centred grid answer drops MUI's
        // right margin as well, so it centres in its column.
        '& > .MuiFormControlLabel-root': {
          marginLeft: 0,
          ...(choicesLayout === 'grid' && { marginRight: 0 }),
        },
      }),
      ...(isSelectionButtonBelow && choicesLayout !== 'grid' && {
        '& > label': {
          alignItems: 'flex-start',
        },
      }),
      ...(isSelectionButtonBelow && choicesLayout === 'grid' && {
        justifyContent: 'center',
        '& > label': {
          alignItems: 'center',
        },
      }),
    };

    // A choice holding math or a table is named from its key and a note that the answer follows,
    // "A. Pick the answer below", and keeps its math out of its name: the screen reader reads the
    // MathML in the content, where the student can explore it and a braille display shows it as
    // math. A choice with no key gets its position as a hidden key, so the names stay distinct.
    // Other choices are named from their label (PIE-1244), and a label with no text and no image
    // description from its key or position, "Choice A" (PIE-1484).
    const content = labelContent(label);
    const namedByNote = content.math || content.table;
    const nameless = !namedByNote && content.nameless;
    const key = displayKey || (namedByNote || nameless ? `${index + 1}` : '');

    let keyText = key;
    if (namedByNote) keyText = `${key}.`;
    else if (nameless) keyText = choiceName || key;
    else if (content.image) keyText = `${pickTheAnswerBelow}, ${key}`;

    const screenReaderLabel = key ? (
      <SrOnly id={this.descId} className={namedByNote ? 'pie-sr-only' : undefined}>
        {keyText}
      </SrOnly>
    ) : null;

    const note = namedByNote ? (
      <SrOnly id={this.noteId} className="pie-sr-only">
        {pickTheAnswerBelow}
      </SrOnly>
    ) : null;

    const choicelabel = (
      <>
        {displayKey && !isSelectionButtonBelow ? (
          <Row component="span">
            <span aria-hidden="true">{displayKey}.{'\u00A0'}</span>
            <PreviewPrompt className="prompt-label" prompt={label} tagName="span" />
          </Row>
        ) : (
          <PreviewPrompt className="prompt-label" prompt={label} tagName="span" />
        )}
      </>
    );

    const tagProps = {
      disabled,
      checked,
      correctness,
      tagName,
      value,
      id: this.choiceId,
      onChange: this.onToggleChoice,
      onKeyDown: this.handleKeyDown,
      ariaLabelledBy: namedByNote ? `${this.descId} ${this.noteId}` : undefined,
    };

    const control = isSelectionButtonBelow ? (
      <BelowSelectionComponent>
        {screenReaderLabel}
        {note}
        <Tag {...tagProps} style={{ padding: 0 }} />
        <span aria-hidden="true">{displayKey ? `${displayKey}.` : ''}</span>
      </BelowSelectionComponent>
    ) : (
      <>
        {screenReaderLabel}
        {note}
        <Tag {...tagProps} />
      </>
    );

    return (
      <div className={classNames(className, 'corespring-' + classSuffix, 'choice-input')}>
        <Row className="choice-input-row">
          {!hideTick && isEvaluateMode && <FeedbackTick correctness={correctness} />}
          <CheckboxHolder className="checkbox-holder" sx={holderSx}>
            <StyledFormControlLabel
              label={choicelabel}
              value={value}
              htmlFor={this.choiceId}
              labelPlacement={isSelectionButtonBelow ? 'top' : undefined}
              control={control}
              slotProps={{ typography: { className: 'choice-input-label' } }}
            />
          </CheckboxHolder>
        </Row>
        {rationale && <PreviewPrompt className="rationale" defaultClassName="rationale" prompt={rationale} />}
        <Feedback feedback={feedback} correctness={correctness} {...feedbackLanguage} />
      </div>
    );
  }
}

export default ChoiceInput;
