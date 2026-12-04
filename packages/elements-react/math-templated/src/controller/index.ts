import { debug } from '@pie-element/shared-vendor';
import { isEmpty } from '@pie-element/shared-lodash';
import * as mv from '@pie-framework/math-validation';
import type { ExtraCSSRules, PieEnvironment } from '@pie-element/shared-types';
import type {
  EquationEditor,
  MathTemplatedAnswer,
  MathTemplatedConfiguration,
  MathTemplatedModel,
  MathTemplatedResponse,
  MathTemplatedSession,
} from '../types.js';

import defaults from './defaults.js';
import { mathContentLanguage, normalizeResponse, partialScoring } from '@pie-element/shared-controller-utils';

const log = debug('@pie-element:math-templated:controller');

/** The learner's answers, keyed `r<index>` by response area index. */
type Answers = Record<string, MathTemplatedAnswer>;

/** Correctness of the learner's answers across every response area. */
type ResponseCorrectness = {
  correctness: 'unanswered' | 'correct' | 'incorrect';
  score: number;
  correct: boolean;
};

/** The model as the delivery view receives it. */
type MathTemplatedViewModel = {
  prompt: string | null;
  markup?: string;
  responses: Record<string, MathTemplatedResponse> | null;
  language?: string;
  equationEditor?: EquationEditor;
  customKeys?: string[];
  disabled: boolean;
  view: boolean;
  correctness?: ResponseCorrectness;
  env: PieEnvironment;
  extraCSSRules?: ExtraCSSRules;
  correctResponse?: Record<string, never>;
  showNote?: boolean;
  note?: string;
  feedback?: Record<string, boolean>;
  rationale?: string | null;
  teacherInstructions?: string | null;
};

type MathTemplatedOutcome = {
  score: number | undefined;
  completed?: undefined;
  empty?: boolean;
  logTrace: string[];
};

/** Errors `validate()` reports, keyed by field; `responses` is keyed by response index, then by `answer` or alternate id. */
export type MathTemplatedValidationErrors = {
  teacherInstructions?: string;
  prompt?: string;
  rationale?: string;
  responseAreas?: string;
  responses?: Record<number, Record<string, string>>;
};

const getFeedback = (value: boolean) => (value ? 'correct' : 'incorrect');
const getContent = (html: string | undefined) => (html || '').replace(/(<(?!img|iframe|source)([^>]+)>)/gi, '');

/**
 * LaTeX with every decimal digit folded to 0–9 and its numbers written with the
 * marks math-validation computes on: `٫` and, in a decimal-comma region, `,` become `.`.
 */
const comparableLatex = <T>(latex: T, language: string | undefined): T =>
  typeof latex === 'string' ? (normalizeResponse(latex, { language, latexNumbers: true }) as T) : latex;

const getIsAnswerCorrect = (
  correctResponse: Partial<MathTemplatedResponse>,
  answerItem: MathTemplatedAnswer | undefined,
  language: string | undefined,
) => {
  let answerCorrect = false;

  const opts: mv.Opts = {
    // `defaults` holds `model` and `configuration`, so `defaults.validationDefault` is always undefined.
    mode: correctResponse.validation || (defaults as { validationDefault?: 'literal' | 'symbolic' }).validationDefault,
    ...(correctResponse.validation === 'literal' && {
      literal: {
        allowTrailingZeros: correctResponse.allowTrailingZeros || false,
        ignoreOrder: correctResponse.ignoreOrder || false,
      },
    }),
  };

  if (!answerCorrect) {
    const acceptedValues = [correctResponse.answer, ...Object.values(correctResponse.alternates || {})];

    try {
      for (const value of acceptedValues) {
        answerCorrect = mv.latexEqual(
          comparableLatex((answerItem as MathTemplatedAnswer).value, language),
          comparableLatex(value as string, language),
          opts,
        );
        if (answerCorrect) break;
      }
    } catch (e) {
      log('Parse failure when evaluating math', e, correctResponse, answerItem);
      answerCorrect = false;
    }
  }

  return answerCorrect;
};

