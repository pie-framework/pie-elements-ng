// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { model } from '../src/controller/index.js';
import type { ExplicitConstructedResponseModel, ExplicitConstructedResponseSession } from '../src/types.js';

const question = (extra: Partial<ExplicitConstructedResponseModel> = {}): ExplicitConstructedResponseModel => ({
  id: '1',
  element: 'explicit-constructed-response',
  markup: '<p>{{0}} is the capital of {{1}}.</p>',
  choices: {
    0: [
      { label: 'Paris', value: '0' },
      { label: 'Paree', value: '1' },
    ],
    1: [{ label: 'France', value: '0' }],
  },
  maxLengthPerChoiceEnabled: false,
  note: '<p>Any spelling of Paris counts.</p>',
  ...extra,
});
// The first blank right, the second wrong.
const session: ExplicitConstructedResponseSession = { id: '1', value: { 0: 'Paris', 1: 'Spain' } };
const student = { mode: 'evaluate', role: 'student' } as const;
const withheld = { ...student, revealCorrectResponse: false } as const;

describe('explicit-constructed-response with the correct response withheld', () => {
  it('marks each blank and sends no accepted answer, note or toggle', async () => {
    const out = await model(question(), session, withheld);

    expect(out.feedback).toEqual({ 0: 'correct', 1: 'incorrect' });
    expect(out.responseCorrect).toBe(false);
    expect(out.choices).toEqual({});
    expect(out.showNote).toBe(false);
    expect(out.note).toBeUndefined();
    expect(out.showToggle).toBe(false);
    // The markup names none of the answers, so none can be in the view model.
    for (const answer of ['Paris', 'Paree', 'France']) {
      expect(JSON.stringify(out), answer).not.toContain(answer);
    }
  });

  it('sizes no blank from the answers unless the input is capped, as in gather', async () => {
    expect((await model(question(), session, withheld)).maxLengthPerChoice).toEqual([]);
    expect((await model(question({ maxLengthPerChoiceEnabled: true }), session, withheld)).maxLengthPerChoice[0]).toBeGreaterThan(0);
  });

  it('keeps the answer key without the field, or with it true', async () => {
    const plain = await model(question(), session, student);

    expect(plain.choices[0][0].label).toBe('Paris');
    expect(plain.showNote).toBe(true);
    expect(plain.note).toBe('<p>Any spelling of Paris counts.</p>');
    expect(plain).not.toHaveProperty('showToggle');
    expect(await model(question(), session, { ...student, revealCorrectResponse: true })).toEqual(plain);
  });

  it('sends a student no accepted answer or note in gather or view either', async () => {
    for (const mode of ['gather', 'view'] as const) {
      const out = await model(question(), session, { mode, role: 'student' });

      expect(out.choices, mode).toEqual({});
      expect(out.note, mode).toBeUndefined();
      for (const answer of ['Paris', 'Paree', 'France']) {
        expect(JSON.stringify(out), `${mode}: ${answer}`).not.toContain(answer);
      }
    }
  });

  it('sends an instructor the note in view', async () => {
    const out = await model(question(), session, { mode: 'view', role: 'instructor' });

    expect(out.showNote).toBe(true);
    expect(out.note).toBe('<p>Any spelling of Paris counts.</p>');
  });

  it('keeps the answer key for an instructor', async () => {
    const instructor = { mode: 'evaluate', role: 'instructor' } as const;

    expect(await model(question(), session, { ...instructor, revealCorrectResponse: false })).toEqual(
      await model(question(), session, instructor),
    );
  });
});
