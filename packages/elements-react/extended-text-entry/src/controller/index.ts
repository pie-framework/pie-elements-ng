import { debug } from '@pie-element/shared-vendor';
import { contentLanguage, messageKey } from '@pie-element/shared-controller-utils';
import { getFeedback, type FeedbackConfig } from '@pie-element/shared-feedback';
import type { ExtraCSSRules, PieEnvironment } from '@pie-element/shared-types';
import defaults from './defaults.js';
import type {
  ExtendedTextEntryConfiguration,
  ExtendedTextEntryDimensions,
  ExtendedTextEntryModel,
  ExtendedTextEntrySession,
  PredefinedAnnotation,
} from '../types.js';

const log = debug('@pie-element:extended-text-entry:controller');

/** The shipped default feedback, in English; delivery renders it from its catalog key. */
const SUBMITTED_FEEDBACK = 'Your answer has been submitted';

/** The model the delivery renders. */
type ModelView = {
  prompt: string | null | undefined;
  dimensions: ExtendedTextEntryDimensions | undefined;
  customKeys: string[];
  id: string;
  disabled: boolean;
  feedback: string | undefined;
  /**
   * The catalog key of `feedback` when it is the shipped default; delivery renders it in the chrome
   * locale. `feedback` keeps the English for deliveries older than the key.
   */
  feedbackKey?: 'submittedFeedback';
  teacherInstructions: string | null | undefined;
  /** The chrome's fallback language: the item's declared one. */
  language: string | undefined;
  /** The content's language, for the host's `lang` and `dir`: the item's declared one, else `env.locale`. */
  contentLanguage: string | undefined;
  mathInput: boolean | undefined;
  spanishInput: boolean | undefined;
  specialInput: boolean | undefined;
  equationEditor: string | number;
  spellCheckEnabled: boolean;
  pasteFormattingDisabled: boolean;
  playersToolbarPosition: 'bottom' | 'top';
  annotatorMode: boolean | undefined;
  disabledAnnotator: boolean;
  predefinedAnnotations: PredefinedAnnotation[] | undefined;
  extraCSSRules: ExtraCSSRules | undefined;
};

export type ExtendedTextEntryValidationErrors = {
  teacherInstructions?: string;
  prompt?: string;
};

export async function createDefaultModel(model: Partial<ExtendedTextEntryModel> = {}) {
  log('[createDefaultModel]', model);

  return { ...defaults, ...model };
}

export const normalize = (question: ExtendedTextEntryModel) => ({ ...defaults, ...question });

export async function model(
  question: ExtendedTextEntryModel,
  _session: ExtendedTextEntrySession | undefined,
  env: PieEnvironment,
): Promise<ModelView> {
  log('[question]', question);
  const normalizedQuestion = normalize(question);

  const fb =
    env.mode === 'evaluate' && normalizedQuestion.feedbackEnabled
      ? getFeedback(normalizedQuestion.feedback as FeedbackConfig, SUBMITTED_FEEDBACK)
      : Promise.resolve(undefined);

  let teacherInstructions: string | null | undefined = null;
  if (env.role === 'instructor' && (env.mode === 'view' || env.mode === 'evaluate')) {
    teacherInstructions = normalizedQuestion.teacherInstructionsEnabled ? normalizedQuestion.teacherInstructions : null;
  } else {
    teacherInstructions = null;
  }

  let equationEditor: string | number = normalizedQuestion.equationEditor || 'miscellaneous';

  switch (normalizedQuestion.equationEditor) {
    case 'Grade 1 - 2':
      equationEditor = 1;
      break;
    case 'Grade 3 - 5':
      equationEditor = 3;
      break;
    case 'Grade 6 - 7':
      equationEditor = 6;
      break;
    case 'Grade 8 - HS':
      equationEditor = 8;
      break;
    default:
      break;
  }

  const annotatorMode = normalizedQuestion.annotationsEnabled && (env.role === 'instructor' || env.mode === 'evaluate');

  // Custom text is content, whatever it says. The shipped default is what the default type (a missing
  // type reads as it) shows, or what any type falls back to when its own text is empty.
  const feedbackConfig = normalizedQuestion.feedback as FeedbackConfig | undefined;
  const feedbackType = feedbackConfig?.type ?? 'default';
  const showsShippedText =
    feedbackType === 'default' || !feedbackConfig?.[feedbackType as keyof FeedbackConfig];

  return fb.then((feedback): ModelView => ({
    prompt: normalizedQuestion.promptEnabled ? normalizedQuestion.prompt : null,
    dimensions: normalizedQuestion.dimensions,
    customKeys: normalizedQuestion.customKeys || [],
    id: normalizedQuestion.id,
    disabled: env.mode !== 'gather',
    feedback,
    ...(showsShippedText && messageKey(feedback, SUBMITTED_FEEDBACK, 'submittedFeedback')
      ? { feedbackKey: 'submittedFeedback' as const }
      : {}),
    teacherInstructions,
    language: normalizedQuestion.language,
    contentLanguage: contentLanguage(normalizedQuestion, env),
    mathInput: normalizedQuestion.mathInput,
    spanishInput: normalizedQuestion.spanishInput,
    specialInput: normalizedQuestion.specialInput,
    equationEditor,
    // Spellcheck is off unless the author explicitly opted in: normalize's defaults cover a
    // missing key, but a key present as undefined/null overwrites them. See PIE-978.
    spellCheckEnabled: normalizedQuestion.playerSpellCheckDisabled === false,
    pasteFormattingDisabled: normalizedQuestion.playerPasteFormattingDisabled === true,
    playersToolbarPosition: normalizedQuestion.playersToolbarPosition || 'bottom',
    annotatorMode,
    disabledAnnotator: normalizedQuestion.annotationsEnabled ? env.role !== 'instructor' : true,
    predefinedAnnotations: normalizedQuestion.annotationsEnabled ? normalizedQuestion.predefinedAnnotations : [],
    extraCSSRules: normalizedQuestion.extraCSSRules,
  }));
}

export async function outcome(/*question, session, env*/) {
  return {
    score: 0,
    completed: 'n/a',
    note: 'Requires manual scoring',
  };
}

// remove all html tags except img, iframe and source tag for audio
const getContent = (html: string | undefined) => (html || '').replace(/(<(?!img|iframe|source)([^>]+)>)/gi, '');

export const validate = (
  model: Partial<ExtendedTextEntryModel> = {},
  config: ExtendedTextEntryConfiguration = {},
): ExtendedTextEntryValidationErrors => {
  const errors: ExtendedTextEntryValidationErrors = {};

  (['teacherInstructions', 'prompt'] as const).forEach((field) => {
    if (config[field]?.required && !getContent(model[field])) {
      errors[field] = 'This field is required.';
    }
  });

  return errors;
};