const getResponseCorrectness = (
  question: MathTemplatedModel,
  sessionResponse: Answers | null | undefined,
  language: string | undefined,
): ResponseCorrectness => {
  const correctResponses = question.responses as Record<string, MathTemplatedResponse>;

  if (!sessionResponse) {
    return {
      correctness: 'unanswered',
      score: 0,
      correct: false,
    };
  } else {
    let correctAnswers = 0;
    let score = 0;
    const correctResponsesCount = Object.keys(correctResponses || {}).length;

    Object.keys(correctResponses).forEach((responseId) => {
      const answerItem = sessionResponse['r' + responseId];
      const correctResponse = correctResponses[responseId] || {};

      const answerCorrect = getIsAnswerCorrect(correctResponse, answerItem, language);
      if (answerCorrect) {
        correctAnswers++;
      }
    });

    const fullyCorrect = correctAnswers === correctResponsesCount;

    // partial credit scoring: each correct answer is worth 1 / total answers point
    // dichotomous scoring: for credit to be awarded, a correct answer must be entered for every response area
    score = Number((correctAnswers / Object.keys(correctResponses).length).toFixed(2));

    return {
      correctness: getFeedback(fullyCorrect),
      score: correctAnswers > 0 ? score : 0,
      correct: fullyCorrect,
    };
  }
};

export const getCorrectness = (
  question: MathTemplatedModel,
  env: PieEnvironment,
  session: MathTemplatedSession | null | undefined,
): ResponseCorrectness | undefined => {
  if (env.mode === 'evaluate') {
    return getResponseCorrectness(question, session && session.answers, mathContentLanguage(question, env));
  }
};

export const getPartialScore = (_question: MathTemplatedModel, session: MathTemplatedSession | null | undefined) => {
  if (!session || isEmpty(session)) {
    return 0;
  }

  return 1;
};

/**
 * Generates detailed trace log for math-templated scoring evaluation
 * @param {Object} question
 * @param {Object} session
 * @param {Object} env
 * @returns {Array<string>} traceLog
 */
export const getLogTrace = (
  question: MathTemplatedModel,
  session: MathTemplatedSession | null | undefined,
  env: PieEnvironment,
): string[] => {
  const traceLog: string[] = [];

  if (!session || !session.answers || Object.keys(session.answers).length === 0) {
    traceLog.push('Student did not enter a response.');
    return traceLog;
  }

  const answers = session.answers;
  const responseIds = Object.keys(question.responses || {});
  const totalAreas = responseIds.length;

  traceLog.push(`${totalAreas} response area(s) defined in this question.`);

  let answeredCount = 0;
  let correctCount = 0;

  responseIds.forEach((responseId, index) => {
    const answerItem = answers[`r${responseId}`];
    const studentValue = answerItem?.value?.trim();
    const correctResponse: Partial<MathTemplatedResponse> =
      (question.responses as Record<string, MathTemplatedResponse>)[responseId] || {};

    const cleanStudentAnswer = studentValue ? studentValue.replace(/\\/g, '') : '';

    if (studentValue) {
      answeredCount++;
      traceLog.push(`Response area ${index + 1}: student entered ${cleanStudentAnswer}.`);
    } else {
      traceLog.push(`Response area ${index + 1}: no response entered.`);
    }

    const validation = correctResponse.validation || question.validationDefault;
    traceLog.push(`Validation mode: ${validation}.`);
    
    if (validation === 'literal') {
      const allowTrailingZeros = correctResponse.allowTrailingZeros || false;
      const ignoreOrder = correctResponse.ignoreOrder || false;
      
      traceLog.push(`Allow trailing zeros: ${allowTrailingZeros ? 'enabled' : 'disabled'}.`);
      traceLog.push(`Ignore order: ${ignoreOrder ? 'enabled' : 'disabled'}.`);
    }
    
    const acceptedValues = [correctResponse.answer].concat(
      Object.values(correctResponse.alternates || {})
    );
    
    if (acceptedValues.length > 1) {
      traceLog.push(`Accepted answers: ${acceptedValues.length} (including alternates).`);
    }

    if (studentValue) {
      const isCorrect = getIsAnswerCorrect(correctResponse, answerItem, mathContentLanguage(question, env));
      if (isCorrect) {
        correctCount++;
        traceLog.push(`Response area ${index + 1} is correct.`);
      } else {
        traceLog.push(`Response area ${index + 1} is incorrect.`);
      }
    }
  });

  traceLog.push(`${correctCount} out of ${totalAreas} response area(s) are correct.`);

  const partialScoringEnabled = partialScoring.enabled(question, env);
  traceLog.push(
    `Scoring method: ${partialScoringEnabled ? 'partial scoring' : 'all-or-nothing scoring'}.`
  );

  if (partialScoringEnabled) {
    traceLog.push('Each correct response area contributes to the score.');
  } else {
    traceLog.push('Student must answer all response areas correctly to receive full credit.');
  }

  const correctness = getCorrectness(question, env, session) as ResponseCorrectness;
  traceLog.push(`Overall correctness: ${correctness.correctness}.`);
  traceLog.push(`Final score: ${correctness.score}.`);

  return traceLog;
};

