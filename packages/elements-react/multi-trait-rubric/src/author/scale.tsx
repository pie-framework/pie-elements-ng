// @ts-nocheck

import React from 'react';
import PropTypes from 'prop-types';

import { styled } from '@mui/material/styles';
import ArrowBackIosIcon from '@mui/icons-material/ArrowBackIos';
import ArrowForwardIosIcon from '@mui/icons-material/ArrowForwardIos';

import { DragProvider } from '@pie-lib/drag';

import TraitsHeader from './traitsHeader.js';
import TraitTile from './trait.js';
import { Arrow, BlockWidth, MultiTraitButton, PrimaryBlockWidth } from './common.js';
import { DecreaseMaxPoints, DeleteScale, DeleteTrait, InfoDialog } from './modals.js';
import type { ConfigureMathMLProp, EditableHtmlConfigureProp } from '@pie-element/shared-types';
import type { MultiTraitRubricValidationErrors } from '../controller/index.js';
import type { Scale as ScaleModel } from '../types.js';
import type { MainProps } from './main.js';

export type ScaleProps = {
  errors?: MultiTraitRubricValidationErrors;
  scale: ScaleModel;
  scaleIndex: number;
  onScaleChanged: (scaleIndex: number, params: Partial<ScaleModel>) => void;
  onScaleRemoved: (scaleIndex: number) => void;
  showStandards?: boolean;
  showScorePointLabels?: boolean;
  showDescription?: boolean;
  showLevelTagInput?: boolean;
  excludeZero?: boolean;
  enableDragAndDrop?: boolean;
  spellCheck?: boolean;
  width?: string | number;
  uploadSoundSupport?: MainProps['uploadSoundSupport'];
  imageSupport?: MainProps['imageSupport'];
  maxPointsEnabled?: boolean;
  maxNoOfTraits?: number;
  minNoOfTraits?: number;
  mathMlOptions?: ConfigureMathMLProp;
  maxMaxPoints?: number;
  expandedPluginProps?: EditableHtmlConfigureProp;
  labelPluginProps?: EditableHtmlConfigureProp;
};

const AdjustedBlockWidth = BlockWidth + 2 * 8; // 8 is padding

const ScaleWrapper: any = styled('div')(({ theme }) => ({
  display: 'flex',
  flexDirection: 'column',
  wordBreak: 'break-word',
  position: 'relative',
  marginBottom: theme.spacing(2.5),
}));

export class Scale extends React.Component<ScaleProps> {
  state = {
    showDecreaseMaxPointsDialog: false,
    showDeleteScaleDialog: false,
    showDeleteTraitDialog: false,
    currentPosition: 0,
    showRight: null,
    showLeft: null,
    showInfoDialog: false,
    infoDialogText: '',
  };

  set = (newState) => this.setState(newState);

  componentDidMount() {
    if (this.state.showRight === null && this.secondaryBlockRef) {
      this.setState({ showRight: this.getMaxScroll() });
    }
  }

  componentDidUpdate(prevProps) {
    if (
      prevProps.scale.maxPoints !== this.props.scale.maxPoints ||
      prevProps.showDescription !== this.props.showDescription ||
      prevProps.excludeZero !== this.props.excludeZero
    ) {
      this.setState({ showRight: this.getMaxScroll() });
    }
  }

  UNSAFE_componentWillReceiveProps(nextProps) {
    if (
      nextProps.excludeZero !== this.props.excludeZero ||
      nextProps.showStandards !== this.props.showStandards ||
      nextProps.showDescription !== this.props.showDescription
    ) {
      this.setState({
        currentPosition: 0,
        showLeft: false,
        showRight: this.getMaxScroll(),
      });
    }
  }

  // Max Points
  updateMaxPointsFieldValue: any = ({ target }) => {
    const { scale, scaleIndex, onScaleChanged } = this.props || {};
    const { maxPoints } = scale;

    const numberValue = parseInt(target.value, 10);

    this.setState({
      currentPosition: 0,
      showLeft: false,
      showRight: this.getMaxScroll(),
    });

    if (numberValue < maxPoints) {
      this.showDecreaseMaxPointsModal({ newMaxPoints: numberValue });
    } else {
      onScaleChanged(scaleIndex, { maxPoints: numberValue });
    }
  };

