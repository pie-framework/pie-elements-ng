// @ts-nocheck

import React from 'react';
import PropTypes from 'prop-types';
import CorrectAnswerToggle from '@pie-lib/correct-answer-toggle';
import { DragInTheBlank } from '@pie-lib/mask-markup';
import { color, createUniqueId, Collapsible as CollapsibleImport, hasText, hasMedia, PreviewPrompt as PreviewPromptImport, UiLayout as UiLayoutImport } from '@pie-lib/render-ui';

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
import { styled } from '@mui/material/styles';

const StyledUiLayout: any = styled(UiLayout)({
  color: color.text(),
  backgroundColor: color.background(),
  '& tr > td': {
    color: color.text(),
  },
  position: 'relative',
});

const StyledCollapsible: any = styled(Collapsible)(({ theme }) => ({
  marginBottom: theme.spacing(2),
}));

const StyledRationale: any = styled(Collapsible)(({ theme }) => ({
  marginTop: theme.spacing(2),
}));

export class Main extends React.Component {
  static propTypes = {
    model: PropTypes.object,
    value: PropTypes.object,
    feedback: PropTypes.object,
    onChange: PropTypes.func,
    /** The chrome language: the interface locale, else the item's declared language. */
    language: PropTypes.string,
    /** The ids of the choices the answer eliminator blocks. */
    eliminatedChoices: PropTypes.arrayOf(PropTypes.string),
    /** The answer eliminator's wording for each eliminated choice, by id. */
    eliminatedText: PropTypes.objectOf(PropTypes.string),
    /** Whether the answer eliminator's masking mode is on. */
    maskingMode: PropTypes.bool,
  };

  static defaultProps = {
    value: {},
  };

  // The delivery element finds the container by its class, which authored CSS may also target.
  mainContainerId = createUniqueId('main-container');

  state = {
    showCorrectAnswer: false,
  };

  toggleShowCorrect: any = () => {
    this.setState({ showCorrectAnswer: !this.state.showCorrectAnswer });
  };

  UNSAFE_componentWillReceiveProps(nextProps) {
    const { model: nextModel } = nextProps;

    if (nextModel && !nextModel.correctResponse && this.state.showCorrectAnswer !== false) {
      this.setState({ showCorrectAnswer: false });
    }
  }

  render() {
    const { showCorrectAnswer } = this.state;
    const { model, onChange, value, language, eliminatedChoices, eliminatedText, maskingMode } = this.props;
    const { extraCSSRules, prompt, mode, fontSizeFactor, autoplayAudioEnabled, autoplayAudioHeld, customAudioButton } =
      model;
    const modelWithValue = { ...model, value };
    const showCorrectAnswerToggle = mode === 'evaluate';

    const showRationale = model.rationale && (hasText(model.rationale) || hasMedia(model.rationale));
    const showTeacherInstructions =
      model.teacherInstructions && (hasText(model.teacherInstructions) || hasMedia(model.teacherInstructions));

    return (
      <StyledUiLayout
        extraCSSRules={extraCSSRules}
        id={this.mainContainerId}
        className="main-container"
        fontSizeFactor={fontSizeFactor}
      >
        {showTeacherInstructions && (
          <StyledCollapsible variant="teacherInstructions" language={language}>
            <PreviewPrompt prompt={model.teacherInstructions} />
          </StyledCollapsible>
        )}

        {prompt && (
          <PreviewPrompt
            className="prompt"
            prompt={prompt}
            autoplayAudioEnabled={autoplayAudioEnabled}
            autoplayAudioHeld={autoplayAudioHeld}
            customAudioButton={customAudioButton}
            language={language}
          />
        )}

        <CorrectAnswerToggle
          show={showCorrectAnswerToggle}
          toggled={showCorrectAnswer}
          onToggle={this.toggleShowCorrect}
          language={language}
        />

        <DragInTheBlank
          {...modelWithValue}
          language={language}
          onChange={onChange}
          showCorrectAnswer={showCorrectAnswer}
          eliminatedChoices={eliminatedChoices}
          eliminatedText={eliminatedText}
          maskingMode={maskingMode}
        />

        {showRationale && (
          <StyledRationale variant="rationale" language={language}>
            <PreviewPrompt prompt={model.rationale} />
          </StyledRationale>
        )}
      </StyledUiLayout>
    );
  }
}

export default Main;
