import { ContextProvider, createContext } from '@pie-players/pie-context';
import { afterEach, describe, expect, it } from 'vitest';
import { subscribeReadsMarkedHiddenText } from '../src/read-aloud.js';

// The key as pie-players' own copy of the context package creates it.
const playerContext = createContext<Record<string, unknown>>(Symbol.for('pie.readAloud'));

describe('subscribeReadsMarkedHiddenText', () => {
  afterEach(() => {
    document.body.innerHTML = '';
  });

  function subscribeIn(value?: Record<string, unknown>) {
    const player = document.createElement('div');
    const host = document.createElement('div');
    player.appendChild(host);
    document.body.appendChild(player);
    const provider = value
      ? new ContextProvider(player, { context: playerContext, initialValue: value })
      : undefined;
    provider?.connect();
    const answers: boolean[] = [];
    const cleanup = subscribeReadsMarkedHiddenText(host, (reads) => answers.push(reads));
    return { answers, provider, cleanup };
  }

  it("passes on the player's answer", () => {
    expect(subscribeIn({ readsMarkedHiddenText: true }).answers).toEqual([true]);
  });

  it('takes an answer without the field as no', () => {
    expect(subscribeIn({}).answers).toEqual([false]);
  });

  it('is never called without a provider', () => {
    expect(subscribeIn().answers).toEqual([]);
  });

  it('stops following the player once cleaned up', () => {
    const { answers, provider, cleanup } = subscribeIn({ readsMarkedHiddenText: true });
    cleanup();
    provider?.setValue({});
    expect(answers).toEqual([true]);
  });
});
