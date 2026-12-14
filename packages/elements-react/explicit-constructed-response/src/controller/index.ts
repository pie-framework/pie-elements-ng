import { debug } from '@pie-element/shared-utils';
import { find, isEmpty, map, reduce } from '@pie-element/shared-lodash';
import { decode } from 'he';
import {
  contentLanguage,
  normalizeResponse,
  partialScoring,
  withholdsCorrectResponse,
} from '@pie-element/shared-controller-utils';
import type { NormalizeOptions } from '@pie-element/shared-controller-utils';
import type { PieEnvironment } from '@pie-element/shared-types';
import defaults from './defaults.js';
import type {
  Choice,
  Choices,
  ExplicitConstructedResponseConfiguration,
  ExplicitConstructedResponseModel,
  ExplicitConstructedResponseSession,
} from '../types.js';

/** Errors `validate()` reports, keyed by field. */
export type ExplicitConstructedResponseValidationErrors = {
  teacherInstructions?: string;
  prompt?: string;
  rationale?: string;
  responseAreas?: string;
  /** Per response area index, the error for each choice, keyed by the choice's `value` */
  choices?: Record<string, Record<string, string>>;
};

/** A choice as the controller hands it to the delivery */
type PreparedChoice = {
  label: string;
  value: string;
  correct?: boolean;
  feedback?: string;
};

const log = debug('explicit-constructed-response:controller');

type DefaultFeedback = { correct: string; incorrect: string };

export const prepareChoice = (mode: PieEnvironment['mode'], defaultFeedback: DefaultFeedback) => (choice: Choice) => {
  const out: PreparedChoice = {
    label: choice.label,
    value: choice.value,
  };

  if (mode === 'evaluate') {
    out.correct = true;

    const feedbackType = (choice.feedback && choice.feedback.type) || 'none';

    if (feedbackType === 'default') {
      out.feedback = defaultFeedback['correct'];
    } else if (feedbackType === 'custom') {
      out.feedback = choice.feedback?.value;
    }
  }

  return out;
};

const getFeedback = (value: unknown) => {
  if (value) {
    return 'correct';
  }

  return 'incorrect';
};

// also used in configure/src/markupUtils.js
const getAdjustedLength = (length: number) => {
  if (Math.abs(length) === Infinity) {
    return 2;
  }

  if (length <= 2) {
    return length + 2;
  }

  if (length <= 4) {
    return length + 3;
  }

  if (length <= 6) {
    return length + 4;
  }

  return length + 5;
};

// we can't use the dom parser here because it is not available in the node environment
const decodeHtmlEntities = (str: string) => {
  if (!str) return '';
  return str
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#x27;|&#39;/g, "'")
    .replace(/&amp;/g, '&');
};

export const normalize = (question: ExplicitConstructedResponseModel) => ({ ...defaults, ...question });

/**
 *
 * @param {*} question
 * @param {*} session
 * @param {*} env
 */