export const outcome = (
  question: MathTemplatedModel,
  session: MathTemplatedSession | null | undefined,
  env: PieEnvironment,
) =>
  new Promise<MathTemplatedOutcome>((resolve) => {
    if (!session || isEmpty(session)) {
      resolve({ 
        score: 0, 
        empty: true, 
        logTrace: ['Student did not enter a response.'] 
      });
      return;
    }
    
    const partialScoringEnabled = partialScoring.enabled(question, env);
    session = normalizeSession(session);

    if (env.mode !== 'evaluate') {
      resolve({ score: undefined, completed: undefined, logTrace: [] });
    } else {
      const correctness = getCorrectness(question, env, session) as ResponseCorrectness;
      const score = correctness.score;

      resolve({ 
        score: partialScoringEnabled ? score : score === 1 ? 1 : 0,
        logTrace: getLogTrace(question, session, env)
      });
    }
  });

export const createDefaultModel = (model: Partial<MathTemplatedModel> = {}) => {
  const { validationDefault, allowTrailingZerosDefault, ignoreOrderDefault, responses = {} } = model;

  const updatedResponses = Object.keys(responses).reduce<Record<string, MathTemplatedResponse>>((acc, responseId) => {
    const correctResponse = responses[responseId];

    acc[responseId] = {
      ...correctResponse,
      validation: correctResponse.validation || validationDefault,
      allowTrailingZeros: correctResponse.allowTrailingZeros || allowTrailingZerosDefault,
      ignoreOrder: correctResponse.ignoreOrder || ignoreOrderDefault,
    };

    return acc;
  }, {});

  return {
    ...defaults.model,
    ...model,
    responses: updatedResponses,
  };
};

export const normalizeSession = (s: MathTemplatedSession): MathTemplatedSession => ({ ...s });

const getTextFromHTML = (html: string | undefined) => (html || '').replace(/<\/?[^>]+(>|$)/g, '');

export const prepareVal = (html: string | undefined) => getTextFromHTML(html).trim();

