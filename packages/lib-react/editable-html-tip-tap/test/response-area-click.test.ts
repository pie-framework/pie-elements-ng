// @vitest-environment happy-dom
import { Editor } from '@tiptap/core';
import StarterKit from '@tiptap/starter-kit';
import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('../src/components/respArea/ExplicitConstructedResponse.js', () => ({ default: () => null }));
vi.mock('../src/components/respArea/DragInTheBlank/DragInTheBlank.js', () => ({ default: () => null }));
vi.mock('../src/components/respArea/InlineDropdown.js', () => ({ default: () => null }));
vi.mock('../src/components/respArea/MathTemplated.js', () => ({ default: () => null }));

import { ExplicitConstructedResponseNode, ResponseAreaExtension } from '../src/extensions/responseArea';

const TYPE = 'explicit-constructed-response';

let editor: Editor;

/** An editor whose one response area holds `content`, and that area's position. */
const createEditor = (content: HTMLElement) => {
  editor = new Editor({
    element: document.body.appendChild(document.createElement('div')),
    extensions: [
      StarterKit,
      ResponseAreaExtension.configure({ type: TYPE, maxResponseAreas: 20 }),
      ExplicitConstructedResponseNode.configure({ type: TYPE }),
    ],
    content: '<p>x <span data-type="explicit_constructed_response" data-index="0" data-value=""></span></p>',
  });

  let position = -1;
  editor.state.doc.descendants((node, pos) => {
    if (node.type.name === 'explicit_constructed_response') position = pos;
  });

  const area = document.body.appendChild(document.createElement('span'));
  area.append(content);
  vi.spyOn(editor.view, 'nodeDOM').mockImplementation((pos) => (pos === position ? area : null));

  return position;
};

/** Whether the editor's plugins take the click on the node at `pos`, so ProseMirror leaves focus alone. */
const takesClickAt = (pos: number) =>
  !!editor.view.someProp('handleClickOn', (handler) =>
    handler.call(
      undefined as never,
      editor.view,
      pos,
      editor.state.doc.nodeAt(pos)!,
      pos,
      new MouseEvent('mouseup'),
      true,
    ),
  );

const focusable = (attributes: Record<string, string>) => {
  const element = document.createElement('div');
  for (const [name, value] of Object.entries({ tabindex: '0', ...attributes })) element.setAttribute(name, value);
  return element;
};

describe('releasing the mouse on a response area', () => {
  afterEach(() => {
    editor.destroy();
    document.body.replaceChildren();
  });

  it('leaves focus in the area once the editor it opened has it', () => {
    const own = focusable({ contenteditable: 'true' });
    const position = createEditor(own);
    own.focus();

    expect(takesClickAt(position)).toBe(true);
  });

  it('leaves the click to ProseMirror while the area has an editor without focus', () => {
    const position = createEditor(focusable({ contenteditable: 'true' }));

    expect(takesClickAt(position)).toBe(false);
  });

  // A drag-in-the-blank area is focusable but has no editor, and Backspace deletes it only with
  // focus back in the template.
  it('leaves the click to ProseMirror when the focused area has no editor of its own', () => {
    const tile = focusable({});
    const position = createEditor(tile);
    tile.focus();

    expect(takesClickAt(position)).toBe(false);
  });
});
