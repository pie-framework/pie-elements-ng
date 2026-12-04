import { differenceWith, isEqual, uniq } from '@pie-element/shared-lodash';
import { debug } from '@pie-element/shared-vendor';
import type { CorrectResponse, PlacementOrderingModel, PlacementOrderingSession } from '../types.js';

const log = debug('pie-elements:placement-ordering:controller');

/** Every unordered pair of `items`, in the order js-combinatorics' `Combination(items, 2)` gives. */
const pairs = <T>(items: T[]): T[][] => items.flatMap((a, i) => items.slice(i + 1).map((b) => [a, b]));

type ScoringOptions = { allowDuplicates?: boolean; orderMustBeComplete?: boolean };

/** The model keys scoring reads. */
export type ScoringQuestion = Pick<PlacementOrderingModel, 'correctResponse' | 'alternateResponses'> & {
  /** No model sets this, so `score` always allows duplicates. */
  configure?: { removeTilesAfterPlacing?: boolean };
};

export const illegalArgumentError = (answer: unknown) =>
  new Error(`Cant score answer: ${answer} it has duplicates and allowDuplicates is false`);
export const pairwiseCombinationScore = (correct: unknown[], answer: unknown[], opts?: ScoringOptions): number => {
  opts = { allowDuplicates: false, orderMustBeComplete: false, ...opts };

  if (!opts.allowDuplicates && !isEqual(uniq(correct), correct)) {
    throw illegalArgumentError(answer);
  }

  if (opts.allowDuplicates === false && answer.length !== uniq(answer).length) {
    return 0;
  }

  answer = opts.allowDuplicates !== false ? answer : uniq(answer);

  log('answer:', answer);
  if (!Array.isArray(correct) || correct.length === 0) {
    throw new Error('correct must be non empty an array');
  }

  if (correct.length === 1) {
    return isEqual(correct, answer) ? 1 : 0;
  }

  if (!Array.isArray(answer) || answer.length < 2) {
    return 0;
  }

  if (answer.length > correct.length) {
    return 0;
  }

  if (correct.length !== answer.length && opts.orderMustBeComplete) {
    return 0;
  }

  const correctCombo = pairs(correct);
  const answerCombo = pairs(answer);

  const diff = differenceWith(answerCombo, correctCombo, isEqual);

  const comboLengthDiff = correctCombo.length - answerCombo.length;

  const total = correctCombo.length;
  const actual = total - diff.length - comboLengthDiff;

  const n = (actual / total).toFixed(2);

  return parseFloat(n);
};

/**
 * Flattens the correctResponse into an array of ordered identifiers representing the
 * correct response.
 */
export const flattenCorrect = (question: Pick<PlacementOrderingModel, 'correctResponse'>): Array<string | CorrectResponse> =>
  question.correctResponse
    ? question.correctResponse.map((r) => (r && typeof r !== 'string' && r.id ? r.id : r))
    : [];

/**
 * Returns all correct responses for this question
 * @param question - array
 */
export const getAllCorrectResponses = (question: ScoringQuestion): Array<Array<string | CorrectResponse>> => {
  const alternates = (question.alternateResponses || [])
    .map((alternate) => {
      if (Array.isArray(alternate)) {
        return alternate;
      }

      return alternate.response;
    })
    .filter((item) => item !== undefined);

  return [flattenCorrect(question), ...alternates];
};

/**
 * Returns the score for a session. If weighted scoring is present in the correctResponse
 * field for the question, this will be used. If partial scoring is present in the question
 * model, this will be used. Otherwise the default scoring mechanism (0 for any incorrect, 1
 * for all correct) will be used.
 */

export const score = (question: ScoringQuestion, session: PlacementOrderingSession | null | undefined): number => {
  const { value } = session || {};

  if (!value) {
    return 0;
  }

  const allCorrectResponse = getAllCorrectResponses(question);
  const allowDuplicates = (question.configure && question.configure.removeTilesAfterPlacing) !== false;

  /**
   * We require this to be the case - locking
   */
  //const orderMustBeComplete = true;

  let bestScore = 0;

  allCorrectResponse.forEach((cr) => {
    const currentScore = pairwiseCombinationScore(cr, value, {
      allowDuplicates,
    });

    if (currentScore >= bestScore) {
      bestScore = currentScore;
    }
  });

  return bestScore;
};
