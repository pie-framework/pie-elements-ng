// @ts-nocheck

import React from 'react';
import { createRoot } from 'react-dom/client';
import { debug } from '@pie-element/shared-utils';
import Main from './main.js';
import { answerMaskingTargets } from '@pie-lib/drag';

import { SessionChangedEvent } from '@pie-element/shared-player-events';
import { renderMath } from '@pie-element/shared-math-rendering-mathjax';
import {
  isLocaleReady,
  loadLocale,
  stampElementLanguage,
  subscribeInterfaceLocale,
} from '@pie-element/shared-i18n';

const log = debug('pie-ui:graph-lines');

export { Main as Component };

export const isComplete = (session, model) => {
  if (!session) {
    return false;
  }

  const value = session.value;
  let complete = true;

  if (value) {
    (model.config.prompts || []).forEach((prompt) => {
      if (!Number.isFinite(value[prompt.id])) {
        complete = false;
      }
    });
  }

  return complete;
};

export default class MatchList extends HTMLElement {
  /**
   * The AfA PNP 3.0 supports this element takes. A PIE toolkit offers the answer
   * eliminator to an element declaring `answer-masking` and reads its choices
   * from `pieSupportTargets`.
   */
  static pieSupports = Object.freeze(['answer-masking']);

  constructor() {
    super();
    // The ids of the tiles the answer eliminator blocks; none can be dragged or selected.
    this._eliminatedChoices = new Set();
    // The answer eliminator's wording for each eliminated choice, which names its tile.
    this._eliminatedText = new Map();
    // Whether the answer eliminator's masking mode is on, which leaves no response area taking an answer.
    this._maskingMode = false;
    this._root = null;
    // The locale the player publishes, once it answers; until then the chrome
    // follows the item's declared language, else `en-US`.
    this._interfaceLocale = null;
    this._disconnectInterfaceLocale = null;
  }

  set model(m) {
    this._model = m;
    this._render();
  }

  set session(s) {
    this._session = s;
    this._render();
  }

  get session() {
    return this._session;
  }

  /**
   * The choices in the pool and the answers placed in the response areas, for the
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
      isEliminable: () => this._model?.mode === 'gather',
      onChange: () => this._render(),
    });
  }

  /**
   * Told by the answer eliminator whether its masking mode is on, for the `answer-masking` support:
   * while it is, an empty response area says it takes no answer. An eliminator that never tells leaves
   * it off.
   */
  pieSupportMode(term, active) {
    if (term !== 'answer-masking' || !!active === this._maskingMode) {
      return;
    }
    this._maskingMode = !!active;
    this._render();
  }

  sessionChanged(s) {
    this._session.value = s.value;

    this.dispatchEvent(new SessionChangedEvent(this.tagName.toLowerCase(), isComplete(this._session, this._model)));

    log('session: ', this._session);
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
  }

  _render() {
    if (!this._model || !this._session) {
      return;
    }

    // The controller hands the authored model, `language` included, over as `config`.
    const declaredLanguage = this._model.config?.language;
    // Rendered once every catalog on the render path holds the chrome language,
    // so no English frame precedes it.
    const language = this._interfaceLocale ?? declaredLanguage;
    if (!isLocaleReady(language)) {
      void loadLocale(language).then(() => this._render());
      return;
    }
    stampElementLanguage(this, declaredLanguage);

    const el = React.createElement(Main, {
      model: this._model,
      session: this._session,
      onSessionChange: this.sessionChanged.bind(this),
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

  disconnectedCallback() {
    this._disconnectInterfaceLocale?.();
    this._disconnectInterfaceLocale = null;
    if (this._root) {
      this._root.unmount();
      this._root = null;
    }
  }
}
