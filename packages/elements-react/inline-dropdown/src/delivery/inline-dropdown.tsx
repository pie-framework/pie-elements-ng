// @ts-nocheck

import React from 'react';
import PropTypes from 'prop-types';
import { isEmpty } from '@pie-element/shared-lodash';
import CorrectAnswerToggle from '@pie-lib/correct-answer-toggle';
import { InlineDropdown as DropDown } from '@pie-lib/mask-markup';
import { color, Collapsible as CollapsibleImport, hasText, hasMedia, PreviewPrompt as PreviewPromptImport, UiLayout as UiLayoutImport } from '@pie-lib/render-ui';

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
const Collapsible = unwrapReactInteropSymbol(CollapsibleImport, 'Collapsible') || unwrapReactInteropSymbol(renderUi.Collapsible, 'Collapsible');
import { renderMath } from '@pie-element/shared-math-rendering-mathjax';
import { styled } from '@mui/material/styles';
import { sanitizeModelHtml, wrapBareFlexText } from '@pie-element/shared-utils';
import { chromeLanguageAttributes } from '@pie-element/shared-i18n';
import { catalogs } from '../i18n/index.js';

const StyledUiLayout: any = styled(UiLayout)({
  color: color.text(),
  backgroundColor: color.background(),
});

const StyledCollapsible: any = styled(Collapsible)(({ theme }) => ({
  marginBottom: theme.spacing(2),
}));

const ChoiceRationaleWrapper: any = styled('div')(({ theme }) => ({
  '&:not(:last-child)': {
    marginBottom: theme.spacing(2),
  },
}));

const ChoiceRationale: any = styled('div')({
  display: 'flex',
  whiteSpace: 'break-spaces',
});

const ChoiceRationaleLabel: any = styled('div')(({ correct }) => ({
  display: 'flex',
  ...(correct
    ? {
        color: color.correct(),
      }
    : {
        color: color.incorrectWithIcon(),
      }),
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

export class InlineDropdown extends React.Component {
  static propTypes = {
    prompt: PropTypes.string,
    disabled: PropTypes.bool,
    markup: PropTypes.string,
    mode: PropTypes.string,
    displayType: PropTypes.string,
    rationale: PropTypes.string,
    teacherInstructions: PropTypes.string,
    model: PropTypes.object.isRequired,
    choices: PropTypes.object,
    value: PropTypes.object,
    feedback: PropTypes.object,
    onChange: PropTypes.func,
    language: PropTypes.string,
    /** `false` when the controller withholds the correct response; absent keeps the toggle in evaluate mode. */
    showToggle: PropTypes.bool,
  };

  containerRef = React.createRef<HTMLElement>();

  static defaultProps = {
    value: {},
  };

  state = {
    showCorrectAnswer: false,
  };

  UNSAFE_componentWillReceiveProps(nextProps) {
    // A withheld correct response takes the toggle away, and with it what it showed.
    if (isEmpty(nextProps.feedback) || nextProps.showToggle === false) {
      this.setState({ showCorrectAnswer: false });
    }
  }

  componentDidUpdate() {
    // renderMath with no element renders the whole document body.
    if (this.containerRef.current) {
      renderMath(this.containerRef.current);
    }
  }

  toggleShowCorrect: any = () => {
    this.setState({ showCorrectAnswer: !this.state.showCorrectAnswer });
  };

  render() {
    const { showCorrectAnswer } = this.state;
    const { prompt, mode, model, rationale, teacherInstructions, choices, displayType, language, showToggle } = this.props;
    const { extraCSSRules } = model || {};
    const i18n = catalogs.forLocale(language);
    // The `lang` and `dir` of the chrome this renders, which sits inside a host carrying the content language.
    const chromeLanguage = chromeLanguageAttributes(i18n, language);
    const showCorrectAnswerToggle = mode === 'evaluate' && showToggle !== false;
    let choiceRationalesHaveText = false;
    const showRationale = rationale && (hasText(rationale) || hasMedia(rationale));
    const showTeacherInstructions =
      teacherInstructions && (hasText(teacherInstructions) || hasMedia(teacherInstructions));

    const choiceRationales = (Object.keys(choices) || []).map((key) =>
      (choices[key] || []).reduce((acc, currentValue) => {
        if (currentValue.rationale && hasText(currentValue.rationale)) {
          choiceRationalesHaveText = true;

          acc.push(currentValue);
        }

        return acc;
      }, []),
    );

    return (
      <StyledUiLayout extraCSSRules={extraCSSRules} containerRef={this.containerRef} style={{ display: `${displayType}` }}>
        {mode === 'gather' && (
          <SrOnly {...chromeLanguage}>{i18n.t('inlineDropdownQuestion')}</SrOnly>
        )}

        {showTeacherInstructions && (
          <StyledCollapsible variant="teacherInstructions" language={language}>
            <PreviewPrompt prompt={teacherInstructions} />
          </StyledCollapsible>
        )}

        {prompt && <PreviewPrompt prompt={prompt} />}

        <CorrectAnswerToggle
          show={showCorrectAnswerToggle}
          toggled={showCorrectAnswer}
          onToggle={this.toggleShowCorrect}
          language={language}
        />

        <DropDown {...this.props} showCorrectAnswer={showCorrectAnswer} />

        {choiceRationalesHaveText && (
          <StyledCollapsible
            labels={{ hidden: i18n.t('showRationaleForChoices'), visible: i18n.t('hideRationaleForChoices') }}
          >
            {choiceRationales.map((choices, index) => (
              <ChoiceRationaleWrapper key={index}>
                {choices?.length > 0 &&
                  choices.map((choice) => (
                    <ChoiceRationale key={choice.label}>
                      <ChoiceRationaleLabel
                        correct={choice.correct}
                        dangerouslySetInnerHTML={{
                          __html: wrapBareFlexText(
                            `${sanitizeModelHtml(choice.label)}: `,
                            'choice-rationale-label-text'
                          ),
                        }}
                      />
                      <PreviewPrompt prompt={choice.rationale} />
                    </ChoiceRationale>
                  ))}
              </ChoiceRationaleWrapper>
            ))}
          </StyledCollapsible>
        )}

        {showRationale && (
          <Collapsible variant="rationale" language={language}>
            <PreviewPrompt prompt={rationale} />
          </Collapsible>
        )}
      </StyledUiLayout>
    );
  }
}

export default InlineDropdown;