export async function model(
  question: ExplicitConstructedResponseModel,
  session: ExplicitConstructedResponseSession | undefined,
  env: PieEnvironment,
) {
  // this was added to treat an exception, when the model has choices without
  // the "value" property like: { label: 'test' }
  if (question.choices) {
    Object.keys(question.choices).forEach((key) => {
      question.choices[key] = (question.choices[key] || []).map((item, index) => {
        if (!item.value) {
          log('Choice does not contain "value" property, which is required.', item);
          return { value: `${index}`, ...(item as Partial<Choice>) } as Choice;
        }

        return item;
      });
    });
  }

  const normalizedQuestion = normalize(question);
  const defaultFeedback = Object.assign(
    { correct: 'Correct', incorrect: 'Incorrect' },
    normalizedQuestion.defaultFeedback,
  );
  const prepareChoiceFn = prepareChoice(env.mode, defaultFeedback);
  const choices = reduce<Choice[], Record<string, PreparedChoice[]>>(
    normalizedQuestion.choices,
    (obj, area, key) => {
      obj[key] = map(area, prepareChoiceFn);

      return obj;
    },
    {},
  );

  const { value = {} } = session || {};
  const matching = matchingOptions(normalizedQuestion, contentLanguage(normalizedQuestion, env));
  const feedback =
    env.mode === 'evaluate'
      ? reduce<Choice[], Record<string, 'correct' | 'incorrect'>>(
          normalizedQuestion.choices,
          (obj, respArea, key) => {
            const chosenValue = value && value[key];
            const options = areaMatching(matching, normalizedQuestion, key);
            const val =
              !isEmpty(chosenValue) && find(respArea, (c) => matchesLabel(c.label, chosenValue, options));

            obj[key] = getFeedback(val);

            return obj;
          },
          {},
        )
      : {};

  // check if at least one choice has an alternate
  const showNote = Object.values(choices).some((choice) => choice?.length > 1);
  // Delivery renders the alternates default in the chrome locale in place of a missing or default note.
  const note = normalizedQuestion.note;

  const { maxLengthPerChoice = [], maxLengthPerChoiceEnabled } = normalizedQuestion;
  const undefinedLengths = !maxLengthPerChoice.length;

  // calculate maxLengthPerChoice array if it is not defined or defined incorrectly
  Object.values(choices).forEach((choice, index) => {
    const labelLengthsArr = (choice || []).map((choice) => decodeHtmlEntities(choice.label || '').length);
    const length = Math.max(...labelLengthsArr);

    if (
      undefinedLengths ||
      !maxLengthPerChoice[index] ||
      maxLengthPerChoice[index] < length ||
      maxLengthPerChoice[index] > length + 10
    ) {
      maxLengthPerChoice[index] = getAdjustedLength(length);
    }
  });

  // The accepted answers reach the browser only once it may show them; delivery reads them, and
  // `showNote`, for the correct-answer view alone. `maxLengthPerChoice` is sized from them, so it
  // goes along only when it caps the input; uncapped, the input takes 25 characters. Withheld in
  // evaluate mode, they stay out as in gather, and each blank is marked from `feedback`.
  const withheld = withholdsCorrectResponse(env);
  const includeAnswers = (env.mode === 'evaluate' && !withheld) || env.role === 'instructor';

  const out = {
    choices: includeAnswers ? choices : {},
    disabled: env.mode !== 'gather',
    displayType: normalizedQuestion.displayType,
    mode: env.mode,
    role: env.role,
    feedback,
    // The chrome's fallback language: the item's declared one.
    language: normalizedQuestion.language,
    // The content's language, for the host's `lang` and `dir`: the item's declared one, else the player's `env.locale`.
    contentLanguage: contentLanguage(normalizedQuestion, env),
    markup: normalizedQuestion.markup,
    maxLengthPerChoice: includeAnswers || maxLengthPerChoiceEnabled ? maxLengthPerChoice : [],
    maxLengthPerChoiceEnabled,
    // An authored note can restate the answer, so it goes along only with them.
    note: includeAnswers ? note : undefined,
    // normalize's defaults cover a missing key, but a key present as undefined/null overwrites
    // them and would reach the editor as undefined, which enables spellcheck. See PIE-979.
    playerSpellCheckEnabled: normalizedQuestion.playerSpellCheckEnabled === true,
    prompt: normalizedQuestion.promptEnabled ? normalizedQuestion.prompt : defaults.prompt,
    rationale: defaults.rationale,
    responseCorrect: env.mode === 'evaluate' ? getScore(normalizedQuestion, session, env) === 1 : undefined,
    showNote: includeAnswers && showNote,
    teacherInstructions: defaults.teacherInstructions,
    responseAreaInputConfiguration: normalizedQuestion.responseAreaInputConfiguration,
    extraCSSRules: normalizedQuestion.extraCSSRules,
    // Delivery offers the Show correct answer toggle in evaluate mode unless told it may not show.
    ...(withheld && { showToggle: false as const }),
  };

  if (env.role === 'instructor' && (env.mode === 'view' || env.mode === 'evaluate')) {
    out.rationale = normalizedQuestion.rationaleEnabled ? normalizedQuestion.rationale : defaults.rationale;
    out.teacherInstructions = normalizedQuestion.teacherInstructionsEnabled
      ? normalizedQuestion.teacherInstructions
      : defaults.teacherInstructions;
  }

  return out;
}

// Trimmed before decoding so existing items keep their scores: an encoded space such as `&nbsp;`
// counts unless the author turns on `collapseWhitespace`.
export const prepareVal = (html: string | undefined) => {
  return decodeHTML(getInnerText(html).trim());
};

type MatchingModel = Pick<
  ExplicitConstructedResponseModel,
  | 'ignoreCase'
  | 'collapseWhitespace'
  | 'ignoreSlashSpacing'
  | 'ignoreAccents'
  | 'foldLetterVariantsEnabled'
  | 'foldLetterVariantsPerChoice'
>;

/** The normalizer options for the content language and the item's authored matching options, each off by default. */
const matchingOptions = (model: MatchingModel | undefined, language: string | undefined): NormalizeOptions => ({
  language,
  ignoreCase: !!model?.ignoreCase,
  collapseWhitespace: !!model?.collapseWhitespace,
  ignoreSlashSpacing: !!model?.ignoreSlashSpacing,
  ignoreAccents: !!model?.ignoreAccents,
});

/**
 * The options for one response area: the item's, plus the Arabic spelling-variant fold when the
 * item switch and the area's entry are both `true`, so a stored `null` stays strict.
 */
