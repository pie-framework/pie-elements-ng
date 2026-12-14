// @ts-nocheck

import React from 'react';
import PropTypes from 'prop-types';
import CorrectAnswerToggle from '@pie-lib/correct-answer-toggle';
import classNames from 'clsx';
import { styled } from '@mui/material/styles';
import Box from '@mui/material/Box';
import { color, Collapsible as CollapsibleImport, createUniqueId, PreviewPrompt as PreviewPromptImport, transformDataHeadings } from '@pie-lib/render-ui';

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
const Collapsible = unwrapReactInteropSymbol(CollapsibleImport, 'Collapsible') || unwrapReactInteropSymbol(renderUi.Collapsible, 'Collapsible');
import { chromeLanguageAttributes } from '@pie-element/shared-i18n';
import { catalogs } from '../i18n/index.js';

import Choice from './choice.js';
import { reachedMaxSelections } from './utils.js';

// The keys that change a choice: Space and Enter, and the arrows that move a radio group's check.
const SELECTING_KEYS = new Set([' ', 'Enter', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight']);

const MainContainer: any = styled(Box)({
  color: color.text(),
  backgroundColor: color.background(),
  '& *': {
    '-webkit-font-smoothing': 'antialiased',
  },
  position: 'relative',
  // remove border from legend tags inside main to override the OT default styles
  '& legend': {
    border: 'none !important',
  },
});

const PartLabel: any = styled('h2')(({ theme }) => ({
  display: 'block',
  fontSize: 'inherit',
  margin: '0',
  fontWeight: 'normal',
  paddingBottom: theme.spacing(2),
}));

const TeacherInstructions: any = styled(Box)(({ theme }) => ({
  marginBottom: theme.spacing(2),
}));

const HorizontalLayout: any = styled(Box)({
  display: 'flex',
  flexDirection: 'row',
  flexWrap: 'wrap',
});

const GridLayout: any = styled(Box)({
  display: 'grid',
});

const StyledFieldset: any = styled('fieldset')({
  border: '0px',
  padding: '0.01em 0 0 0',
  margin: '0px',
  minWidth: '0px',
});

const srOnly = {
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
};

const SrOnly: any = styled('h3')(srOnly);

// The group's name. The prompt renders before the fieldset instead of as its legend, because a
// name built from the prompt leaves its MathML out (PIE-1244). An EBSR part names its group with its
// part label, so its parts' groups stay apart. `pie-sr-only` keeps read-aloud off it, and the
// `!important` keeps it hidden from authored CSS that styles `legend`, as prompts were legends.
const AnswerChoicesLegend = styled('legend')(
  Object.fromEntries(Object.entries(srOnly).map(([key, value]) => [key, `${value} !important`])),
);

// --pie-missing holds 4.5:1 on the page in every pie-players scheme; the layout theme's error red
// falls to 1.59:1 under yellow-on-navy.
const ErrorText: any = styled('div')(({ theme }) => ({
  fontSize: theme.typography.fontSize - 2,
  color: color.missing(),
  paddingTop: theme.spacing(1),
}));

export class MultipleChoice extends React.Component {
  static propTypes = {
    className: PropTypes.string,
    mode: PropTypes.oneOf(['gather', 'view', 'evaluate']),
    choiceMode: PropTypes.oneOf(['radio', 'checkbox']),
    keyMode: PropTypes.oneOf(['numbers', 'letters', 'none']),
    choices: PropTypes.array,
    partLabel: PropTypes.string,
    prompt: PropTypes.string,
    teacherInstructions: PropTypes.string,
    session: PropTypes.object,
    disabled: PropTypes.bool,
    // Choice values struck out by the answer eliminator, which cannot be selected.
    eliminatedChoices: PropTypes.arrayOf(PropTypes.string),
    onChoiceChanged: PropTypes.func,
    responseCorrect: PropTypes.bool,
    correctResponse: PropTypes.array,
    choicesLayout: PropTypes.oneOf(['vertical', 'grid', 'horizontal']),
    gridColumns: PropTypes.string,
    alwaysShowCorrect: PropTypes.bool,
    animationsDisabled: PropTypes.bool,
    language: PropTypes.string,
    selectedAnswerBackgroundColor: PropTypes.string,
    selectedAnswerStrokeColor: PropTypes.string,
    selectedAnswerStrokeWidth: PropTypes.string,
    hoverAnswerBackgroundColor: PropTypes.string,
    hoverAnswerStrokeColor: PropTypes.string,
    hoverAnswerStrokeWidth: PropTypes.string,
    onShowCorrectToggle: PropTypes.func,
    // `false` when the controller withholds the correct response; absent keeps the toggle's own rule.
    showToggle: PropTypes.bool,
    isSelectionButtonBelow: PropTypes.bool,
    minSelections: PropTypes.number,
    maxSelections: PropTypes.number,
    autoplayAudioEnabled: PropTypes.bool,
    autoplayAudioHeld: PropTypes.bool,
    customAudioButton: {
      playImage: PropTypes.string,
      pauseImage: PropTypes.string,
    },
    options: PropTypes.object,
    baseHeadingLevel: PropTypes.number,
    includeSrHeading: PropTypes.bool,
  };

  constructor(props) {
    super(props);

    this.state = {
      showCorrect: (this.props.options && this.props.alwaysShowCorrect) || false,
      maxSelectionsErrorState: false,
    };

    this.onToggle = this.onToggle.bind(this);

    // Unique radio `name` attribute per instance, so separate MultipleChoice
    // instances (e.g. Part A and Part B inside EBSR, or two EBSRs on the same
    // page) are always treated as independent radio groups by the browser,
    // regardless of any label-related model settings or bundle deduplication.
    this.groupName = `mc-group-${Math.random().toString(36).slice(2, 10)}`;
    // The delivery element finds the container by its class, which authored CSS may also target.
    this.mainContainerId = createUniqueId('main-container');
    // How the last choice change was made, reported as the session's `selector`.
    this.selector = 'Mouse';
  }

  /** Re-renders once the item language's catalog lands, where no element preloaded it. */
  relabel = () => this.forceUpdate();

  isSelected(value) {
    const sessionValue = this.props.session && this.props.session.value;

    return sessionValue && sessionValue.indexOf && sessionValue.indexOf(value) >= 0;
  }

  // handleChange was added for accessibility. Please see comments and videos from PD-2441.
  handleChange: any = (event) => {
    const { value, checked } = event.target;
    const { choiceMode, maxSelections, onChoiceChanged, session } = this.props;

    if (choiceMode !== 'radio' && session.value && reachedMaxSelections(session.value.length, maxSelections)) {
      // show/hide max selections error when user select/deselect an answer
      this.setState({ maxSelectionsErrorState: checked });

      if (checked) {
        // prevent selecting more answers
        return;
      }
    }

    onChoiceChanged({ value, selected: checked, selector: this.selector });
  };

  // A change follows the key or the pointer press that made it, so the group notes which came
  // last (PIE-1628). It listens in the capture phase, ahead of the choice's own Enter handler,
  // which fires the change while the keydown is still on its way down.
  noteKeyboard: any = (event) => {
    if (SELECTING_KEYS.has(event.key)) {
      this.selector = 'Keyboard';
    }
  };

  notePointer: any = () => {
    this.selector = 'Mouse';
  };

  onToggle: any = () => {
    if (this.props.mode === 'evaluate') {
      this.setState({ showCorrect: !this.state.showCorrect }, () => {
        if (this.props.onShowCorrectToggle) {
          this.props.onShowCorrectToggle();
        }
      });
    }
  };

  UNSAFE_componentWillReceiveProps(nextProps) {
    if (!nextProps.correctResponse && this.state.showCorrect !== false) {
      this.setState({ showCorrect: false }, () => {
        if (this.props.onShowCorrectToggle) {
          this.props.onShowCorrectToggle();
        }
      });
    }

    if (nextProps.options && nextProps.alwaysShowCorrect && this.state.showCorrect !== true) {
      this.setState({ showCorrect: true }, () => {
        if (this.props.onShowCorrectToggle) {
          this.props.onShowCorrectToggle();
        }
      });
    }
  }

  indexToSymbol(index) {
    if (this.props.keyMode === 'numbers') {
      return `${index + 1}`;
    }

    if (this.props.keyMode === 'letters') {
      return String.fromCharCode(97 + index).toUpperCase();
    }

    return '';
  }

  getCorrectness: any = (choice = {}) => {
    const isCorrect = choice.correct;
    const isChecked = this.isSelected(choice.value);

    if (this.state.showCorrect) {
      return isCorrect ? 'correct' : undefined;
    }

    if (isCorrect) {
      if (isChecked) {
        // A correct answer is selected: marked with a green checkmark
        return 'correct';
      } else {
        // A correct answer is NOT selected: marked with an orange X
        return 'incorrect';
      }
    } else {
      if (isChecked) {
        // An incorrect answer is selected: marked with an orange X
        return 'incorrect';
      } else {
        // An incorrect answer is NOT selected: not marked
        return undefined;
      }
    }
  };

  getChecked(choice) {
    // check for print context: options prop is passed from print.js and alwaysShowCorrect is true
    const isPrintMode = this.props.options && this.props.alwaysShowCorrect;

    if (isPrintMode) {
      return choice.correct || false;
    }

    // evaluate mode with show correct toggled
    const isEvaluateMode = this.state.showCorrect && this.props.mode === 'evaluate';

    if (isEvaluateMode) {
      return choice.correct || false;
    }

    // default behavior: show what the user has selected
    return this.isSelected(choice.value);
  }

  // renderHeading function was added for accessibility.
  renderHeading() {
    const { mode, choiceMode, includeSrHeading, baseHeadingLevel, partLabel, language } = this.props;

    // When a part label is present the item is an EBSR part — the SR heading
    // is provided by the EBSR element, not here.
    const shouldRenderSrHeading = !partLabel && includeSrHeading !== false;

    if (!shouldRenderSrHeading || mode !== 'gather') {
      return null;
    }

    const clampedLevel = baseHeadingLevel ? Math.min(6, baseHeadingLevel) : 2;
    const HeadingTag = SrOnly.withComponent(`h${clampedLevel}`);
    const i18n = catalogs.forLocale(language, this.relabel);
    const label = i18n.t(choiceMode === 'radio' ? 'multipleChoiceQuestion' : 'multipleSelectQuestion');

    // Chrome inside a host that carries the content language: marked with its own.
    return <HeadingTag {...chromeLanguageAttributes(i18n, language)}>{label}</HeadingTag>;
  }

  render() {
    const {
      mode,
      disabled,
      className,
      choices = [],
      choiceMode,
      gridColumns,
      partLabel,
      prompt,
      responseCorrect,
      teacherInstructions,
      alwaysShowCorrect,
      animationsDisabled,
      language,
      isSelectionButtonBelow,
      minSelections,
      maxSelections,
      autoplayAudioEnabled,
      autoplayAudioHeld,
      session,
      customAudioButton,
      options,
      baseHeadingLevel,
      eliminatedChoices = [],
      showToggle,
    } = this.props;
    const { showCorrect, maxSelectionsErrorState } = this.state;
    const isEvaluateMode = mode === 'evaluate';
    const showCorrectAnswerToggle = isEvaluateMode && !responseCorrect && showToggle !== false;
    const columnsStyle = gridColumns > 1 ? { gridTemplateColumns: `repeat(${gridColumns}, 1fr)` } : undefined;
    const selections = (session.value && session.value.length) || 0;

    // Heading levels are optional and only applied when baseHeadingLevel is provided.
    const getContentHeadingLevel = () => {
      if (!baseHeadingLevel) return undefined;
      // SR heading (rendered or external) sits at baseHeadingLevel.
      // Content is always one below that; part label (EBSR) sits between them.
      let offset = 1; // content default: baseHeadingLevel + 1
      if (partLabel) offset += 1; // part label at base + 1, content pushed to base + 2
      return Math.min(6, baseHeadingLevel + offset);
    };
    const contentHeadingLevel = getContentHeadingLevel();
    const transformPrompt = (html) => (html && contentHeadingLevel) ? transformDataHeadings(html, contentHeadingLevel) : html;

    const teacherInstructionsDiv = (
      <PreviewPrompt
        tagName="div"
        className="prompt"
        defaultClassName="teacher-instructions"
        prompt={teacherInstructions}
      />
    );

    const i18n = catalogs.forLocale(language, this.relabel);
    // The `lang` and `dir` of the chrome this renders, which sits inside a host carrying the content language.
    const chromeLanguage = chromeLanguageAttributes(i18n, language);

    const getMultipleChoiceMinSelectionErrorMessage = () => {
      if (minSelections && maxSelections) {
        return minSelections === maxSelections
          ? i18n.t('minmaxSelectionsEqual', { minSelections })
          : i18n.t('minmaxSelectionsRange', { minSelections, maxSelections });
      }

      if (minSelections) {
        return i18n.t('minSelections', { minSelections });
      }

      return '';
    };

    const LayoutComponent = this.props.choicesLayout === 'grid'
      ? GridLayout
      : this.props.choicesLayout === 'horizontal'
        ? HorizontalLayout
        : Box;

    return (
      <MainContainer id={this.mainContainerId} className={classNames(className, 'multiple-choice', 'main-container')}>
        {partLabel && <PartLabel as={baseHeadingLevel ? `h${Math.min(6, baseHeadingLevel + 1)}` : 'h2'}>{partLabel}</PartLabel>}

        {this.renderHeading()}

        {teacherInstructions && (
          <TeacherInstructions>
            {!animationsDisabled ? (
              <Collapsible variant="teacherInstructions" language={language}>
                {teacherInstructionsDiv}
              </Collapsible>
            ) : (
              teacherInstructionsDiv
            )}
          </TeacherInstructions>
        )}

        {/* The `legend` class keeps the layout and the authored-CSS hooks the prompt had as a legend. */}
        <PreviewPrompt
          className="prompt legend"
          defaultClassName="prompt"
          prompt={transformPrompt(prompt)}
          tagName="div"
          autoplayAudioEnabled={autoplayAudioEnabled}
          autoplayAudioHeld={autoplayAudioHeld}
          customAudioButton={customAudioButton}
          language={language}
        />

        <StyledFieldset
          role={choiceMode === 'radio' ? 'radiogroup' : 'group'}
          onKeyDownCapture={this.noteKeyboard}
          onPointerDownCapture={this.notePointer}
        >
          <AnswerChoicesLegend className="pie-sr-only" {...chromeLanguage}>
            {partLabel ? i18n.t('partAnswerChoicesA11y', { partLabel }) : i18n.t('answerChoicesA11y')}
          </AnswerChoicesLegend>

          {!(options && alwaysShowCorrect) && (
            <CorrectAnswerToggle
              show={showCorrectAnswerToggle}
              toggled={showCorrect}
              onToggle={this.onToggle.bind(this)}
              language={language}
            />
          )}

          <LayoutComponent style={columnsStyle}>
            {choices.map((choice, index) => (
              <Choice
                choicesLayout={this.props.choicesLayout}
                selectedAnswerBackgroundColor={this.props.selectedAnswerBackgroundColor}
                selectedAnswerStrokeColor={this.props.selectedAnswerStrokeColor}
                selectedAnswerStrokeWidth={this.props.selectedAnswerStrokeWidth}
                hoverAnswerBackgroundColor={this.props.hoverAnswerBackgroundColor}
                hoverAnswerStrokeColor={this.props.hoverAnswerStrokeColor}
                hoverAnswerStrokeWidth={this.props.hoverAnswerStrokeWidth}
                gridColumns={gridColumns}
                key={`choice-${index}`}
                choice={choice}
                index={index}
                choicesLength={choices.length}
                showCorrect={showCorrect}
                isEvaluateMode={isEvaluateMode}
                choiceMode={choiceMode}
                disabled={disabled || eliminatedChoices.includes(String(choice.value))}
                tagName={this.groupName}
                onChoiceChanged={this.handleChange}
                hideTick={choice.hideTick}
                checked={this.getChecked(choice)}
                correctness={isEvaluateMode ? this.getCorrectness(choice) : undefined}
                displayKey={this.indexToSymbol(index)}
                isSelectionButtonBelow={isSelectionButtonBelow}
                pickTheAnswerBelow={i18n.t('pickTheAnswerBelowA11y')}
                choiceName={i18n.t('choiceNameA11y', { key: this.indexToSymbol(index) || `${index + 1}` })}
              />
            ))}
          </LayoutComponent>
        </StyledFieldset>

        {choiceMode === 'checkbox' && selections < minSelections && (
          <ErrorText {...chromeLanguage}>{getMultipleChoiceMinSelectionErrorMessage()}</ErrorText>
        )}
        {choiceMode === 'checkbox' && maxSelectionsErrorState && (
          <ErrorText {...chromeLanguage}>
            {i18n.plural('maxSelections', { count: maxSelections })}
          </ErrorText>
        )}
      </MainContainer>
    );
  }
}

MultipleChoice.defaultProps = {
  session: {
    value: [],
  },
};

export default MultipleChoice;
