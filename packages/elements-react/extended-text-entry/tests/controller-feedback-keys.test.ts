// Controllers also run server-side, so these run without a DOM.
// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { model } from '../src/controller/index.js';

const EVALUATE = { mode: 'evaluate', role: 'student' } as any;

const question = (feedback: object | undefined) => ({ id: '1', feedbackEnabled: true, feedback }) as any;
const view = async (q: any) => (await model(q, undefined, EVALUATE)) as any;

// The controller sends a key for delivery to render in the chrome locale, and keeps the English
// next to it, which a delivery older than the key renders.
describe('extended-text-entry feedback keys', () => {
  it('keys the default feedback as authoring stores it, keeping its English', async () => {
    const out = await view(question({ type: 'default', default: 'Your answer has been submitted' }));

    expect(out).toMatchObject({ feedback: 'Your answer has been submitted', feedbackKey: 'submittedFeedback' });
  });

  it('keys a default with no stored text, which falls back to the shipped English', async () => {
    expect(await view(question({ type: 'default' }))).toMatchObject({
      feedback: 'Your answer has been submitted',
      feedbackKey: 'submittedFeedback',
    });
  });

  it('keys custom feedback left empty, which falls back to the shipped English', async () => {
    expect(await view(question({ type: 'custom', custom: '' }))).toMatchObject({
      feedback: 'Your answer has been submitted',
      feedbackKey: 'submittedFeedback',
    });
  });

  it('passes custom feedback through as content, without a key', async () => {
    const out = await view(question({ type: 'custom', custom: '<p>Thanks for writing!</p>' }));

    expect(out.feedback).toBe('<p>Thanks for writing!</p>');
    expect(out).not.toHaveProperty('feedbackKey');
  });

  it('passes an edited default through as content, without a key', async () => {
    const out = await view(question({ type: 'default', default: 'Submitted, thank you' }));

    expect(out.feedback).toBe('Submitted, thank you');
    expect(out).not.toHaveProperty('feedbackKey');
  });

  it('sends neither without feedback configured', async () => {
    const out = await view(question(undefined));

    expect(out.feedback).toBeUndefined();
    expect(out).not.toHaveProperty('feedbackKey');
  });
});