const areaMatching = (
  options: NormalizeOptions,
  model: MatchingModel | undefined,
  areaKey: string | number,
): NormalizeOptions => ({
  ...options,
  foldLetterVariants:
    model?.foldLetterVariantsEnabled === true &&
    Array.isArray(model.foldLetterVariantsPerChoice) &&
    model.foldLetterVariantsPerChoice[Number(areaKey)] === true,
});

/** Whether a typed value matches an authored label, compared through the shared response normalizer. */
const matchesLabel = (label: string | undefined, typed: string | undefined, options: NormalizeOptions) =>
  normalizeResponse(prepareVal(label), options) === normalizeResponse(prepareVal(typed), options);

export const getScore = (
  config: Pick<ExplicitConstructedResponseModel, 'choices' | 'markup' | 'language'> & MatchingModel,
  session: ExplicitConstructedResponseSession | undefined,
  env?: Partial<PieEnvironment>,
) => {
  const { value } = session || {};
  const matching = matchingOptions(config, contentLanguage(config, env));

  if (!session || isEmpty(session) || !value) {
    return 0;
  }

  const responseAreas = config.markup && config.markup.match(/\{\{(.+?)\}\}/g);
  const maxScore = responseAreas ? responseAreas.length : 0;
  const correctCount = reduce<Choice[], number>(
    config.choices,
    (total, respArea, key) => {
      const chosenValue = value && value[key];
      const options = areaMatching(matching, config, key);

      if (isEmpty(chosenValue) || !find(respArea, (c) => matchesLabel(c.label, chosenValue, options))) {
        return total;
      }

      return total + 1;
    },
    0,
  );

  const str = maxScore ? (correctCount / maxScore).toFixed(2) : '0';

  return parseFloat(str);
};

  /**
 * Generates detailed trace log for scoring evaluation
 * @param {Object} model - the question model
 * @param {Object} session - the student session
 * @param {Object} env - the environment
 * @returns {Array} traceLog - array of trace messages
 */
export const getLogTrace = (
  model: ExplicitConstructedResponseModel,
  session: ExplicitConstructedResponseSession | undefined,
  env: Partial<PieEnvironment>,
) => {
  const traceLog: string[] = [];
  const { value } = session || {};
  const { choices, markup } = model || {};
  const matching = matchingOptions(model, contentLanguage(model, env));
  
  const responseAreas = markup ? markup.match(/\{\{(.+?)\}\}/g) : [];
  const totalAreas = responseAreas ? responseAreas.length : 0;
  
  traceLog.push(`${totalAreas} response area(s) defined in this question.`);
  
  if (value && Object.keys(value).length > 0) {
    const filledAreas = Object.entries(value).filter(([, val]) => val && val.trim()).length;
    traceLog.push(`Student filled ${filledAreas} out of ${totalAreas} response area(s).`);
    
    Object.keys(choices || {}).forEach((areaKey) => {
      const studentAnswer = (value && value[areaKey]) || '';
      const correctOptions = (choices as Choices)[areaKey] || [];
      const options = areaMatching(matching, model, areaKey);
      const isCorrect = !isEmpty(studentAnswer.trim()) && 
        correctOptions.some((option) => matchesLabel(option.label, studentAnswer, options));
      
      if (studentAnswer.trim()) {
        traceLog.push(`Response area ${parseInt(areaKey) + 1}: ${isCorrect ? 'CORRECT' : 'INCORRECT'}.`);
      } else {
        traceLog.push(`Response area ${parseInt(areaKey) + 1}: left empty.`);
      }
    });
  } else {
    traceLog.push('Student did not fill any response areas.');
  }

  const hasAlternates = Object.values(choices || {}).some(optionArray => optionArray.length > 1);
  if (hasAlternates) {
    traceLog.push(`Alternate answers are accepted for some response areas.`);
  }

  const foldingAreas = Object.keys(choices || {})
    .filter((areaKey) => areaMatching(matching, model, areaKey).foldLetterVariants)
    .map((areaKey) => parseInt(areaKey) + 1);
  if (foldingAreas.length) {
    traceLog.push(`Arabic spelling variants are accepted for response area(s) ${foldingAreas.join(', ')}.`);
  }

  const partialScoringEnabled = partialScoring.enabled(model, env);
  
  if (partialScoringEnabled) {
    traceLog.push(`Score calculated using partial scoring.`);
    traceLog.push(`Student receives credit for each correctly filled response area.`);
    
    if (value && Object.keys(value).length > 0) {
      let correctCount = 0;
      Object.keys(choices || {}).forEach((areaKey) => {
        const studentAnswer = (value && value[areaKey]) || '';
        const correctOptions = (choices as Choices)[areaKey] || [];
        const options = areaMatching(matching, model, areaKey);
        const isCorrect = !isEmpty(studentAnswer.trim()) && 
          correctOptions.some((option) => matchesLabel(option.label, studentAnswer, options));
        if (isCorrect) correctCount++;
      });
      
      traceLog.push(`Partial scoring: ${correctCount} correct out of ${totalAreas} response areas.`);
    }
  } else {
    traceLog.push(`Score calculated using all-or-nothing scoring.`);
    traceLog.push(`Student must fill all response areas correctly to receive full credit.`);
  }

  const score = getScore(model, session, env);
  traceLog.push(`Score: ${score}.`);

  return traceLog;
};

