// @ts-nocheck

import React, { Component } from 'react';
import { styled } from '@mui/material/styles';
import PropTypes from 'prop-types';
import * as color from './color.js';
import { catalogs } from './i18n/index.js';
import { createUniqueId } from './unique-id.js';
import { renderMath } from '@pie-element/shared-math-rendering-mathjax';
import {
  PLAY_AUDIO_ATTR,
  autoplayAudioOn,
  sanitizeModelHtml,
  wrapBareFlexText,
} from '@pie-element/shared-utils';

// Class hooks for the prompt's audio and its custom play button. Their ids are generated
// per instance, and every lookup is scoped to this prompt's root, so each prompt on a
// page drives only its own audio.
const AUDIO_CLASS = 'pie-prompt-audio-player';
const PLAY_BUTTON_CLASS = 'play-audio-button';

// A table in the prompt's own markup, `rest` continuing the selector from it. The player
// wraps a table in `.pie-table-scroll` so it scrolls instead of overflowing, which takes
// it out of reach of a plain child selector.
const promptTable = (rest: string) =>
  `&:not(.MathJax) > table${rest}, &:not(.MathJax) > .pie-table-scroll > table${rest}`;

const StyledPromptContainer: any = styled('div')(({ theme, tagName }) => ({
  // The play button is built as markup and styled inline, which cannot reach :focus-visible.
  [`& .${PLAY_BUTTON_CLASS}:focus-visible`]: {
    outline: `2px solid ${color.focusOutline()}`,
    outlineOffset: '2px',
  },
  /*
   * Fixed light plates, at rest and on hover, as mc-populated-blank's listen button has: the
   * artwork's outlines and baked label are literals a background image cannot theme, so a dark
   * scheme showing through would leave them illegible.
   */
  [`& .${PLAY_BUTTON_CLASS}`]: {
    backgroundColor: '#ffffff',
    // The UA button margin, reset here rather than inline so a layout cell can move the button.
    margin: 0,
  },
  [`& .${PLAY_BUTTON_CLASS}:hover`]: {
    backgroundColor: '#e2f1fe',
  },
  /*
   * Star lays most audio prompts out as a one-row table: the text in a width="80%" cell, the
   * audio this button replaces in the other. A cell centres its content and the table is only as
   * wide as its content, so the button sat at the text's mid-height, wherever the text ended. Its
   * table spans the prompt, its cell aligns to the top and the button to the cell's end, so the
   * button keeps the prompt's top-right corner on every item (PIE-1243).
   */
  [`& table:has(.${PLAY_BUTTON_CLASS})`]: {
    width: '100%',
  },
  [`& td:has(.${PLAY_BUTTON_CLASS})`]: {
    verticalAlign: 'top',
  },
  [`& td .${PLAY_BUTTON_CLASS}`]: {
    marginInlineStart: 'auto',
  },
  // presentation tables should not have any custom style
  // Base promptTable styles
  [promptTable(':not([role="presentation"])')]: {
    borderCollapse: 'collapse',
  },
  /*
   * The editor writes border="1", and the UA answers it with `border-style: outset`
   * on the table and `inset` on the cells -- which browsers paint as synthesized 3D
   * shades rather than the colour the border resolves to, so the grid comes out grey
   * on every scheme (1.19:1 on black-on-violet). `solid` is what removes the
   * shading; without it, setting the colour has no effect.
   */
  '&:not(.MathJax) table[border]:not([role="presentation"]), &:not(.MathJax) table[border]:not([role="presentation"]) td, &:not(.MathJax) table[border]:not([role="presentation"]) th':
    {
      borderStyle: 'solid',
      borderColor: color.tableGrid(),
    },
  // Apply vertical striping when first column is a header (th) and NOT mixed with td.
  // Ink stays at 5.44:1 or better on tableStripe in every scheme, so the cell inherits
  // its text colour rather than pinning the `color: black` this used to carry.
  [promptTable(
    ':not([role="presentation"]):has(tbody tr > th:first-child):not(:has(tbody tr > td:first-child)) tbody td:nth-child(even)',
  )]: {
    backgroundColor: color.tableStripe(),
  },
  // Apply horizontal striping for tables where first element is a data cell (td)
  [promptTable(':not([role="presentation"]):has(tbody tr > td:first-child) tbody tr:nth-child(even) td')]: {
    backgroundColor: color.tableStripe(),
  },
  // Table text reads left (PD-3687) unless the table or a row sets its own alignment,
  // which the cells inherit (PIE-1847).
  '&:not(.MathJax) table:not([role="presentation"])': {
    textAlign: 'left',
  },
  '&:not(.MathJax) table:not([role="presentation"]) td, &:not(.MathJax) table:not([role="presentation"]) th': {
    padding: '.6em 1em',
    textAlign: 'inherit',
  },
  // added this to fix alignment of text in prompt imported from studio (PD-3423)
  [promptTable(' td > p.kds-indent')]: {
    textAlign: 'initial',
  },

  // Conditional styles based on class names
  '&.prompt': {
    verticalAlign: 'middle',
    color: color.text(),
  },
  // Border-box keeps padding a host stylesheet gives `.prompt` inside the full width, so the
  // Listen button's table, which spans the prompt, stays within the item.
  '&.legend': {
    width: '100%',
    boxSizing: 'border-box',
    fontSize: 'inherit !important',
  },
  '&.rationale': {
    paddingLeft: theme.spacing(4),
    paddingBottom: theme.spacing(1),
  },
  // A choice label sets the colour of the state it is in, and its text follows it.
  '&.prompt-label': {
    color: 'inherit !important',
    display: 'flex',
    flexDirection: 'column',
    verticalAlign: 'middle',
    cursor: 'pointer',
    '& > p': {
      margin: '0 0 0 0 !important',
    },
  },
}));