  showDecreaseMaxPointsModal = ({ newMaxPoints }) => this.set({ showDecreaseMaxPointsDialog: true, newMaxPoints });

  hideDecreaseMaxPointsModal = () => this.set({ showDecreaseMaxPointsDialog: false, newMaxPoints: undefined });

  changeMaxPoints: any = () => {
    const { newMaxPoints } = this.state || {};
    const { scaleIndex, onScaleChanged } = this.props || {};

    if (newMaxPoints) {
      onScaleChanged(scaleIndex, { maxPoints: newMaxPoints });
    }

    this.hideDecreaseMaxPointsModal();
  };

  // Delete Scale
  showDeleteScaleModal = () => this.set({ showDeleteScaleDialog: true });

  hideDeleteScaleModal = () => this.set({ showDeleteScaleDialog: false });

  deleteScale: any = () => {
    const { scaleIndex, onScaleRemoved } = this.props || {};

    this.hideDeleteScaleModal();

    onScaleRemoved(scaleIndex);
  };

  // Delete Trait
  showDeleteTraitModal = (traitToDeleteIndex) => this.set({ showDeleteTraitDialog: true, traitToDeleteIndex });

  hideDeleteTraitModal = () => this.set({ showDeleteTraitDialog: false, traitToDeleteIndex: undefined });

  onTraitRemoved: any = () => {
    const { traitToDeleteIndex } = this.state;
    const { scale, scaleIndex, onScaleChanged, minNoOfTraits } = this.props || {};
    let { traits, traitLabel } = scale || {};

    if (traitToDeleteIndex < 0 || traitToDeleteIndex >= traits.length) return;

    if (traits.length === minNoOfTraits) {
      this.set({
        infoDialogText: `There can't be less than ${minNoOfTraits} ${(traitLabel || 'trait').toLowerCase()}s.`,
        showInfoDialog: true,
      });

      return false;
    }

    traits = [...traits.slice(0, traitToDeleteIndex), ...traits.slice(traitToDeleteIndex + 1)];

    onScaleChanged(scaleIndex, { traits });

    this.hideDeleteTraitModal();
  };

  onTraitAdded: any = () => {
    const { scale, scaleIndex, onScaleChanged, maxNoOfTraits } = this.props || {};
    const { traits, scorePointsLabels } = scale || {};

    if (traits.length === maxNoOfTraits) {
      this.set({
        infoDialogText: `There can't be more than ${maxNoOfTraits} scales.`,
        showInfoDialog: true,
      });

      return false;
    }

    // New arrays, not writes into `scale`: it belongs to the model already sent to the host (PIE-1659).
    onScaleChanged(scaleIndex, {
      traits: [
        ...traits,
        {
          name: '',
          description: '',
          standards: [],
          scorePointsDescriptors: Array.from({ length: scorePointsLabels.length }, () => ''),
        },
      ],
    });
  };

  onTraitChanged: any = (traitIndex, trait) => {
    const { scale, scaleIndex, onScaleChanged } = this.props || {};
    const { traits } = scale || {};

    if (traitIndex >= 0 && traitIndex < traits.length) {
      onScaleChanged(scaleIndex, { traits: traits.map((current, index) => (index === traitIndex ? trait : current)) });
    }
  };

  onTraitDropped: any = (event) => {
    const { active, over } = event;
    
    if (!over || !active) return;
    
    const activeData = active.data.current;
    const overData = over.data.current;
    
    if (activeData?.type === 'trait' && overData?.type === 'trait') {
      const oldIndex = activeData.index;
      const newIndex = overData.index;
      
      if (oldIndex === newIndex) return;
      
      const { scale, scaleIndex, onScaleChanged } = this.props || {};
      const { traits } = scale || {};
      
      const cup = traits[oldIndex];
      const remainingTraits = traits.filter((item, index) => index !== oldIndex);
      const newTraits = [...remainingTraits.slice(0, newIndex), cup, ...remainingTraits.slice(newIndex)];

      onScaleChanged(scaleIndex, { traits: newTraits });
    }
  };

  decreasePosition: any = () => {
    const { currentPosition } = this.state;
    const decreasedPosition = Math.max(currentPosition - AdjustedBlockWidth, 0);
    const maxScroll = this.getMaxScroll();

    this.setState({
      currentPosition: decreasedPosition,
      showRight: decreasedPosition < maxScroll,
      showLeft: decreasedPosition > 0,
    });
  };

