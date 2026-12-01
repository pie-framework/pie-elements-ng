// @ts-nocheck

import React from 'react';
import { createRoot } from 'react-dom/client';
import {
  ModelSetEvent,
  SessionChangedEvent,
  DEFAULT_IDLE_SAVE_DELAY_MS,
  createSessionNotifier,
  flushSessionNotifiers,
  subscribeIdleSaveDelay,
} from '@pie-element/shared-player-events';
import { renderMath } from '@pie-element/shared-math-rendering-mathjax';
import {
  chromeLabelId,
  chromeLanguageAttributes,
  isLocaleReady,
  loadLocale,
  nameByChromeLabel,
  stampElementLanguage,
  subscribeInterfaceLocale,
} from '@pie-element/shared-i18n';

import Main from './main.js';
import { flushPendingEditorSaves } from '@pie-lib/editable-html-tip-tap';
import { catalogs } from '../i18n/index.js';

const SESSION_NOTIFY_DELAY_MS = 200;

// Every blank capped at one character means each keystroke is a whole response,
// so there is nothing to coalesce and the dispatch goes out on the next tick.
function notifyDelayForModel(model) {
  const lengths = model && model.maxLengthPerChoice;
  const singleCharacterBlanks =
    Array.isArray(lengths) && lengths.length > 0 && lengths.every((length) => length === 1);
  return singleCharacterBlanks ? 0 : SESSION_NOTIFY_DELAY_MS;
}

export default class InlineDropdown extends HTMLElement {
  constructor() {
    super();
    this._model = null;
    this._session = null;
    this._root = null;
    this._disconnecting = false;
    // The player sets it through `sessionCommitContext`; the model carries none. See PIE-916.
    this._idleSaveDelay = DEFAULT_IDLE_SAVE_DELAY_MS;
    this._unsubscribeIdleSaveDelay = null;
    // The locale the player publishes, once it answers; null until then. While it is null the
    // chrome follows the item's declared language, else `en-US` (permanent, see the PRD's invariant).
    this._interfaceLocale = null;
    this._unsubscribeInterfaceLocale = null;
    // The node naming this region, rendered in the chrome language.
    this._regionLabelId = chromeLabelId('ecr-region-label');

    // The session is written synchronously on commit; the dispatch and the
    // re-render are what get coalesced, which keeps the render cadence the
    // value-path debounce used to set while leaving `.session` readable at any
    // point. `disconnectedCallback` flushes what is still pending.
    this._sessionNotifier = createSessionNotifier(
      this,
      () => {
        this.dispatchChangedEvent();
        this._render();
      },
      { delayMs: () => notifyDelayForModel(this._model), maxWaitMs: SESSION_NOTIFY_DELAY_MS },
    );
  }

  setLangAttribute() {
    // The element asserts the language the item declares, canonicalized, and
    // nothing when it declares none: an `en` default claimed undeclared
    // content — Spanish items included — for English.
    stampElementLanguage(this, this._model?.contentLanguage ?? this._model?.language ?? null);
  }

  /** The language of the chrome: the player's interface locale, else the item's declared language. */
  chromeLanguage() {
    return this._interfaceLocale ?? this._model?.language;
  }

  /**
   * Names the region by reference: the host carries the content language, so the name is the label
   * `_render` draws in the chrome language.
   */
  setRegionLabel() {
    nameByChromeLabel(this, this._regionLabelId);
  }

  set model(m) {
    this._model = m;
    this.dispatchEvent(
      new ModelSetEvent(this.tagName.toLowerCase(), this.session && !!this.session.value, !!this._model),
    );
    this.setLangAttribute();

    this._render();
  }

  set session(s) {
    this._session = s;
    this._render();
  }

  get session() {
    return this._session;
  }

