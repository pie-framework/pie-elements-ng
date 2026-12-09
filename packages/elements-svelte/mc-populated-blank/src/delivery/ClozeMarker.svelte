<script lang="ts">
import { sanitizeModelHtml, wrapBareFlexText } from '@pie-element/shared-utils';
import { catalogs } from '../i18n/index.js';

interface DisplayChoice {
  imageUrl?: string;
  imageAlt?: string;
  labelHtml?: string;
}

let {
  choiceMode = 'text',
  choices = [],
  displayChoice = undefined,
  displayChoiceLabelHtml = '',
  isStandalone = false,
  blankWidth,
  blankBorderWidth,
  ariaLabel,
  language,
}: {
  choiceMode?: 'text' | 'image';
  choices?: DisplayChoice[];
  displayChoice?: DisplayChoice;
  displayChoiceLabelHtml?: string;
  isStandalone?: boolean;
  blankWidth: string;
  blankBorderWidth: string;
  ariaLabel: string;
  language?: string;
} = $props();

/** `language` is the chrome language, resident before this renders. */
const i18n = $derived(catalogs.forLocale(language));

const isImage = (c: DisplayChoice | undefined) => choiceMode === 'image' && !!c?.imageUrl;
const sizers = $derived(choices.filter((c) => isImage(c) || !!c?.labelHtml));
const HIDDEN_FROM_SPEECH = '[aria-hidden="true"], script, style, template, noscript';
const VISUALLY_HIDDEN = '.sr-only, .visually-hidden';

/**
 * Whether read-aloud has text to speak in `html`. It speaks no image, nothing
 * `aria-hidden`, and screen-reader-only text only in place of an `aria-hidden`
 * sibling that shows it.
 */
const speaksText = (html: string): boolean => {
  if (typeof document === 'undefined') return html.trim() !== '';
  const template = document.createElement('template');
  template.innerHTML = sanitizeModelHtml(html);
  const content = template.content;
  const isShownCounterpart = (el: Element | null) =>
    el?.getAttribute('aria-hidden') === 'true' && !!el.textContent?.trim();
  for (const el of Array.from(content.querySelectorAll(VISUALLY_HIDDEN))) {
    if (
      !isShownCounterpart(el.previousElementSibling) &&
      !isShownCounterpart(el.nextElementSibling)
    ) {
      el.remove();
    }
  }
  for (const el of Array.from(content.querySelectorAll(HIDDEN_FROM_SPEECH))) el.remove();
  return !!content.textContent?.trim();
};

/** Text read-aloud can speak: none for an image, or a label holding only an `<img>`. */
const hasSpokenText = $derived(!isImage(displayChoice) && speaksText(displayChoiceLabelHtml));

/** Read-aloud pauses here while the blank holds no text to speak. */
const SILENT_BLANK_TTS_BREAK_MS = 600;
</script>

<span
  class={`cloze-marker pie-blank-slot ${isStandalone ? 'cloze-marker-standalone pie-blank-slot-standalone' : ''}`}
  style={`width:${blankWidth};border-bottom-width:${blankBorderWidth};`}
  role="status"
  aria-live="polite"
  aria-atomic="true"
  aria-label={ariaLabel}
  data-tts-break-ms={hasSpokenText ? undefined : SILENT_BLANK_TTS_BREAK_MS}
>
  {#if isImage(displayChoice)}
    <img
      src={displayChoice?.imageUrl}
      alt={displayChoice?.imageAlt || i18n.t('selectedAnswerImage')}
      class="cloze-marker-image pie-blank-image"
      style="max-width:var(--mpb-choice-image-max-width, 9.375rem);max-height:var(--mpb-choice-image-max-height, 9.375rem);"
    />
  {:else if displayChoiceLabelHtml}
    <span class="cloze-marker-value pie-blank-value">{@html wrapBareFlexText(sanitizeModelHtml(displayChoiceLabelHtml), 'cloze-marker-value-text')}</span>
  {:else}
    <span class="cloze-marker-empty">
      <span aria-hidden="true">&nbsp;</span>
      <span class="sr-only">{i18n.t('emptyBlank')}</span>
    </span>
  {/if}
  {#if sizers.length}
    <span class="cloze-marker-sizers pie-blank-sizers" aria-hidden="true">
      {#each sizers as c}
        {#if isImage(c)}
          <img
            src={c.imageUrl}
            alt=""
            class="cloze-marker-image pie-blank-image"
            style="max-width:var(--mpb-choice-image-max-width, 9.375rem);max-height:var(--mpb-choice-image-max-height, 9.375rem);"
          />
        {:else}
          <span class="cloze-marker-value pie-blank-value">{@html wrapBareFlexText(sanitizeModelHtml(c.labelHtml || ''), 'cloze-marker-value-text')}</span>
        {/if}
      {/each}
    </span>
  {/if}
</span>

<style>
  /* The underline width comes from the inline style (layoutLimits); the colour
     follows the text. The answer and a hidden copy of every choice share one grid
     cell, so the blank holds the largest choice's box from the start and nothing
     around it moves on selection; the copies keep the empty placeholder's 4ch
     minimum too. The answer comes first: it gives the blank its baseline. The
     minmax(0, 1fr) tracks keep a fixed-size blank at its size, so an answer
     taller than it overflows evenly, as in a flex box (sel-r1-base.css). */
  .cloze-marker {
    display: inline-grid;
    grid-template-columns: minmax(0, 1fr);
    grid-template-rows: minmax(0, 1fr);
    align-items: center;
    justify-items: center;
    text-align: center;
    vertical-align: baseline;
    padding-inline: 0.5rem;
    border-bottom: 2px solid currentColor;
  }

  .cloze-marker:focus-within {
    outline: 2px solid var(--mpb-focus-ring, #1565c0);
    outline-offset: 2px;
  }

  /* :global, because a host may wrap an answer image in its own element. */
  .cloze-marker > :global(*),
  .cloze-marker-sizers > :global(*) {
    grid-area: 1 / 1;
  }

  .cloze-marker-sizers {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    justify-items: center;
    align-self: stretch;
    justify-self: stretch;
    min-width: 4ch;
    visibility: hidden;
    pointer-events: none;
  }

  .cloze-marker-standalone {
    width: var(--mpb-blank-standalone-width, 7rem);
  }

  .cloze-marker-image {
    object-fit: contain;
  }

  .cloze-marker-empty {
    display: inline-block;
    min-width: 4ch;
  }

  .cloze-marker-value {
    width: 100%;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    text-align: center;
  }

  .cloze-marker-value :global(p) {
    margin: 0;
  }

  /* Same 150x150 content-element constraint as ChoiceRow.svelte's .choice-html
     img — the selected choice's raw labelHtml can carry an embedded <img> here
     too, regardless of customType. See CONTOOL-3159. */
  .cloze-marker-value :global(img) {
    width: 150px;
    height: 150px;
  }

  .sr-only {
    position: absolute;
    width: 1px;
    height: 1px;
    padding: 0;
    margin: -1px;
    overflow: hidden;
    clip: rect(0, 0, 0, 0);
    white-space: nowrap;
    border: 0;
  }
</style>