  getMaxScroll: any = () => {
    if (!this.secondaryBlockRef) return 0;

    // block count * BlockWidth
    // the header may have slightly larger scrollWidth due to inner component styling (borders, padding),
    // so we use the minimum to keep header and trait rows aligned.
    const headerScrollWidth = this.secondaryBlockRef.scrollWidth;
    const numberOfBlocks = this.getNumberOfBlocks();
    const expectedContentWidth = numberOfBlocks * BlockWidth;
    const scrollWidth = Math.min(headerScrollWidth, expectedContentWidth);

    return Math.max(0, scrollWidth - this.secondaryBlockRef.offsetWidth);
  };

  getNumberOfBlocks: any = () => {
    const { scale, showStandards, showDescription, excludeZero } = this.props;
    const { maxPoints } = scale || {};
    const scorePointCount = maxPoints - (excludeZero ? 1 : 0) + 1;

    return (showStandards ? 1 : 0) + (showDescription ? 1 : 0) + scorePointCount;
  };

  increasePosition: any = () => {
    const { currentPosition } = this.state;
    const maxScroll = this.getMaxScroll();
    const increasedPosition = Math.min(currentPosition + AdjustedBlockWidth, maxScroll);

    this.setState({
      currentPosition: increasedPosition,
      showRight: increasedPosition < maxScroll,
      showLeft: increasedPosition > 0,
    });
  };

