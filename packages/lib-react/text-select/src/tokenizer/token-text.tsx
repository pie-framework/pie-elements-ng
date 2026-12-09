// @ts-nocheck

import React from 'react';
import PropTypes from 'prop-types';
import { styled } from '@mui/material/styles';
import { intersection, normalize } from './builder.js';
import { debug } from '@pie-element/shared-utils';
import classNames from 'clsx';

import { color } from '@pie-lib/render-ui';
import { clearSelection, getCaretCharacterOffsetWithin } from './selection-utils.js';

const log = debug('@pie-lib:text-select:token-text');

const StyledText: any = styled('span')(() => ({
  '&.predefined': {
    cursor: 'pointer',
    backgroundColor: color.highlight(),
    // we need this for nested tokenized elements like paragraphs, where p is inside span
    '& *': {
      cursor: 'pointer',
      backgroundColor: color.highlight(),
    },
  },
  // A fixed green until the status colours move (PIE-1574): --pie-correct-secondary is too pale
  // to tell a correct token from the page.
  '&.correct': {
    backgroundColor: '#4caf50',
    '& *': {
      backgroundColor: '#4caf50',
    },
  },
}));

export const Text = ({ text, predefined, onClick, correct }) => {
  const formattedText = (text || '').replace(/\n/g, '<br>');

  if (predefined) {
    const className = classNames('predefined', correct && 'correct');

    return <StyledText onClick={onClick} className={className} dangerouslySetInnerHTML={{ __html: formattedText }} />;
  } else {
    return <span dangerouslySetInnerHTML={{ __html: formattedText }} />;
  }
};

const notAllowedCharacters = ['\n', ' ', '\t'];

export default class TokenText extends React.Component {
  static propTypes = {
    text: PropTypes.string.isRequired,
    tokens: PropTypes.array.isRequired,
    onTokenClick: PropTypes.func.isRequired,
    onSelectToken: PropTypes.func.isRequired,
    className: PropTypes.string,
  };

  /*
   Change this to onClick instead of mouseUp because previously, in some cases
   the onClick event from the <Text /> component was called right after the user
   selected token and that token was then removed because the setCorrectMode was not true.

   const { setCorrectMode } = this.state;

   if (setCorrectMode) {
   this.setCorrect(token);
   } else {
   this.removeToken(token);
   }
   */
  onClick: any = (event) => {
    const { onSelectToken, text, tokens } = this.props;

    event.preventDefault();

    if (typeof window === 'undefined') {
      return;
    }

    const selection = window.getSelection();
    const textSelected = selection.toString();

    if (textSelected.length > 0 && notAllowedCharacters.indexOf(textSelected) < 0) {
      if (this.root) {
        let offset = getCaretCharacterOffsetWithin(this.root);
        /*
         Since we implemented new line functionality (\n) using <br /> dom elements
         and window.getSelection is not taking that into consideration, the offset might
         be off by a few characters.

         To combat that, we check if the selected text is right at the beginning of the offset.

         If it's not, we add the additional offset in order for that to be accurate
         */
        const newLineOffset = text.slice(offset).indexOf(textSelected);

        offset += newLineOffset;

        if (offset !== undefined) {
          const endIndex = offset + textSelected.length;

          if (endIndex <= text.length) {
            const i = intersection({ start: offset, end: endIndex }, tokens);
            if (i.hasOverlap) {
              log('hasOverlap  - do nothing');
              clearSelection();
            } else {
              const tokensToRemove = i.surroundedTokens;
              const token = {
                text: textSelected,
                start: offset,
                end: endIndex,
              };

              onSelectToken(token, tokensToRemove);
              clearSelection();
            }
          }
        }
      }
    }
  };

  render() {
    const { text, tokens, className, onTokenClick } = this.props;
    const normalized = normalize(text, tokens);

    return (
      <div className={className} ref={(r) => (this.root = r)} onClick={this.onClick}>
        {normalized.map((t, index) => {
          return <Text key={index} {...t} onClick={() => onTokenClick(t)} />;
        })}
      </div>
    );
  }
}
