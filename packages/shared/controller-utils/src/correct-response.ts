import type { PieEnvironment } from '@pie-element/shared-types';

/**
 * Whether `model()` withholds the correct response: in `evaluate` mode, from a student, when the
 * player sets `revealCorrectResponse: false`. The element then marks the student's own response
 * right or wrong, and sends nothing of the correct one: no answer key, no correct-answer note and
 * `showToggle: false`. An instructor always gets the key, and an env without the field keeps
 * today's evaluate rendering. Gather and view are not this check's concern.
 */
export const withholdsCorrectResponse = (
  env: Partial<Pick<PieEnvironment, 'mode' | 'role' | 'revealCorrectResponse'>> | null | undefined
): boolean =>
  env?.mode === 'evaluate' && env.role !== 'instructor' && env.revealCorrectResponse === false;