  render() {
    const {
      errors,
      scale,
      scaleIndex,
      showStandards,
      onScaleChanged,
      excludeZero,
      showDescription,
      showLevelTagInput,
      showScorePointLabels,
      enableDragAndDrop,
      spellCheck,
      width,
      uploadSoundSupport,
      maxPointsEnabled,
      mathMlOptions = {},
      maxMaxPoints,
      expandedPluginProps = {},
      labelPluginProps = {},
      imageSupport = {},
    } = this.props || {};

    const { maxPoints, scorePointsLabels, traitLabel, traits } = scale || {};

    const {
      showDecreaseMaxPointsDialog,
      showDeleteScaleDialog,
      showDeleteTraitDialog,
      currentPosition,
      showRight,
      showLeft,
      showInfoDialog,
      infoDialogText,
    } = this.state;

    const { traitsErrors, scorePointsErrors } = errors || {};
    const currentScaleTraitsErrors = (traitsErrors && traitsErrors[scaleIndex]) || {};
    const currentScalePointsLabelsErrors = (scorePointsErrors && scorePointsErrors[scaleIndex]) || {};

    const scorePointsValues = [];
    // the header and the trait rows share this width, so the columns fill the row up to its right edge
    const secondaryBlockWidth = parseInt(width) - PrimaryBlockWidth || 320; // 320 is minWidth

    // determining the score points values
    for (let pointValue = maxPoints; pointValue >= excludeZero ? 1 : 0; pointValue -= 1) {
      scorePointsValues.push(pointValue);
    }

    return (
      <DragProvider onDragEnd={this.onTraitDropped}>
        <ScaleWrapper
          key={`scale-${scaleIndex}`}
          ref={(ref) => {
            this.scaleWrapper = ref;
          }}
        >
        <TraitsHeader
          setSecondaryBlockRef={(ref) => {
            if (ref) {
              this.secondaryBlockRef = ref;
            }
          }}
          key={'header-key'}
          errors={currentScalePointsLabelsErrors}
          traitLabel={traitLabel}
          scorePointsValues={scorePointsValues}
          scorePointsLabels={scorePointsLabels}
          onScaleChange={(params) => onScaleChanged(scaleIndex, params)}
          onTraitLabelChange={(label) => onScaleChanged(scaleIndex, { traitLabel: label })}
          showStandards={showStandards}
          showDescription={showDescription}
          showLevelTagInput={showLevelTagInput}
          showScorePointLabels={showScorePointLabels}
          maxPoints={maxPoints}
          updateMaxPointsFieldValue={this.updateMaxPointsFieldValue}
          scaleIndex={scaleIndex}
          showDeleteScaleModal={this.showDeleteScaleModal}
          currentPosition={currentPosition}
          secondaryBlockWidth={secondaryBlockWidth}
          spellCheck={spellCheck}
          uploadSoundSupport={uploadSoundSupport}
          maxPointsEnabled={maxPointsEnabled}
          mathMlOptions={mathMlOptions}
          maxMaxPoints={maxMaxPoints}
          expandedPluginProps={expandedPluginProps}
          labelPluginProps={labelPluginProps}
          imageSupport={imageSupport}
        />

        {traits.map((trait, index) => (
          <TraitTile
            key={index}
            index={index}
            scaleIndex={scaleIndex}
            error={currentScaleTraitsErrors && currentScaleTraitsErrors[index]}
            trait={trait}
            traitLabel={traitLabel || 'Trait'}
            scorePointsValues={scorePointsValues}
            scorePointsLabels={scorePointsLabels}
            onTraitRemoved={() => this.showDeleteTraitModal(index)}
            onTraitChanged={(trait) => this.onTraitChanged(index, trait)}
            showStandards={showStandards}
            showDescription={showDescription}
            maxPoints={maxPoints}
            currentPosition={currentPosition}
            enableDragAndDrop={enableDragAndDrop}
            secondaryBlockWidth={secondaryBlockWidth}
            spellCheck={spellCheck}
            uploadSoundSupport={uploadSoundSupport}
            mathMlOptions={mathMlOptions}
            expandedPluginProps={expandedPluginProps}
            labelPluginProps={labelPluginProps}
            imageSupport={imageSupport}
          />
        ))}

        <Arrow
          width={`${AdjustedBlockWidth / 2}px`}
          show={showLeft}
          onClick={this.decreasePosition}
          left={`${PrimaryBlockWidth}px`}
          showLevelTagInput={showLevelTagInput}
        >
          <ArrowBackIosIcon />
        </Arrow>
        <Arrow
          width={`${AdjustedBlockWidth / 2}px`}
          show={showRight}
          onClick={this.increasePosition}
          showLevelTagInput={showLevelTagInput}
        >
          <ArrowForwardIosIcon />
        </Arrow>

        <MultiTraitButton onClick={this.onTraitAdded}>
          <div dangerouslySetInnerHTML={{ __html: `Add ${traitLabel || ' Trait'}` }} />
        </MultiTraitButton>

        <DecreaseMaxPoints
          open={!!showDecreaseMaxPointsDialog}
          deleteScorePoints={this.changeMaxPoints}
          cancel={this.hideDecreaseMaxPointsModal}
        />

        <DeleteScale
          open={!!showDeleteScaleDialog}
          scaleIndex={scaleIndex}
          deleteScale={this.deleteScale}
          cancel={this.hideDeleteScaleModal}
        />

        <DeleteTrait
          open={!!showDeleteTraitDialog}
          deleteTrait={this.onTraitRemoved}
          cancel={this.hideDeleteTraitModal}
          traitLabel={traitLabel.toLowerCase()}
        />
        <InfoDialog open={showInfoDialog} text={infoDialogText} onClose={() => this.set({ showInfoDialog: false })} />
        </ScaleWrapper>
      </DragProvider>
    );
  }
}

Scale.propTypes = {
  errors: PropTypes.object,
  scale: PropTypes.shape({
    maxPoints: PropTypes.number,
    scorePointsLabels: PropTypes.arrayOf(PropTypes.string),
    traitLabel: PropTypes.string,
    traits: PropTypes.arrayOf(
      PropTypes.shape({
        name: PropTypes.string,
        standards: PropTypes.arrayOf(PropTypes.string),
        scorePointsDescriptors: PropTypes.arrayOf(PropTypes.string),
        description: PropTypes.string,
      }),
    ),
  }),
  width: PropTypes.string,
  excludeZero: PropTypes.bool,
  scaleIndex: PropTypes.number,
  onScaleChanged: PropTypes.func,
  onScaleRemoved: PropTypes.func,
  showStandards: PropTypes.bool,
  showLevelTagInput: PropTypes.bool,
  showDescription: PropTypes.bool,
  uploadSoundSupport: PropTypes.object,
  showScorePointLabels: PropTypes.bool,
  enableDragAndDrop: PropTypes.bool,
  expandedPluginProps: PropTypes.object,
  labelPluginProps: PropTypes.object,
};

export default Scale;
