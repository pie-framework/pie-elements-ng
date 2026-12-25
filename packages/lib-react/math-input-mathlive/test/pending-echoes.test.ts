import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ECHO_LIFETIME_MS, PendingEchoes, SessionEchoes } from '../src/pending-echoes';

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('PendingEchoes', () => {
  const reported = (...values: string[]) => {
    const echoes = new PendingEchoes();

    values.forEach((value) => echoes.push(value));

    return echoes;
  };

  it('takes each reported value in order, also when the parent skips some', () => {
    const echoes = reported('1', '12', '123');

    expect(echoes.take('1')).toBe(true);
    expect(echoes.take('123')).toBe(true);
  });

  it('takes a value that the parent hands back twice', () => {
    const echoes = reported('1', '12');

    expect(echoes.take('1')).toBe(true);
    expect(echoes.take('1')).toBe(true);
  });

  it('does not take a value from before the last echo, or one it never reported', () => {
    const echoes = reported('1', '12');

    expect(echoes.take('12')).toBe(true);
    expect(echoes.take('1')).toBe(false);
    expect(echoes.take('7')).toBe(false);
  });

  it('does not take a value reported too long ago', () => {
    const echoes = reported('1');

    vi.advanceTimersByTime(ECHO_LIFETIME_MS);

    expect(echoes.take('1')).toBe(false);
  });

  it('does not hold on to values that never come back', () => {
    const echoes = reported('1', '12');

    vi.advanceTimersByTime(ECHO_LIFETIME_MS);
    echoes.push('123');

    expect(echoes.entries).toHaveLength(1);
  });
});

describe('SessionEchoes', () => {
  const answers = (value: string) => ({ r1: { value } });

  /** The element's own session after a student typed each value, and the echoes of it. */
  const typed = (...values: string[]) => {
    const echoes = new SessionEchoes();
    const session: Record<string, unknown> = { id: 's1' };

    values.forEach((value) => {
      session.answers = answers(value);
      session.completeAnswer = `x=${value}`;
      echoes.report(session);
    });

    return { echoes, session };
  };

  it('writes the newer answers into a late echo', () => {
    const { echoes, session } = typed('1', '12');
    const late = { id: 's1', answers: answers('1'), completeAnswer: 'x=1' };

    echoes.receive(late, session);

    expect(late).toEqual({ id: 's1', answers: answers('12'), completeAnswer: 'x=12' });
  });

  it('writes the newer Simple response into a late echo', () => {
    const echoes = new SessionEchoes();

    echoes.report({ response: '1' });
    echoes.report({ response: '12' });
    const late = { response: '1' };

    echoes.receive(late, { response: '12' });

    expect(late.response).toEqual('12');
  });

  it('recognizes an echo whose keys a store reordered', () => {
    const echoes = new SessionEchoes();

    echoes.report({ answers: { r1: { value: '1' }, r2: { value: '' } } });
    echoes.report({ answers: { r1: { value: '12' }, r2: { value: '' } } });
    const late = { answers: { r2: { value: '' }, r1: { value: '1' } } };

    echoes.receive(late, {});

    expect(late.answers.r1.value).toEqual('12');
  });

  it('keeps recognizing late echoes after the host re-sent the object the element writes to', () => {
    const { echoes, session } = typed('1', '12');
    const late = { id: 's1', answers: answers('1') };

    echoes.receive(session, session);
    echoes.receive(late, session);

    expect(late.answers).toEqual(answers('12'));
  });

  it.each([
    ['answers the student never typed', { id: 's1', answers: answers('7') }],
    ['a reset', { id: 's1' }],
    ['another session with the same answers', { id: 's2', answers: answers('1') }],
  ])('leaves %s as the host set it, and forgets the earlier answers', (_name, next) => {
    const { echoes, session } = typed('1', '12');
    const before = structuredClone(next);

    echoes.receive(next, session);
    expect(next).toEqual(before);

    const later = { id: 's1', answers: answers('1') };
    echoes.receive(later, next);
    expect(later.answers).toEqual(answers('1'));
  });

  it('leaves an earlier answer set after the echoes expired', () => {
    const { echoes, session } = typed('1', '12');
    const restored = { id: 's1', answers: answers('1') };

    vi.advanceTimersByTime(ECHO_LIFETIME_MS);
    echoes.receive(restored, session);

    expect(restored.answers).toEqual(answers('1'));
  });

  it('accepts no session', () => {
    const { echoes, session } = typed('1');

    expect(() => echoes.receive(undefined, session)).not.toThrow();
  });
});
