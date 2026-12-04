// Controllers also run server-side, so these run without a DOM.
// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { model } from '../src/controller/index.js';

const EVALUATE = { mode: 'evaluate', role: 'student' } as any;

const part = (extra: object = {}) => ({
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
});

const SESSION = { value: { partA: { value: ['a'] }, partB: { value: ['b'] } } } as any;

const view = async (question: object, env = EVALUATE) => (await model(question as any, SESSION, env)) as any;

// Each part renders through multiple-choice's delivery, which renders the key in the chrome locale;
// the English next to it is what a delivery older than the key renders.
describe('ebsr feedback keys', () => {
  it("keys each part's default feedback, keeping its English", async () => {
    const out = await view({ partA: part(), partB: part() });

    for (const key of ['partA', 'partB']) {
      const [a, b] = out[key].choices;
      expect(a).toMatchObject({ feedback: 'Correct', feedbackKey: 'correctFeedback' });
      expect(b).toMatchObject({ feedback: 'Incorrect', feedbackKey: 'incorrectFeedback' });
    }
  });

  it('passes custom feedback through as content, without a key', async () => {
    const [, , c, d] = (await view({ partA: part(), partB: part() })).partA.choices;

    expect(c.feedback).toBe('<p>Not quite</p>');
    expect(c).not.toHaveProperty('feedbackKey');
    expect(d).not.toHaveProperty('feedback');
    expect(d).not.toHaveProperty('feedbackKey');
  });

  it("passes a part's authored default through as content, keying only the side it leaves unset", async () => {
    const out = await view({ partA: part({ defaultFeedback: { correct: 'Correct' } }), partB: part() });
    const [a, b] = out.partA.choices;

    // Authored text is content even when it reads as the shipped English.
    expect(a.feedback).toBe('Correct');
    expect(a).not.toHaveProperty('feedbackKey');
    expect(b).toMatchObject({ feedback: 'Incorrect', feedbackKey: 'incorrectFeedback' });
    expect(out.partB.choices[0]).toMatchObject({ feedbackKey: 'correctFeedback' });
  });

  it('sends no feedback, nor a key, outside evaluate mode', async () => {
    const [a] = (await view({ partA: part(), partB: part() }, { mode: 'gather', role: 'student' } as any)).partA.choices;

    expect(a).not.toHaveProperty('feedback');
    expect(a).not.toHaveProperty('feedbackKey');
  });
});
