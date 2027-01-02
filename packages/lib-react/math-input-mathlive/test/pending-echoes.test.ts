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

  const change = (value: string) => ({ answers: answers(value), completeAnswer: `x=${value}` });

  /** The element's own session, restored with an answer, after a student typed each value. */
  const typed = (...values: string[]) => {
    const echoes = new SessionEchoes();
    const session: Record<string, unknown> = { id: 's1', answers: answers('0') };

    values.forEach((value) => echoes.change(session, change(value)));

    return { echoes, session };
  };

  it('writes the newer answers into a late echo', () => {
    const { echoes } = typed('1', '12');
    const late = { id: 's1', answers: answers('1'), completeAnswer: 'x=1' };

    echoes.receive(late);

    expect(late).toEqual({ id: 's1', answers: answers('12'), completeAnswer: 'x=12' });
  });

  it('writes the newer Simple response into a late echo', () => {
    const echoes = new SessionEchoes();
    const session = {};

    echoes.change(session, { response: '1' });
    echoes.change(session, { response: '12' });
    const late = { response: '1' };

    echoes.receive(late);

    expect(late.response).toEqual('12');
  });

  it('recognizes an echo whose keys a store reordered', () => {
    const echoes = new SessionEchoes();
    const session = {};

    echoes.change(session, { answers: { r1: { value: '1' }, r2: { value: '' } } });
    echoes.change(session, { answers: { r1: { value: '12' }, r2: { value: '' } } });
    const late = { answers: { r2: { value: '' }, r1: { value: '1' } } };

    echoes.receive(late);

    expect(late.answers.r1.value).toEqual('12');
  });

  it.each([
    ['with an answer', { id: 's1', answers: answers('0') }],
    ['without answers', { id: 's1' }],
  ])('writes the first keys into a copy from before them, of a session %s', (_name, session) => {
    const echoes = new SessionEchoes();
    const untouched = structuredClone(session);

    echoes.receive(session);
    echoes.change(session, change('1'));
    echoes.receive(untouched);

    expect(untouched).toEqual({ id: 's1', ...change('1') });
  });

  it('writes the newer answers into a copy made after a long pause, right before the next key', () => {
    const { echoes, session } = typed('1');

    vi.advanceTimersByTime(ECHO_LIFETIME_MS * 2);
    const late = structuredClone(session);
    echoes.change(session, change('12'));
    vi.advanceTimersByTime(ECHO_LIFETIME_MS - 1);
    echoes.receive(late);

    expect(late.answers).toEqual(answers('12'));
  });

  it('recognizes a late echo of an answer the student typed twice', () => {
    const { echoes } = typed('1', '12', '1');

    echoes.receive({ id: 's1', answers: answers('1') });
    const late = { id: 's1', answers: answers('12') };
    echoes.receive(late);

    expect(late.answers).toEqual(answers('1'));
  });

  it('leaves a reset to no answers once the state before the first key expired', () => {
    const echoes = new SessionEchoes();
    const session = { id: 's1' };

    echoes.change(session, change('1'));
    vi.advanceTimersByTime(ECHO_LIFETIME_MS);
    echoes.change(session, change('12'));
    const reset = { id: 's1' };
    echoes.receive(reset);

    expect(reset).toEqual({ id: 's1' });
  });

  it('writes the newest answers into every late echo, also after the host handed back the latest state', () => {
    const { echoes, session } = typed('1', '12', '123');
    let current = session;

    for (const value of ['123', '12', '1', '0', '123', '1']) {
      const next = { id: 's1', answers: answers(value) };
      echoes.receive(next);
      expect(next.answers).toEqual(answers('123'));
      current = next;
    }

    echoes.change(current, change('1234'));
    const late = { id: 's1', answers: answers('1') };
    echoes.receive(late);
    expect(late.answers).toEqual(answers('1234'));
  });

  it.each([
    ['a copy of the latest state', (session: object) => structuredClone(session)],
    ['the object the element writes to', (session: object) => session],
  ])('keeps typed answers over a session without answers after the host set %s, until it expires', (_name, handBack) => {
    const echoes = new SessionEchoes();
    const session = { id: 's1' };

    echoes.change(session, change('1'));
    vi.advanceTimersByTime(100);
    echoes.change(session, change('12'));
    const current = handBack(session);
    echoes.receive(current);

    vi.advanceTimersByTime(ECHO_LIFETIME_MS - 101);
    const late = { id: 's1' };
    echoes.receive(late);
    expect(late).toEqual({ id: 's1', ...change('12') });

    vi.advanceTimersByTime(1);
    const attempt = { id: 's1' };
    echoes.receive(attempt);
    expect(attempt).toEqual({ id: 's1' });
  });

  describe.each(['pie-item-player', 'pie-player'])('in a %s', (tag) => {
    const inPlayer = (id: string) => {
      const player = Object.assign(document.createElement(tag), { session: { id, data: [] as object[] } });
      const element = player.appendChild(document.createElement('div'));
      return { player, echoes: new SessionEchoes(element) };
    };

    it('leaves a new attempt empty', () => {
      const { player, echoes } = inPlayer('attempt-1');
      const session = { id: 'm1' };
      echoes.receive(session);
      echoes.change(session, change('12'));

      player.session = { id: 'attempt-2', data: [] };
      const attempt = { id: 'm1' };
      echoes.receive(attempt);
      expect(attempt).toEqual({ id: 'm1' });
    });

    it.each(['attempt-1', ''])('keeps typed answers over a late copy of the same attempt with id "%s"', (id) => {
      const { player, echoes } = inPlayer('attempt-1');
      const session = { id: 'm1' };
      echoes.receive(session);
      echoes.change(session, change('12'));

      player.session = { id, data: [] };
      const late = { id: 'm1' };
      echoes.receive(late);
      expect(late).toEqual({ id: 'm1', ...change('12') });

      player.session = { id: 'attempt-2', data: [] };
      const attempt = { id: 'm1' };
      echoes.receive(attempt);
      expect(attempt).toEqual({ id: 'm1' });
    });
  });

  it('keeps recognizing late echoes after the host re-sent the object the element writes to', () => {
    const { echoes, session } = typed('1', '12');
    const late = { id: 's1', answers: answers('1') };

    echoes.receive(session);
    echoes.receive(late);

    expect(late.answers).toEqual(answers('12'));
  });

  it.each([
    ['answers the student never typed', { id: 's1', answers: answers('7') }],
    ['a reset', { id: 's1' }],
    ['another session with the same answers', { id: 's2', answers: answers('1') }],
  ])('leaves %s as the host set it, and forgets the earlier answers', (_name, next) => {
    const { echoes } = typed('1', '12');
    const before = structuredClone(next);

    echoes.receive(next);
    expect(next).toEqual(before);

    const later = { id: 's1', answers: answers('1') };
    echoes.receive(later);
    expect(later.answers).toEqual(answers('1'));
  });

  it.each([
    ['restores an earlier answer', () => {}],
    ['a student types', (echoes: SessionEchoes, session: object) => echoes.change(session, change('5'))],
  ])('forgets the earlier answers when the host gives the same object another id and %s', (_name, act) => {
    const { echoes, session } = typed('1', '12');

    Object.assign(session, { id: 's2', answers: answers('1') });
    act(echoes, session);
    const expected = structuredClone(session);
    echoes.receive(session);
    expect(session).toEqual(expected);

    const restored = { id: 's2', answers: answers('12') };
    echoes.receive(restored);
    expect(restored.answers).toEqual(answers('12'));
  });

  it('leaves an earlier answer set after the echoes expired', () => {
    const { echoes } = typed('1', '12');
    const restored = { id: 's1', answers: answers('1') };

    vi.advanceTimersByTime(ECHO_LIFETIME_MS);
    echoes.receive(restored);

    expect(restored.answers).toEqual(answers('1'));
  });

  it('accepts no session', () => {
    const { echoes } = typed('1');

    expect(() => echoes.receive(undefined)).not.toThrow();
  });
});
