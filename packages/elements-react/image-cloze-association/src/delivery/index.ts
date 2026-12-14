// @ts-nocheck

import React from 'react';
import { createRoot } from 'react-dom/client';
import { renderMath } from '@pie-element/shared-math-rendering-mathjax';
import { EnableAudioAutoplayImage as EnableAudioAutoplayImageImport } from '@pie-lib/render-ui';
import { PromptAudioTracker, PromptAudioWatcher, promptAudioPending } from '@pie-element/shared-utils';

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
const EnableAudioAutoplayImage = unwrapReactInteropSymbol(EnableAudioAutoplayImageImport, 'EnableAudioAutoplayImage') || unwrapReactInteropSymbol(renderUi.EnableAudioAutoplayImage, 'EnableAudioAutoplayImage');
import { ModelSetEvent, SessionChangedEvent } from '@pie-element/shared-player-events';
import {
  isLocaleReady,
  loadLocale,
  stampElementLanguage,
  subscribeInterfaceLocale,
} from '@pie-element/shared-i18n';

import { answerMaskingTargets } from '@pie-lib/drag';
import ImageClozeAssociationComponent from './root.js';

export default class ImageClozeAssociation extends HTMLElement {
  /**
   * The AfA PNP 3.0 supports this element takes. A PIE toolkit offers the answer
   * eliminator to an element declaring `answer-masking` and reads its choices
   * from `pieSupportTargets`.
   */
  static pieSupports = Object.freeze(['answer-masking']);

  constructor() {
    super();
    this._root = null;
    // The answer-masking ids of the choices the answer eliminator blocks; none can be dragged or selected.
    this._eliminatedChoices = new Set();
    // The answer eliminator's wording for each eliminated choice, which names its tile.
    this._eliminatedText = new Map();
    // Whether the answer eliminator's masking mode is on, which leaves no response area taking a choice.
    this._maskingMode = false;
    this.promptAudio = new PromptAudioTracker({
      session: () => this._session,
      writeSession: (next) => this._session && Object.assign(this._session, next),
      announce: () => this.dispatchEvent(new SessionChangedEvent(this.tagName.toLowerCase(), this.isComplete())),
    });
    this._promptAudioWatcher = new PromptAudioWatcher({
      root: this,
      tracker: this.promptAudio,
      settings: () => this._model,
      enableAudioImage: EnableAudioAutoplayImage,
    });
    // The locale the player publishes, once it answers; null until then. While
    // it is null the chrome follows the item's declared language (published,
    // else `model.language`, else `en-US`; permanent, see the PRD's invariant).
    this._interfaceLocale = null;
    this._disconnectInterfaceLocale = null;
  }

  set model(m) {
    this._model = m;

    this.dispatchEvent(new ModelSetEvent(this.tagName.toLowerCase(), this.isComplete(), !!this._model));
    this._render();
  }

  isComplete() {
    const {
      completeAudioEnabled,
      completeResponses,
      duplicateResponses,
      hasUnplacedChoices,
      maxResponsePerZone,
      responseAreasToBeFilled,
    } = this._model || {};
    // check audio completion if the setting is enabled and audio actually exists,
    // whether the audio is started by autoplay or by the student
    if (completeAudioEnabled && promptAudioPending(this, this.promptAudio)) {
      return false;
    }

    if (!this._session || !this._session.answers) {
      return false;
    }

    const { answers } = this._session;

    if (!Array.isArray(answers)) {
      return false;
    }

    // filter answers by containerIndex and count the ones with content
    const filledResponseAreas = [...new Map(answers.map((item) => [item.containerIndex, item])).values()].length;
    // check if an answer choice was added to at least as many response areas
    // as the number of populated response areas in the correct answer
    const areResponseAreasFilled = filledResponseAreas >= responseAreasToBeFilled;

    if (maxResponsePerZone > 1) {
      if (duplicateResponses) {
        // an answer choice can be used multiple times
        return areResponseAreasFilled;
      }

      // any correct answer have any unplaced answer choices (by the author)
      if (hasUnplacedChoices) {
        return areResponseAreasFilled;
      }

      const allAnswersValue = answers.map((answer) => answer.value);

      // check if any correct answer have any unplaced answer choices (by the student)
      const requiredAnswersPlaced = completeResponses.some((response) =>
        response.every((val) => allAnswersValue.includes(val)),
      );

      // true - all choices (required for a correct response) were placed into a response area
      return requiredAnswersPlaced;
    }

    return areResponseAreasFilled;
  }

