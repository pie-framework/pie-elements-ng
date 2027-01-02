<script lang="ts">
import { sanitizeModelHtml } from '@pie-element/shared-utils';
import { catalogs } from '../i18n/index.js';
import { choiceContent } from './choiceContent.js';

interface Choice {
  id: string;
  labelHtml?: string;
  imageUrl?: string;
  imageAlt?: string;
}

let {
  choice,
  choiceMode = 'text',
  isHorizontal = false,
  isSelected = false,
  isDisabled = false,
  correctness = undefined,
  isEvaluateMode = false,
  instanceId,
  radioGroupName,
  language,
  readsMarkedHiddenText = false,
}: {
  choice: Choice;
  choiceMode?: 'text' | 'image';
  isHorizontal?: boolean;
  isSelected?: boolean;
  isDisabled?: boolean;
  correctness?: 'correct' | 'incorrect' | undefined;
  isEvaluateMode?: boolean;
  instanceId: string;
  radioGroupName: string;
  language?: string;
  /** Whether the player's read-aloud reads the label when it is hidden from screen readers. */
  readsMarkedHiddenText?: boolean;
} = $props();

/** `language` is the chrome language, resident before this renders. */
const i18n = $derived(catalogs.forLocale(language));

const showsImage = $derived(choiceMode === 'image' && !!choice.imageUrl);
const imageAlt = $derived(choice.imageAlt || i18n.t('choiceImage', { id: choice.id }));
const label = $derived(choiceContent(choice.labelHtml ?? '', readsMarkedHiddenText));
const radioName = $derived(showsImage ? imageAlt : label.name);
</script>

<div
  class={`choice-row pie-choice ${isHorizontal ? 'choice-row-horizontal pie-choice-horizontal' : ''} ${isSelected ? 'is-selected pie-choice-selected' : ''} ${correctness ? `choice-${correctness} pie-choice-${correctness}` : ''}`}
  style="gap:var(--mpb-choice-row-gap, 0.5rem);"
