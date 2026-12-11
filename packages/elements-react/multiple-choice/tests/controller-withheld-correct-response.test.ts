// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { model } from '../src/controller/index.js';
import type { MultipleChoiceModel, MultipleChoiceSession } from '../src/types.js';

const question = (extra: Partial<MultipleChoiceModel> = {}): MultipleChoiceModel => ({
  id: '1',
  element: 'multiple-choice',
  choiceMode: 'radio',
  lockChoiceOrder: true,
  feedbackEnabled: true,
  choices: [
    { value: 'mercury', label: 'Mercury', feedback: { type: 'default' } },
    { value: 'jupiter', label: 'Jupiter', correct: true, feedback: { type: 'default' } },
    { value: 'mars', label: 'Mars', feedback: { type: 'custom', value: 'Too small' } },
  ],
  ...extra,
});

const picked = (...value: string[]): MultipleChoiceSession => ({ id: '1', value });
const student = { mode: 'evaluate', role: 'student' } as const;
const withheld = { ...student, revealCorrectResponse: false } as const;

type View = Awaited<ReturnType<typeof model>>;

const byValue = (out: View) => Object.fromEntries((out.choices ?? []).map((choice) => [choice.value, choice]));

describe('multiple-choice with the correct response withheld', () => {
  it('marks only the picked choice, and offers no toggle', async () => {
    const out = await model(question(), picked('mars'), withheld);
    const choices = byValue(out);

    expect(choices.mars).toMatchObject({ correct: false, feedback: 'Too small' });
    for (const value of ['mercury', 'jupiter']) {
      expect(choices[value], value).toEqual({ label: expect.any(String), value, rationale: null });
    }
    expect(out.responseCorrect).toBe(false);
    expect(out.showToggle).toBe(false);
  });

  it('marks a picked correct choice with its default feedback, and leaves a missed one unmarked', async () => {
    const out = await model(
      question({
        choiceMode: 'checkbox',
        choices: [
          { value: 'a', label: 'A', correct: true, feedback: { type: 'default' } },
          { value: 'b', label: 'B', correct: true, feedback: { type: 'default' } },
          { value: 'c', label: 'C', feedback: { type: 'default' } },
        ],
      }),
      picked('a'),
      withheld,
    );
    const choices = byValue(out);

    expect(choices.a).toMatchObject({ correct: true, feedback: 'Correct', feedbackKey: 'correctFeedback' });
    expect(choices.b).not.toHaveProperty('correct');
    expect(choices.b).not.toHaveProperty('feedback');
    expect(choices.c).not.toHaveProperty('correct');
  });

  it('withholds every choice when nothing is picked', async () => {
    const out = await model(question(), picked(), withheld);

    for (const choice of out.choices ?? []) {
      expect(choice, choice.value).not.toHaveProperty('correct');
      expect(choice, choice.value).not.toHaveProperty('feedback');
    }
  });

  it('keeps the answer key without the field, or with it true', async () => {
    const plain = await model(question(), picked('mars'), student);

    expect(byValue(plain).jupiter).toMatchObject({ correct: true, feedback: 'Correct' });
    expect(plain).not.toHaveProperty('showToggle');
    expect(await model(question(), picked('mars'), { ...student, revealCorrectResponse: true })).toEqual(plain);
  });

  it('keeps the answer key for an instructor', async () => {
    const instructor = { mode: 'evaluate', role: 'instructor' } as const;
    const plain = await model(question(), picked('mars'), instructor);

    expect(byValue(plain).jupiter.correct).toBe(true);
    expect(await model(question(), picked('mars'), { ...instructor, revealCorrectResponse: false })).toEqual(
      plain,
    );
  });

  it('leaves gather mode as it is', async () => {
    const gather = { mode: 'gather', role: 'student' } as const;

    expect(await model(question(), picked('mars'), { ...gather, revealCorrectResponse: false })).toEqual(
      await model(question(), picked('mars'), gather),
    );
  });
});
