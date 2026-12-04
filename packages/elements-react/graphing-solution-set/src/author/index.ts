import React from 'react';
import { createRoot, type Root } from 'react-dom/client';
import Configure, { type AuthorModel } from './configure.js';
import {
  ModelUpdatedEvent,
  DeleteImageEvent,
  InsertImageEvent,
  InsertSoundEvent,
  DeleteSoundEvent,
  type DeleteDone,
  type ImageHandler,
  type SoundHandler,
} from '@pie-element/shared-configure-events';
import { debug } from '@pie-element/shared-vendor';
import defaultValues from './defaults.js';
import { renderMath } from '@pie-element/shared-math-rendering-mathjax';
import type {
  Graph,
  GraphingSolutionSetAnswers,
  GraphingSolutionSetConfiguration,
  GraphingSolutionSetModel,
  GraphSettings,
} from '../types.js';

const log = debug('pie-elements:graphing-solution-set:configure');

// this function is implemented in controller as well
const sortedAnswers = <T>(answers: Record<string, T> | undefined) =>
  Object.keys(answers || {})
    .sort()
    .reduce<Record<string, T>>((result, key) => {
      if (answers && key !== 'correctAnswer') {
        result[key] = answers[key];
      }

      return result;
    }, {});

export default class GraphLinesConfigure extends HTMLElement {
  private _root: Root | null;
  private _model: AuthorModel;
  private _configuration: GraphingSolutionSetConfiguration;

  static createDefaultModel = (model: Partial<GraphingSolutionSetModel> = {}): AuthorModel => {
    const normalizedModel = { ...defaultValues.model, ...model };
    // The empty fallbacks apply only when the model sets these keys to undefined.
    const {
      answers = {} as GraphingSolutionSetAnswers,
      domain = {} as GraphSettings,
      graph = {} as Graph,
      range = {} as GraphSettings,
      standardGrid,
    } = normalizedModel;
    return {
      ...normalizedModel,
      answers:
        (answers &&
          answers.correctAnswer && {
            correctAnswer: answers.correctAnswer,
            ...sortedAnswers(answers),
          }) ||
        answers,
      range:
        (standardGrid && {
          ...range,
          min: domain.min,
          max: domain.max,
          step: domain.step,
          labelStep: domain.labelStep,
        }) ||
        range,
      graph: (standardGrid && { ...graph, height: graph.width }) || graph,
    };
  };

  constructor() {
    super();
    this._root = null;
    this._model = GraphLinesConfigure.createDefaultModel();
    this._configuration = defaultValues.configuration;
  }

  /*
   * Function to set the model
   * */
  set model(m: Partial<GraphingSolutionSetModel>) {
    this._model = GraphLinesConfigure.createDefaultModel(m);
    this._render();
  }

  /*
   * Function to set the configuration
   * */
  set configuration(c: GraphingSolutionSetConfiguration) {
    this._configuration = {
      ...defaultValues.configuration,
      ...c,
    };
    // if language:enabled is true, then the corresponding default item model should include a language value;
    // if it is false, then the language field should be omitted from the item model.
    // if a default item model includes a language value (e.g., en_US) and the corresponding authoring view settings have language:settings = true,
    // then (a) language:enabled should also be true, and (b) that default language value should be represented in languageChoices[] (as a key).
    //TODO: add logic in controller and add tests
    const { language, languageChoices } = this._configuration;
    if (language?.enabled) {
      if (languageChoices?.options?.length) {
        this._model.language = languageChoices.options[0].value;
      }
    } else {
      if (language?.settings) {
        if (this._model.language) {
          language.enabled = true;
        }
      } else {
        delete this._model.language;
      }
    }
    this._render();
  }

  /*
   * Triggered when the model is changed
   * @param {object} model - the new model
   * */
  onModelChanged = (model: AuthorModel) => {
    this._model = model;
    this._render();
    log('[onModelChanged]: ', this._model);
    this.dispatchEvent(new ModelUpdatedEvent(this._model));
  };

  /*
   * Triggered when the configuration is changed
   * @param {object} config - the new configuration
   * */
  onConfigurationChanged = (config: GraphingSolutionSetConfiguration) => {
    this._configuration = config;
    this._render();
  };

  insertImage = (handler: ImageHandler) => {
    this.dispatchEvent(new InsertImageEvent(handler));
  };

  onDeleteImage = (src: string, done: DeleteDone) => {
    this.dispatchEvent(new DeleteImageEvent(src, done));
  };

  insertSound(handler: SoundHandler) {
    this.dispatchEvent(new InsertSoundEvent(handler));
  }

  onDeleteSound(src: string, done: DeleteDone) {
    this.dispatchEvent(new DeleteSoundEvent(src, done));
  }

  /*
   * Render the component
   * */
  _render() {
    if (this._model) {
      const el = React.createElement(Configure, {
        onModelChanged: this.onModelChanged,
        onConfigurationChanged: this.onConfigurationChanged,
        model: this._model,
        configuration: this._configuration,
        imageSupport: {
          add: this.insertImage,
          delete: this.onDeleteImage,
        },
        uploadSoundSupport: {
          add: this.insertSound.bind(this),
          delete: this.onDeleteSound.bind(this),
        },
      });
      if (!this._root) {
        this._root = createRoot(this);
      }
      this._root.render(el);
      queueMicrotask(() => {
        renderMath(this);
      });
    }
  }

  connectedCallback() {
    this._render();
  }

  disconnectedCallback() {
    if (this._root) {
      this._root.unmount();
      this._root = null;
    }
  }
}
