// Controllers also run server-side, so these run without a DOM.
// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { model } from '../src/controller/index.js';

const EVALUATE = { mode: 'evaluate', role: 'student' } as any;

const question = (extra: object = {}) =>
  ({
    choiceMode: 'radio',
    feedbackEnabled: true,
    lockChoiceOrder: true,
    choices: [
      { value: 'a', label: 'A', correct: true, feedback: { type: 'default' } },
      { value: 'b', label: 'B', feedback: { type: 'default' } },
      { value: 'c', label: 'C', feedback: { type: 'custom', value: '<p>Not quite</p>' } },
      { value: 'd', label: 'D', feedback: { type: 'none' } },
    ],
    ...extra,
  }) as any;

const choices = async (q: any) => ((await model(q, { value: ['a'] } as any, EVALUATE)) as any).choices;

// The controller sends a key for delivery to render in the chrome locale, and keeps the English
// next to it, which a delivery older than the key renders.
describe('multiple-choice feedback keys', () => {
  it('keys the default feedback, keeping its English', async () => {
    const [a, b] = await choices(question());

    expect(a).toMatchObject({ feedback: 'Correct', feedbackKey: 'correctFeedback' });
    expect(b).toMatchObject({ feedback: 'Incorrect', feedbackKey: 'incorrectFeedback' });
  });

  it('passes custom feedback through as content, without a key', async () => {
    const [, , c, d] = await choices(question());

    expect(c.feedback).toBe('<p>Not quite</p>');
    expect(c.feedbackKey).toBeUndefined();
    expect(d.feedback).toBeUndefined();
    expect(d.feedbackKey).toBeUndefined();
  });

  it('passes an authored default through as content, without a key', async () => {
    const [a, b] = await choices(question({ defaultFeedback: { correct: 'Well done', incorrect: 'Incorrect' } }));

    expect(a).toMatchObject({ feedback: 'Well done' });
    expect(a.feedbackKey).toBeUndefined();
    // Authored text is content even when it reads as the shipped English.
    expect(b).toMatchObject({ feedback: 'Incorrect' });
    expect(b.feedbackKey).toBeUndefined();
  });

  it('keys the side an authored default leaves unset', async () => {
    const [a, b] = await choices(question({ defaultFeedback: { correct: 'Well done' } }));

    expect(a.feedbackKey).toBeUndefined();
    expect(b).toMatchObject({ feedback: 'Incorrect', feedbackKey: 'incorrectFeedback' });
  });

  it('sends no feedback, nor a key, outside evaluate mode', async () => {
    const view = (await model(question(), { value: ['a'] } as any, { mode: 'gather', role: 'student' } as any)) as any;

    expect(view.choices[0].feedback).toBeUndefined();
    expect(view.choices[0].feedbackKey).toBeUndefined();
  });
});
