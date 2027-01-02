import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent, within } from '@testing-library/react';
import { DndContext } from '@dnd-kit/core';
import { ThemeProvider } from '@mui/material/styles';
import { defaultTheme } from '@pie-lib/test-utils';

import { catalogs } from '../../i18n/index.js';
import AnswerArea from '../answer-area';
import { placedAnswerMaskingId } from '@pie-lib/drag';

const theme = defaultTheme;

const model = {
  mode: 'gather',
  config: {
    prompts: [
      { id: 1, title: 'Prompt one', relatedAnswer: 3 },
      { id: 2, title: 'Prompt two', relatedAnswer: 4 },
    ],
    answers: [
      { id: 3, title: 'Answer three' },
      { id: 4, title: 'Answer four' },
    ],
  },
};

// Prompt 2 holds an answer; prompt 1 is empty.
const session = { value: { 2: 4 } };

const i18n = catalogs.forLocale('en-US');
const t = i18n.t.bind(i18n);

const renderAnswerArea = (extras?: any) =>
  render(
    <ThemeProvider theme={theme}>
      <DndContext>
        <AnswerArea
          instanceId="1"
          model={model}
          session={session}
          showCorrect={false}
          disabled={false}
          onRemoveAnswer={vi.fn()}
          t={t}
          {...extras}
        />
      </DndContext>
    </ThemeProvider>,
  );

describe('AnswerArea response areas', () => {
  it('read the object text once, then what the drop area holds, while nothing is selected (rows 2-4)', () => {
    const { container } = renderAnswerArea();

    // The prompt text is already read as the object's own text; an area named by it would read it again.
    expect(screen.queryByRole('group')).not.toBeInTheDocument();
    expect(container.querySelector('[aria-labelledby]')).toBeNull();

    const contains = screen.getByText('Drop area 2 contains the answer choice Answer four');
    // Named after the choice alone, without dnd-kit's "draggable"; where it sits is its description,
    // read with it on focus (row 7).
    const tile = screen.getByRole('button', { name: 'Answer choice: Answer four' });
    expect(contains.compareDocumentPosition(tile) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(screen.getByText('Prompt two').compareDocumentPosition(contains) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(tile).toHaveAccessibleDescription(/^in drop area for Object 2 Prompt two\. /);
    expect(tile).not.toHaveAttribute('aria-roledescription');
    // The description is not text of its own in the reading order.
    expect(screen.queryByText(/in drop area for Object 2/)).not.toBeVisible();

    expect(screen.getByText('Drop area 1 is empty')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Prompt one' })).not.toBeInTheDocument();
  });

  it('make an empty area a button named by its prompt once a choice is selected', () => {
    renderAnswerArea({ selectedAnswer: { type: 'answer', id: 3, instanceId: '1' } });

    const empty = screen.getByRole('button', { name: 'Prompt one' });
    expect(empty).toHaveAttribute('tabindex', '0');
    expect(within(empty).queryByRole('button')).not.toBeInTheDocument();
    expect(screen.queryByRole('group')).not.toBeInTheDocument();
  });

  it('place the selection with Enter, Space or a click on the empty area', () => {
    const onPlacementClick = vi.fn();
    renderAnswerArea({ selectedAnswer: { type: 'answer', id: 3, instanceId: '1' }, onPlacementClick });
    const empty = screen.getByRole('button', { name: 'Prompt one' });

    fireEvent.keyDown(empty, { code: 'Enter' });
    fireEvent.keyDown(empty, { code: 'Space' });
    fireEvent.click(empty);

    expect(onPlacementClick).toHaveBeenCalledTimes(3);
    expect(onPlacementClick).toHaveBeenCalledWith({ type: 'drop-zone', promptId: 1, instanceId: '1' });
  });

  it('leave the pick-up instructions off a placed answer the answer eliminator blocks', () => {
    renderAnswerArea({ eliminatedChoices: [placedAnswerMaskingId(2)] });

    const tile = screen.getByRole('button', { name: 'Answer choice: Answer four' });
    expect(tile).toHaveAccessibleDescription('in drop area for Object 2 Prompt two.');
  });

  it('leave a placed answer without drag semantics while disabled', () => {
    renderAnswerArea({ disabled: true });

    expect(screen.getByText('Drop area 2 contains the answer choice Answer four')).toBeInTheDocument();
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
    expect(document.querySelector('[aria-roledescription]')).toBeNull();
  });

  it('keep a placed answer selectable by click', () => {
    const onChoiceClick = vi.fn();
    renderAnswerArea({ onChoiceClick });

    fireEvent.click(screen.getByRole('button', { name: 'Answer choice: Answer four' }));

    expect(onChoiceClick).toHaveBeenCalledWith(expect.objectContaining({ type: 'target', id: 4, promptId: 2 }));
  });

  it('take label ids from the instance id, so two instances do not share them', () => {
    const { container } = renderAnswerArea({
      session: { value: {} },
      selectedAnswer: { type: 'answer', id: 3, instanceId: '1' },
    });
    const ids = [...container.querySelectorAll('[aria-labelledby]')].map((node) => node.getAttribute('aria-labelledby'));

    expect(ids).toEqual(['1-prompt-label-1', '1-prompt-label-2']);
  });

  it('leaves a placed answer unnamed when its id is no longer in the config', () => {
    renderAnswerArea({ session: { value: { 2: 999 } } });

    expect(screen.queryByRole('button', { name: /Answer choice:/ })).not.toBeInTheDocument();
    expect(screen.getByText('Drop area 2 is empty')).toBeInTheDocument();
  });
});
