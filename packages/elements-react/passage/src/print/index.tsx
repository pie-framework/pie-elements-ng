// @ts-nocheck

import React from 'react';
import { createRoot } from 'react-dom/client';
import { debounce } from '@pie-element/shared-lodash';
import { debug } from '@pie-element/shared-vendor';
import { contentLanguage } from '@pie-element/shared-controller-utils';
import {
  chromeLabelId,
  chromeLabelRef,
  chromeLanguageAttributes,
  isLocaleReady,
  loadLocale,
  stampOwnLanguage,
  subscribeInterfaceLocale,
} from '@pie-element/shared-i18n';
import { catalogs } from '../i18n/index.js';

import StimulusTabs from '../delivery/stimulus-tabs.js';

const log = debug('pie-element:passage:print');

const checkNullish = (value) => value !== null && value !== undefined;

const isEnabled = (value, defaultValue) => (checkNullish(value) ? value : defaultValue);

const preparePrintPassage = (model, opts) => {
  const isInstructor = opts.role === 'instructor';

  // TODO: also update '../../configure/src/defaults.js' and '../../controller/src/defaults.js' when updating defaultValue
  const teacherInstructionsEnabled = isEnabled(model.teacherInstructionsEnabled, true);
  const titleEnabled = isEnabled(model.titleEnabled, true);
  const authorEnabled = isEnabled(model.authorEnabled, false);
  const subtitleEnabled = isEnabled(model.subtitleEnabled, true);
  const textEnabled = isEnabled(model.textEnabled, true);

  return model.passages.map((passage, index) => ({
    id: index,
    teacherInstructions: isEnabled(passage.teacherInstructionsEnabled, teacherInstructionsEnabled)
      ? (isInstructor && passage.teacherInstructions) || ''
      : '',
    label: passage.title || '',
    title: isEnabled(passage.titleEnabled, titleEnabled) ? passage.title || '' : '',
    author: isEnabled(passage.authorEnabled, authorEnabled) ? passage.author || '' : '',
    subtitle: isEnabled(passage.subtitleEnabled, subtitleEnabled) ? passage.subtitle || '' : '',
    text: isEnabled(passage.textEnabled, textEnabled) ? passage.text || '' : '',
  }));
};

export default class PassagePrint extends HTMLElement {
  constructor() {
    super();
    this._model = null;
    this._options = null;
    this._session = [];
    this._root = null;
    // The locale a player publishes, once one answers; until then the chrome follows the item's
    // declared language, as in delivery.
    this._interfaceLocale = null;
    this._disconnectInterfaceLocale = null;
    // The node naming this region, rendered in the chrome language.
    this._regionLabelId = chromeLabelId('passage-print-region-label');
    this._regionLabelRef = chromeLabelRef(this, this._regionLabelId);

    this._rerender = debounce(
      () => {
        // `pie-print` sets `options` first; a host that sets the model first renders once they arrive.
        if (this._model && this._session && this._options) {
          if (this._model.passages && this._model.passages.length > 0) {
            const chromeLanguage = this._interfaceLocale ?? this._model.language;
            if (!isLocaleReady(chromeLanguage)) {
              void loadLocale(chromeLanguage).then(() => this._rerender());
              return;
            }
            // The host carries the content language: the declared one, else the host's `env.locale`.
            stampOwnLanguage(this, contentLanguage(this._model, this._options?.env));
            const printPassage = preparePrintPassage(this._model, this._options);

            const element = React.createElement(StimulusTabs, {
              disabledTabs: true,
              language: chromeLanguage,
              tabs: printPassage,
            });

            // Named by reference: an `aria-label` on the host would be read in the content language.
            const i18n = catalogs.forLocale(chromeLanguage);
            const regionLabel = React.createElement(
              'span',
              { id: this._regionLabelId, ref: this._regionLabelRef, hidden: true, ...chromeLanguageAttributes(i18n, chromeLanguage) },
              i18n.t('passageRegion'),
            );
            this.setAttribute('role', 'region');

            if (!this._root) {
              this._root = createRoot(this);
            }
            this._root.render(React.createElement(React.Fragment, null, regionLabel, element));
          }
        } else {
          log('skip');
        }
      },
      50,
      { leading: false, trailing: true },
    );
  }

  set model(s) {
    this._model = s;
    this._rerender();
  }

  set options(o) {
    this._options = o;
    this._rerender();
  }

  connectedCallback() {
    this._disconnectInterfaceLocale ??= subscribeInterfaceLocale(this, (value) => {
      // A cleared locale falls back to the declared language.
      const locale = value?.locale || null;
      if (locale !== this._interfaceLocale) {
        this._interfaceLocale = locale;
        this._rerender();
      }
    });
    // Disconnecting unmounts the React root, so a reinserted element renders again.
    this._rerender();
  }

  disconnectedCallback() {
    this._disconnectInterfaceLocale?.();
    this._disconnectInterfaceLocale = null;
    // Gives the host back the `lang` and `dir` the page put on it, so a reused element carries none of this item's.
    stampOwnLanguage(this, null);
    this._rerender.cancel();
    if (this._root) {
      this._root.unmount();
      this._root = null;
    }
  }
}