//Used these below to replace \\embed{newLine} with \\newline from prompt which will get parsed in MathJax
const NEWLINE_BLOCK_REGEX = /\\embed\{newLine\}\[\]/g;
const NEWLINE_LATEX = '\\newline ';

// stable hook for 'is this node inside a prompt' checks - a class rather than an id,
// so it stays valid when a page renders more than one prompt
const PROMPT_CLASS = 'preview-prompt';

export class PreviewPrompt extends Component {
  static propTypes = {
    prompt: PropTypes.string,
    tagName: PropTypes.string,
    className: PropTypes.string,
    onClick: PropTypes.func,
    defaultClassName: PropTypes.string,
    autoplayAudioEnabled: PropTypes.bool,
    /** Set by the item player when the toolkit holds autoplay; it outranks `autoplayAudioEnabled`. */
    autoplayAudioHeld: PropTypes.bool,
    customAudioButton: PropTypes.shape({
      playImage: PropTypes.string,
      pauseImage: PropTypes.string,
    }),
    /** The item language, which the custom audio button's accessible name follows. */
    language: PropTypes.string,
  };

  static defaultProps = {
    onClick: () => {},
  };

  promptRef = React.createRef();

  // instance fields because parsedText runs on every render and the ids must not change
  audioId = createUniqueId(AUDIO_CLASS);
  playButtonId = createUniqueId(PLAY_BUTTON_CLASS);