export const model = (
  question: Partial<MathTemplatedModel>,
  session: MathTemplatedSession | null | undefined,
  env: PieEnvironment,
) => {
  return new Promise<MathTemplatedViewModel>((resolve) => {
    session = session || {};
    const normalizedQuestion = createDefaultModel(question);
    const correctness = getCorrectness(normalizedQuestion as MathTemplatedModel, env, session);
    const { responses } = normalizedQuestion;
    // Left as authored: delivery renders the default in the interface locale when it is absent.
    const { note } = normalizedQuestion;
    let showNote = false;

    // check if there is at least one alternate response or if the validation for at least one response is not literal
    Object.keys(responses).forEach((responseId) => {
      const correctResponse: Partial<MathTemplatedResponse> = responses[responseId] || {};
      if (correctResponse.alternates && Object.keys(correctResponse.alternates).length > 0) {
        showNote = true;
      } else if (correctResponse.validation !== 'literal') {
        showNote = true;
      }
    });

    const out: MathTemplatedViewModel = {
      prompt: normalizedQuestion.promptEnabled ? normalizedQuestion.prompt : null,
      markup: normalizedQuestion.markup,
      responses: env.mode === 'gather' ? null : normalizedQuestion.responses,
      language: normalizedQuestion.language,
      equationEditor: normalizedQuestion.equationEditor,
      customKeys: normalizedQuestion.customKeys,
      disabled: env.mode !== 'gather',
      view: env.mode === 'view',
      correctness,
      env,
      extraCSSRules: normalizedQuestion.extraCSSRules,
    };

    const { answers = {} as Answers } = session || {};
    let feedback: Record<string, boolean> = {};

    if (env.mode === 'evaluate') {
      Object.keys(responses).forEach((responseId) => {
        const answerItem = answers['r' + responseId];
        const correctResponse = responses[responseId];
        feedback[responseId] = getIsAnswerCorrect(correctResponse, answerItem, mathContentLanguage(normalizedQuestion, env));
      });
    }

    if (env.mode === 'evaluate') {
      out.correctResponse = {};
      out.showNote = showNote;
      out.note = note;
      out.feedback = feedback;
    } else {
      out.responses = {};
      out.showNote = false;
    }

    if (env.role === 'instructor' && (env.mode === 'view' || env.mode === 'evaluate')) {
      out.rationale = normalizedQuestion.rationaleEnabled ? normalizedQuestion.rationale : null;
      out.teacherInstructions = normalizedQuestion.teacherInstructionsEnabled
        ? normalizedQuestion.teacherInstructions
        : null;
    } else {
      out.rationale = null;
      out.teacherInstructions = null;
    }

    log('out: ', out);
    resolve(out);
  });
};

export const createCorrectResponseSession = (question: MathTemplatedModel, env: PieEnvironment) =>
  new Promise<MathTemplatedSession | null>((resolve) => {
    if (env.mode !== 'evaluate' && env.role === 'instructor') {
      const responses = question.responses as Record<string, MathTemplatedResponse>;
      const correctResponse = Object.keys(responses).reduce<Answers>((acc, responseId) => {
        acc['r' + responseId] = { value: responses[responseId].answer };
        return acc;
      }, {});

      resolve({ id: '1', answers: correctResponse });
    } else {
      resolve(null);
    }
  });

export const validate = (
  model: Partial<MathTemplatedModel> = {},
  config: MathTemplatedConfiguration = {},
): MathTemplatedValidationErrors => {
  const { responses, markup } = model;
  const { maxResponseAreas } = config;
  const responsesErrors: Record<number, Record<string, string>> = {};
  const errors: MathTemplatedValidationErrors = {};

  (['teacherInstructions', 'prompt', 'rationale'] as const).forEach((field) => {
    if (config[field]?.required && !getContent(model[field])) {
      errors[field] = 'This field is required.';
    }
  });

  Object.entries(responses || {}).forEach(([, response], index) => {
    const { answer } = response;
    const reversedAlternates = [...Object.entries(response.alternates || {})].reverse();
    const alternatesErrors: Record<string, string> = {};
    const responseError: Record<string, string> = {};

    if (answer === '') {
      responseError.answer = 'Content should not be empty.';
    }

    reversedAlternates.forEach(([key, value], index) => {
      if (value === '') {
        alternatesErrors[key] = 'Content should not be empty.';
      } else {
        const identicalAnswer =
          answer === value || reversedAlternates.slice(index + 1).some(([, val]) => val === value);

        if (identicalAnswer) {
          alternatesErrors[key] = 'Content should be unique.';
        }
      }
    });

    if (!isEmpty(responseError) || !isEmpty(alternatesErrors)) {
      responsesErrors[index] = { ...responseError, ...alternatesErrors };
    }
  });

  const nbOfResponseAreas = ((markup as string).match(/\{\{(\d+)\}\}/g) || []).length;

  // `undefined > n` is false, so an absent `maxResponseAreas` sets no upper bound.
  if (nbOfResponseAreas > (maxResponseAreas as number)) {
    errors.responseAreas = `No more than ${maxResponseAreas} response areas should be defined.`;
  } else if (nbOfResponseAreas < 1) {
    errors.responseAreas = 'There should be at least 1 response area defined.';
  }

  if (!isEmpty(responsesErrors)) {
    errors.responses = responsesErrors;
  }

  return errors;
};
