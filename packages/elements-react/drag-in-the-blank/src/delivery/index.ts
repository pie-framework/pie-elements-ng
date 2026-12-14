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
import Main from './main.js';

export const isComplete = (session, model, promptAudio, elementContext) => {
  const { completeAudioEnabled, responseAreasToBeFilled } = model || {};

  if (completeAudioEnabled && promptAudioPending(elementContext, promptAudio)) {
    return false;
  }

  if (!session || !session.value) {
    return false;
  }

  const filledResponseAreas = Object.values(session.value || {}).filter((val) => !!val).length;

  return filledResponseAreas >= responseAreasToBeFilled;
};

export default class DragInTheBlank extends HTMLElement {
  /**
   * The AfA PNP 3.0 supports this element takes. A PIE toolkit offers the answer
   * eliminator to an element declaring `answer-masking` and reads its choices
   * from `pieSupportTargets`.
   */
  static pieSupports = Object.freeze(['answer-masking']);

  constructor() {
    super();
    // The ids of the choices the answer eliminator blocks; none can be dragged or selected.
    this._eliminatedChoices = new Set();
    // The answer eliminator's wording for each eliminated choice, which names its tile.
    this._eliminatedText = new Map();
    // Whether the answer eliminator's masking mode is on, which leaves no blank taking an answer.
    this._maskingMode = false;
    this.promptAudio = new PromptAudioTracker({
      session: () => this._session,
      writeSession: (next) => this._session && Object.assign(this._session, next),
      announce: () => this.dispatchChangedEvent(),
    });
    this._promptAudioWatcher = new PromptAudioWatcher({
      root: this,
      tracker: this.promptAudio,
      settings: () => this._model,
      enableAudioImage: EnableAudioAutoplayImage,
    });
    this._model = null;
    this._session = null;
    this._root = null;
    // The locale the player publishes; null until it answers, and then the chrome follows the
    // declared language (permanent, see the PRD's invariant).
    this._interfaceLocale = null;
    this._unsubscribeInterfaceLocale = null;
  }

  chromeLanguage() {
    return this._interfaceLocale ?? this._model?.language;
  }

  set model(m) {
    this._model = m;
    this.dispatchEvent(
      new ModelSetEvent(
        this.tagName.toLowerCase(),
        isComplete(this._session, this._model, this.promptAudio, this),
        !!this._model,
      ),
    );
    this._render();
  }

  set session(s) {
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

  /**
   * The choices in the pool and the answers placed in blanks, for the
   * `answer-masking` support this element declares. A pool choice's id is the
   * choice's id; a placed answer can never be eliminated.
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
   * while it is, an empty blank says it takes no answer. An eliminator that never tells leaves it off.
   */
  pieSupportMode(term, active) {
    if (term !== 'answer-masking' || !!active === this._maskingMode) {
      return;
    }
    this._maskingMode = !!active;
    this._render();
  }

  _render: any = () => {
    if (this._model && this._session) {
      // Rendered once every catalog on the render path holds the chrome language, so no English
      // frame precedes it.
      const language = this.chromeLanguage();
      if (!isLocaleReady(language)) {
        void loadLocale(language).then(() => this._render());
        return;
      }
      stampElementLanguage(this, this._model.language);

      let elem = React.createElement(Main, {
        model: this._model,
        value: this._session.value,
        onChange: this.changeSession,
        language,
        eliminatedChoices: [...this._eliminatedChoices],
        eliminatedText: Object.fromEntries(this._eliminatedText),
        maskingMode: this._maskingMode,
      });

      if (!this._root) {
        this._root = createRoot(this);
      }
      this._root.render(elem);
      // One typesetting pass for a burst of renders, such as the answer eliminator blocking each choice in turn.
      if (!this._mathRenderPending) {
        this._mathRenderPending = true;
        setTimeout(() => {
          this._mathRenderPending = false;
          renderMath(this);
        }, 0);
      }
    }
  };

  dispatchChangedEvent: any = () => {
    this.dispatchEvent(
      new SessionChangedEvent(
        this.tagName.toLowerCase(),
        isComplete(this._session, this._model, this.promptAudio, this),
      ),
    );
  };

  changeSession: any = (value) => {
    this.session.value = value;
    this.session.selector = 'Mouse';

    this.dispatchChangedEvent();
    this._render();
  };

  connectedCallback() {
    this._unsubscribeInterfaceLocale?.();
    this._unsubscribeInterfaceLocale = subscribeInterfaceLocale(this, ({ locale }) => {
      if (locale === this._interfaceLocale) return;
      this._interfaceLocale = locale;
      this._render();
    });
    this._render();

    this._promptAudioWatcher.connect();
  }

  disconnectedCallback() {
    this._unsubscribeInterfaceLocale?.();
    this._unsubscribeInterfaceLocale = null;
    this._promptAudioWatcher.disconnect();

    if (this._root) {
      this._root.unmount();
      this._root = null;
    }
  }
}