  parsedText: any = (text) => {
    const { customAudioButton } = this.props;
    const autoplay = autoplayAudioOn(this.props);
    const div = document.createElement('div');
    // A detached div still loads its images and fires their handlers, so the prompt is
    // sanitized before it is parsed here.
    div.innerHTML = sanitizeModelHtml(text);

    const audio = div.querySelector('audio');
    if (audio) {
      // Audio the model declares without a source keeps none, so completion does not wait on it.
      const src = audio.getAttribute('src');
      if (src) {
        const source = document.createElement('source');

        source.setAttribute('type', 'audio/mp3');
        source.setAttribute('src', src);

        audio.removeAttribute('src');
        audio.appendChild(source);
      }
      let playedByLink = false;
      // A link in the prompt that plays this audio names it by its authored id, which the
      // generated one replaces, so the link follows it.
      if (audio.id) {
        for (const link of div.querySelectorAll(`[${PLAY_AUDIO_ATTR}]`)) {
          if (link.getAttribute(PLAY_AUDIO_ATTR) !== audio.id) continue;
          link.setAttribute(PLAY_AUDIO_ATTR, this.audioId);
          playedByLink = true;
        }
      }
      audio.id = this.audioId;
      audio.classList.add(AUDIO_CLASS);

      // With autoplay off or held, an audio with no play control of its own is started from its
      // native controls.
      if (!autoplay && !customAudioButton && !playedByLink) audio.setAttribute('controls', '');

      if (customAudioButton) {
        audio.style.display = 'none';

        // A native button gives the control its role, a tab stop and Enter/Space activation.
        const playButton = document.createElement('button');
        playButton.setAttribute('type', 'button');
        playButton.id = this.playButtonId;
        playButton.className = PLAY_BUTTON_CLASS;

        Object.assign(playButton.style, {
          cursor: 'pointer',
          display: 'block',
          width: '128px',
          height: '128px',
          // reset the UA button styles the div never had; the class rule resets the margin
          padding: '0',
          font: 'inherit',
          // pauseImage is the playing state. Only autoplay starts in it - with
          // autoplay off the audio is paused, so the button has to show
          // playImage or it advertises a state the audio is not in.
          backgroundImage: `url(${autoplay ? customAudioButton.pauseImage : customAudioButton.playImage})`,
          backgroundSize: 'cover',
          borderRadius: '50%',
          border: '1px solid #326295',
        });

        audio.parentNode.insertBefore(playButton, audio);
      }
    }

    return div.innerHTML;
  };

  /**
   * Names the custom audio button on the live node. The name stays out of `parsedText`: a
   * catalog landing after the first render would change the prompt's HTML, and React would
   * replace the prompt, audio included, mid-playback.
   */
  labelPlayButton = () => {
    const playButton = this.promptRef.current?.querySelector(`.${PLAY_BUTTON_CLASS}`);
    playButton?.setAttribute(
      'aria-label',
      catalogs.forLocale(this.props.language, this.labelPlayButton).t('playAudio')
    );
  };

  addCustomAudioButtonControls() {
    const { customAudioButton } = this.props;
    const root = this.promptRef.current;
    const playButton = root?.querySelector(`.${PLAY_BUTTON_CLASS}`);
    const audio = root?.querySelector(`.${AUDIO_CLASS}`);

    if (autoplayAudioOn(this.props) && audio) {
      audio
        .play()
        .then(() => {
          if (playButton && customAudioButton) {
            audio.addEventListener('ended', handleAudioEnded);
          }
        })
        .catch((error) => {
          // Autoplay blocked (Safari/Firefox until the page has been
          // interacted with). The audio is paused, so drop the button back to
          // the idle image - clicking it is now the only way to start.
          if (playButton && customAudioButton) {
            playButton.style.backgroundImage = `url(${customAudioButton.playImage})`;
          }
          console.error('Error playing audio', error);
        });
    }

    if (!playButton || !audio || !customAudioButton) return;

    const handlePlayClick = () => {
      // if already playing, don't play again
      if (!audio.paused) return;

      audio.play();
    };

    const handleAudioEnded = () => {
      playButton.style.backgroundImage = `url(${customAudioButton.playImage})`;
    };

    const handleAudioPlay = () => {
      Object.assign(playButton.style, {
        backgroundImage: `url(${customAudioButton.pauseImage})`,
        border: '1px solid #ccc',
      });
    };

    const handleAudioPause = () => {
      Object.assign(playButton.style, {
        backgroundImage: `url(${customAudioButton.playImage})`,
        border: '1px solid #326295',
      });
    };

    playButton.addEventListener('click', handlePlayClick);
    audio.addEventListener('play', handleAudioPlay);
    audio.addEventListener('pause', handleAudioPause);
    audio.addEventListener('ended', handleAudioEnded);

    // store the elements and handlers so unmount removes exactly what was attached
    this._playButton = playButton;
    this._audio = audio;
    this._handlePlayClick = handlePlayClick;
    this._handleAudioPlay = handleAudioPlay;
    this._handleAudioPause = handleAudioPause;
    this._handleAudioEnded = handleAudioEnded;
  }

