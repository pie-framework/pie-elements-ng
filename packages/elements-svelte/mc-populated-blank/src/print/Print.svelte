<svelte:options
  customElement={{
    shadow: 'none',
    props: {
      model: { type: 'Object' },
      options: { type: 'Object' },
    },
  }}
/>

<script lang="ts">
import { contentLanguage } from '@pie-element/shared-controller-utils';
import {
  chromeLanguageAttributes as servedLanguageAttributes,
  stampOwnLanguage,
  subscribeInterfaceLocale,
} from '@pie-element/shared-i18n';
import { sanitizeModelHtml } from '@pie-element/shared-utils';
import McPopulatedBlank from '../delivery/McPopulatedBlank.svelte';
import { catalogs } from '../i18n/index.js';
import { residentLanguage } from '../delivery/resident-language.svelte.js';
import { preparePrint, type PrintView } from './preparePrint';

let { model = null, options = null }: { model?: any; options?: any } = $props();

let view = $state<PrintView | null>(null);

$effect(() => {
  const question = model;
  const role = options?.role;
  if (!question) {
    view = null;
    return;
  }
  let current = true;
  preparePrint(question, role).then((next) => {
    if (current) view = next;
  });
  return () => {
    current = false;
  };
});

// The locale a player publishes, once one answers; until then the chrome follows the item's
// declared language, as in delivery.
let interfaceLocale = $state<string | undefined>(undefined);
$effect(() =>
  subscribeInterfaceLocale($host(), (value) => {
    // A cleared locale falls back to the declared language.
    interfaceLocale = value?.locale || undefined;
  })
);

// The host carries the content language: the declared one (`language`, else the `locale` the
// controller folds into it), else the host's `env.locale`.
$effect(() => {
  const host = $host();
  const declared = model ? { language: model.language || model.locale } : null;
  stampOwnLanguage(host, declared ? contentLanguage(declared, options?.env) : undefined);
  // Gives the host back the page's `lang` and `dir` before the next item's, and when it leaves.
  return () => stampOwnLanguage(host, null);
});

// The chrome renders once its catalogs are resident.
const language = residentLanguage(() =>
  view ? interfaceLocale || (view.model.language as string | undefined) || undefined : null
);
const i18n = $derived(catalogs.forLocale(language.current));
const chromeLanguageAttributes = $derived(servedLanguageAttributes(i18n, language.current));
const t = (key: 'printAudio' | 'printTranscript') => i18n.t(key);
</script>

{#if view && language.current !== null}
  <div class="mpb-print">
    {#if view.teacherInstructions}
      <div class="mpb-print-block mpb-print-teacher-instructions">{@html sanitizeModelHtml(view.teacherInstructions)}</div>
    {/if}

    {#if view.audioUrl || view.audioTranscript}
      <div class="mpb-print-block mpb-print-audio">
        {#if view.audioUrl}
          <div><strong {...chromeLanguageAttributes}>{t('printAudio')}</strong> {view.audioUrl}</div>
        {/if}
        {#if view.audioTranscript}
          <div><strong {...chromeLanguageAttributes}>{t('printTranscript')}</strong> {view.audioTranscript}</div>
        {/if}
      </div>
    {/if}

    <McPopulatedBlank model={view.model} session={view.session} {interfaceLocale} />
  </div>
{/if}

<style>
  /* Inset to line up with the delivery root's padding. */
  .mpb-print-block {
    padding: 0 1rem;
    margin: 1rem 0;
  }

  .mpb-print-teacher-instructions :global(p) {
    margin: 0.5em 0;
  }

  .mpb-print-audio {
    font-size: 0.875rem;
    line-height: 1.25rem;
  }
</style>