  set session(s) {
    if (s && !s.answers) {
      s.answers = [];
    }

    this._session = s;
    this._render();
  }

  get session() {
    return this._session;
  }

  /** Whether the prompt audio counts as played. A host sets it to skip the `completeAudioEnabled` wait. */
  get audioComplete() {
    return this.promptAudio.hasEnded;
  }

  set audioComplete(value) {
    this.promptAudio.markPlayed(!!value);
  }

  updateAnswer(data) {
    this._session.answers = data;
    this._session.selector = 'Mouse';

    this.dispatchEvent(new SessionChangedEvent(this.tagName.toLowerCase(), this.isComplete()));

    this._render();
  }

  connectedCallback() {
    if (!this._disconnectInterfaceLocale) {
      this._disconnectInterfaceLocale = subscribeInterfaceLocale(this, (value) => {
        if (value?.locale && value.locale !== this._interfaceLocale) {
          this._interfaceLocale = value.locale;
          this._render();
        }
      });
    }
    this._render();
    this._promptAudioWatcher.connect();
  }

  disconnectedCallback() {
    this._disconnectInterfaceLocale?.();
    this._disconnectInterfaceLocale = null;
    this._promptAudioWatcher.disconnect();

    if (this._root) {
      this._root.unmount();
      this._root = null;
    }
  }

  /**
   * The choices in the pool and the answers placed in the image, for the
   * `answer-masking` support this element declares. A pool choice's id is its
   * position in the model; a placed answer can never be eliminated.
   */
  pieSupportTargets(term) {
    if (term !== 'answer-masking') {
      return [];
    }

    return answerMaskingTargets(this, {
      eliminated: this._eliminatedChoices,
      eliminatedText: this._eliminatedText,
      isEliminable: () => !!this._model && !this._model.disabled,
      onChange: () => this._render(),
    });
  }

  /**
   * Told by the answer eliminator whether its masking mode is on, for the `answer-masking` support:
   * while it is, an empty response area says it takes no choice. An eliminator that never tells leaves
   * it off.
   */
  pieSupportMode(term, active) {
    if (term !== 'answer-masking' || !!active === this._maskingMode) {
      return;
    }
    this._maskingMode = !!active;
    this._render();
  }

  _render() {
    if (this._model && this._session) {
      // The chrome speaks the locale the player publishes, else the item's
      // declared language, else `en-US`. Rendered once every catalog on the
      // render path holds it, so no English frame precedes it.
      const language = this._interfaceLocale ?? this._model.language;
      if (!isLocaleReady(language)) {
        void loadLocale(language).then(() => this._render());
        return;
      }
      // The host names the content language; the chrome roots carry `language`.
      stampElementLanguage(this, this._model.language);

      const el = React.createElement(ImageClozeAssociationComponent, {
        model: this._model,
        session: this._session,
        updateAnswer: this.updateAnswer.bind(this),
        language,
        eliminatedChoices: [...this._eliminatedChoices],
        eliminatedText: Object.fromEntries(this._eliminatedText),
        maskingMode: this._maskingMode,
      });

      if (!this._root) {
        this._root = createRoot(this);
      }
      this._root.render(el);
      // One typesetting pass for a burst of renders, such as the answer eliminator blocking each choice in turn.
      if (!this._mathRenderPending) {
        this._mathRenderPending = true;
        queueMicrotask(() => {
          this._mathRenderPending = false;
          renderMath(this);
        });
      }
    }
  }
}