  removeCustomAudioButtonListeners() {
    const playButton = this._playButton;
    const audio = this._audio;

    if (!playButton || !audio) return;

    // remove event listeners using stored references
    playButton.removeEventListener('click', this._handlePlayClick);
    audio.removeEventListener('play', this._handleAudioPlay);
    audio.removeEventListener('pause', this._handleAudioPause);
    audio.removeEventListener('ended', this._handleAudioEnded);
  }

  componentDidMount() {
    this.alignImages();
    this.labelPlayButton();
    this.addCustomAudioButtonControls();
    this.setupMathRendering();
  }

  componentDidUpdate(prevProps) {
    this.alignImages();
    this.labelPlayButton();

    if (prevProps.prompt !== this.props.prompt) {
      this.renderMathContent();
    }
  }

  componentWillUnmount() {
    this.removeCustomAudioButtonListeners();
  }

  setupMathRendering() {
    this.renderMathContent();
  }

  renderMathContent() {
    const container = this.promptRef.current;
    if (container && typeof renderMath === 'function') {
      renderMath(container);
    }
  }

  alignImages() {
    const previewPrompt = this.promptRef.current;

    if (!previewPrompt) {
      return;
    }

    const images = previewPrompt.getElementsByTagName('img');

    if (images && images.length) {
      for (let image of images) {
        if (image.attributes && image.attributes.alignment && image.attributes.alignment.value) {
          const alignment = image.attributes.alignment.value;
          const justifyContent =
            alignment === 'center' ? 'center' : alignment === 'right' ? 'flex-end' : 'flex-start';

          const parentNode = image.parentElement;

          if (
            parentNode.tagName === 'DIV' &&
            parentNode.style.display === 'flex' &&
            parentNode.style.width === '100%'
          ) {
            parentNode.style.justifyContent = justifyContent;
          } else {
            const div = document.createElement('div');
            div.style.display = 'flex';
            div.style.width = '100%';
            div.style.justifyContent = justifyContent;

            const copyImage = image.cloneNode(true);
            div.appendChild(copyImage);
            parentNode.replaceChild(div, image);
          }
        }
      }
    }
  }

  render() {
    const { prompt, tagName, className, onClick, defaultClassName } = this.props;
    // legend tag was added once with accessibility tasks, we need extra style to make it work with images alignment
    const legendClass = tagName === 'legend' ? 'legend' : '';
    const customClasses = `${className || ''} ${defaultClassName || ''} ${legendClass} ${PROMPT_CLASS}`.trim();
    // A choice label is a flex column, where bare text needs a span to show read-aloud highlights.
    const isFlexLabel = customClasses.split(/\s+/).includes('prompt-label');
    const labelText = (html: string) =>
      isFlexLabel ? wrapBareFlexText(html, 'prompt-label-text') : html;

    return (
      <StyledPromptContainer
        as={tagName || 'div'}
        ref={this.promptRef}
        onClick={onClick}
        className={customClasses}
        tagName={tagName}
        dangerouslySetInnerHTML={{
          __html: labelText(this.parsedText(prompt || '').replace(NEWLINE_BLOCK_REGEX, NEWLINE_LATEX)),
        }}
      />
    );
  }
}

export default PreviewPrompt;
