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

// What fake-mathlive gives of MathLive's <math-field>.
type AnswerField = { getPrompts(): string[]; getPromptValue(id: string): string };

// main.tsx is untyped, so its class declares no props.
const MathTemplated = Main as unknown as React.ComponentType<{
  model: object;
  session: object;
  onSessionChange: () => void;
}>;

// Every item on a page carries the same response ids, r0 and r1.
const item = (mode: 'gather' | 'view', answers: [string | number, string]) => (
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

  it.each([
    ['90\\', '90'],
    ['\\', ''],
    ['\\left(9\\\\right)', '\\left(9\\right)'],
    [0, '0'],
  ])('stay editable when a saved answer is %s', async (saved, shown) => {
    // Load MathLive before the field mounts, as on a page that already shows math.
    await (await import('@pie-lib/math-input-mathlive')).loadMathLive();
    const { container } = render(item('gather', [saved, '34']));

    await waitFor(() => expect(container.querySelectorAll('math-field')).toHaveLength(2), LOAD);
    const fields = [...container.querySelectorAll('math-field')] as unknown as AnswerField[];
    expect(fields.map((field) => field.getPrompts().map((id) => field.getPromptValue(id)))).toEqual([[shown], ['34']]);
  }, 15_000);

  it('report a saved 0 as text when the item text gets another block', () => {
    const onSessionChange = vi.fn();
    const props = (markup: string) => ({
      model: { markup, responses: {}, env: { mode: 'gather', role: 'student' } },
      session: { answers: { r0: { value: 0 } } },
      onSessionChange,
    });
    const { rerender } = render(<MathTemplated {...props('<p>{{0}}</p>')} />);

    rerender(<MathTemplated {...props('<p>{{0}} + {{1}}</p>')} />);

    expect(onSessionChange).toHaveBeenLastCalledWith({ answers: { r0: { value: '0' }, r1: { value: '' } } });
  });

  // Read as an accent, the stored `\~` takes in the 7.
  it('give way to a correct answer with a typed ~ in full', async () => {
    const { container } = render(
      <MathTemplated
        model={{
          disabled: true,
          markup: '<p>{{0}}</p>',
          responses: { 0: { id: '1', answer: '5\\~7\\', alternates: {} } },
          alwaysShowCorrect: true,
          env: { mode: 'evaluate', role: 'instructor' },
        }}
        session={{ answers: {} }}
        onSessionChange={vi.fn()}
      />,
    );

    await waitFor(() => expect(container.querySelector('.ML__latex')?.textContent).toMatch(/^5.7$/), LOAD);
  });

  it('keep their ids across re-renders', () => {
    const { container, rerender } = render(item('gather', ['12', '34']));
    const before = ids(container);

    rerender(item('gather', ['12', '34']));

    expect(ids(container)).toEqual(before);
  });
});
