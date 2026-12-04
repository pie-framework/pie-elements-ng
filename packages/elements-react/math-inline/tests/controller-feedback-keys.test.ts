// Controllers also run server-side, so these run without a DOM.
// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { model } from '../src/controller/index.js';

const EVALUATE = { mode: 'evaluate', role: 'student' } as any;

// Authoring stores the English defaults in the model, so items carry them as saved.
const STORED_DEFAULTS = {
  correct: { default: 'Correct', type: 'default' },
  incorrect: { default: 'Incorrect', type: 'default' },
  partial: { default: 'Nearly', type: 'default' },
};

const question = (feedback: object = STORED_DEFAULTS) =>
  ({
    responseType: 'Simple',
    responses: [{ id: '1', answer: 'n+9', validation: 'literal' }],
    feedbackEnabled: true,
    feedback,
  }) as any;

const view = async (q: any, response?: string) =>
  (await model(q, response === undefined ? undefined : ({ id: '1', response } as any), EVALUATE)) as any;

// The controller sends a key for delivery to render in the chrome locale, and keeps the English
// next to it, which a delivery older than the key renders.
describe('math-inline feedback keys', () => {
  it('keys the default correct feedback, keeping its English', async () => {
    expect(await view(question(), 'n+9')).toMatchObject({ feedback: 'Correct', feedbackKey: 'correctFeedback' });
  });

  it('keys the default incorrect feedback, keeping its English', async () => {
    expect(await view(question(), 'n+8')).toMatchObject({ feedback: 'Incorrect', feedbackKey: 'incorrectFeedback' });
  });

  it('keys the unanswered default, which the shared defaults supply', async () => {
    expect(await view(question())).toMatchObject({
      feedback: 'You have not entered a response',
      feedbackKey: 'unansweredFeedback',
    });
  });

  it('keys a default whose stored text is empty, which falls back to the shipped English', async () => {
    const stored = { ...STORED_DEFAULTS, correct: { default: '', type: 'default' } };

    expect(await view(question(stored), 'n+9')).toMatchObject({ feedback: 'Correct', feedbackKey: 'correctFeedback' });
  });

  it('keys custom feedback left empty, which falls back to the shipped English', async () => {
    const empty = { ...STORED_DEFAULTS, correct: { type: 'custom', custom: '' } };

    expect(await view(question(empty), 'n+9')).toMatchObject({ feedback: 'Correct', feedbackKey: 'correctFeedback' });
  });

  it('passes custom feedback through as content, without a key', async () => {
    const custom = { ...STORED_DEFAULTS, correct: { type: 'custom', custom: '<p>Correct</p>' } };
    const out = await view(question(custom), 'n+9');

    expect(out.feedback).toBe('<p>Correct</p>');
    expect(out.feedbackKey).toBeUndefined();
  });

  it('passes an edited default through as content, without a key', async () => {
    const edited = { ...STORED_DEFAULTS, correct: { default: 'Great work', type: 'default' } };
    const out = await view(question(edited), 'n+9');

    expect(out.feedback).toBe('Great work');
    expect(out.feedbackKey).toBeUndefined();
  });

  it('sends neither for feedback of type none, the shipped model default', async () => {
    const out = await view(question({ correct: { default: 'Correct', type: 'none' } }), 'n+9');

    expect(out.feedback).toBeUndefined();
    expect(out).not.toHaveProperty('feedbackKey');
  });
});
