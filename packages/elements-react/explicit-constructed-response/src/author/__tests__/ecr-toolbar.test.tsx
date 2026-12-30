import { describe, expect, it, vi } from 'vitest';

vi.mock('@pie-element/shared-math-rendering-mathjax', () => ({ renderMath: () => {} }));

const { ECRToolbar } = await import('../ecr-toolbar.js');

const areaType = { name: 'explicit_constructed_response' };
const area = (index: string, value: string) => ({
  type: areaType,
  attrs: { index, value },
  isAtom: true,
  isInline: true,
  isText: false,
});

/** Saves `answer` for `node`, opened at position 5, when the template now has `nodeAtPosition` there. */
const save = (node: ReturnType<typeof area>, nodeAtPosition: unknown, answer: string) => {
  const setNodeMarkup = vi.fn();
  const dispatch = vi.fn();
  const onChangeResponse = vi.fn();
  const toolbar = new ECRToolbar({
    node,
    pos: 5,
    editor: { state: { tr: { doc: { nodeAt: () => nodeAtPosition }, setNodeMarkup } }, view: { dispatch } },
    onToolbarDone: vi.fn(),
    onChangeResponse,
  } as any);
  toolbar.setState = vi.fn();
  toolbar.onDone(answer);
  return { setNodeMarkup, onChangeResponse };
};

describe('ECRToolbar save', () => {
  it('saves the answer into its own response area', () => {
    const { setNodeMarkup, onChangeResponse } = save(area('0', 'one'), area('0', 'one'), '<div>first</div>');

    expect(setNodeMarkup).toHaveBeenCalledWith(5, undefined, { index: '0', value: 'first' });
    expect(onChangeResponse).toHaveBeenCalledWith('first');
  });

  it.each([
    ['the next response area', area('1', 'two')],
    ['a text node', { type: { name: 'text' }, attrs: {}, isAtom: true, isInline: true, isText: true }],
    ['nothing', null],
  ])('drops the answer of a deleted area when its position holds %s', (_, nodeAtPosition) => {
    const { setNodeMarkup, onChangeResponse } = save(area('0', 'one'), nodeAtPosition, 'one');

    expect(setNodeMarkup).not.toHaveBeenCalled();
    expect(onChangeResponse).not.toHaveBeenCalled();
  });
});
