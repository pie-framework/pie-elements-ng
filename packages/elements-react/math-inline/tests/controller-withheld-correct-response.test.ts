// @vitest-environment node
import { describe, expect, it } from 'vitest';
import type { PieEnvironment } from '@pie-element/shared-types';
import { model } from '../src/controller/index.js';
import type { MathInlineModel, MathInlineSession } from '../src/types.js';

const ANSWER = '\\frac{7}{8}';

const question = (extra: Partial<MathInlineModel> = {}): MathInlineModel => ({
  id: '1',
  element: 'math-inline',
  responseType: 'Advanced Multi',
  expression: 'x = {{response}}',
  responses: [
    { id: '1', answer: `x = ${ANSWER}`, validation: 'literal', alternates: { 1: 'x = 0.875' } },
  ],
  note: `<p>Also accepted: ${ANSWER}</p>`,
  feedbackEnabled: true,
  // Authored feedback for a level the student did not reach.
  feedback: { correct: { type: 'custom', custom: `Right: x = ${ANSWER}` }, incorrect: { type: 'default' } },
  // Fields the element does not read.
  defaultResponse: { id: 'd', answer: ANSWER },
  config: { responses: [{ id: '1', answer: ANSWER }] },
  ...extra,
});

const wrong: MathInlineSession = { id: '1', answers: { r1: { value: '1' } }, completeAnswer: 'x = 1' };
const student = { mode: 'evaluate', role: 'student' } as const;
const withheld = { ...student, revealCorrectResponse: false } as const;

type View = Awaited<ReturnType<typeof model>>;

/** The view model without the env it carries, which differs by the field under test. */
const withoutEnv = (out: View) => ({ ...out, config: { ...out.config, env: undefined } });
const view = (env: PieEnvironment) => model(question(), wrong, env);

describe('math-inline with the correct response withheld', () => {
  it('marks the answer and sends nothing of the correct response', async () => {
    const out = await view(withheld);

    expect(out.correctness).toMatchObject({ correctness: 'incorrect', correct: false });
    expect(out.feedback).toBe('Incorrect');
    expect(out.config.responses).toEqual([]);
    expect(out.config.showNote).toBe(false);
    expect(out.config).not.toHaveProperty('feedback');
    expect(out.config).not.toHaveProperty('note');
    expect(out.config).not.toHaveProperty('defaultResponse');
    expect(out.config).not.toHaveProperty('config');
    expect(out).not.toHaveProperty('correctResponse');
    expect(out.showToggle).toBe(false);
    expect(JSON.stringify(out)).not.toContain('frac{7}{8}');
    expect(JSON.stringify(out)).not.toContain('0.875');
  });

  it('keeps the responses and the note without the field, or with it true', async () => {
    const plain = await view(student);

    expect(plain.config.responses?.[0]?.answer).toBe(`x = ${ANSWER}`);
    expect(plain.config.showNote).toBe(true);
    expect(plain.config.feedback?.correct).toMatchObject({ custom: `Right: x = ${ANSWER}` });
    expect(plain).not.toHaveProperty('showToggle');
    expect(withoutEnv(await view({ ...student, revealCorrectResponse: true }))).toEqual(withoutEnv(plain));
  });

  it('keeps them for an instructor', async () => {
    const instructor = { mode: 'evaluate', role: 'instructor' } as const;

    expect(withoutEnv(await view({ ...instructor, revealCorrectResponse: false }))).toEqual(
      withoutEnv(await view(instructor)),
    );
  });

  it('sends a student nothing of the correct response in gather or view either', async () => {
    for (const mode of ['gather', 'view'] as const) {
      const out = await view({ mode, role: 'student' });

      expect(out.config.responses, mode).toEqual([]);
      for (const field of ['feedback', 'note', 'defaultResponse', 'config']) {
        expect(out.config, `${mode}: ${field}`).not.toHaveProperty(field);
      }
      expect(JSON.stringify(out), mode).not.toContain('frac{7}{8}');
      expect(JSON.stringify(out), mode).not.toContain('0.875');
    }
  });

  it('leaves gather mode as it is', async () => {
    const gather = { mode: 'gather', role: 'student' } as const;

    expect(withoutEnv(await view({ ...gather, revealCorrectResponse: false }))).toEqual(withoutEnv(await view(gather)));
  });
});