>
  {#if isHorizontal}
    <label
      for={`${instanceId}-opt-${choice.id}`}
      class="choice-tile pie-choice-tile"
    >
      <span class="choice-tile-content pie-choice-tile-content">
        {#if showsImage}
          <img
            src={choice.imageUrl}
            alt={imageAlt}
            aria-hidden="true"
            class="choice-image pie-choice-image"
            style="max-width:min(100%, var(--mpb-choice-image-max-width, 9.375rem));max-height:var(--mpb-choice-image-max-height, 9.375rem);"
          />
        {:else}
          <span class="choice-html pie-choice-label">{@html sanitizeModelHtml(label.html)}</span>
        {/if}
      </span>
      <input
        type="radio"
        name={radioGroupName}
        id={`${instanceId}-opt-${choice.id}`}
        value={choice.id}
        aria-label={radioName}
        checked={isSelected}
        disabled={isDisabled}
        class="choice-radio-bottom pie-choice-radio pie-choice-radio-bottom"
      />
    </label>
  {:else}
    <input
      type="radio"
      name={radioGroupName}
      id={`${instanceId}-opt-${choice.id}`}
      value={choice.id}
      aria-label={radioName}
      checked={isSelected}
      disabled={isDisabled}
      class="choice-radio-inline pie-choice-radio pie-choice-radio-inline"
    />
    <label for={`${instanceId}-opt-${choice.id}`} class="choice-label-wrap pie-choice-label-wrap">
      {#if showsImage}
        <img
          src={choice.imageUrl}
          alt={imageAlt}
          aria-hidden="true"
          class="choice-image pie-choice-image"
          style="max-height:var(--mpb-choice-image-max-height, 5rem);"
        />
      {:else}
        <span class="choice-html pie-choice-label">{@html sanitizeModelHtml(label.html)}</span>
      {/if}
    </label>
  {/if}
  {#if isEvaluateMode && correctness}
    <span
      class={`pie-choice-feedback-badge ${correctness === 'correct' ? 'pie-choice-feedback-correct' : 'pie-choice-feedback-incorrect'}`}
      aria-hidden="true"
    >
      {correctness === 'correct' ? '✓' : '✕'}
    </span>
  {/if}
</div>

<style>
  .choice-row {
    display: flex;
    align-items: flex-start;
  }

  .choice-row-horizontal {
    flex-direction: column;
    align-items: center;
    width: min(var(--mpb-choice-width-px, 170px), var(--mpb-choice-width-vw, 30vw));
    min-height: var(--mpb-choice-tile-min-height, 11rem);
    gap: 0;
  }

  .choice-tile {
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    align-items: center;
    width: 100%;
    min-height: var(--mpb-choice-tile-min-height, 11rem);
    padding: 0.8rem 0.65rem 0.5rem;
    border-radius: 8px;
    background: transparent;
    transition: background-color 120ms ease-in-out;
    cursor: pointer;
    text-align: center;
  }

  /* A grid track gives the content's child the tile's width, where a flex box sized it to
     its content. A host's image wrapper (pie-players' .pie-image-scroll) then fills the
     tile, so an SVG with a viewBox and no width or height takes the tile's width instead
     of collapsing to 0×0; and an image capped at 100% never overflows the wrapper into a
     scroll bar. The image's auto margins centre it and keep a smaller one at its own size. */
  .choice-tile-content {
    width: 100%;
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    align-items: center;
    justify-items: center;
    min-height: var(--mpb-choice-content-min-height, 7.5rem);
  }

  .choice-tile-content > :global(*) {
    justify-self: stretch;
    max-width: 100%;
  }

  .choice-image {
    display: block;
    margin-inline: auto;
    object-fit: contain;
  }

  .choice-label-wrap {
    flex: 1 1 0%;
    cursor: pointer;
  }

  /* Every background painted here carries its own text colour: a variant that
     pins a light surface (the CQT sheets' #fcfcd3) would otherwise sit under
     the scheme's text colour, which is near-white in a dark scheme. A choice
     token a host or a colour scheme sets wins over the --mpb-choice-* hooks a
     variant sets, and those over the element's own. A variant's text colour
     pairs with its fill, so it applies only while no theme sets the fill:
     --mpb-hover-fill-set and --mpb-selected-fill-set hold the page ink while
     the fill token is set and are unset otherwise, since a var() with no
     fallback leaves a custom property unset when its token is.
     Each state paints the theme's fill, text colour and outline for it: hover
     dashed, selected solid, as under forced colours. Hover is for a hovering
     pointer only, so a tap leaves none behind, and skips a choice that cannot be
     picked or is scored.
     A state element holds its fill in --mpb-choice-state-fill, which the content
     below reads. One with the radio inside it sets --mpb-choice-radio-surface
     and --mpb-choice-focus-band for the radio's ring. */
  .pie-choice {
    --mpb-page: var(--pie-background, transparent);
    --mpb-page-ink: var(--pie-text, currentColor);
    --mpb-hover-fill-set: color-mix(in srgb, var(--mpb-page-ink) 100%, var(--pie-choice-hover-bg));
    --mpb-selected-fill-set: color-mix(in srgb, var(--mpb-page-ink) 100%, var(--pie-choice-selected-bg));
  }

  @media (hover: hover) {
    .choice-row-horizontal:hover:not(.is-selected, .choice-correct, .choice-incorrect) .choice-tile {
      --mpb-choice-state-fill: var(--pie-choice-hover-bg, var(--mpb-choice-hover-bg, var(--pie-background-dark, #ecedf1)));
      --mpb-choice-radio-surface: var(--mpb-page);
      --mpb-choice-focus-band: currentColor;
      background: var(--mpb-choice-state-fill);
      color: var(--pie-choice-hover-color, var(--mpb-hover-fill-set, var(--mpb-choice-hover-color, var(--pie-text, currentColor))));
      outline: 2px dashed var(--pie-choice-hover-outline, transparent);
      outline-offset: -2px;
    }

    /* :where() keeps this below the vic sheets' row rules whatever the sheet order. */
    .pie-choice:not(.pie-choice-horizontal):hover:where(:not(.is-selected)) .pie-choice-label-wrap {
      --mpb-choice-state-fill: var(--pie-choice-hover-bg, var(--pie-background-dark, #ecedf1));
      background: var(--mpb-choice-state-fill);
      color: var(--pie-choice-hover-color, var(--pie-text));
    }

    /* Around the whole row, as the selected outline is. */
    .pie-choice:not(.pie-choice-horizontal):hover:not(.is-selected) {
      outline: 2px dashed var(--pie-choice-hover-outline, transparent);
      outline-offset: 2px;
    }

    /* A rule of its own, so a browser without :has() keeps the hover above. */
    .choice-row-horizontal:hover:not(.is-selected, .choice-correct, .choice-incorrect):has(input:disabled) .choice-tile,
    .pie-choice:not(.pie-choice-horizontal):hover:not(.is-selected):has(input:disabled) .pie-choice-label-wrap {
      --mpb-choice-state-fill: var(--mpb-page);
      background: transparent;
      color: inherit;
      outline: none;
    }

    .pie-choice:not(.pie-choice-horizontal):hover:not(.is-selected):has(input:disabled) {
      outline: none;
    }
  }

  /* A scored tile keeps its correctness fill, the missed correct answer too. */
  .pie-choice-horizontal:not(.is-selected, .choice-correct, .choice-incorrect):not(:hover) .pie-choice-tile {
    background: transparent;
  }

  /* A scored selected tile takes its correctness fill from the later rules. */
  .choice-row-horizontal.is-selected .choice-tile {
    --mpb-choice-state-fill: var(--pie-choice-selected-bg, var(--mpb-choice-selected-bg, color-mix(in srgb, var(--pie-text, #000) 12%, var(--pie-background, #fff))));
    --mpb-choice-radio-surface: var(--mpb-page);
    --mpb-choice-focus-band: currentColor;
    background: var(--mpb-choice-state-fill);
    color: var(--pie-choice-selected-color, var(--mpb-selected-fill-set, var(--mpb-choice-selected-color, var(--pie-text, currentColor))));
    box-shadow: inset 0 0 0 2px var(--pie-choice-selected-outline, transparent);
  }

  .pie-choice:not(.pie-choice-horizontal):not(.is-selected):not(:hover) .pie-choice-label-wrap {
    background: transparent;
  }

  .pie-choice:not(.pie-choice-horizontal).is-selected .pie-choice-label-wrap {
    --mpb-choice-state-fill: var(--pie-choice-selected-bg, color-mix(in srgb, var(--pie-text, #000) 12%, var(--pie-background, #fff)));
    background: var(--mpb-choice-state-fill);
    color: var(--pie-choice-selected-color, var(--pie-text));
    border-radius: 6px;
  }

  /* A row's label has no padding, so its selected outline frames the whole row,
     radio included, and sits outside it, clear of the answer text. */
  .pie-choice:not(.pie-choice-horizontal).is-selected {
    outline: 2px solid var(--pie-choice-selected-outline, transparent);
    outline-offset: 2px;
  }

  /* Content in a state reads the state's colours as its own: its ink tokens,
     emphasis and annotation underline follow the state's text colour and its
     page tokens the state's fill, as pie-players inverts content inside an
     authored shade, so a rule or a page-coloured box inside the answer holds
     on an inverted fill. Images,
     tables and inline drawings carry colours no token reaches, so each keeps
     the page's surface and ink, and an image the backing it takes on a dark
     page. The page is captured on the row, outside the content, so the swap
     reads it without a cycle. MathJax output follows the text colour. */
  @media (hover: hover) {
    .choice-row-horizontal:hover:not(.is-selected, .choice-correct, .choice-incorrect) .pie-choice-label,
    .pie-choice:not(.pie-choice-horizontal):hover:not(.is-selected) .pie-choice-label {
      --pie-text: currentColor;
      --pie-black: currentColor;
      --pie-border: currentColor;
      --pie-content-emphasis: currentColor;
      --pie-annotation-underline: currentColor;
      --pie-annotation-underline-dark: currentColor;
      --pie-annotation-highlight-color: var(--mpb-page-ink);
      --pie-background: var(--mpb-choice-state-fill);
      --pie-white: var(--mpb-choice-state-fill);
    }

    .choice-row-horizontal:hover:not(.is-selected, .choice-correct, .choice-incorrect) .pie-choice-label :global(:is(table, svg:not(mjx-container svg))),
    .pie-choice:not(.pie-choice-horizontal):hover:not(.is-selected) .pie-choice-label :global(:is(table, svg:not(mjx-container svg))) {
      --pie-background: var(--mpb-page);
      --pie-white: var(--mpb-page);
      background-color: var(--mpb-page);
      color: var(--mpb-page-ink);
    }

    .choice-row-horizontal:hover:not(.is-selected, .choice-correct, .choice-incorrect) .pie-choice-image,
    .choice-row-horizontal:hover:not(.is-selected, .choice-correct, .choice-incorrect) .pie-choice-label :global(img),
    .pie-choice:not(.pie-choice-horizontal):hover:not(.is-selected) .pie-choice-image,
    .pie-choice:not(.pie-choice-horizontal):hover:not(.is-selected) .pie-choice-label :global(img) {
      background-color: light-dark(var(--mpb-page), #fff);
      color: light-dark(var(--mpb-page-ink), Canvas);
    }

    :global([data-color-scheme]) .choice-row-horizontal:hover:not(.is-selected, .choice-correct, .choice-incorrect) .pie-choice-label :global(img[data-pie-authored-fill]),
    :global([data-color-scheme]) .pie-choice:not(.pie-choice-horizontal):hover:not(.is-selected) .pie-choice-label :global(img[data-pie-authored-fill]) {
      background-color: light-dark(var(--mpb-page), #fff) !important;
      color: light-dark(var(--mpb-page-ink), Canvas) !important;
    }
  }

  .pie-choice.is-selected .pie-choice-label {
    --pie-text: currentColor;
    --pie-black: currentColor;
    --pie-border: currentColor;
    --pie-content-emphasis: currentColor;
    --pie-annotation-underline: currentColor;
    --pie-annotation-underline-dark: currentColor;
    --pie-annotation-highlight-color: var(--mpb-page-ink);
    --pie-background: var(--mpb-choice-state-fill);
    --pie-white: var(--mpb-choice-state-fill);
  }

  .pie-choice.is-selected .pie-choice-label :global(:is(table, svg:not(mjx-container svg))) {
    --pie-background: var(--mpb-page);
    --pie-white: var(--mpb-page);
    background-color: var(--mpb-page);
    color: var(--mpb-page-ink);
  }

  .pie-choice.is-selected .pie-choice-image,
  .pie-choice.is-selected .pie-choice-label :global(img) {
    background-color: light-dark(var(--mpb-page), #fff);
    color: light-dark(var(--mpb-page-ink), Canvas);
  }

  /* Under a scheme pie-theme drops or inverts an image's authored fill with
     !important, for the page around it. In a state the page is the state's
     fill, so the image keeps the page's backing instead. */
  :global([data-color-scheme]) .pie-choice.is-selected .pie-choice-label :global(img[data-pie-authored-fill]) {
    background-color: light-dark(var(--mpb-page), #fff) !important;
    color: light-dark(var(--mpb-page-ink), Canvas) !important;
  }

  /* The radio keeps a page-coloured surface of its own in a state that fills
     behind it, so it holds its contrast on the fill. Its keyboard ring keeps a
     band inside it in the state's text colour, which holds on the state's fill
     where the ring alone may not. Outside a state the band is transparent. */
  .pie-choice-radio {
    color: inherit;
    border-radius: 50%;
    box-shadow: 0 0 0 2px var(--mpb-choice-radio-surface, transparent);
  }

  .pie-choice-radio:focus-visible {
    outline: 2px solid var(--pie-focus-keyboard-outline, var(--pie-focus-outline, var(--pie-button-focus-outline, var(--pie-focus-checked-border, #1565c0))));
    outline-offset: 4px;
    box-shadow:
      0 0 0 2px var(--mpb-choice-radio-surface, transparent),
      0 0 0 4px var(--mpb-choice-focus-band, transparent);
  }

  /* Forced colours repaint the fills, so both states are restated as
     system-colour outlines. */
  @media (hover: hover) and (forced-colors: active) {
    .choice-row-horizontal:hover:not(.is-selected, .choice-correct, .choice-incorrect) .choice-tile {
      outline: 2px dashed CanvasText;
      outline-offset: -2px;
    }

    .pie-choice:not(.pie-choice-horizontal):hover:not(.is-selected) {
      outline: 2px dashed CanvasText;
      outline-offset: 2px;
    }

    .choice-row-horizontal:hover:not(.is-selected):has(input:disabled) .choice-tile,
    .pie-choice:not(.pie-choice-horizontal):hover:not(.is-selected):has(input:disabled) {
      outline: none;
    }
  }

  @media (forced-colors: active) {
    .choice-row-horizontal.is-selected .choice-tile {
      outline: 3px solid Highlight;
      outline-offset: -3px;
    }

    .pie-choice:not(.pie-choice-horizontal).is-selected {
      outline: 3px solid Highlight;
      outline-offset: 2px;
    }
  }

  .pie-choice.choice-correct {
    border-left: 3px solid var(--pie-correct-tertiary, #0ea449);
  }

  .pie-choice.choice-incorrect {
    border-left: 3px solid var(--pie-incorrect-icon, #bf0d00);
  }

  .pie-choice-horizontal.choice-correct .choice-tile {
    --mpb-choice-state-fill: var(--pie-correct-secondary, #e8f5e9);
    background: var(--mpb-choice-state-fill);
    color: var(--pie-text);
  }

  .pie-choice-horizontal.choice-incorrect .choice-tile {
    --mpb-choice-state-fill: var(--pie-incorrect-secondary, #ffebee);
    background: var(--mpb-choice-state-fill);
    color: var(--pie-text);
  }

  .pie-choice-feedback-badge {
    margin-left: auto;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 1.1rem;
    height: 1.1rem;
    border-radius: 9999px;
    font-size: 0.72rem;
    line-height: 1;
    font-weight: 700;
    color: var(--pie-background, #ffffff);
  }

  .pie-choice-feedback-correct {
    background: var(--pie-correct-icon, #087d38);
  }

  .pie-choice-feedback-incorrect {
    background: var(--pie-incorrect-icon, #bf0d00);
  }

  .choice-row-horizontal :global(p) {
    margin: 0;
    text-align: center;
  }

  .choice-html :global(p) {
    margin: 0;
  }

  .choice-html {
    width: 100%;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    text-align: center;
  }

  /* Choices carrying raw <img> markup in labelHtml (rather than the dedicated
     imageUrl/imageAlt fields) render unconstrained at their authored size
     otherwise — 3rd-party/CQT-sourced content is typically authored well above
     the platform's 150x150 content-element spec. Applies regardless of
     customType, unlike the r1-CQT-specific cqt-css overlays. See CONTOOL-3159. */
  .choice-html :global(img) {
    width: 150px;
    height: 150px;
  }

  /* Only the top margin is spaced; the browser's own radio side margins would
     otherwise offset the control from its label (the demo app's preflight zeroed them).
     24px is the WCAG 2.5.8 minimum target size; the native radio scales its circle to the box. */
  .choice-radio-bottom {
    margin: var(--mpb-horizontal-choice-radio-top-margin, 0.5rem) 0 0;
    padding: var(--mpb-choice-radio-padding, 0px);
    width: 24px;
    height: 24px;
  }

  .choice-radio-inline {
    margin: var(--mpb-horizontal-choice-radio-top-margin, 0.5rem) 0 0;
    width: 24px;
    height: 24px;
    flex-shrink: 0;
  }
</style>
