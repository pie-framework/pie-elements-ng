import {
  ModelUpdatedEvent,
  InsertImageEvent,
  DeleteImageEvent,
  type DeleteDone,
  type ImageHandler,
} from '@pie-element/shared-configure-events';
import React from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { debug } from '@pie-element/shared-vendor';

import Main, { type AuthorConfiguration, type AuthorModel } from './main.js';
import defaults from './defaults.js';
import { alignSampleAnswers } from '../sample-answers.js';
import type { RubricConfiguration, RubricModel } from '../types.js';

const log = debug('pie-elements:rubric:configure');

type ModelInput = Partial<RubricModel> & Pick<Partial<AuthorModel>, 'errors'>;

const modelWithDefaults = (m?: ModelInput): AuthorModel => ({ ...defaults.model, ...m });

const configurationWithDefaults = (c?: RubricConfiguration): AuthorConfiguration => ({
  ...defaults.configuration,
  ...c,
});

export default class RubricElement extends HTMLElement {
  private _root: Root | null;
  private _model: AuthorModel;
  private _configuration: AuthorConfiguration;

  constructor() {
    super();
    this._root = null;
    log('constructor called');
    this._model = modelWithDefaults();
    this._configuration = configurationWithDefaults();
    this.onModelChanged = this.onModelChanged.bind(this);
    this.onConfigurationChanged = this.onConfigurationChanged.bind(this);
  }

  updateModelAccordingToReceivedProps = (nextModel: AuthorModel): AuthorModel => {
    const currentModel = { ...this._model };

    if (!nextModel) {
      return currentModel;
    }

    const validatedModel = { ...nextModel };

    // excludeZero should be false and disabled when maxPoints is 1
    if (validatedModel.maxPoints === 1) {
      validatedModel.excludeZero = false;
    }

    const { maxPoints, excludeZero } = validatedModel || {};

    validatedModel.points = validatedModel.points ? [...validatedModel.points] : [];
    // One sample slot per point level, so a missing list doesn't take the four-slot default and a
    // longer stored list is saved back in the shape the player reads.
    validatedModel.sampleAnswers = alignSampleAnswers(validatedModel.points, validatedModel.sampleAnswers);

    const howManyPointsShouldHave = excludeZero ? maxPoints : maxPoints + 1;
    const howManyPointsDoesItHave = validatedModel.points.length;

    const excludeZeroChanged = currentModel?.excludeZero !== nextModel?.excludeZero;
    const maxPointsChanged = currentModel?.maxPoints !== nextModel?.maxPoints;

    if (howManyPointsDoesItHave < howManyPointsShouldHave) {
      if (excludeZeroChanged && !excludeZero) {
        validatedModel.points = ['', ...validatedModel.points];
        validatedModel.sampleAnswers = [null, ...validatedModel.sampleAnswers];
      }

      if (maxPointsChanged) {
        for (let i = 0; i < howManyPointsShouldHave - howManyPointsDoesItHave; i++) {
          validatedModel.points.push('');
          validatedModel.sampleAnswers.push(null);
        }
      }
    } else if (howManyPointsDoesItHave > howManyPointsShouldHave) {
      if (excludeZeroChanged && excludeZero) {
        validatedModel.points = validatedModel.points.slice(1);
        validatedModel.sampleAnswers = validatedModel.sampleAnswers.slice(1);
      }

      if (maxPointsChanged) {
        validatedModel.points = validatedModel.points.slice(0, howManyPointsShouldHave);
        validatedModel.sampleAnswers = validatedModel.sampleAnswers.slice(0, howManyPointsShouldHave);
      }
    }

    return validatedModel;
  };

  set model(m: ModelInput) {
    this._model = this.updateModelAccordingToReceivedProps(modelWithDefaults(m));
    this._render();
  }

  set configuration(c: RubricConfiguration) {
    this._configuration = configurationWithDefaults(c);
    this._render();
  }

  onModelChanged(m: AuthorModel) {
    this._model = this.updateModelAccordingToReceivedProps(m);
    this._render();
    this.dispatchEvent(new ModelUpdatedEvent(this._model, false));
  }

  onConfigurationChanged = (c: RubricConfiguration) => {
    this._configuration = configurationWithDefaults(c);

    if (this._model) {
      this.onModelChanged(this._model);
    }

    this._render();
  };

  insertImage(handler: ImageHandler) {
    this.dispatchEvent(new InsertImageEvent(handler));
  }

  onDeleteImage(src: string, done: DeleteDone) {
    this.dispatchEvent(new DeleteImageEvent(src, done));
  }

  connectedCallback() {
    this._render();
  }

  _render() {
    if (this._model) {
      let element = React.createElement(Main, {
        model: this._model,
        configuration: this._configuration,
        onModelChanged: this.onModelChanged,
        onConfigurationChanged: this.onConfigurationChanged,
        imageSupport: {
          add: this.insertImage.bind(this),
          delete: this.onDeleteImage.bind(this),
        },
      });

      if (!this._root) {
        this._root = createRoot(this);
      }
      this._root.render(element);
    }
  }

  disconnectedCallback() {
    if (this._root) {
      this._root.unmount();
      this._root = null;
    }
  }
}
