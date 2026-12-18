// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { model } from '../src/controller/index.js';
import type { InlineDropdownModel, InlineDropdownSession } from '../src/types.js';

const question: InlineDropdownModel = {
  id: '1',
  element: 'inline-dropdown',
  markup: '<p>The {{0}} jumped over the {{1}}.</p>',
  lockChoiceOrder: true,
  choices: {
    0: [{ label: 'cow', value: 'a', correct: true }, { label: 'dog', value: 'b' }],
    1: [{ label: 'moon', value: 'a', correct: true }, { label: 'sun', value: 'b' }],
  },
};
// The first dropdown right, the second wrong.
const session: InlineDropdownSession = { id: '1', value: { 0: 'a', 1: 'b' } };
const student = { mode: 'evaluate', role: 'student' } as const;
const withheld = { ...student, revealCorrectResponse: false } as const;

type View = Awaited<ReturnType<typeof model>>;

const correctFlags = (out: View) => Object.values(out.choices).flatMap((area) => (area ?? []).map((choice) => choice.correct));

describe('inline-dropdown with the correct response withheld', () => {
  it('marks each dropdown and sends no correct flag or toggle', async () => {
    const out = await model(question, session, withheld);

    expect(out.feedback).toEqual({ 0: 'correct', 1: 'incorrect' });
    expect(out.responseCorrect).toBe(false);
    expect(correctFlags(out)).toEqual([undefined, undefined, undefined, undefined]);
    for (const area of Object.values(out.choices)) {
      for (const choice of area ?? []) expect(choice, choice.label).not.toHaveProperty('correct');
    }
    expect(out.showToggle).toBe(false);
  });

  it('keeps the answer key without the field, or with it true', async () => {
    const plain = await model(question, session, student);

    expect(correctFlags(plain)).toEqual([true, undefined, true, undefined]);
    expect(plain).not.toHaveProperty('showToggle');
    expect(await model(question, session, { ...student, revealCorrectResponse: true })).toEqual(plain);
  });

  it('keeps the answer key for an instructor', async () => {
    const instructor = { mode: 'evaluate', role: 'instructor' } as const;

    expect(await model(question, session, { ...instructor, revealCorrectResponse: false })).toEqual(
      await model(question, session, instructor),
    );
  });
});