/**
 * The score is partial by default for checkbox mode, allOrNothing for radio mode.
 * To disable partial scoring for checkbox mode you either set model.partialScoring = false or env.partialScoring =
 * false. the value in `env` will override the value in `model`.
 * @param {Object} model - the main model
 * @param {boolean} model.partialScoring - is partial scoring enabled (if undefined set to to true)
 * @param {*} session
 * @param {Object} env
 * @param {boolean} env.partialScoring - is partial scoring enabled (if undefined default to true) This overrides
 *   `model.partialScoring`.
 */
export function outcome(
  model: ExplicitConstructedResponseModel,
  session: ExplicitConstructedResponseSession | undefined,
  env: Partial<PieEnvironment> = {},
) {
  return new Promise<{ score: number; empty: boolean; traceLog: string[] }>((resolve) => {
    if (!session || isEmpty(session)) {
      resolve({ 
        score: 0, 
        empty: true, 
        traceLog: ['Student did not fill any response areas. Score: 0.'] 
      });
    } else {
      const traceLog = getLogTrace(model, session, env);
      const partialScoringEnabled = partialScoring.enabled(model, env);
      const score = getScore(model, session, env);

      resolve({ 
        score: partialScoringEnabled ? score : score === 1 ? 1 : 0, 
        empty: false,
        traceLog 
      });
    }
  });
}

export const createCorrectResponseSession = (question: ExplicitConstructedResponseModel, env: PieEnvironment) => {
  return new Promise<ExplicitConstructedResponseSession | null>((resolve) => {
    if (env.mode !== 'evaluate' && env.role === 'instructor') {
      const { choices } = question;
      const value: Record<string, string> = {};

      Object.keys(choices).forEach((key, i) => {
        value[i] = choices[key][0].label;
      });

      resolve({ id: '1', value });
    } else {
      resolve(null);
    }
  });
};

// remove all html tags
// const getInnerText = (html) => (html || '').replaceAll(/<[^>]*>/g, '');
const getInnerText = (html: unknown) => {
  if (typeof html !== 'string') {
    return '';
  }
  if (typeof html.replaceAll === 'function') {
    return html.replaceAll(/<[^>]*>/g, '');
  } else {
    // Polyfill for replaceAll using replace and a global regex
    return html.replace(/<[^>]*>/g, '');
  }
};

const decodeHTML = (html: string) => decode(html);

// remove all html tags except img, iframe and source tag for audio
const getContent = (html: string | undefined) => (html || '').replace(/(<(?!img|iframe|source)([^>]+)>)/gi, '');

export const validate = (
  model: Partial<ExplicitConstructedResponseModel> = {},
  config: ExplicitConstructedResponseConfiguration = {},
) => {
  const { choices, markup } = model;
  const { maxResponseAreas } = config;
  const allChoicesErrors: Record<string, Record<string, string>> = {};
  const errors: ExplicitConstructedResponseValidationErrors = {};

  (['teacherInstructions', 'prompt', 'rationale'] as const).forEach((field) => {
    if (config[field]?.required && !getContent(model[field])) {
      errors[field] = 'This field is required.';
    }
  });

  Object.entries(choices || {}).forEach(([key, values]) => {
    const reversedChoices = [...(values || [])].reverse();
    const choicesErrors: Record<string, string> = {};

    reversedChoices.forEach((choice, index) => {
      const { value, label } = choice;

      if (label === '' || label === '<div></div>') {
        choicesErrors[value] = 'Content should not be empty.';
      } else {
        const identicalAnswer = reversedChoices.slice(index + 1).some((c) => c.label === label);

        if (identicalAnswer) {
          choicesErrors[value] = 'Content should be unique.';
        }
      }
    });

    if (!isEmpty(choicesErrors)) {
      allChoicesErrors[key] = choicesErrors;
    }
  });

  const nbOfResponseAreas = ((markup as string).match(/\{\{(\d+)\}\}/g) || []).length;

  if (maxResponseAreas !== undefined && nbOfResponseAreas > maxResponseAreas) {
    errors.responseAreas = `No more than ${maxResponseAreas} response areas should be defined.`;
  } else if (nbOfResponseAreas < 1) {
    errors.responseAreas = 'There should be at least 1 response area defined.';
  }

  if (!isEmpty(allChoicesErrors)) {
    errors.choices = allChoicesErrors;
  }

  return errors;
};
