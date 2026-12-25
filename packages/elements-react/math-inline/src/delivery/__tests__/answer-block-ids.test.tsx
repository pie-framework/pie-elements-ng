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
const MathInline = Main as unknown as React.ComponentType<{ model: object; session: object; onSessionChange: () => void }>;

// Every item on a page carries the same element id and the same response ids, r1 and r2.
const item = (
  mode: 'gather' | 'view' | 'evaluate',
  answers: [string | number, string],
  expression = '{{response}} + 1 = {{response}}',
) => (
  <MathInline
    model={{
      disabled: mode !== 'gather',
      view: mode !== 'gather',
      config: {
        id: '1',
        expression,
        responseType: 'Advanced Multi',
        responses: [{ id: '1', answer: 'x', alternates: {} }],
        env: { mode, role: 'student' },
      },
    }}
    session={{ answers: { r1: { value: answers[0] }, r2: { value: answers[1] } } }}
    onSessionChange={vi.fn()}
  />
);

const ids = (root: ParentNode) => [...root.querySelectorAll('[id]')].map((el) => el.id);

const describedBy = (root: ParentNode) =>
  [...root.querySelectorAll('[aria-describedby]')].flatMap((el) =>
    (el.getAttribute('aria-describedby') || '').split(/\s+/).filter(Boolean),
  );

const answerBlock = (root: ParentNode, responseId: string) =>
  root.querySelector(`[data-answer-block="${responseId}"]`)?.textContent;

describe('math-inline answer blocks', () => {
  it.each(['gather', 'view'] as const)('repeat no id when two items share a page (%s)', (mode) => {
    render(item(mode, ['12', '34']));
    render(item(mode, ['56', '78']));

    expect(new Set(ids(document)).size).toBe(ids(document).length);
  });

  it('show each item its own answers and keypad instructions', async () => {
    const first = render(item('view', ['12', '34'])).container;
    const second = render(item('view', ['56', '78'])).container;

    // MathLive renders the static math once it has loaded, and each item is its own root, which
    // React may commit in a later task than the other's.
    await waitFor(() =>
      expect([answerBlock(first, 'r1'), answerBlock(first, 'r2')]).toEqual([
        expect.stringContaining('12'),
        expect.stringContaining('34'),
      ]), LOAD,
    );
    await waitFor(() =>
      expect([answerBlock(second, 'r1'), answerBlock(second, 'r2')]).toEqual([
        expect.stringContaining('56'),
        expect.stringContaining('78'),
      ]), LOAD,
    );

    // Both answer blocks are prompts of one field, which the instructions describe.
    for (const root of [render(item('gather', ['', ''])).container, render(item('gather', ['', ''])).container]) {
      await waitFor(() => expect(describedBy(root)).toHaveLength(1), LOAD);
      for (const id of describedBy(root)) {
        expect(root.querySelector(`[id="${id}"]`)).not.toBeNull();
      }
    }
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

    await waitFor(() => expect(container.querySelector('math-field')).not.toBeNull(), LOAD);
    const field = container.querySelector('math-field') as unknown as AnswerField;
    expect(field.getPrompts().map((id) => [id, field.getPromptValue(id)])).toEqual([
      ['r1', shown],
      ['r2', '34'],
    ]);
  }, 15_000);

  it('keep a saved 0 in evaluate mode, back in gather mode and with other item text', async () => {
    await (await import('@pie-lib/math-input-mathlive')).loadMathLive();
    const { container, rerender } = render(item('gather', [0, '34']));
    const shown = () => {
      const field = container.querySelector('math-field') as unknown as AnswerField | null;
      return field?.getPromptValue('r1');
    };

    await waitFor(() => expect(shown()).toEqual('0'), LOAD);
    rerender(item('evaluate', [0, '34']));
    await waitFor(() => expect(answerBlock(container, 'r1')).toContain('0'), LOAD);
    rerender(item('gather', [0, '34']));
    await waitFor(() => expect(shown()).toEqual('0'), LOAD);
    rerender(item('gather', [0, '34'], '{{response}} + 2 = {{response}}'));
    await waitFor(() => expect(shown()).toEqual('0'), LOAD);
  }, 15_000);

  it('keep the text before a block out of the block', async () => {
    await (await import('@pie-lib/math-input-mathlive')).loadMathLive();
    const { container } = render(item('gather', ['12', '34'], '5\\~{{response}} = \\{{response}}'));

    await waitFor(() => expect(container.querySelector('math-field')).not.toBeNull(), LOAD);
    const field = container.querySelector('math-field') as unknown as { value: string };
    expect(field.value.replace(/\s/g, '')).toEqual('5\\typedTilde\\placeholder[r1]{12}=\\placeholder[r2]{34}');
  }, 15_000);

  // Read as an accent, the stored `\~` takes in the 7.
  it.each(['Advanced Multi', 'Simple'])('give way to a correct answer with a typed ~ in full (%s)', async (responseType) => {
    const { container } = render(
      <MathInline
        model={{
          disabled: true,
          config: {
            id: '1',
            expression: '{{response}}',
            responseType,
            responses: [{ id: '1', answer: '5\\~7\\', alternates: {} }],
            alwaysShowCorrect: true,
            env: { mode: 'evaluate', role: 'instructor' },
          },
        }}
        session={{ answers: {} }}
        onSessionChange={vi.fn()}
      />,
    );

    await waitFor(() => expect(container.querySelector('.ML__latex')?.textContent).toMatch(/^5.7$/), LOAD);
  });

  it.each([
    ['5\\~7\\', /^5.7$/],
    ['\\(2,3\\)', /^\(2,3\)$/],
    [0, /^0$/],
  ])('show a submitted Simple answer of %s in full', async (response, shown) => {
    const { container } = render(
      <MathInline
        model={{
          disabled: true,
          config: {
            id: '1',
            expression: '{{response}}',
            responseType: 'Simple',
            responses: [{ id: '1', answer: 'x', alternates: {} }],
            env: { mode: 'view', role: 'student' },
          },
        }}
        session={{ response }}
        onSessionChange={vi.fn()}
      />,
    );

    await waitFor(() => expect(container.querySelector('.ML__latex')?.textContent).toMatch(shown), LOAD);
  });

  it('keep their ids across re-renders', () => {
    const { container, rerender } = render(item('gather', ['12', '34']));
    const before = [...ids(container), ...describedBy(container)];

    rerender(item('gather', ['12', '34']));

    expect([...ids(container), ...describedBy(container)]).toEqual(before);
  });
});
