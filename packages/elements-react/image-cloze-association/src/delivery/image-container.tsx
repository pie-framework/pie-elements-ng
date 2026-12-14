// @ts-nocheck

import React, { Component } from 'react';
import PropTypes from 'prop-types';
import { styled } from '@mui/material/styles';

import ImageDropTarget from './image-drop-target.js';
import { catalogs } from '../i18n/index.js';
import { areaLabel } from './announcements.js';

const BaseContainer: any = styled('div')(({ theme }) => ({
  margin: theme.spacing(2),
  position: 'relative',
  width: 'fit-content',
}));

class ImageContainer extends Component {
  render() {
    const {
      answers,
      canDrag,
      draggingElement,
      getChoiceLabel,
      image: { alt, height, src, width } = {},
      language,
      onAnswerSelect,
      onDragAnswerBegin,
      onDragAnswerEnd,
      responseContainers,
      showDashedBorder,
      responseAreaFill,
      answerChoiceTransparency,
      responseContainerPadding,
      imageDropTargetPadding,
      maxResponsePerZone,
      resultNote,
      selectedResponse,
      onSelectClick,
      onPlacementClick,
      eliminatedChoices,
      maskingMode = false,
    } = this.props;
    const i18n = catalogs.forLocale(language);

    return (
      <BaseContainer>
        {/* the drop-target overlays below are pixel offsets against the image's native size, so the
            image must never shrink to fit (interactive-section scrolls instead). The inline style beats
            the global '& img' max-width:100%/height:auto rule (root.tsx) that keeps other images fluid */}
        <img
          alt={alt?.trim() || i18n.plural('image', { count: (responseContainers || []).length })}
          src={src}
          height={height}
          width={width}
          style={{ width, height, maxWidth: 'none' }}
        />

        {(responseContainers || []).map((r, i) => {
          const rHeight = (r.height.replace('%', '') / 100) * height;
          const rWidth = (r.width.replace('%', '') / 100) * width;
          const rLeft = (r.x / 100) * width;
          const rTop = (r.y / 100) * height;
          const answersParsed = answers.filter((a) => a.containerIndex === r.index);

          return (
            <ImageDropTarget
              answers={answersParsed}
              canDrag={canDrag}
              containerStyle={{
                height: rHeight,
                width: rWidth,
                left: rLeft,
                top: rTop,
              }}
              key={r.id + i}
              draggingElement={draggingElement}
              getChoiceLabel={getChoiceLabel}
              index={r.index}
              label={areaLabel(i18n, responseContainers, r.index ?? i)}
              onDrop={(item) => onAnswerSelect(item, r.index)}
              onDragAnswerBegin={onDragAnswerBegin}
              onDragAnswerEnd={onDragAnswerEnd}
              showDashedBorder={showDashedBorder}
              responseAreaFill={responseAreaFill}
              answerChoiceTransparency={answerChoiceTransparency}
              responseContainerPadding={responseContainerPadding}
              imageDropTargetPadding={imageDropTargetPadding}
              maxResponsePerZone={maxResponsePerZone}
              resultNote={resultNote}
              selectedResponse={selectedResponse}
              onSelectClick={onSelectClick}
              onPlacementClick={onPlacementClick}
              eliminatedChoices={eliminatedChoices}
              unavailable={maskingMode && answersParsed.length === 0}
            />
          );
        })}
      </BaseContainer>
    );
  }
}

ImageContainer.propTypes = {
  answers: PropTypes.array.isRequired,
  canDrag: PropTypes.bool.isRequired,
  draggingElement: PropTypes.shape({}).isRequired,
  getChoiceLabel: PropTypes.func,
  image: PropTypes.object.isRequired,
  language: PropTypes.string,
  onAnswerSelect: PropTypes.func.isRequired,
  onDragAnswerBegin: PropTypes.func.isRequired,
  onDragAnswerEnd: PropTypes.func.isRequired,
  responseContainers: PropTypes.array.isRequired,
  showDashedBorder: PropTypes.bool,
  answerChoiceTransparency: PropTypes.bool,
  responseAreaFill: PropTypes.string,
  responseContainerPadding: PropTypes.string,
  imageDropTargetPadding: PropTypes.string,
  maxResponsePerZone: PropTypes.number,
  resultNote: PropTypes.object,
  selectedResponse: PropTypes.object,
  onSelectClick: PropTypes.func,
  onPlacementClick: PropTypes.func,
  eliminatedChoices: PropTypes.arrayOf(PropTypes.string),
  /** Whether the answer eliminator's masking mode is on. */
  maskingMode: PropTypes.bool,
};

export default ImageContainer;
