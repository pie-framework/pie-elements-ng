// @vitest-environment node
import { describe, expect, it } from 'vitest';
import type { PieEnvironment } from '@pie-element/shared-types';
import { model } from '../src/controller/index.js';
import type { EbsrModel, EbsrPart, EbsrSession } from '../src/types.js';

/** What these tests read of the view model `model()` resolves. */
type ChoiceView = { value: string; correct?: boolean; feedback?: string; feedbackKey?: string };
type PartView = {
  choices: ChoiceView[];
  rationale?: string | null;
  complete?: { min: number };
  showToggle?: false;
};
type View = { partA: PartView; partB: PartView };

const RATIONALE = '<p>Because A is right</p>';

const part = (extra: Partial<EbsrPart> = {}): EbsrPart => ({
  choiceMode: 'radio',
  feedbackEnabled: true,
  lockChoiceOrder: true,
  rationaleEnabled: true,
  rationale: RATIONALE,
  choices: [
    { value: 'a', label: 'A', correct: true, feedback: { type: 'default' } },
    { value: 'b', label: 'B', feedback: { type: 'default' } },
    { value: 'c', label: 'C', feedback: { type: 'custom', value: 'Not quite' } },
  ],
  ...extra,
});

const question: EbsrModel = { id: '1', element: 'ebsr', partA: part(), partB: part({ choiceMode: 'checkbox' }) };
// A wrong pick in part A, a correct one in part B.
const session = (): EbsrSession => ({ value: { partA: { value: ['b'] }, partB: { value: ['a'] } } });
const student = { mode: 'evaluate', role: 'student' } as const;
const withheld = { ...student, revealCorrectResponse: false } as const;
const instructor = { mode: 'evaluate', role: 'instructor' } as const;

const view = async (env: PieEnvironment) => (await model(question, session(), env)) as View;
const byValue = (choices: ChoiceView[]) => Object.fromEntries(choices.map((choice) => [choice.value, choice]));

describe('ebsr with the correct response withheld', () => {
  it("marks only each part's picked choices, and offers neither part a toggle", async () => {
    const out = await view(withheld);
    const partA = byValue(out.partA.choices);
    const partB = byValue(out.partB.choices);

    expect(partA.b).toMatchObject({ correct: false, feedback: 'Incorrect', feedbackKey: 'incorrectFeedback' });
    expect(partB.a).toMatchObject({ correct: true, feedback: 'Correct', feedbackKey: 'correctFeedback' });
    for (const choice of [partA.a, partA.c, partB.b, partB.c]) {
      expect(choice, choice.value).not.toHaveProperty('correct');
      expect(choice, choice.value).not.toHaveProperty('feedback');
      expect(choice, choice.value).not.toHaveProperty('feedbackKey');
    }
    expect(out.partA.showToggle).toBe(false);
    expect(out.partB.showToggle).toBe(false);
  });

  it('sends neither part the count of its correct choices, nor its rationale', async () => {
    const out = await view(withheld);

    for (const key of ['partA', 'partB'] as const) {
      expect(out[key], key).not.toHaveProperty('complete');
      expect(out[key].rationale, key).toBeNull();
    }
    expect(JSON.stringify(out)).not.toContain('Because A is right');
  });

  it('keeps the answer key without the field, or with it true', async () => {
    const plain = await view(student);

    expect(byValue(plain.partA.choices).a.correct).toBe(true);
    expect(plain.partA.complete).toEqual({ min: 1 });
    expect(plain.partA).not.toHaveProperty('showToggle');
    expect(await view({ ...student, revealCorrectResponse: true })).toEqual(plain);
  });

  it('keeps the answer key for an instructor', async () => {
    expect(await view({ ...instructor, revealCorrectResponse: false })).toEqual(await view(instructor));
  });
});

describe("ebsr part's rationale", () => {
  it('goes to an instructor in evaluate when rationales are on', async () => {
    const out = await view(instructor);

    expect(out.partA.rationale).toBe(RATIONALE);
    expect(out.partB.rationale).toBe(RATIONALE);
  });

  it('goes to no student, in any mode', async () => {
    for (const mode of ['gather', 'view', 'evaluate'] as const) {
      const out = await view({ mode, role: 'student' });

      expect(out.partA.rationale, mode).toBeNull();
      expect(out.partB.rationale, mode).toBeNull();
    }
  });

  it('goes to no one when rationales are off', async () => {
    const out = (await model(
      { ...question, partA: part({ rationaleEnabled: false }) },
      session(),
      instructor,
    )) as View;

    expect(out.partA.rationale).toBeNull();
  });
});
