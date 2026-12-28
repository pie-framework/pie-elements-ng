// @ts-nocheck

import PlaceHolder from './placeholder.js';
import DraggableChoice from './draggable-choice.js';
import DragProvider from './drag-provider.js';
import swap from './swap.js';
import * as uid from './uid-context.js';
import MatchDroppablePlaceholder from './match-list-dp.js';
import DragDroppablePlaceholder from './drag-in-the-blank-dp.js';
import ICADroppablePlaceholder from './ica-dp.js';
import { useDraggableControl } from './draggable-control.js';
import { useDropTarget } from './drop-target.js';
import { createDragCollision } from './collision.js';
import { motionSafeDropAnimation } from './drop-animation.js';
import { DragPreviewOverlay } from './drag-preview-overlay.js';
import {
  ANNOUNCEMENT_CLEAR_MS,
  WEBKIT_ANNOUNCEMENT_CLEAR_MS,
  announcementClearMs,
  LiveAnnouncer,
  nextAnnouncement,
} from './live-announcer.js';
import { isWebKit } from './webkit.js';
import { DRAGGABLE_MARKER, draggableAttributes } from './draggable-attributes.js';
import {
  ANSWER_MASKING_CONTENT,
  ANSWER_MASKING_ID,
  ANSWER_MASKING_PLACED,
  answerMaskingTargets,
  placedAnswerMaskingId,
  withEliminatedText,
} from './answer-masking.js';
import { EliminatedText } from './eliminated-text.js';

export type {
  ContentNamer,
  DraggableControl,
  DraggableControlOptions,
  DraggableControlProps,
} from './draggable-control.js';
export type { DropTarget, DropTargetOptions, DropTargetProps } from './drop-target.js';
export type { DragCollision, DragCollisionOptions, PointerCoordinates } from './collision.js';
export type { DragPreviewOverlayProps } from './drag-preview-overlay.js';
export type { Announcement, LiveAnnouncerProps } from './live-announcer.js';
export type { MarkedDraggableAttributes } from './draggable-attributes.js';
export type { AnswerMaskingOptions, AnswerMaskingTarget } from './answer-masking.js';

export {
  PlaceHolder,
  MatchDroppablePlaceholder,
  DragDroppablePlaceholder,
  ICADroppablePlaceholder,
  DragProvider,
  DraggableChoice,
  swap,
  uid,
  useDraggableControl,
  useDropTarget,
  createDragCollision,
  motionSafeDropAnimation,
  DragPreviewOverlay,
  ANNOUNCEMENT_CLEAR_MS,
  WEBKIT_ANNOUNCEMENT_CLEAR_MS,
  announcementClearMs,
  isWebKit,
  LiveAnnouncer,
  nextAnnouncement,
  DRAGGABLE_MARKER,
  draggableAttributes,
  ANSWER_MASKING_ID,
  ANSWER_MASKING_PLACED,
  ANSWER_MASKING_CONTENT,
  answerMaskingTargets,
  placedAnswerMaskingId,
  withEliminatedText,
  EliminatedText,
};
