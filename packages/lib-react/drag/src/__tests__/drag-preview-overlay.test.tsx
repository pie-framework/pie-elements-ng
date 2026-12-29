import React from 'react';
import { describe, expect, it } from 'vitest';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { useDraggable } from '@dnd-kit/core';

import { DragPreviewOverlay } from '../drag-preview-overlay';
import { DragProvider } from '../drag-provider';

const Tile = () => {
  const { attributes, listeners, setNodeRef } = useDraggable({ id: 'lemon' });

  return (
    <button ref={setNodeRef} {...attributes} {...listeners}>
      Lemon
    </button>
  );
};

describe('DragPreviewOverlay', () => {
  it('shows the preview and leaves the dragged item the only one assistive tech finds', async () => {
    render(
      <DragProvider>
        <Tile />
        <DragPreviewOverlay style={{ pointerEvents: 'none' }}>
          <button data-testid="preview">Lemon</button>
        </DragPreviewOverlay>
      </DragProvider>,
    );
    expect(screen.queryByTestId('preview')).toBeNull();

    const tile = screen.getByRole('button', { name: 'Lemon' });
    tile.focus();
    await act(async () => {
      fireEvent.keyDown(tile, { code: 'Space' });
    });

    const preview = await screen.findByTestId('preview');
    // The box dnd-kit positions holds the preview directly, since it measures that box's first child.
    expect(preview.parentElement).toHaveAttribute('aria-hidden', 'true');
    expect(preview.parentElement).toHaveStyle({ position: 'fixed', pointerEvents: 'none' });
    expect(screen.getAllByRole('button', { name: 'Lemon' })).toEqual([tile]);
  });
});
