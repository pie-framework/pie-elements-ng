import React, { forwardRef } from 'react';
import type { ComponentProps, HTMLAttributes } from 'react';
import { DragOverlay } from '@dnd-kit/core';
import { motionSafeDropAnimation } from './drop-animation.js';

const HiddenBox = forwardRef<HTMLDivElement, HTMLAttributes<HTMLDivElement>>((props, ref) => (
  <div {...props} ref={ref} aria-hidden="true" />
));
HiddenBox.displayName = 'HiddenBox';

export type DragPreviewOverlayProps = Omit<ComponentProps<typeof DragOverlay>, 'wrapperElement'>;

/**
 * dnd-kit's `DragOverlay` for a preview that repeats the dragged item. Assistive tech reads only the
 * item itself and the drag announcements: the preview is a second copy with the same name, and it
 * outlives the drop by its animation. `dropAnimation` is off under reduced motion.
 *
 * The box dnd-kit positions carries the `aria-hidden`; dnd-kit measures that box's first child, so an
 * element between the two would change the preview's collisions and drop animation.
 */
export const DragPreviewOverlay = ({ dropAnimation, ...props }: DragPreviewOverlayProps) => (
  <DragOverlay
    {...props}
    dropAnimation={motionSafeDropAnimation(dropAnimation)}
    // dnd-kit types this as a tag name and passes it to createElement, with a ref
    wrapperElement={HiddenBox as unknown as 'div'}
  />
);

export default DragPreviewOverlay;
