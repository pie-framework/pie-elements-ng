import React, { createRef } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { act, render } from '@testing-library/react';

import { Main } from '../main';

vi.mock('@pie-element/shared-math-rendering-mathjax', () => ({ renderMath: () => {} }));

const MatchList = Main as unknown as React.ComponentType<Record<string, unknown>>;

const model = {
  mode: 'gather',
  config: {
    prompt: 'Match each event to its year.',
    prompts: [
      { id: 1, title: 'Boston Tea Party', relatedAnswer: 3 },
      { id: 2, title: 'Declaration of Independence', relatedAnswer: 4 },
    ],
    answers: [
      { id: 3, title: '1773' },
      { id: 4, title: '1776' },
    ],
    duplicates: false,
  },
};

const setup = (value: Record<string, number>, eliminatedChoices: string[]) => {
  const ref = createRef<any>();
  const onSessionChange = vi.fn();
  render(
    <MatchList
      ref={ref}
      model={model}
      session={{ value: { ...value } }}
      onSessionChange={onSessionChange}
      eliminatedChoices={eliminatedChoices}
    />,
  );
  return { main: ref.current, onSessionChange };
};

const drop = (main: any, activeData: object, overData: object) =>
  act(() => main.onPlaceAnswer({ active: { data: { current: activeData } }, over: { data: { current: overData } } }));

// A keyboard drag outlives the block that disables its tile, so its drop is what has to be refused.
describe('match-list drops the answer eliminator blocks', () => {
  it('refuses a blocked pool choice, and places it once it is restored', () => {
    const blocked = setup({}, ['4']);
    drop(blocked.main, { type: 'choice', id: 4 }, { type: 'drop-zone', promptId: 2 });
    expect(blocked.onSessionChange).not.toHaveBeenCalled();

    const restored = setup({}, []);
    drop(restored.main, { type: 'choice', id: 4 }, { type: 'drop-zone', promptId: 2 });
    expect(restored.onSessionChange).toHaveBeenCalledWith({ value: { 2: 4 } });
  });

  it('refuses moving a placed answer while the masking mode blocks it', () => {
    const { main, onSessionChange } = setup({ 1: 3 }, ['placed:1', '4']);
    drop(main, { type: 'choice', id: 3, promptId: 1 }, { type: 'choices-pool' });
    expect(onSessionChange).not.toHaveBeenCalled();
  });
});
