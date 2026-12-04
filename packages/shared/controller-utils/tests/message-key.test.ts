import { describe, expect, it } from 'vitest';
import { messageKey } from '../src/message-key.js';

describe('messageKey', () => {
  it.each(['Correct', ' Correct ', '<p>Correct</p>', '<p class="x">Correct</p>', 'Correct&nbsp;'])(
    'keys %j, the shipped default as stored',
    (text) => {
      expect(messageKey(text, 'Correct', 'correctFeedback')).toBe('correctFeedback');
    }
  );

  it.each(['Well done!', 'Correcto', 'correct', '', undefined, null, 42])(
    'leaves %j, which is authored or absent, without a key',
    (text) => {
      expect(messageKey(text, 'Correct', 'correctFeedback')).toBeUndefined();
    }
  );

  it('reads a long run of unclosed `<` in linear time', () => {
    // Matched from every `<` to the end, 100,000 of them take seconds; one pass takes milliseconds.
    const text = '<'.repeat(100_000);
    const started = performance.now();
    expect(messageKey(text, 'Correct', 'correctFeedback')).toBeUndefined();
    expect(performance.now() - started).toBeLessThan(500);
  });
});
