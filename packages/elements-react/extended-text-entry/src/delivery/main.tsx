// @ts-nocheck

import React from 'react';
import { debug } from '@pie-element/shared-vendor';
import PropTypes from 'prop-types';

import Typography from '@mui/material/Typography';
import { styled } from '@mui/material/styles';

import EditableHtml from '@pie-lib/editable-html-tip-tap';
import { color, Feedback as FeedbackImport, Collapsible as CollapsibleImport, PreviewPrompt as PreviewPromptImport, UiLayout as UiLayoutImport } from '@pie-lib/render-ui';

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
const Feedback = unwrapReactInteropSymbol(FeedbackImport, 'Feedback') || unwrapReactInteropSymbol(renderUi.Feedback, 'Feedback');
import AnnotationEditor from './annotation/annotation-editor.js';
import { chromeLanguageAttributes, controllerMessage, DEFAULT_LOCALE } from '@pie-element/shared-i18n';
import { catalogs } from '../i18n/index.js';

const log = debug('@pie-ui:extended-text-entry');

const MainContainer: any = styled(UiLayout)({
  backgroundColor: color.background(),
  color: color.text(),
});

const StyledPrompt: any = styled(Typography)(({ theme }) => ({
  width: '100%',
  color: color.text(),
  marginBottom: theme.spacing(2),
  fontSize: 'inherit',
  display: 'block',
}));

const TeacherInstructions: any = styled('div')(({ theme }) => ({
  marginBottom: theme.spacing(2),
}));

const Editor: any = styled(EditableHtml)(({ theme }) => ({
  marginBottom: theme.spacing(2),
  borderRadius: '4px',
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

export class Main extends React.Component {
  static propTypes = {
    onValueChange: PropTypes.func.isRequired,
    onAnnotationsChange: PropTypes.func.isRequired,
    onCommentChange: PropTypes.func.isRequired,
    model: PropTypes.object,
    /** The chrome language; `model.language` stays the content language. */
    language: PropTypes.string,
    idleSaveDelay: PropTypes.number,
    session: PropTypes.shape({
      value: PropTypes.string,
      annotations: PropTypes.array,
      comment: PropTypes.string,
    }).isRequired,
  };

  // Random rather than a counter: two versions of this element on one page would each count from 1.
  promptId = `ete-prompt-${Math.random().toString(36).slice(2, 10)}`;

  // The editor calls back on commit points (blur, `done` transactions, an idle pause), and the
  // custom element writes the session synchronously and defers only its
  // `session-changed` dispatch. Coalescing belongs on that dispatch, where a
  // teardown can flush it; holding the value here instead left `.session` stale
  // and unreadable by any other layer, so the callbacks pass straight through.
  render() {
    const { model, session, language, idleSaveDelay, onAnnotationsChange, onCommentChange, onValueChange } =
      this.props;
    const i18n = catalogs.forLocale(language);
    // The `lang` and `dir` of the chrome this renders, which sits inside a host carrying the content language.
    const chromeLanguage = chromeLanguageAttributes(i18n, language);
    // The editors' toolbars name the chrome language, never the content one (`env.locale` among
    // them): with neither an interface locale nor a declared language, that is `en-US`.
    const editorChromeLanguage = language ?? DEFAULT_LOCALE;
    const {
      animationsDisabled,
      annotatorMode,
      customKeys,
      dimensions,
      disabled,
      disabledAnnotator,
      equationEditor,
      extraCSSRules,
      feedback,
      mathInput,
      pasteFormattingDisabled,
      playersToolbarPosition,
      predefinedAnnotations,
      prompt,
      spanishInput,
      specialInput,
      spellCheckEnabled,
      teacherInstructions,
    } = model;
    // Default feedback comes as a key and renders in the chrome language; authored feedback is content.
    const feedbackMessage = controllerMessage(i18n, model.feedbackKey, feedback);
    const { annotations, comment, value } = session;
    const { width, height } = dimensions || {};
    const maxHeight = '40vh';
    const toolbarOpts = { position: playersToolbarPosition === 'top' ? 'top' : 'bottom' };

    log('[render] disabled? ', disabled);

    const teacherInstructionsDiv = (
      <PreviewPrompt defaultClassName="teacher-instructions" prompt={teacherInstructions} />
    );

    const languageCharactersProps = [];

    if (spanishInput) {
      languageCharactersProps.push({ language: 'spanish' });
    }

    if (specialInput) {
      languageCharactersProps.push({ language: 'special' });
    }

    return (
      <MainContainer
        extraCSSRules={extraCSSRules}
        ref={(ref) => {
          this.containerRef = ref;
        }}
      >
        <SrOnly {...chromeLanguage}>{i18n.t('constructedResponseQuestion')}</SrOnly>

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

        {prompt && (
          <StyledPrompt component={'span'} id={this.promptId}>
            <PreviewPrompt defaultClassName="prompt" prompt={model.prompt} />
          </StyledPrompt>
        )}

        {annotatorMode ? (
          <AnnotationEditor
            text={value || ''}
            annotations={annotations || []}
            comment={comment || ''}
            predefinedAnnotations={predefinedAnnotations || []}
            onChange={onAnnotationsChange}
            onCommentChange={onCommentChange}
            width={width}
            height={height}
            maxHeight={maxHeight}
            disabled={disabledAnnotator}
            disabledMath={!mathInput}
            customKeys={customKeys}
            keypadMode={equationEditor}
            language={model.contentLanguage ?? model.language}
            chromeLanguage={editorChromeLanguage}
          />
        ) : (
          <Editor
            className="response-area-editor"
            onChange={onValueChange}
            idleSaveDelay={idleSaveDelay}
            markup={value || ''}
            maxWidth={width && width.toString()}
            minWidth={'100px'}
            minHeight={height && height.toString()}
            maxHeight={maxHeight}
            disabled={disabled}
            highlightShape={true}
            toolbarOpts={toolbarOpts}
            spellCheck={spellCheckEnabled}
            charactersLimit={50000}
            autoWidthToolbar
            pluginProps={{
              math: {
                disabled: !mathInput,
                customKeys: this.props.model.customKeys,
                keypadMode: this.props.model.equationEditor,
                controlledKeypadMode: false,
              },
              video: {
                disabled: true,
              },
              audio: {
                disabled: true,
              },
              table: {
                disabled: true,
              },
              textAlign: {
                disabled: true,
              },
              h3: {
                disabled: true,
              },
              separateParagraphs: { disabled: false },
              ul_list: { disabled: true },
              ol_list: { disabled: true },
              pasteFormatting: { disabled: pasteFormattingDisabled === true },
            }}
            languageCharactersProps={languageCharactersProps}
            // The prompt names the response; the generic name covers no prompt, or one with no text.
            ariaLabelledBy={prompt ? this.promptId : undefined}
            ariaLabel={i18n.t('response')}
            language={model.contentLanguage ?? model.language}
            chromeLanguage={editorChromeLanguage}
          />
        )}

        {feedbackMessage.text && (
          <Feedback
            correctness="correct"
            feedback={feedbackMessage.text}
            {...(feedbackMessage.chrome ? chromeLanguage : {})}
          />
        )}
      </MainContainer>
    );
  }
}

export default Main;
