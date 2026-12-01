import {
  ModelUpdatedEvent,
  InsertSoundEvent,
  DeleteSoundEvent,
  InsertImageEvent,
  DeleteImageEvent,
  type DeleteDone,
  type ImageHandler,
  type SoundHandler,
} from '@pie-element/shared-configure-events';

import React from 'react';
import { createRoot, type Root } from 'react-dom/client';

import Main, { type AuthorConfiguration, type AuthorModel } from './main.js';
import defaults from './defaults.js';
import { addOrRemoveScaleColumn } from './utils.js';
import { excludeZeroTypes } from './modals.js';
import type { MultiTraitRubricConfiguration, MultiTraitRubricModel, Scale, Trait } from '../types.js';

type ModelInput = Partial<MultiTraitRubricModel> & Pick<Partial<AuthorModel>, 'errors'>;

const modelWithDefaults = (m?: ModelInput): AuthorModel => ({ ...defaults.model, ...m });
const configurationWithDefaults = (c?: MultiTraitRubricConfiguration): AuthorConfiguration => ({
  ...defaults.configuration,
  ...c,
});

export default class MultiTraitRubricElement extends HTMLElement {
  private _root: Root | null;
  private _model: AuthorModel;
  private _configuration: AuthorConfiguration;

  constructor() {
    super();
    this._root = null;
    this._model = modelWithDefaults();
    this._configuration = configurationWithDefaults();
  }

  updateModelAccordingToReceivedProps = (m: AuthorModel): AuthorModel => {
    const currentModel = { ...this._model };

    if (!m) {
      return currentModel;
    }

    const validatedModel = { ...m };
    const { scales, excludeZero } = validatedModel || {};

    // Pads with empty strings or cuts to `length`, in a new array.
    const fitTo = (values: string[] | undefined, length: number) => {
      const fitted = (values || []).slice(0, length);

      while (fitted.length < length) {
        fitted.push('');
      }

      return fitted;
    };

    // New scales and traits, not writes into the ones received: they can belong to a model the
    // host set or was sent, and a host that compares the next model with it would see no change
    // (PIE-1659).
    if (scales) {
      validatedModel.scales = scales.map((scale: Scale | null | undefined) => {
        if (!scale) {
          return scale;
        }

        const { maxPoints } = scale;
        const howManyScorePointLabelsShouldHave = excludeZero ? maxPoints : maxPoints + 1;

        return {
          ...scale,
          scorePointsLabels: fitTo(scale.scorePointsLabels, howManyScorePointLabelsShouldHave),
          traits: (scale.traits || []).map((trait: Trait | null | undefined) =>
            trait
              ? { ...trait, scorePointsDescriptors: fitTo(trait.scorePointsDescriptors, howManyScorePointLabelsShouldHave) }
              : trait,
          ),
        };
      }) as Scale[];
    }

    if (validatedModel.excludeZero) {
      // check if any scale has maxPoints set to 1
      const shouldAddColumn0 = validatedModel.scales.some((scale) => scale.maxPoints === 1);

      if (shouldAddColumn0) {
        // excludeZero should be false and disabled when maxPoints is 1
        validatedModel.excludeZero = false;
        // add column 0 for all scales
        validatedModel.scales = addOrRemoveScaleColumn(validatedModel.scales, excludeZeroTypes.add0);
      }
    }

    return validatedModel;
  };

  set model(m: ModelInput) {
    this._model = this.updateModelAccordingToReceivedProps(modelWithDefaults(m));
    this._render();
  }

  set configuration(c: MultiTraitRubricConfiguration) {
    this._configuration = configurationWithDefaults(c);
    this._render();
  }

  onModelChanged = (m: AuthorModel) => {
    this._model = this.updateModelAccordingToReceivedProps(modelWithDefaults(m));
    this._render();
    this.dispatchEvent(new ModelUpdatedEvent(this._model, false));
  };

  onConfigurationChanged = (c: MultiTraitRubricConfiguration) => {
    this._configuration = configurationWithDefaults(c);

    this._render();
  };

  insertSound(handler: SoundHandler) {
    this.dispatchEvent(new InsertSoundEvent(handler));
  }

  onDeleteSound(src: string, done: DeleteDone) {
    this.dispatchEvent(new DeleteSoundEvent(src, done));
  }

  insertImage(handler: ImageHandler) {
    this.dispatchEvent(new InsertImageEvent(handler));
  }

  onDeleteImage(src: string, done: DeleteDone) {
    this.dispatchEvent(new DeleteImageEvent(src, done));
  }

  _render() {
    if (this._model) {
      let element = React.createElement(Main, {
        model: this._model,
        configuration: this._configuration,
        onModelChanged: this.onModelChanged,
        onConfigurationChanged: this.onConfigurationChanged,
        uploadSoundSupport: {
          add: this.insertSound.bind(this),
          delete: this.onDeleteSound.bind(this),
        },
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