  _render: any = () => {
    if (this._disconnecting) {
      return;
    }

    if (this._model && this._session) {
      // Rendered once every catalog on the render path holds the chrome language, so no English
      // frame precedes it, and the declared one, against which a stored default note is compared.
      const language = this.chromeLanguage();
      // The content language's too: a stored default note is compared against its default text.
      const itemLanguage = this._model.contentLanguage ?? this._model.language;
      if (!isLocaleReady(language) || !isLocaleReady(itemLanguage)) {
        void Promise.all([loadLocale(language), loadLocale(itemLanguage)]).then(() => this._render());
        return;
      }
      this.setRegionLabel();

      let elem = React.createElement(Main, {
        choices: this._model.choices,
        disabled: this._model.disabled,
        displayType: this._model.displayType,
        feedback: this._model.feedback,
        language,
        // Blanks are editors, and an editor's `language` is the content language.
        contentLanguage: this._model.contentLanguage ?? this._model.language,
        markup: this._model.markup,
        maxLengthPerChoice: this._model.maxLengthPerChoice,
        maxLengthPerChoiceEnabled: this._model.maxLengthPerChoiceEnabled,
        mode: this._model.mode,
        note: this._model.note,
        onChange: this.changeSession,
        playerSpellCheckEnabled: this._model.playerSpellCheckEnabled,
        idleSaveDelay: this._idleSaveDelay,
        prompt: this._model.prompt,
        rationale: this._model.rationale,
        role: this._model.role,
        showNote: this._model.showNote,
        teacherInstructions: this._model.teacherInstructions,
        value: this._session.value,
        responseAreaInputConfiguration: this._model.responseAreaInputConfiguration,
      });

      const i18n = catalogs.forLocale(language);
      const regionLabel = React.createElement(
        'span',
        { id: this._regionLabelId, hidden: true, ...chromeLanguageAttributes(i18n, language) },
        i18n.t('fillInTheBlankQuestion'),
      );

      if (!this._root) {
        this._root = createRoot(this);
      }
      this._root.render(React.createElement(React.Fragment, null, regionLabel, elem));
      queueMicrotask(() => {
        renderMath(this);
      });
    }
  };

  dispatchChangedEvent: any = () => {
    this.dispatchEvent(new SessionChangedEvent(this.tagName.toLowerCase(), this.session && !!this.session.value));
  };

  // A blank builds `value` on the session from the last render, and the re-render after a commit
  // waits for the notifier, so another blank's commit since then would be overwritten. With the
  // blank's id, only that blank's answer is written.
  changeSession: any = (value, id) => {
    this.session.value = id === undefined ? value : { ...this.session.value, [id]: value[id] };
    this._sessionNotifier.notify();
  };

  connectedCallback() {
    this.setAttribute('role', 'region');

    this._unsubscribeIdleSaveDelay?.();
    this._unsubscribeIdleSaveDelay = subscribeIdleSaveDelay(this, (delay) => {
      if (delay === this._idleSaveDelay) {
        return;
      }

      this._idleSaveDelay = delay;
      this._render();
    });

    this._unsubscribeInterfaceLocale?.();
    this._unsubscribeInterfaceLocale = subscribeInterfaceLocale(this, ({ locale }) => {
      if (locale === this._interfaceLocale) {
        return;
      }

      this._interfaceLocale = locale;
      this._render();
    });

    this._render();
  }

  // A prototype method, so the session notifier's `commitPendingSession` wraps it and runs it first:
  // an idle save still waiting in a response editor reaches the session before the notifiers flush.
  // A class field would be an own property, which the notifier leaves alone. See PIE-916.
  commitPendingSession() {
    flushPendingEditorSaves(this);
  }

  disconnectedCallback() {
    this._unsubscribeIdleSaveDelay?.();
    this._unsubscribeIdleSaveDelay = null;
    this._unsubscribeInterfaceLocale?.();
    this._unsubscribeInterfaceLocale = null;

    // Unmount first: the response editor sends its pending idle save as it unmounts, and that
    // write has to be in the session before the notifiers flush. Nothing re-renders meanwhile.
    this._disconnecting = true;

    try {
      if (this._root) {
        this._root.unmount();
        this._root = null;
      }

      flushSessionNotifiers(this);
    } finally {
      this._disconnecting = false;
    }
  }
}
