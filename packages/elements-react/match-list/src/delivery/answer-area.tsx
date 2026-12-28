// @ts-nocheck

import React from 'react';
import PropTypes from 'prop-types';
import { styled } from '@mui/material/styles';
import { isEmpty, isUndefined, reduce } from '@pie-element/shared-lodash';

import Arrow from './arrow.js';
import DragAndDropAnswer from './answer.js';
import { placedAnswerMaskingId } from '@pie-lib/drag';
import { color } from '@pie-lib/render-ui';
import { sanitizeModelHtml } from '@pie-element/shared-utils';
import { describeChoiceTile, describeDropAreaContext, describeObject } from './announcements.js';
import { visuallyHidden } from './visually-hidden.js';

// matches the min width of the answer entries (see AnswerContainer in ./answer), so the two columns
// give the row an intrinsic min width that the horizontal scroll container can overflow.
const MIN_COLUMN_WIDTH = 200;

const ArrowEntry: any = styled('div')({
  alignItems: 'normal',
  display: 'flex',
  flexShrink: 0,
  height: 40,
  margin: '10px 20px',
});

const ItemList: any = styled('div')(({ theme }) => ({
  alignItems: 'flex-start',
  display: 'flex',
  flex: 1,
  flexDirection: 'column',
  justifyContent: 'space-between',
  marginTop: theme.spacing(2),
  marginBottom: theme.spacing(2),
}));

const PromptEntry: any = styled('div')(() => ({
  border: `1px solid ${color.border()}`,
  boxSizing: 'border-box',
  flex: 1,
  margin: '10px 0',
  minHeight: 40,
  minWidth: MIN_COLUMN_WIDTH,
  overflow: 'hidden',
  padding: 10,
  textAlign: 'center',
  width: '100%',
  wordBreak: 'break-word',
}));

const Row: any = styled('div')({
  alignItems: 'center',
  display: 'flex',
  justifyContent: 'space-between',
  width: '100%',
});

export class AnswerArea extends React.Component {
  static propTypes = {
    session: PropTypes.object.isRequired,
    showCorrect: PropTypes.bool.isRequired,
    disabled: PropTypes.bool.isRequired,
    onSessionChange: PropTypes.func,
    onRemoveAnswer: PropTypes.func,
    instanceId: PropTypes.string.isRequired,
    model: PropTypes.object.isRequired,
    prompt: PropTypes.string,
    selectedAnswer: PropTypes.object,
    onChoiceClick: PropTypes.func,
    onPlacementClick: PropTypes.func,
    onTargetFocus: PropTypes.func,
    t: PropTypes.func.isRequired,
    /** The answer-masking ids the answer eliminator blocks; a placed answer's comes from `placedAnswerMaskingId`. */
    eliminatedChoices: PropTypes.arrayOf(PropTypes.string),
    /** Whether the answer eliminator's masking mode is on. */
    maskingMode: PropTypes.bool,
  };

  getAnswerFromSession: any = (promptId) => {
    const { model, session, showCorrect } = this.props;
    const { config } = model;
    const answerId = showCorrect
      ? config.prompts.find((p) => p.id === promptId).relatedAnswer
      : session.value && session.value[promptId];
    const answer = config.answers.find((answer) => answer.id === answerId);

    return answer || {};
  };

  getCorrectOrIncorrectMap: any = () => {
    const { model, session, showCorrect } = this.props;
    const { config } = model;
    const sessionValue =
      session.value ||
      config.prompts.reduce((obj, prompt) => {
        obj[prompt.id] = undefined;
        return obj;
      }, {});

    if (model.mode !== 'evaluate') {
      return {};
    }

    if (showCorrect) {
      return config.prompts.reduce((obj, prompt) => {
        obj[prompt.id] = true;

        return obj;
      }, {});
    }

    const correctPromptMap = config.prompts.reduce((obj, prompt) => {
      if (!isUndefined(prompt.relatedAnswer)) {
        obj[prompt.id] = prompt.relatedAnswer;
      }

      return obj;
    }, {});

    return reduce(
      sessionValue,
      (obj, val, key) => {
        obj[key] = correctPromptMap[key] === sessionValue[key];

        return obj;
      },
      {},
    );
  };

  buildRows: any = () => {
    const { model } = this.props;
    const { config } = model;
    const prompts = config.prompts || [];

    return prompts.map((prompt) => {
      const sessionAnswer = this.getAnswerFromSession(prompt.id);

      return {
        ...prompt,
        sessionAnswer,
      };
    });
  };

  render() {
    const {
      disabled,
      instanceId,
      onRemoveAnswer,
      selectedAnswer,
      onChoiceClick,
      onPlacementClick,
      onTargetFocus,
      t,
      model,
      eliminatedChoices = [],
      maskingMode = false,
    } = this.props;
    const rows = this.buildRows();
    const correctnessMap = this.getCorrectOrIncorrectMap();

    return (
      <ItemList>
        {rows.map(({ sessionAnswer, title, id }, index) => {
          const labelId = `${instanceId}-prompt-label-${id}`;
          const reading = describeObject(t, model.config, index, sessionAnswer.id);

          return (
            // Keyed by prompt id, not row index: each row owns a dnd-kit draggable/droppable
            // registration derived from its promptId, so React must not reuse one row's
            // instance for a different prompt.
            <Row key={id}>
              <span style={visuallyHidden}>{reading.object}</span>
              <PromptEntry id={labelId} dangerouslySetInnerHTML={{ __html: sanitizeModelHtml(title) }} />

              <ArrowEntry>
                <Arrow direction="left" />
                <Arrow />
              </ArrowEntry>

              <DragAndDropAnswer
                className="answer"
                index={index}
                promptId={id}
                labelId={labelId}
                correct={correctnessMap[id]}
                draggable={!isEmpty(sessionAnswer)}
                disabled={disabled}
                blocked={eliminatedChoices.includes(placedAnswerMaskingId(id))}
                unavailable={maskingMode && isEmpty(sessionAnswer)}
                placedMaskId={placedAnswerMaskingId(id)}
                instanceId={instanceId}
                id={sessionAnswer.id}
                title={sessionAnswer.title}
                type={'target'}
                onRemoveChoice={() => onRemoveAnswer(id)}
                selectedAnswer={selectedAnswer}
                onSelectClick={onChoiceClick}
                onPlacementClick={onPlacementClick}
                onTargetFocus={onTargetFocus}
                ariaLabel={isEmpty(sessionAnswer) ? undefined : describeChoiceTile(t, model.config, sessionAnswer.id)}
                ariaDescription={isEmpty(sessionAnswer) ? undefined : describeDropAreaContext(t, model.config, id)}
              />
              {/* A filled drop area is already named by its tile; only the empty state needs saying. */}
              {isEmpty(sessionAnswer) && <span style={visuallyHidden}>{reading.dropArea}</span>}
            </Row>
          );
        })}
      </ItemList>
    );
  }
}

export default AnswerArea;
