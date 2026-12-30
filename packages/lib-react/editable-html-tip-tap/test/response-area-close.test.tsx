import React, { useEffect } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';

// MathJax loads off a CDN and has no bearing on saving.
vi.mock('@pie-element/shared-math-rendering-mathjax', () => ({ renderMath: () => {} }));

const { EditableHtml } = await import('../src/components/EditableHtml');

const area = (index: number) =>
  `<span data-type="explicit_constructed_response" data-index="${index}" data-value="a${index}"></span>`;

const onChange = vi.fn();
const onAnswerSaved = vi.fn();
const onMount = vi.fn();

const AreaEditor = () => {
  useEffect(() => onMount(), []);
  return <input aria-label="Answer" autoFocus onBlur={onAnswerSaved} />;
};

const mountTemplate = async () => {
  let tiptap: any;
  // As the elements do: a new component on every call.
  const respAreaToolbar = () => () => <AreaEditor />;
  render(
    <>
      <button type="button">Outside</button>
      <EditableHtml
        markup={`<p>Fill ${area(0)} and ${area(1)} in.</p>`}
        onChange={onChange}
        activePlugins={['responseArea']}
        responseAreaProps={{ type: 'explicit-constructed-response', options: {}, maxResponseAreas: 9, respAreaToolbar }}
        editorRef={(instance: unknown) => {
          tiptap = instance;
        }}
      />
    </>,
  );
  await waitFor(() => expect(tiptap?.view?.dom?.isConnected).toBe(true));

  const openArea = async (at: number) => {
    const positions: number[] = [];
    tiptap.state.doc.descendants((node: any, pos: number) => {
      if (node.type.name === 'explicit_constructed_response') positions.push(pos);
    });
    act(() => {
      tiptap.commands.setNodeSelection(positions[at]);
    });
    return screen.findByRole('textbox', { name: 'Answer' });
  };

  return { tiptap, openArea };
};

const settle = () => act(() => new Promise((resolve) => setTimeout(resolve, 20)));

describe('closing an explicit-constructed-response area', () => {
  beforeEach(() => vi.clearAllMocks());

  it('saves text typed in the template before the area was opened, after the answer', async () => {
    const { tiptap, openArea } = await mountTemplate();
    act(() => {
      tiptap.commands.insertContentAt(1, 'Please ');
    });
    await openArea(0);
    expect(onChange).not.toHaveBeenCalled();

    fireEvent.mouseDown(screen.getByRole('button', { name: 'Outside' }));
    await settle();

    expect(screen.queryByRole('textbox', { name: 'Answer' })).toBeNull();
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange.mock.calls[0][0]).toContain('Please Fill');
    expect(onAnswerSaved.mock.invocationCallOrder[0]).toBeLessThan(onChange.mock.invocationCallOrder[0]);
  });

  // Safari sends no blur when a focused editor is removed from the page.
  it('takes focus out of the area’s editor before removing it, so its answer is saved', async () => {
    const { openArea } = await mountTemplate();
    const input = await openArea(0);
    const wasOnPage: boolean[] = [];
    onAnswerSaved.mockImplementation(() => wasOnPage.push(input.isConnected));

    fireEvent.mouseDown(screen.getByRole('button', { name: 'Outside' }));
    await settle();

    expect(wasOnPage).toEqual([true]);
  });

  it('leaves the save to the blur when focus went back to the template', async () => {
    const { tiptap, openArea } = await mountTemplate();
    act(() => {
      tiptap.commands.insertContentAt(1, 'Please ');
    });
    await openArea(0);

    act(() => {
      tiptap.view.dom.focus();
      tiptap.commands.setTextSelection(2);
    });
    await settle();

    expect(screen.queryByRole('textbox', { name: 'Answer' })).toBeNull();
    expect(onChange).not.toHaveBeenCalled();
  });

  it('waits for the last area when another one opens', async () => {
    const { tiptap, openArea } = await mountTemplate();
    act(() => {
      tiptap.commands.insertContentAt(1, 'Please ');
    });
    await openArea(0);
    await openArea(1);
    await settle();
    expect(onChange).not.toHaveBeenCalled();

    fireEvent.mouseDown(screen.getByRole('button', { name: 'Outside' }));
    await settle();

    expect(onChange).toHaveBeenCalledTimes(1);
  });

  it('keeps the area’s editor mounted while the template re-renders', async () => {
    const { tiptap, openArea } = await mountTemplate();
    const input = await openArea(0);
    const { from } = tiptap.state.selection;

    act(() => {
      const { tr } = tiptap.state;
      const { attrs } = tr.doc.nodeAt(from);
      tr.setNodeMarkup(from, undefined, { ...attrs, value: 'changed' });
      tr.setSelection(tiptap.state.selection.constructor.create(tr.doc, from));
      tiptap.view.dispatch(tr);
    });
    await settle();

    expect(onMount).toHaveBeenCalledTimes(1);
    expect(input.isConnected).toBe(true);
  });
});
