// @ts-nocheck

import React from 'react';
import PropTypes from 'prop-types';
import { isEmpty, isEqual } from '@pie-element/shared-lodash';
import { styled } from '@mui/material/styles';
import Tooltip from '@mui/material/Tooltip';
import { mq, HorizontalKeypad, updateSpans, answerBlockLatex, answerFieldLatex, loadableAnswer } from '@pie-lib/math-input-mathlive';
import { color, Collapsible as CollapsibleImport, Readable as ReadableImport, hasText, hasMedia, PreviewPrompt as PreviewPromptImport, UiLayout as UiLayoutImport } from '@pie-lib/render-ui';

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
const UiLayout = unwrapReactInteropSymbol(UiLayoutImport, 'UiLayout') || unwrapReactInteropSymbol(renderUi.UiLayout, 'UiLayout');
const PreviewPrompt = unwrapReactInteropSymbol(PreviewPromptImport, 'PreviewPrompt') || unwrapReactInteropSymbol(renderUi.PreviewPrompt, 'PreviewPrompt');
const Readable = unwrapReactInteropSymbol(ReadableImport, 'Readable') || unwrapReactInteropSymbol(renderUi.Readable, 'Readable');
const Collapsible = unwrapReactInteropSymbol(CollapsibleImport, 'Collapsible') || unwrapReactInteropSymbol(renderUi.Collapsible, 'Collapsible');
import { renderMath } from '@pie-element/shared-math-rendering-mathjax';
import { Customizable } from '@pie-lib/mask-markup';
import CorrectAnswerToggle from '@pie-lib/correct-answer-toggle';
import { isComposingKeyEvent, sanitizeModelHtml } from '@pie-element/shared-utils';
import { authoredOrDefault } from '@pie-element/shared-i18n';
import { catalogs } from '../i18n/index.js';

const StyledUiLayout: any = styled(UiLayout)({
  color: color.text(),
  backgroundColor: color.background(),
  display: 'inline-block',
});

const MainContainer: any = styled('div')({
  width: '100%',
  position: 'relative',
  backgroundColor: color.background(),
  color: color.text(),
});

const PromptContainer: any = styled('div')(({ theme }) => ({
  marginBottom: theme.spacing(2),
}));

const CollapsibleContainer: any = styled('div')(({ theme }) => ({
  marginBottom: theme.spacing(2),
}));

const InputAndKeypadContainer: any = styled('div')({
  position: 'relative',
  '& > div > div': {
    display: 'flex',
    alignItems: 'baseline',
    flexWrap: 'wrap',
  },
});

const Expression: any = styled('div')(({ theme, $incorrect, $correct, $showCorrectness, $correctAnswerShown }) => {
  // The correct answer renders as plain latex with no answer box, so the wrapper frames it.
  // A student's answer renders inside an answer box, which takes the correctness colour
  // instead, so the response area has one border rather than two.
  const frameCorrectAnswer = $showCorrectness && $correctAnswerShown;
  const boxColor =
    $showCorrectness && !frameCorrectAnswer
      ? $incorrect
        ? color.incorrect()
        : $correct
          ? color.correct()
          : undefined
      : undefined;

  return {
    maxWidth: 'fit-content',
    ...(frameCorrectAnswer && {
      border: `2px solid ${color.correct()}`,
    }),
    ...(boxColor && {
      '& .ML__box': {
        border: `2px solid ${boxColor} !important`,
      },
    }),
    ...($correctAnswerShown && {
      padding: theme.spacing(1),
      letterSpacing: '0.5px',
    }),
  };
});

// Tooltip styling is handled via slotProps, no need for styled component

const ResponseContainer: any = styled('div')(({ theme }) => ({
  zIndex: 10,
  minWidth: '400px',
  marginTop: theme.spacing(2),
}));

const PrintContainer: any = styled('div')(({ theme }) => ({
  marginBottom: theme.spacing(1),
  pointerEvents: 'none',
}));

