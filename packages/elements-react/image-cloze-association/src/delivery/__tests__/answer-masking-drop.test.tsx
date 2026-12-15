import React, { createRef } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { act, render } from '@testing-library/react';
import { ThemeProvider } from '@mui/material/styles';
import { defaultTheme } from '@pie-lib/test-utils';
import { placedAnswerMaskingId } from '@pie-lib/drag';

vi.mock('@pie-element/shared-math-rendering-mathjax', () => ({ renderMath: () => {} }));

const Root = (await import('../root')).ImageClozeAssociationComponent as React.ComponentType<Record<string, unknown>>;

const model = {
  mode: 'gather',
  image: { src: 'sky.png', width: 400, height: 200, alt: 'the sky' },
  possibleResponses: ['<p>Sun</p>', '<p>Moon</p>'],
  responseContainers: [
    { index: 0, x: 0, y: 0, width: '20%', height: '20%' },
    { index: 1, x: 50, y: 0, width: '20%', height: '20%' },
  ],
};

const setup = (answers: object[], eliminated: (root: any) => string[]) => {
  const ref = createRef<any>();
  const updateAnswer = vi.fn();
  const element = (eliminatedChoices: string[]) => (
    <ThemeProvider theme={defaultTheme}>
      <Root ref={ref} model={model} session={{ answers }} updateAnswer={updateAnswer} eliminatedChoices={eliminatedChoices} />
    </ThemeProvider>
  );
  const { rerender } = render(element([]));
  rerender(element(eliminated(ref.current)));
  return { root: ref.current, updateAnswer };
};

const dropOn = (root: any, tile: object, containerIndex: number) =>
  act(() =>
    root.onDragEnd({
      active: { id: 'dragged', data: { current: tile } },
      over: { id: `response-container-${containerIndex}`, data: { current: { containerIndex } } },
    }),
  );

const sun = (root: any) => root.state.possibleResponses.find((tile: any) => tile.value === '<p>Sun</p>');

// A keyboard drag outlives the block that disables its tile, so its drop is what has to be refused.
describe('image-cloze-association drops the answer eliminator blocks', () => {
  it('refuses a blocked pool tile, and places it once it is restored', () => {
    const blocked = setup([], (root) => [root.getMaskIds(root.state.possibleResponses)[0]]);
    dropOn(blocked.root, sun(blocked.root), 0);
    expect(blocked.updateAnswer).not.toHaveBeenCalled();

    const restored = setup([], () => []);
    dropOn(restored.root, sun(restored.root), 0);
    expect(restored.updateAnswer).toHaveBeenCalled();
  });

  it('refuses moving a placed answer while the masking mode blocks it', () => {
    const { root, updateAnswer } = setup([{ value: '<p>Sun</p>', containerIndex: 0 }], (root) =>
      root.state.answers.map((tile: any) => placedAnswerMaskingId(tile.containerIndex, tile.id)),
    );
    const [placed] = root.state.answers;
    dropOn(root, placed, 1);
    expect(updateAnswer).not.toHaveBeenCalled();
  });
});
