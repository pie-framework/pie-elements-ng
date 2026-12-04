// @ts-nocheck

import React from 'react';
import { createRoot } from 'react-dom/client';
import { cloneDeep, debounce } from '@pie-element/shared-lodash';
import Main from '../delivery/main.js';
import { renderMath } from '@pie-element/shared-math-rendering-mathjax';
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

import { debug } from '@pie-element/shared-vendor';

const log = debug('pie-element:extended-text-entry:print');

const preparePrintModel = (model, opts) => {
  const instr = opts.role === 'instructor';
  const printModel = cloneDeep(model);

  printModel.prompt = printModel.promptEnabled !== false ? printModel.prompt : undefined;
  printModel.teacherInstructions =
    instr && printModel.teacherInstructionsEnabled !== false ? printModel.teacherInstructions : undefined;
  printModel.showTeacherInstructions = instr;
  printModel.mode = instr ? 'evaluate' : printModel.mode;

  const defaultDimensions = { height: 100, width: 500 };

  printModel.dimensions = {
    ...defaultDimensions,
    ...printModel.dimensions,
  };

  printModel.disabled = true;
  printModel.feedback = undefined;
  printModel.animationsDisabled = true;

  return printModel;
};

export default class ExtendedTextEntryPrint extends HTMLElement {
  constructor() {
    super();
    this._options = null;
    this._model = null;
    this._session = [];
    this._root = null;
    // The locale a player publishes, once one answers; until then the chrome follows the item's
    // declared language, as in delivery.
    this._interfaceLocale = null;
    this._disconnectInterfaceLocale = null;
    // The node naming this region, rendered in the chrome language.
    this._regionLabelId = chromeLabelId('ete-print-region-label');
    this._regionLabelRef = chromeLabelRef(this, this._regionLabelId);
    this._rerender = debounce(
      () => {
        if (this._model && this._session && this._options) {
          const chromeLanguage = this._interfaceLocale ?? this._model.language;
          if (!isLocaleReady(chromeLanguage)) {
            void loadLocale(chromeLanguage).then(() => this._rerender());
            return;
          }
          // The host carries the content language: the declared one, else the host's `env.locale`.
          const itemLanguage = contentLanguage(this._model, this._options.env);
          stampOwnLanguage(this, itemLanguage);
          const printModel = preparePrintModel(this._model, this._options);
          // The editors' language, as delivery's controller sends it.
          printModel.contentLanguage = itemLanguage;

          const element = React.createElement(Main, {
            model: printModel,
            session: {},
            language: chromeLanguage,
            onChange: () => {},
            onValueChange: () => {},
            onAnnotationsChange: () => {},
            onCommentChange: () => {},
          });

          // Named by reference: an `aria-label` on the host would be read in the content language.
          const i18n = catalogs.forLocale(chromeLanguage);
          const regionLabel = React.createElement(
            'span',
            { id: this._regionLabelId, ref: this._regionLabelRef, hidden: true, ...chromeLanguageAttributes(i18n, chromeLanguage) },
            i18n.t('writtenResponseQuestion'),
          );
          this.setAttribute('role', 'region');

          if (!this._root) {
            this._root = createRoot(this);
          }
          this._root.render(React.createElement(React.Fragment, null, regionLabel, element));
          queueMicrotask(() => {
            log('render complete - render math');
            renderMath(this);
          });
        } else {
          log('skip');
        }
      },
      50,
      { leading: false, trailing: true },
    );
  }
  set options(o) {
    this._options = o;
    // re-render so role changes (student/instructor) propagate
    this._rerender();
  }

  set model(s) {
    this._model = s;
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
