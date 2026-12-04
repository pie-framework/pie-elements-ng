// @ts-nocheck

import React from 'react';
import { createRoot } from 'react-dom/client';
import { cloneDeep, debounce } from '@pie-element/shared-lodash';
import Main from '../delivery/main.js';
import { contentLanguage } from '@pie-element/shared-controller-utils';
import {
  chromeLabelId,
  chromeLabelRef,
  isLocaleReady,
  loadLocale,
  stampOwnLanguage,
  subscribeInterfaceLocale,
} from '@pie-element/shared-i18n';
import { renderMath } from '@pie-element/shared-math-rendering-mathjax';
import { debug } from '@pie-element/shared-vendor';

const log = debug('pie-element:multiple-choice:print');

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
  model.showTeacherInstructions = instr;
  model.alwaysShowCorrect = instr;
  model.mode = instr ? 'evaluate' : model.mode;

  model.disabled = true;
  model.animationsDisabled = true;
  model.lockChoiceOrder = true;
  model.choicesLayout = model.choicesLayout || 'vertical';

  const choices = cloneDeep(model.choices);

  model.choices = choices.map((c) => {
    c.rationale = instr && model.rationaleEnabled !== false ? c.rationale : undefined;
    c.hideTick = instr;
    c.feedback = undefined;
    return c;
  });

  model.keyMode = model.choicePrefix || 'letters';

  return model;
};

export default class MultipleChoicePrint extends HTMLElement {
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
    // The node naming this region, rendered by `Main` in the chrome language.
    this._regionLabelId = chromeLabelId('mc-print-region-label');
    this._regionLabelRef = chromeLabelRef(this, this._regionLabelId);
    this._rerender = debounce(
      () => {
        // `pie-print` sets `options` first; a host that sets the model first renders once they arrive.
        if (this._model && this._session && this._options) {
          const chromeLanguage = this._interfaceLocale ?? this._model.language;
          if (!isLocaleReady(chromeLanguage)) {
            void loadLocale(chromeLanguage).then(() => this._rerender());
            return;
          }
          // The host carries the content language: the declared one, else the host's `env.locale`.
          stampOwnLanguage(this, contentLanguage(this._model, this._options?.env));
          const printModel = preparePrintModel(this._model, this._options);

          const element =
            this._options &&
            React.createElement(Main, {
              model: printModel,
              session: {},
              options: this._options,
              language: chromeLanguage,
              regionLabelId: this._regionLabelId,
              regionLabelRef: this._regionLabelRef,
            });

          if (element) {
            // Named by reference, once `Main` draws the label: an `aria-label` on the host would be
            // read in the content language.
            this.setAttribute('role', 'region');
          }
          if (!this._root) {
            this._root = createRoot(this);
          }
          this._root.render(element);
          // Use double requestAnimationFrame so React has committed to the DOM before we render math
          requestAnimationFrame(() => {
            requestAnimationFrame(() => {
              log('render complete - render math');
              renderMath(this);
            });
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
