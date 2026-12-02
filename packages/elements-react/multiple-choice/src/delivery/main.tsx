// @ts-nocheck

import React from 'react';
import PropTypes from 'prop-types';
import { PreviewLayout as PreviewLayoutImport } from '@pie-lib/render-ui';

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
const PreviewLayout = unwrapReactInteropSymbol(PreviewLayoutImport, 'PreviewLayout') || unwrapReactInteropSymbol(renderUi.PreviewLayout, 'PreviewLayout');
import { chromeLanguageAttributes, controllerMessage } from '@pie-element/shared-i18n';
import MultipleChoice from './multiple-choice.js';
import { catalogs } from '../i18n/index.js';

class Main extends React.Component {
  static propTypes = {
    model: PropTypes.object,
    session: PropTypes.object,
    options: PropTypes.object,
    onChoiceChanged: PropTypes.func,
    onShowCorrectToggle: PropTypes.func,
    extraCSSRules: PropTypes.shape({
      names: PropTypes.arrayOf(PropTypes.string),
      rules: PropTypes.string,
    }),
    baseHeadingLevel: PropTypes.number,
    includeSrHeading: PropTypes.bool,
    eliminatedChoices: PropTypes.arrayOf(PropTypes.string),
    // The chrome language the element resolved: the interface locale, else the item's.
    language: PropTypes.string,
    // The id the host's `aria-labelledby` points at: the region's name, rendered here in the chrome language.
    regionLabelId: PropTypes.string,
    // Names the host by the label once it is drawn (`chromeLabelRef`).
    regionLabelRef: PropTypes.func,
  };

  static defaultProps = {
    model: {},
    session: {},
  };

  render() {
    const {
      model,
      onChoiceChanged,
      session,
      onShowCorrectToggle,
      options,
      baseHeadingLevel,
      includeSrHeading,
      eliminatedChoices,
      language,
      regionLabelId,
      regionLabelRef,
    } = this.props;
    const { extraCSSRules, fontSizeFactor } = model;
    const chromeLanguage = language ?? model.language;

    // The region's name is chrome: it carries the chrome language's `lang` and `dir`, while the host
    // around it keeps the content language. Hidden, it still names the region through `aria-labelledby`.
    const i18n = catalogs.forLocale(chromeLanguage);
    const regionLabel = regionLabelId && (
      <span id={regionLabelId} ref={regionLabelRef} hidden {...chromeLanguageAttributes(i18n, chromeLanguage)}>
        {i18n.t(model.choiceMode === 'radio' ? 'multipleChoiceQuestion' : 'multipleCorrectAnswerQuestion')}
      </span>
    );

    // A choice's default feedback comes as a key and renders in the chrome language, marked as
    // chrome; authored feedback is content and renders as sent.
    const choices = model.choices?.map((choice) => {
      const message = controllerMessage(i18n, choice.feedbackKey, choice.feedback);
      return message.chrome
        ? { ...choice, feedback: message.text, feedbackLanguage: chromeLanguageAttributes(i18n, chromeLanguage) }
        : choice;
    });

    // model.partLabel is a property used for ebsr
    return (
      <>
      {regionLabel}
      <PreviewLayout extraCSSRules={extraCSSRules} fontSizeFactor={fontSizeFactor} classes={{}}>
        <MultipleChoice
          {...model}
          choices={choices}
          options={options}
          session={session}
          onChoiceChanged={onChoiceChanged}
          onShowCorrectToggle={onShowCorrectToggle}
          baseHeadingLevel={baseHeadingLevel}
          includeSrHeading={includeSrHeading}
          eliminatedChoices={eliminatedChoices}
          language={chromeLanguage}
        />
      </PreviewLayout>
      </>
    );
  }
}

export default Main;
