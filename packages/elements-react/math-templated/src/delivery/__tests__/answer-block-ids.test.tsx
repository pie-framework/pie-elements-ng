import React from 'react';
import { describe, expect, it, vi } from 'vitest';
import { render, waitFor } from '@testing-library/react';

import { Main } from '../main';

vi.mock('@pie-element/shared-math-rendering-mathjax', () => ({ renderMath: () => {} }));
vi.mock('mathlive', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  MathfieldElement: (await import('./fake-mathlive')).FakeMathfieldElement,
}));

// The first render waits for MathLive's module graph to load.
const LOAD = { timeout: 10_000 };

// main.tsx is untyped, so its class declares no props.
const MathTemplated = Main as unknown as React.ComponentType<{
  model: object;
  session: object;
  onSessionChange: () => void;
}>;

// Every item on a page carries the same response ids, r0 and r1.
const item = (mode: 'gather' | 'view', answers: [string, string]) => (
  <MathTemplated
    model={{
      disabled: mode === 'view',
      view: mode === 'view',
      markup: '<p>{{0}} + 1 = {{1}}</p>',
      responses: {
        0: { id: '1', answer: 'x', alternates: {} },
        1: { id: '1', answer: 'x+1', alternates: {} },
      },
      env: { mode, role: 'student' },
    }}
    session={{ answers: { r0: { value: answers[0] }, r1: { value: answers[1] } } }}
    onSessionChange={vi.fn()}
  />
);

const ids = (root: ParentNode) => [...root.querySelectorAll('[id]')].map((el) => el.id);

const answerBlock = (root: ParentNode, responseId: string) =>
  root.querySelector(`[data-answer-block="${responseId}"]`)?.textContent;

describe('math-templated answer blocks', () => {
  it.each(['gather', 'view'] as const)('repeat no id when two items share a page (%s)', (mode) => {
    render(item(mode, ['12', '34']));
    render(item(mode, ['56', '78']));

    expect(new Set(ids(document)).size).toBe(ids(document).length);
  });

  it('show each item its own answers', async () => {
    const first = render(item('view', ['12', '34'])).container;
    const second = render(item('view', ['56', '78'])).container;

    // MathLive renders the static math once it has loaded. Wait for both items: each is
    // its own React root, and on a busy machine the second can commit in a later
    // scheduler slice than the first.
    await waitFor(() =>
      expect([first, second].map((root) => [answerBlock(root, 'r0'), answerBlock(root, 'r1')])).toEqual([
        [expect.stringContaining('12'), expect.stringContaining('34')],
        [expect.stringContaining('56'), expect.stringContaining('78')],
      ]), LOAD,
    );
    expect(first.querySelectorAll('[data-answer-block-index]')).toHaveLength(2);
  });

  it('keep their ids across re-renders', () => {
    const { container, rerender } = render(item('gather', ['12', '34']));
    const before = ids(container);

    rerender(item('gather', ['12', '34']));

    expect(ids(container)).toEqual(before);
  });
});
