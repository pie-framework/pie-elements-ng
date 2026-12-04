import { describe, expect, it } from 'vitest';
import { messageKey } from '../src/message-key.js';

describe('messageKey', () => {
  it.each(['Correct', ' Correct ', '<p>Correct</p>', 'Correct&nbsp;'])(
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
});
