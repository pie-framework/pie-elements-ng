import { describe, expect, it } from 'vitest';
import { withholdsCorrectResponse } from '../src/correct-response.js';

describe('withholdsCorrectResponse', () => {
  it('withholds in evaluate mode from a student when the player says not to reveal', () => {
    expect(
      withholdsCorrectResponse({ mode: 'evaluate', role: 'student', revealCorrectResponse: false })
    ).toBe(true);
  });

  it('withholds when no role is given, which is a student', () => {
    expect(withholdsCorrectResponse({ mode: 'evaluate', revealCorrectResponse: false })).toBe(true);
  });

  it.each([
    ['without the field', { mode: 'evaluate', role: 'student' }],
    ['with the field true', { mode: 'evaluate', role: 'student', revealCorrectResponse: true }],
    ['for an instructor', { mode: 'evaluate', role: 'instructor', revealCorrectResponse: false }],
    ['in gather mode', { mode: 'gather', role: 'student', revealCorrectResponse: false }],
    ['in view mode', { mode: 'view', role: 'student', revealCorrectResponse: false }],
  ] as const)('reveals %s', (_name, env) => {
    expect(withholdsCorrectResponse(env)).toBe(false);
  });

  it('reveals without an env', () => {
    expect(withholdsCorrectResponse(undefined)).toBe(false);
    expect(withholdsCorrectResponse(null)).toBe(false);
  });
});