const SrOnly: any = styled('h2')({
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

const Note: any = styled('div')(({ theme }) => ({
  marginBottom: theme.spacing(2),
}));

const StyledToggle: any = styled(CorrectAnswerToggle)(({ theme }) => ({
  color: color.text(),
  marginBottom: theme.spacing(2),
}));

// CSS for the answer blocks drawn by answerBlockLatex
if (typeof document !== 'undefined') {
  const styleId = 'math-templated-main-styles';
  if (!document.getElementById(styleId)) {
    const style = document.createElement('style');
    style.id = styleId;
    style.textContent = `
      [data-answer-block-index] {
        color: grey;
      }
    `;
    document.head.appendChild(style);
  }
}

// Define a regex pattern to match {{number}}
const REGEX = /(\{\{\d+\}\})/gm;
const DEFAULT_KEYPAD_VARIANT = 6;
const KEYPAD_VIEWPORT_PADDING = 8;

// !!! If you're using Chrome but have selected the "iPad" device in Chrome Developer Tools, the navigator.userAgent string may still report as
//  Safari because Chrome on iOS actually uses the Safari rendering engine under the hood due to Apple's restrictions on third-party browser engines.
// When you select the "iPad" device in Chrome Developer Tools, you're essentially emulating the behavior of Safari on an iPad, including the user agent string.
//  Therefore, even though you're using Chrome, the user agent string will resemble that of Safari on an iPad.
// Since the regular expression /^((?!chrome|android).)*safari/i checks for the presence of "safari" in the user agent string while excluding "chrome" and "android",
//  it will return true in this case because "safari" is present in the user agent string emulated by Chrome when in iPad mode.
const IS_SAFARI = /^((?!chrome|android).)*safari/i.test(navigator.userAgent);

function generateAdditionalKeys(keyData = []) {
  return keyData.map((key) => ({
    name: key,
    latex: key,
    write: key,
    label: key,
  }));
}

function getKeyPadWidth(additionalKeys = [], equationEditor) {
  return Math.floor(additionalKeys.length / 5) * 30 + (equationEditor === 'miscellaneous' ? 600 : 500);
}

function splitByParts(text) {
  // Use the regex pattern to split the text
  const parts = text.split(REGEX);
  // Filter out empty strings that might result from splitting
  return parts.filter((part) => part);
}

function prepareForStatic(model, state) {
  const { responses, disabled, markup, printMode, alwaysShowCorrect } = model || {};

  if (markup) {
    if (state.showCorrect) {
      return Object.keys(responses || {}).reduce((acc, responseKey) => {
        acc[responseKey] = loadableAnswer(responses?.[responseKey]?.answer);

        return acc;
      }, {});
    }

    const splitted = splitByParts(markup);

    return splitted.reduce((acc, split) => {
      if (split.match(REGEX)) {
        const responseKey = Main.getResponseKey(split);
        const answer = state.session.answers[`r${responseKey}`];

        if (printMode && !alwaysShowCorrect) {
          const blankSpace = '\\ \\ '.repeat(30) + '\\embed{newLine}[] ';

          return {
            ...acc,
            [responseKey]: `\\MathQuillMathField[r${responseKey}]{${blankSpace.repeat(3)}}`,
          };
        }

        if (disabled) {
          return {
            ...acc,
            [responseKey]: answerBlockLatex(`r${responseKey}`, answer && answer.value),
          };
        }

        return {
          ...acc,
          [responseKey]: answerFieldLatex(`r${responseKey}`, answer && answer.value),
        };
      }

      return acc;
    }, {});
  }
}

/**
 * Popper.js v2 modifier that implements precise horizontal placement:
 *
 *   1. Default: left-align the keypad with the left edge of the response area.
 *
 *   2. Overflow: if left-aligning would push the right edge of the keypad past
 *      the viewport's right edge, right-align the keypad so that its right edge
 *      sits exactly at the left edge of the response area.
 *
 * In both cases we compute offsets.x from first principles (rather than
 * adjusting whatever Popper already set) to avoid any upstream skew.
 *
 * Coordinate note:
 *   state.rects.reference.x  — reference's left edge in offset-parent coords.
 *   getBoundingClientRect()  — viewport-relative coords.
 *   Both describe the same physical point, so the difference between them is
 *   the constant offset needed to convert viewport ↔ offset-parent coords.
 */
const smartHorizontalPlacementModifier = {
  name: 'smartHorizontalPlacement',
  enabled: true,
  phase: 'main',
  requires: ['popperOffsets'],
  fn: ({ state }) => {
    const offsets = state.modifiersData.popperOffsets;
    if (!offsets) return;

    const viewportWidth = window.innerWidth || document.documentElement.clientWidth;
    const popperWidth = state.rects.popper.width;

    const referenceViewportLeft = state.elements.reference.getBoundingClientRect().left;

    const offsetParentEl = state.elements.popper?.offsetParent;
    const offsetParentRect = offsetParentEl?.getBoundingClientRect?.() || { left: 0 };
    const offsetParentScrollLeft = offsetParentEl?.scrollLeft || 0;
    const referenceOffsetParentX = referenceViewportLeft - offsetParentRect.left + offsetParentScrollLeft;
    const viewportLeftInOffsetParent = referenceOffsetParentX - referenceViewportLeft;
    const minX = viewportLeftInOffsetParent + KEYPAD_VIEWPORT_PADDING;
    const maxX = viewportLeftInOffsetParent + viewportWidth - popperWidth - KEYPAD_VIEWPORT_PADDING;

    if (referenceViewportLeft + popperWidth <= viewportWidth) {
      offsets.x = referenceOffsetParentX;
    } else {
      offsets.x = referenceOffsetParentX - popperWidth;
    }

    if (maxX < minX) {
      offsets.x = minX;
    } else {
      offsets.x = Math.min(Math.max(offsets.x, minX), maxX);
    }
  },
};

/** The answer of each response area `markup` declares, taken from `session`. */
const parseAnswers = (session, markup) =>
  Object.fromEntries(
    ((markup || '').match(REGEX) || []).map((response) => {
      const id = `r${Main.getResponseKey(response)}`;

      return [id, { value: String(session?.answers?.[id]?.value ?? '') }];
    }),
  );

export class Main extends React.Component {
  // removes {{ and }} and returns only key response. Eg: {{0}} => 0
  static getResponseKey = (response) => (response || '').replaceAll('{{', '').replaceAll('}}', '');

  static propTypes = {
    session: PropTypes.object.isRequired,
    onSessionChange: PropTypes.func,
    model: PropTypes.object.isRequired,
    /** The interface locale the custom element resolved; without one the chrome follows the item's language. */
    language: PropTypes.string,
  };

  /** Re-renders once the chrome language's catalog lands, for a host that did not preload it. */
  relabel = () => this.forceUpdate();

  /** The locale the chrome follows: the element's interface locale, else the item's language. */
  chromeLanguage = () => this.props.language ?? this.props.model?.language;

  constructor(props) {
    super(props);

    const { model, session } = props || {};
    const { markup, alwaysShowCorrect } = model || {};

    this.state = {
      session: { ...session, answers: parseAnswers(session, markup) },
      activeAnswerBlock: '',
      showCorrect: alwaysShowCorrect || false,
    };
  }

  // Answer blocks are part of the static latex (see prepareForStatic); only the markup's MathJax
  // needs rendering after an update.
  handleAnswerBlockDomUpdate: any = () => {
    renderMath(this.root);
  };

  UNSAFE_componentWillReceiveProps(nextProps) {
    const { model } = this.props;
    const { model: nextModel = {} } = nextProps || {};
    const { markup = '', env = {} } = model || {};
    const { markup: nextMarkup = '', env: nextEnv = {}, alwaysShowCorrect: nextAlwaysShowCorrect = false } = nextModel;

    const nextSession = nextProps.session || {};
    const { session } = this.state;
    const nextAnswers = parseAnswers(nextSession, nextMarkup);

    // The host set another session or changed this one. Compared with the local state: the session
    // prop is the object the student's answers are written to, so it can hold them before and after.
    const isNewSession = session.id !== nextSession.id || !isEqual(parseAnswers(session, nextMarkup), nextAnswers);

    if (isNewSession) {
      this.setState({ session: { ...nextSession, answers: nextAnswers } });
    }

    const isEvaluateMode = (env) => env && env.mode === 'evaluate';

    if (!isEvaluateMode(env) || !isEvaluateMode(nextEnv)) {
      this.setState((prevState) => ({ ...prevState.session, showCorrect: false }));
    }

    if (nextAlwaysShowCorrect) {
      this.setState({ showCorrect: true });
    }

    const matches = markup.match(REGEX);
    const nextMatches = nextMarkup.match(REGEX);

    // If markup changed, and we no longer have the same response area, the session needs to be updated
    if (!isEqual(matches, nextMatches)) {
      const newAnswers = parseAnswers(isNewSession ? nextSession : session, nextMarkup);

      this.setState(
        (state) => ({
          session: {
            ...state.session,
            answers: newAnswers,
          },
        }),
        () => {
          this.props.onSessionChange(this.state.session);
          this.handleAnswerBlockDomUpdate();
        },
      );
    }
  }

  shouldComponentUpdate(nextProps, nextState) {
    const sameModel = isEqual(this.props.model, nextProps.model);
    const sameState = isEqual(this.state, nextState);
    // The chrome language is a prop of its own: a switch back to a resident locale loads nothing,
    // so no catalog-load re-render would follow it.
    const sameLanguage = this.props.language === nextProps.language;

    return !sameModel || !sameState || !sameLanguage;
  }

  componentDidMount() {
    this.handleAnswerBlockDomUpdate();
    setTimeout(() => renderMath(this.root), 100);
  }

  componentDidUpdate() {
    this.handleAnswerBlockDomUpdate();
  }

  onSubFieldFocus: any = (id) => {
    // Focus returned to a field on purpose (Escape in its keypad) opens no keypad.
    if (this.focusingWithoutKeypad) {
      return;
    }

    const editableFields = Array.from(this.root?.querySelectorAll('math-field') || []);
    const savedScroll = editableFields.map((el) => ({
      el,
      left: el.scrollLeft,
      top: el.scrollTop,
    }));

    const restoreEditableScroll = () => {
      savedScroll.forEach(({ el, left, top }) => {
        el.scrollLeft = left;
        el.scrollTop = top;
      });
    };

    this.setState({ activeAnswerBlock: id }, () => {
      restoreEditableScroll();
      requestAnimationFrame(restoreEditableScroll);
      setTimeout(restoreEditableScroll, 0);
    });
  };

  /** Set while focus is returned to an answer field with its keypad left closed. */
  focusingWithoutKeypad = false;

  /** Closes the keypad of answer block `id`, unless focus has since moved the keypad to another block. */
  closeKeypad: any = (id) => {
    this.setState((state) => (state.activeAnswerBlock === id ? { activeAnswerBlock: '' } : null));
  };

  /**
   * Native focus on the answer field, as Tab gives it, with the keypad left closed (WCAG 3.2.1: the
   * field's focus opens it otherwise). MathLive's own focus() moves focus again 60ms later, once the
   * keypad could open, so it is not used here.
   */
  returnFocusToField: any = () => {
    const field = this.input?.el?.();

    if (!field) {
      return;
    }

    this.focusingWithoutKeypad = true;

    try {
      HTMLElement.prototype.focus.call(field);
    } finally {
      this.focusingWithoutKeypad = false;
    }
  };

  /**
   * Escape in the keypad closes it and returns focus to its answer field, as in math-inline. The
   * keypad has dozens of keys, all tab stops, so this is the way past them: Escape, then Tab goes on
   * to the next response area.
   */
  onKeypadKeyDown: any = (event, id) => {
    if (event.key !== 'Escape' || isComposingKeyEvent(event)) {
      return;
    }

    this.closeKeypad(id);
    this.returnFocusToField();
  };

  /**
   * A click or tap on the answer field that has focus with its keypad closed (Escape closed it)
   * opens the keypad. The field takes no new focus from the click, so its focus handler does not
   * run. A click on a field without focus opens its keypad through that focus instead.
   */
  openKeypadOnPointerDown: any = (event, answerId) => {
    if (this.state.activeAnswerBlock !== answerId && event.currentTarget.contains(document.activeElement)) {
      this.setState({ activeAnswerBlock: answerId });
    }
  };

  /**
   * Focus leaving the keypad for anywhere but its answer field closes it. The field's own blur
   * (onBlur) only sees focus leave the field, but Tab rests focus on a key, so focus can also leave
   * from there: past the last key, or by a click elsewhere. Focus moving to another answer block
   * switches the keypad to that block (onSubFieldFocus), which closeKeypad leaves alone.
   */
  onKeypadBlur: any = (event, id) => {
    const keypad = event.currentTarget;

    if (keypad.contains(event.relatedTarget)) {
      return;
    }

    // Judged once focus has settled: a blur with no relatedTarget (a click on blank page, Tab out of
    // the last key to the browser's own controls) says nothing of where focus went, and a key's
    // click hands focus back to the field. Switching windows blurs the key too, but leaves it the
    // active element, so the keypad stays for focus's return.
    setTimeout(() => {
      const active = document.activeElement;

      if (keypad.contains(active) || active === this.input?.el?.()) {
        return;
      }

      this.closeKeypad(id);
    });
  };

  toNodeData: any = (data) => {
    if (!data) {
      return;
    }

    const { type, value } = data;

    if (type === 'command' || type === 'cursor') return data;

    if (type === 'answer') return { type: 'answer', ...data };

    if (value === 'clear') return { type: 'clear' };

    return { type: 'write', value };
  };

  setInput: any = (input) => {
    this.input = input;
  };

  onClick: any = (data) => {
    const c = this.toNodeData(data);

    if (c.type === 'clear') {
      this.input.clear();
    } else if (c.type === 'command') {
      if (Array.isArray(c.value)) {
        c.value.forEach((vv) => {
          this.input.cmd(vv);
        });
      } else {
        this.input.cmd(c.value);
      }
    } else if (c.type === 'cursor') {
      this.input.keystroke(c.value);
    } else {
      this.input.write(c.value);
    }

    // Keep all relevant scroll containers stable when refocusing after keypad
    // click. Browser "focus into view" can scroll horizontally back to start.
    const fieldElement = this.input?.el?.() || this.root;
    const scrollTargets = [];
    let node = fieldElement;

    while (node && node !== document.body && node !== document.documentElement) {
      const isScrollable = node.scrollWidth > node.clientWidth || node.scrollHeight > node.clientHeight;
      if (isScrollable) {
        scrollTargets.push(node);
      }
      node = node.parentElement;
    }

    if (document.scrollingElement) {
      scrollTargets.push(document.scrollingElement);
    }

    const savedScroll = scrollTargets.map((el) => ({
      el,
      left: el.scrollLeft,
      top: el.scrollTop,
    }));
    const windowScroll = { x: window.scrollX, y: window.scrollY };

    const restoreScroll = () => {
      savedScroll.forEach(({ el, left, top }) => {
        el.scrollLeft = left;
        el.scrollTop = top;
      });
      window.scrollTo(windowScroll.x, windowScroll.y);
    };

    this.input.focus();
    restoreScroll();
    requestAnimationFrame(restoreScroll);
    setTimeout(restoreScroll, 0);
  };

  callOnSessionChange: any = () => {
    const { onSessionChange } = this.props;

    if (onSessionChange) {
      onSessionChange(this.state.session);
    }
  };

  toggleShowCorrect: any = (show) => {
    this.setState({ showCorrect: show }, this.handleAnswerBlockDomUpdate);
  };

  subFieldChanged: any = (name, subfieldValue) => {
    updateSpans();

    if (name) {
      this.setState(
        (state) => ({
          session: {
            ...state.session,
            answers: {
              ...state.session.answers,
              [name]: { value: subfieldValue },
            },
          },
        }),
        this.callOnSessionChange,
      );
    }
  };

  getFieldName: any = (changeField, fields) => {
    const { answers } = this.state.session;

    if (Object.keys(answers || {}).length) {
      const keys = Object.keys(answers);

      return keys.find((k) => {
        const tf = fields[k];

        return tf && tf.id == changeField.id;
      });
    }
  };

  onBlur: any = (e) => {
    const { relatedTarget, currentTarget } = e || {};

    function getParentWithRoleTooltip(element, depth = 0) {
      // only run this max 16 times
      if (!element || depth >= 16) return null;

      const parent = element.offsetParent;

      if (!parent) return null;

      if (parent.getAttribute('role') === 'tooltip') {
        return parent;
      }

      return getParentWithRoleTooltip(parent, depth + 1);
    }

    function getDeepChildDataKeypad(element, depth = 0) {
      // only run this max 4 times
      if (!element || depth >= 4) return null;

      const child = element?.children?.[0];

      if (!child) return null;

      if (child.attributes && child.attributes['data-keypad']) {
        return child;
      }

      return getDeepChildDataKeypad(child, depth + 1);
    }

    const parentWithTooltipRole = getParentWithRoleTooltip(relatedTarget);
    const childWithDataKeypad = parentWithTooltipRole ? getDeepChildDataKeypad(parentWithTooltipRole) : null;

    if (!relatedTarget || !currentTarget || !childWithDataKeypad?.attributes['data-keypad']) {
      this.setState({ activeAnswerBlock: '' });
    }
  };

  // function for tooltip
  setTooltipRef(ref) {
    // Safari Hack: https://stackoverflow.com/a/42764495/5757635
    setTimeout(() => {
      if (ref && IS_SAFARI) {
        const div = document.querySelector("[role='tooltip']");

        if (div) {
          const el = div.firstChild;
          el.setAttribute('tabindex', '-1');
        }
      }
    }, 1);
  }

  renderTeacherInstructions: any = () => {
    const { model } = this.props;
    const { teacherInstructions, animationsDisabled } = model || {};
    const showTeacherInstructions =
      teacherInstructions && (hasText(teacherInstructions) || hasMedia(teacherInstructions));

    const teacherInstructionsDiv = (
      <PreviewPrompt defaultClassName="teacher-instructions" prompt={teacherInstructions} />
    );

    return (
      showTeacherInstructions && (
        <CollapsibleContainer>
          {!animationsDisabled ? (
            <Collapsible variant="teacherInstructions" language={this.chromeLanguage()}>
              {teacherInstructionsDiv}
            </Collapsible>
          ) : (
            teacherInstructionsDiv
          )}
        </CollapsibleContainer>
      )
    );
  };

  renderRationale: any = () => {
    const { model } = this.props;
    const { rationale, animationsDisabled } = model || {};
    const rationaleDiv = <PreviewPrompt prompt={rationale} />;
    const showRationale = rationale && (hasText(rationale) || hasMedia(rationale));

    return (
      showRationale && (
        <CollapsibleContainer>
          {!animationsDisabled ? (
            <Collapsible variant="rationale" language={this.chromeLanguage()}>
              {rationaleDiv}
            </Collapsible>
          ) : (
            rationaleDiv
          )}
        </CollapsibleContainer>
      )
    );
  };

  renderPlayerContent: any = () => {
    const { model } = this.props;
    const { activeAnswerBlock, showCorrect, session } = this.state;
    const {
      correctness,
      disabled,
      view,
      responses,
      equationEditor,
      customKeys,
      feedback,
      env: { mode } = {},
      printMode,
      alwaysShowCorrect,
    } = model || {};
    const language = this.chromeLanguage();

    const emptyResponse = isEmpty(responses);
    const additionalKeys = generateAdditionalKeys(customKeys);
    const statics = prepareForStatic(model, this.state) || '';
    const studentPrintMode = printMode && !alwaysShowCorrect;

    return (
      <InputAndKeypadContainer>
        <Customizable
          disabled={disabled}
          markup={model.markup}
          // TODO remove the need of value?
          value={{}}
          customMarkMarkupComponent={(id) => {
            const responseIsCorrect = mode === 'evaluate' && feedback && feedback[id];

            const MQStatic = (
              <mq.Static
                ref={(mqStatic) => {
                  this.mqStatic = mqStatic || this.mqStatic;
                }}
                latex={statics[id]}
                language={language}
                onSubFieldChange={this.subFieldChanged}
                getFieldName={this.getFieldName}
                setInput={this.setInput}
                onSubFieldFocus={this.onSubFieldFocus}
                onBlur={this.onBlur}
              />
            );

            return (
              <Expression
                $incorrect={!emptyResponse && !responseIsCorrect && !showCorrect}
                $correct={!emptyResponse && (responseIsCorrect || showCorrect)}
                $showCorrectness={!emptyResponse && disabled && correctness && !view}
                $correctAnswerShown={showCorrect}
              >
                <Tooltip
                  ref={(ref) => this.setTooltipRef(ref)}
                  enterTouchDelay={0}
                  interactive
                  open={activeAnswerBlock === `r${id}`}
                  slotProps={{
                    popper: {
                      // The keypad renders right after its own response area, so Tab moves from
                      // the area into its keys and from the last key to the next area: MathLive's
                      // Tab, and the browser's, follow document order. Portalled, it would land
                      // after a later area or at the end of the page.
                      // Going back, only the focused area has a keypad, so Shift+Tab moves from an
                      // area straight to the one before it, past that area's keys; Shift+Tab from a
                      // key returns to its own area. Escape in the keypad (onKeypadKeyDown) is the
                      // way out of its keys going forward.
                      disablePortal: true,
                      // 'bottom-start' left-aligns the keypad with the left edge of the
                      // response area by default. The smartHorizontalPlacement modifier
                      // below overrides this when the keypad would overflow the viewport.
                      placement: 'bottom-start',
                      sx: {
                        backgroundColor: 'transparent',
                        width: 'auto',
                        opacity: 1,
                        '& .MuiTooltip-arrow': {
                          display: 'none',
                        },
                      },
                      modifiers: [
                        {
                          name: 'preventOverflow',
                          enabled: false,
                        },
                        {
                          name: 'flip',
                          enabled: false,
                        },
                        smartHorizontalPlacementModifier,
                      ],
                    },
                    tooltip: {
                      sx: {
                        fontSize: 'initial',
                        backgroundColor: 'transparent',
                        width: 'auto',
                        maxWidth: 'none',
                        marginTop: 0,
                        paddingTop: 0,
                        boxShadow: 'none',
                      },
                    },
                  }}
                  title={Object.keys(session.answers).map(
                    (answerId) =>
                      (answerId === activeAnswerBlock && !(showCorrect || disabled) && (
                        <ResponseContainer
                          data-keypad={true}
                          key={answerId}
                          onKeyDown={(event) => this.onKeypadKeyDown(event, answerId)}
                          onBlur={(event) => this.onKeypadBlur(event, answerId)}
                          style={{ width: getKeyPadWidth(additionalKeys, equationEditor) }}
                        >
                          <HorizontalKeypad
                            additionalKeys={additionalKeys}
                            mode={equationEditor || DEFAULT_KEYPAD_VARIANT}
                            onClick={this.onClick}
                          />
                        </ResponseContainer>
                      )) ||
                      null,
                  )}
                >
                  {studentPrintMode ? (
                    <PrintContainer>{MQStatic}</PrintContainer>
                  ) : (
                    // Captured: MathLive stops the pointer inside its shadow root.
                    <div onPointerDownCapture={(event) => this.openKeypadOnPointerDown(event, `r${id}`)}>{MQStatic}</div>
                  )}
                </Tooltip>
              </Expression>
            );
          }}
        />
      </InputAndKeypadContainer>
    );
  };

  render() {
    const { model } = this.props;
    const { showCorrect } = this.state;
    const {
      prompt,
      env: { mode, role } = {},
      extraCSSRules,
      correctness,
      responses,
      showNote,
      note,
    } = model || {};
    const language = this.chromeLanguage();
    const i18n = catalogs.forLocale(language, this.relabel);
    const emptyResponse = isEmpty(responses);
    const showCorrectAnswerToggle = !emptyResponse && correctness && correctness.correctness !== 'correct';
    const displayNote =
      (showCorrect || (mode === 'view' && role === 'instructor')) && showNote
        ? authoredOrDefault(note, (locale) => catalogs.forLocale(locale).t('primaryCorrectWithAlternates'), language, model?.language)
        : null;

    return (
      <StyledUiLayout
        extraCSSRules={extraCSSRules}
        containerRef={(node) => {
          this.root = node || this.root;
        }}
      >
        <MainContainer>
          {/* what is srOnly ? */}
          {mode === 'gather' && (
            <SrOnly>{i18n.t('mathEquationResponseQuestion')}</SrOnly>
          )}

          <MainContainer>
            {showCorrectAnswerToggle && (
              <StyledToggle language={language} show toggled={showCorrect} onToggle={this.toggleShowCorrect} />
            )}
          </MainContainer>

          {this.renderTeacherInstructions()}

          {prompt && (
            <PromptContainer>
              <PreviewPrompt prompt={prompt} />
            </PromptContainer>
          )}

          <Readable false>{this.renderPlayerContent()}</Readable>

          {displayNote && <Note className="note" dangerouslySetInnerHTML={{ __html: sanitizeModelHtml(displayNote) }} />}

          {this.renderRationale()}
        </MainContainer>
      </StyledUiLayout>
    );
  }
}

export default Main;
