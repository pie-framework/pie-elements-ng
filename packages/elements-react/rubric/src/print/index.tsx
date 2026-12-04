// @ts-nocheck

import React from 'react';
import { createRoot } from 'react-dom/client';
import { debounce } from '@pie-element/shared-lodash';
import Main from '../delivery/main.js';
import { renderMath } from '@pie-element/shared-math-rendering-mathjax';
import { isLocaleReady, loadLocale } from '@pie-element/shared-i18n';
import { debug } from '@pie-element/shared-vendor';

const log = debug('pie-element:rubric:print');

const preparePrintModel = (model, opts) => {
  const instr = opts.role === 'instructor';

  if (!instr) {
    return {};
  }

  model.value = { ...model };
  model.mode = 'evaluate';
  model.animationsDisabled = true;

  return model;
};

export default class RubricPrint extends HTMLElement {
  constructor() {
    super();
    this._options = null;
    this._model = null;
    this._session = [];
    this._root = null;
    this._rerender = debounce(
      () => {
        if (this._model && this._session) {
          // No player publishes a locale to a print view, so the chrome follows the declared language.
          const language = this._model.language;
          if (!isLocaleReady(language)) {
            void loadLocale(language).then(() => this._rerender());
            return;
          }
          const printModel = preparePrintModel(this._model, this._options);

          const element =
            this._options &&
            React.createElement(Main, {
              ...printModel,
              language,
            });

          if (!this._root) {
            this._root = createRoot(this);
          }
          this._root.render(element);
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
  }

  set model(s) {
    this._model = s;
    this._rerender();
  }

  connectedCallback() {
    // Disconnecting unmounts the React root, so a reinserted element renders again.
    this._rerender();
  }

  disconnectedCallback() {
    this._rerender.cancel();
    if (this._root) {
      this._root.unmount();
      this._root = null;
    }
  }
}
