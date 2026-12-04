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

const log = debug('pie-element:math-inline:print');

/**
 * Live in same package as main element - so we can access some of the shared comps!
 *
 * - update pslb to build print if src/print.js is there
 * - update demo el
 * - get configure/controller building
 */

// Prepared on a copy: the host's model must keep what one role hides, for a later render in another.
const preparePrintModel = (source, opts) => {
  const model = cloneDeep(source);
  const instr = opts.role === 'instructor';

  model.prompt = model.promptEnabled !== false ? model.prompt : undefined;
  model.teacherInstructions =
    instr && model.teacherInstructionsEnabled !== false ? model.teacherInstructions : undefined;
  model.rationale = instr && model.rationaleEnabled !== false ? model.rationale : undefined;
  model.showTeacherInstructions = instr;
  model.alwaysShowCorrect = instr;
  model.printMode = true;
  model.feedback = undefined;
  model.expression = model.expression || '{{response}}';

  model.animationsDisabled = true;
  return {
    ...model,
    disabled: true,
    config: {
      ...model,
      env: { mode: instr ? 'evaluate' : model.mode, role: opts.role },
    },
  };
};

export default class MathInlinePrint extends HTMLElement {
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
    this._regionLabelId = chromeLabelId('math-inline-print-region-label');
    this._regionLabelRef = chromeLabelRef(this, this._regionLabelId);
    this._rerender = debounce(
      () => {
        // `pie-print` sets `options` first; a host that sets the model first renders once they arrive.
        if (this._model && this._session && this._options) {
          // The content language: the declared one, else the host's `env.locale`.
          const itemLanguage = contentLanguage(this._model, this._options.env);
          const chromeLanguage = this._interfaceLocale ?? this._model.language;
          // The content language's catalog too: a stored default note is compared against its text.
          if (!isLocaleReady(chromeLanguage) || !isLocaleReady(itemLanguage)) {
            void Promise.all([loadLocale(chromeLanguage), loadLocale(itemLanguage)]).then(() => this._rerender());
            return;
          }
          stampOwnLanguage(this, itemLanguage);
          const printModel = preparePrintModel(this._model, this._options);
          printModel.contentLanguage = itemLanguage;

          const element =
            this._options &&
            React.createElement(Main, {
              model: printModel,
              session: {},
              language: chromeLanguage,
            });

          if (!this._root) {
            this._root = createRoot(this);
          }
          if (element) {
            // Named by reference: an `aria-label` on the host would be read in the content language.
            const i18n = catalogs.forLocale(chromeLanguage);
            const regionLabel = React.createElement(
              'span',
              { id: this._regionLabelId, ref: this._regionLabelRef, hidden: true, ...chromeLanguageAttributes(i18n, chromeLanguage) },
              i18n.t('mathResponseQuestion'),
            );
            this.setAttribute('role', 'region');
            this._root.render(React.createElement(React.Fragment, null, regionLabel, element));
          } else {
            this._root.render(element);
          }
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
