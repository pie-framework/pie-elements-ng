// @ts-nocheck

import React from 'react';
import { debug } from '@pie-element/shared-utils';
import PropTypes from 'prop-types';
import { difference, isEqual } from '@pie-element/shared-lodash';
import { styled } from '@mui/material/styles';
import { DragOverlay } from '@dnd-kit/core';

import { Collapsible as CollapsibleImport, color, createUniqueId, Feedback as FeedbackImport, hasMedia, hasText, PreviewPrompt as PreviewPromptImport, UiLayout as UiLayoutImport } from '@pie-lib/render-ui';

function isRenderableReactInteropType(value: any) {
  return (
    typeof value === 'function' ||
    (typeof value === 'object' && value !== null && typeof value.$$typeof === 'symbol')
  );
}

function unwrapReactInteropSymbol(maybeSymbol: any, namedExport?: string) {
  if (!maybeSymbol) return maybeSymbol;
  if (isRenderableReactInteropType(maybeSymbol)) return maybeSymbol;
  if (isRenderableReactInteropType(maybeSymbol.default)) return maybeSymbol.default;
  if (namedExport && isRenderableReactInteropType(maybeSymbol[namedExport])) {
    return maybeSymbol[namedExport];
  }
  if (namedExport && isRenderableReactInteropType(maybeSymbol[namedExport]?.default)) {
    return maybeSymbol[namedExport].default;
  }
  return maybeSymbol;
}
import * as RenderUiNamespace from '@pie-lib/render-ui';
const renderUiNamespaceAny = RenderUiNamespace as any;
const renderUiDefaultMaybe = renderUiNamespaceAny['default'];
const renderUi =
  renderUiDefaultMaybe && typeof renderUiDefaultMaybe === 'object'
    ? renderUiDefaultMaybe
    : renderUiNamespaceAny;
const UiLayout = unwrapReactInteropSymbol(UiLayoutImport, 'UiLayout') || unwrapReactInteropSymbol(renderUi.UiLayout, 'UiLayout');
const PreviewPrompt = unwrapReactInteropSymbol(PreviewPromptImport, 'PreviewPrompt') || unwrapReactInteropSymbol(renderUi.PreviewPrompt, 'PreviewPrompt');
const Feedback = unwrapReactInteropSymbol(FeedbackImport, 'Feedback') || unwrapReactInteropSymbol(renderUi.Feedback, 'Feedback');
const Collapsible = unwrapReactInteropSymbol(CollapsibleImport, 'Collapsible') || unwrapReactInteropSymbol(renderUi.Collapsible, 'Collapsible');
import { renderMath } from '@pie-element/shared-math-rendering-mathjax';
import CorrectAnswerToggle from '@pie-lib/correct-answer-toggle';
import { createDragCollision, DragProvider, LiveAnnouncer, motionSafeDropAnimation, nextAnnouncement } from '@pie-lib/drag';
import { authoredOrDefault } from '@pie-element/shared-i18n';
import { catalogs } from '../i18n/index.js';

import { HorizontalTiler, VerticalTiler } from './tiler.js';
import {
  cancelledMessage,
  focusLabel,
  getCounts,
  movedInPlaceMessage,
  movedMessage,
  selectedMessage,
} from './announcements.js';
import { DragPreview } from './tile.js';
import { buildState, push, reducer } from './ordering.js';
import { haveSameValuesButDifferentOrder } from './utils.js';
import { closestDroppableKeyboardCoordinates } from './keyboard-coordinates.js';
import { placementAreaCollision } from './placement-area-collision.js';
import { sanitizeModelHtml } from '@pie-element/shared-utils';

// A click that lands right after a real drag gesture ends must be ignored by the
// click-to-select/click-to-place handlers below, or it would immediately reopen or
// re-trigger a selection for a drag that just completed.
const CLICK_AFTER_DRAG_GUARD_MS = 250;

// Used by onDragEnd below to tell a placed tile dropped back on the slot it was dragged
// from, which stays, from one dropped where no slot takes it, which goes back to the
// pool. dnd-kit reports `over` null for both: tile.tsx disables a tile's droppable while
// that tile is dragged, and dnd-kit leaves disabled droppables out of collision
// detection (`enabledDroppableContainers` in its DndContext), so it gives no id to
// compare against. A tile and its slot are one DOM node (see tile.tsx), so
// `active.rect.current.initial` is the slot's own rect, and the tile is back on its slot
// when the released tile's centre is inside that rect.
const isOverOwnOriginSlot = (initialRect, releasedRect) => {
  if (!initialRect || !releasedRect) return false;

  const centerX = releasedRect.left + releasedRect.width / 2;
  const centerY = releasedRect.top + releasedRect.height / 2;

  return (
    centerX >= initialRect.left &&
    centerX <= initialRect.right &&
    centerY >= initialRect.top &&
    centerY <= initialRect.bottom
  );
};

// The released tile of a pointer drag is where the pointer took it. The drag overlay draws the tile
// there too, so for a pointer drag this agrees with the drawn tile, `active.rect.current.translated`;
// it is read from the pointer so that a tile released outside the element is placed by where it was
// let go, not by where a modifier or the overlay's last measurement left it. A keyboard drag has no
// pointer, and its released tile is the drawn one.
const releasedTileRect = (rect, pointer, activatorEvent) => {
  const { initial, translated } = rect || {};
  if (!initial || !pointer || typeof activatorEvent?.clientX !== 'number') return translated;

  const x = pointer.x - activatorEvent.clientX;
  const y = pointer.y - activatorEvent.clientY;

  return {
    ...initial,
    left: initial.left + x,
    right: initial.right + x,
    top: initial.top + y,
    bottom: initial.bottom + y,
  };
};

const getKeyboardDragOptions = (includeTargets, announcements) =>
  includeTargets
    ? {
        keyboardCoordinateGetter: closestDroppableKeyboardCoordinates,
        keyboardCodes: {
          start: ['Space', 'Enter'],
          cancel: ['Escape'],
          end: ['Space', 'Enter'],
        },
        // The tiles reference no instructions (see tile.tsx): their labels say what to press, as the spec has it,
        // so dnd-kit's hidden instruction text is emptied rather than left to be found by a reading cursor.
        accessibility: { announcements, screenReaderInstructions: { draggable: '' } },
      }
    : {};

const log = debug('pie-elements:placement-ordering');

// How long after a drop or a cancel its result is announced: past the two animation frames `focusWhenCommitted`
// waits before moving focus, and the screen reader's reading of the tile that takes it.
const AFTER_FOCUS_MS = 300;

const PlacementOrderingContainer: any = styled('div')({
  color: color.text(),
  backgroundColor: color.background(),
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  boxSizing: 'border-box',
  // While an object is dragged its move buttons are out of the way, but keep their room so nothing shifts
  '&[data-dragging] [data-move]': { visibility: 'hidden' },
});

// The interactive region - the choices and answers columns for a vertical item, or the choices and
// answers rows for a horizontal one - scrolls horizontally when it does not fit the available width.
const InteractiveRegion: any = styled('div')({
  // the ancestors centre their children, which shrink-wraps this box to its content. without a
  // definite width it grows with the tiler and the overflow escapes outwards instead of scrolling.
  alignSelf: 'stretch',
  maxWidth: '100%',
  overflowX: 'auto',
  // tiles are dragged by transform, which counts towards scrollable overflow, so leaving this axis
  // scrollable would pop a vertical scrollbar mid-drag
  overflowY: 'hidden',
});

// keeps the tiler at its natural width, and centred while it still fits
const InteractiveRegionContent: any = styled('div')({
  display: 'flex',
  justifyContent: 'center',
  minWidth: 'min-content',
});

const StyledPrompt: any = styled('div')(({ theme }) => ({
  paddingBottom: theme.spacing(1),
}));

const StyledNote: any = styled('div')(({ theme }) => ({
  paddingBottom: theme.spacing(2),
}));

const StyledToggle: any = styled(CorrectAnswerToggle)(({ theme }) => ({
  paddingBottom: theme.spacing(1),
}));

const StyledCollapsible: any = styled(Collapsible)(({ theme }) => ({
  marginBottom: theme.spacing(2),
  alignSelf: 'flex-start',
}));

const OrderingTiler = (props) => {
  const { tiler: Comp, ordering, onDropChoice, onRemoveChoice, ...compProps } = props;

  return (
    <Comp
      {...compProps}
      tiles={ordering.tiles}
      onDropChoice={(t, s) => onDropChoice(t, s, ordering)}
      onRemoveChoice={(t) => onRemoveChoice(t, ordering)}
    />
  );
};

OrderingTiler.propTypes = {
  tiler: PropTypes.func,
  ordering: PropTypes.any,
  onDropChoice: PropTypes.func,
  onRemoveChoice: PropTypes.func,
};

export class PlacementOrdering extends React.Component {
  static propTypes = {
    onSessionChange: PropTypes.func.isRequired,
    model: PropTypes.object.isRequired,
    session: PropTypes.oneOfType([PropTypes.array.isRequired, PropTypes.object.isRequired]),
    /** The locale the chrome follows; the item's declared language when omitted. */
    language: PropTypes.string,
  };

  containerRef = React.createRef<HTMLDivElement>();

  // dnd-kit leaves a drag's sensor listening after its context unmounts, so a pointer released later can end
  // that drag on this unmounted component: nothing is announced from it, nor left pending.
  private unmounted = false;

  constructor(props) {
    super(props);

    // Page-unique: focusTile looks the destination up by it.
    this.instanceId = createUniqueId('placement-ordering');

    const { value, needsReset } = this.validateSession(props);

    this.state = {
      showingCorrect: false,
      selectedChoice: null,
      // The drag data of the tile being dragged, which the drag overlay draws.
      draggedTile: null,
      // What the screen reader announces of the last change to the answer (spec rows 16 to 21), as
      // `{ id, text }`; the live region empties itself shortly after each one.
      announcement: undefined,
    };
    this.lastDragEndAt = 0;
    // When the last placement was made, so the cancel it causes in a live keyboard drag is not announced.
    this.lastPlacementAt = 0;
    // Whether a drag is live, and whether it was started from the keyboard, which is the one it is announced for.
    this.dragLive = false;
    this.keyboardDrag = false;
    // Records the pointer of the drag in progress, for onDragEnd.
    this.dragCollision = createDragCollision({ detect: placementAreaCollision });

    const { model } = props || {};
    const { env } = model || {};
    const { mode } = env || {};

    if (needsReset && mode === 'gather') {
      this.props.onSessionChange({
        ...props.session,
        value,
      });
    }
  }

  toggleCorrect = (showingCorrect) => this.setState({ showingCorrect });

  componentDidUpdate() {
    // renderMath with no element renders the whole document body.
    if (this.containerRef.current) {
      renderMath(this.containerRef.current);
    }
  }

  validateSession: any = ({ model, session }, areChoicesShuffled = false) => {
    const { config, choices } = model || {};
    const { includeTargets } = config || {};
    const choicesIds = choices.map((c) => c.id);

    let { value } = session || {};
    let needsReset;

    if (!includeTargets) {
      // Use all choice IDs if choices were shuffled or session is missing/invalid
      const sessionMissing = !value || !value.length;
      if (sessionMissing || areChoicesShuffled) {
        // if there's no value on session in No Targets Mode, we need to set an initial session
        value = choicesIds;
      } else {
        // in No Targets Mode, all choice ids need to be used
        const missingChoiceIds = difference(choicesIds, value);
        // this is the case that handles extra choice ids in session
        const extraChoiceIds = difference(value, choicesIds);

        if (missingChoiceIds.length || extraChoiceIds.length) {
          value = choicesIds;
        }
      }

      needsReset = !isEqual(session.value, value);
    } else {
      // in Targets Area selected, it's important to check the length of session
      const sessionIsMismatched = value && value.length !== choicesIds.length;
      if (sessionIsMismatched) {
        needsReset = true;

        // if choices were added, add value in session
        if (value.length < choicesIds.length) {
          value = value.concat(new Array(choicesIds.length - value.length));
        } else {
          // if choices were removed, make sure to remove from session as well
          value = value.filter((cId) => choicesIds.includes(cId));
        }
      }
    }

    if (needsReset) {
      // eslint-disable-next-line no-console
      console.warn('This session is not valid anymore. It will be reset.');
    }

    return { value, needsReset };
  };

  UNSAFE_componentWillReceiveProps(nextProps) {
    const { model: nextModel = {} } = nextProps || {};
    const { model: currentModel = {} } = this.props || {};
    const { correctResponse, config, choices: nextChoices = [], env } = nextModel;
    const { includeTargets } = config || {};

    const newState = {};

    if (!correctResponse) {
      newState.showingCorrect = false;
    }

    //PD-4924
    // show student choices same order as in model when teacher changes student choices order
    // for cases when student view and instructor view are on same page
    const areChoicesShuffled = haveSameValuesButDifferentOrder(nextChoices, currentModel.choices);

    const validatedSession = this.validateSession(nextProps, areChoicesShuffled);
    let { value, needsReset } = validatedSession;

    const newSession = {
      ...nextProps.session,
      value,
    };
    const includeTargetsChanged = currentModel.config?.includeTargets !== includeTargets;

    if (includeTargets && includeTargetsChanged) {
      needsReset = true;

      delete newSession.value;
    }

    this.setState(newState, () => {
      const { mode } = env || {};

      if (needsReset && mode === 'gather') {
        this.props.onSessionChange(newSession);
      }
    });
  }

  onDropChoice: any = (target, source, ordering) => {
    const { onSessionChange, session } = this.props;
    const from = ordering.tiles.find((t) => t.id === source.id && t.type === source.type && t.index === source.index);
    const to = target;
    log('[onDropChoice] ', from, to);
    const i18n = this.getI18n();

    this.announce(
      movedMessage(i18n, ordering.tiles, source, to) ?? cancelledMessage(i18n, source, getCounts(ordering.tiles)),
      { afterFocus: true },
    );
    const update = reducer({ type: 'move', from, to }, ordering);
    const sessionUpdate = Object.assign({}, session, {
      value: update.response,
    });

    onSessionChange(sessionUpdate);
  };

  // The button of an object that moves it one position, in an item without response areas: `delta` is
  // -1 toward the start (up, left) and 1 toward the end (down, right).
  onMove: any = (id, delta) => {
    const { onSessionChange, session } = this.props;
    const ordering = this.createOrdering();
    const from = ordering.response.indexOf(id);
    const to = from + delta;

    if (from < 0 || to < 0 || to >= ordering.response.length) {
      return;
    }

    const choice = ordering.choices.find((c) => c.id === id);
    // A move takes focus away from the button just pressed and gives it back, and the screen reader reads the
    // button that takes focus as it arrives, cutting off a message said before it. An object that reaches the
    // first or last position loses that button, so focus moves to the other one (see `focusMoveButton`); one
    // that moves later is itself re-inserted by React, the tiles being keyed by choice, which blurs its button
    // and focuses it again in the same commit. So every move is said once focus has settled, as a drop is. It is
    // the newest word on the answer, so it replaces one still held back, which would otherwise be said after it.
    this.announce(movedInPlaceMessage(this.getI18n(), choice?.label, to + 1, ordering.response.length), {
      afterFocus: true,
    });
    onSessionChange({ ...session, value: push(ordering.response, from, to) });
    this.focusMoveButton(id, delta);
  };

  // Focus stays on the object that moved, not on the position it left: the same button again, so it can
  // be pressed repeatedly, or the one it has left when the object reached an end and lost the other.
  focusMoveButton: any = (id, delta) => {
    const side = delta < 0 ? 'earlier' : 'later';
    const other = delta < 0 ? 'later' : 'earlier';
    const tile = `[data-tile-id="${CSS.escape(`${this.instanceId}:choice-${id}`)}"]`;

    this.focusWhenCommitted(
      (root) => root.querySelector(`${tile} [data-move="${side}"]`) || root.querySelector(`${tile} [data-move="${other}"]`),
    );
  };

  onRemoveChoice: any = (target, ordering) => {
    const { onSessionChange, session } = this.props;
    log('[onRemoveChoice]', target);
    this.announce(movedMessage(this.getI18n(), ordering.tiles, target, { type: 'choice' }), { afterFocus: true });
    const update = reducer({ type: 'remove', target }, ordering);
    const sessionUpdate = Object.assign({}, session, {
      value: update.response,
    });
    onSessionChange(sessionUpdate);
  };

  createOrdering: any = () => {
    const { model, session } = this.props;
    const { showingCorrect } = this.state;
    const config = model.config || {
      orientation: 'vertical',
      includeTargets: true,
    };
    const { includeTargets } = config;

    return showingCorrect
      ? buildState(
          model.choices,
          model.correctResponse,
          model.correctResponse.map((id) => ({ id, outcome: 'correct' })),
          {
            includeTargets,
            allowSameChoiceInTargets: model.config.allowSameChoiceInTargets,
          },
        )
      : buildState(model.choices, session.value, model.outcomes, {
          includeTargets,
          allowSameChoiceInTargets: model.config.allowSameChoiceInTargets,
        });
  };

  onDragEnd: any = (event) => {
    const { over, active, activatorEvent } = event;
    this.dragLive = false;
    const ordering = this.createOrdering();

    // A real drag (pointer or keyboard) just ended — whatever mirrored selection it
    // set on start is now resolved, and any click landing immediately after this must
    // not be misread as a fresh selection/placement
    this.setState({ draggedTile: null });
    this.cancelSelection();
    this.lastDragEndAt = Date.now();

    if (over && active) {
      const draggedItem = active.data.current;
      const droppedOnItem = over.data.current;

      if (draggedItem && droppedOnItem && droppedOnItem.type === 'target') {
        this.onDropChoice(droppedOnItem, draggedItem, ordering);
        this.focusTile(this.getDestinationSlotId(droppedOnItem));
        return;
      }

      if (draggedItem && droppedOnItem) {
        this.onDropChoice(droppedOnItem, draggedItem, ordering);
        this.focusTile(this.getDestinationSlotId(droppedOnItem));
      }
    } else if (!over && active) {
      const draggedItem = active.data.current;
      const rect = active.rect?.current;
      const releasedRect = releasedTileRect(rect, this.dragCollision.lastPointer(), activatorEvent);
      const returnedToOwnSlot = isOverOwnOriginSlot(rect?.initial, releasedRect);

      if (draggedItem && draggedItem.type === 'target' && !returnedToOwnSlot) {
        this.onRemoveChoice(draggedItem, ordering);
        // Removed straight back to the pool (dragged off with no valid drop target) —
        // the destination is the choice's own vacated slot, identified by its id.
        this.focusTile(this.getDestinationSlotId({ type: 'choice', id: draggedItem.id }));
      } else if (draggedItem) {
        // Dropped where nothing takes it, and nothing moved: the pick-up just ended
        this.announce(cancelledMessage(this.getI18n(), draggedItem, getCounts(ordering.tiles)), { afterFocus: true });
      }
    }

    // A drag of an object with move buttons hid them, which blurred the focused one: give focus back to them
    if (active?.data.current?.moveAxis) {
      this.focusMoveButton(active.data.current.id, 1);
    }
  };

  onDragStart: any = (event) => {
    const { active } = event;

    this.dragCollision.reset();
    this.dragLive = true;
    // dnd-kit announces a drag to every sensor, in words for a keyboard: a pointer or touch drag is not spoken to
    this.keyboardDrag = event.activatorEvent?.type === 'keydown';

    this.setState({ draggedTile: active?.data?.current || null });

    if (active?.data?.current) {
      // A real drag (pointer or keyboard) is itself a selection — mirror it into the
      // same selectedChoice state that click-to-select uses, so the two interaction
      // models can be freely intermixed
      this.selectChoice(active.data.current);
    }
  };

  onDragCancel: any = (event) => {
    const { selectedChoice } = this.state;
    this.dragLive = false;

    if (selectedChoice && Date.now() - this.lastPlacementAt >= CLICK_AFTER_DRAG_GUARD_MS) {
      this.announce(cancelledMessage(this.getI18n(), selectedChoice, getCounts(this.createOrdering().tiles)), {
        afterFocus: true,
      });
    }

    this.setState({ draggedTile: null });
    this.cancelSelection();
    this.lastDragEndAt = Date.now();

    if (event?.active?.data.current?.moveAxis) {
      this.focusMoveButton(event.active.data.current.id, 1);
    }
  };

  // The translator for the item's language, as of now: announcements are made as the answer changes.
  getLanguage: any = () => this.props.language ?? this.props.model?.language;

  getI18n: any = () => catalogs.forLocale(this.getLanguage());

  announce: any = (message, { afterFocus = false } = {}) => {
    if (!message || this.unmounted) {
      return;
    }

    // Each message is a new announcement, so the same one twice in a row is said twice. The region clears
    // itself a moment after it is said, which for a held-back result is after the delay below.
    const say = () => {
      if (!this.unmounted) {
        this.setState({ announcement: nextAnnouncement(message) });
      }
    };

    if (afterFocus) {
      // A newer result replaces one still waiting; an immediate message (a selection) leaves it, so a drop is
      // never left unsaid by what is done right after it.
      clearTimeout(this.announceTimer);
      // A drop or a cancel moves focus to a tile (see `focusTile`), a button move to a move button (see
      // `onMove`), and the screen reader reads what takes focus as it arrives. The result is said once focus
      // has settled, so it is the last thing read and, the region being assertive, cuts that reading off
      // instead of following it.
      this.announceTimer = setTimeout(say, AFTER_FOCUS_MS);
    } else {
      say();
    }
  };

  componentWillUnmount() {
    this.unmounted = true;
    clearTimeout(this.announceTimer);
  }

  // dnd-kit announces a keyboard drag through its own live region: what is selected as it is picked up,
  // and where it is as it moves over each sort position (spec rows 10 to 15). What a drop or a cancel
  // changes is announced by `announce` above, which the click path to the same changes shares, so dnd-kit's
  // own messages for them are left empty.
  getAnnouncements: any = () => {
    // The drop data of a slot says what it is and what it held when the drag began, not whether it is
    // empty now, which the ordering does.
    const tileFor = (data, tiles) =>
      tiles.find((t) => t.type === data.type && (data.type === 'target' ? t.index === data.index : t.id === data.id));

    return {
      onDragStart: ({ active }) => {
        const data = active?.data?.current;

        return data && this.keyboardDrag
          ? selectedMessage(this.getI18n(), data, getCounts(this.createOrdering().tiles))
          : undefined;
      },
      onDragOver: ({ active, over }) => {
        const selected = active?.data?.current;
        const data = over?.data?.current;

        if (!selected || !data || !this.keyboardDrag) return undefined;

        // The unsorted list is only a stop in the cycle as the selected object's own place in it
        if (data.type === 'choice' && data.id !== selected.id) return undefined;

        const { tiles } = this.createOrdering();

        return focusLabel(this.getI18n(), tileFor(data, tiles) || data, selected, getCounts(tiles));
      },
      onDragEnd: () => undefined,
      onDragCancel: () => undefined,
    };
  };

  // Built once: dnd-kit is handed the same object on every render, and each call reads the current answer.
  announcements: any = this.getAnnouncements();

  isSameChoice = (a, b) => !!a && !!b && a.type === b.type && a.id === b.id && a.index === b.index;

  selectChoice: any = (data) => {
    this.setState({ selectedChoice: data });
  };

  // Click-to-select semantics: selecting the currently-selected choice again clears
  // the selection instead of re-selecting it.
  toggleChoiceSelection: any = (data) => {
    // A click, which is also how a screen reader or a touch screen activates a tile, makes no drag, so
    // dnd-kit has nothing to announce for it.
    const { selectedChoice } = this.state;
    const counts = getCounts(this.createOrdering().tiles);

    this.announce(
      this.isSameChoice(selectedChoice, data)
        ? cancelledMessage(this.getI18n(), data, counts)
        : selectedMessage(this.getI18n(), data, counts),
    );

    this.setState((state) => ({
      selectedChoice: this.isSameChoice(state.selectedChoice, data) ? null : data,
    }));
  };

  cancelSelection: any = () => {
    this.setState({ selectedChoice: null });
  };

  // If a real dnd-kit drag (started via keyboard Space/Enter) is still live when a
  // click completes the placement below, it needs to be cleanly ended — otherwise
  // dnd-kit would still think a drag is in progress. Escape is already configured as
  // this sensor's cancel key (see getKeyboardDragOptions), and dispatching it as a real
  // DOM KeyboardEvent is how dnd-kit's own document-level listener is reached from
  // outside its sensor. onDragCancel only resets local UI state, not the session, so
  // this is safe to call unconditionally, including when no drag is actually live
  // (dnd-kit simply has no listener attached in that case, and the dispatch is a
  // no-op).
  endAnyLiveKeyboardDrag: any = () => {
    // The drag is ended by the placement, not cancelled by the student, so it is not announced as cancelled.
    if (this.dragLive) {
      this.lastPlacementAt = Date.now();
    }

    document.dispatchEvent(new KeyboardEvent('keydown', { code: 'Escape', bubbles: true, cancelable: true }));
  };

  placeSelectedChoice: any = (targetTileData) => {
    const { selectedChoice } = this.state;

    if (!selectedChoice) {
      return;
    }

    const ordering = this.createOrdering();
    const destinationSlotId = this.getDestinationSlotId(targetTileData);

    this.onDropChoice(targetTileData, selectedChoice, ordering);
    this.cancelSelection();
    this.endAnyLiveKeyboardDrag();
    this.lastDragEndAt = Date.now();
    this.focusTile(destinationSlotId);
  };

  // dnd-kit's KeyboardSensor keeps/restores native DOM focus on the originally
  // picked-up tile throughout and after a drag. After a target-to-target move (or a
  // move back to the pool) that tile is the SOURCE, which then re-renders holding
  // whatever the destination displaced (or nothing) — so native focus (and its browser
  // :focus outline) reads as "the source is still selected" even though the custom
  // selection border is correctly cleared. Move focus to wherever the item actually
  // landed instead: the standard accessible pattern for keyboard drag-and-drop.
  getDestinationSlotId: any = (destinationTile) => {
    if (!destinationTile) {
      return null;
    }

    // Mirrors tile.tsx's own slotId derivation — see the comment there for why `index`
    // (target) / `id` (choice) are the content-independent identities to key off of.
    if (destinationTile.type === 'target') {
      return `target-${destinationTile.index}`;
    }

    if (destinationTile.type === 'choice') {
      return `choice-${destinationTile.id}`;
    }

    return null;
  };

  // What a move changes only appears in the DOM after this component's re-render commits, so wait a
  // couple of animation frames, long enough for React's DOM commit and the browser's next paint, before
  // `find` looks it up. It looks from the element's own container, as the element may render in a shadow root.
  focusWhenCommitted: any = (find) => {
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        const root = this.containerRef.current;

        (root && find(root))?.focus();
      });
    });
  };

  // The destination tile is re-tagged with its new slotId by the re-render.
  focusTile: any = (slotId) => {
    if (!slotId) {
      return;
    }

    const selector = `[data-tile-id="${this.instanceId}:${slotId}"]`;

    this.focusWhenCommitted((root) => root.querySelector(selector));
  };

  isClickSoonAfterDragEnd = () => Date.now() - this.lastDragEndAt < CLICK_AFTER_DRAG_GUARD_MS;

  onChoiceClick: any = (data) => {
    if (this.isClickSoonAfterDragEnd()) {
      return;
    }

    this.toggleChoiceSelection(data);
  };

  onPlacementClick: any = (targetTileData) => {
    if (this.isClickSoonAfterDragEnd()) {
      return;
    }

    this.placeSelectedChoice(targetTileData);
  };

  render() {
    const { model } = this.props;
    const {
      correctResponse,
      correctness,
      extraCSSRules,
      prompt,
      rationale,
      feedback,
      config: configs,
      note,
      showNote,
      env,
      disabled,
      teacherInstructions,
    } = model;
    const language = this.getLanguage();
    const i18n = this.getI18n();
    const showToggle = correctResponse && correctResponse.length > 0;
    const { showingCorrect } = this.state;
    const config = configs || {
      orientation: 'vertical',
      includeTargets: true,
    };
    const { orientation, includeTargets } = config;
    const vertical = orientation === 'vertical';
    const ordering = this.createOrdering();
    const { mode, role } = env || {};

    const Tiler = vertical ? VerticalTiler : HorizontalTiler;
    const displayNote = (showingCorrect || (mode === 'view' && role === 'instructor')) && showNote;
    const showRationale = rationale && (hasText(rationale) || hasMedia(rationale));
    const showTeacherInstructions =
      teacherInstructions && (hasText(teacherInstructions) || hasMedia(teacherInstructions));

    const containerStyle = {
      color: color.text(),
      backgroundColor: color.background(),
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      boxSizing: 'border-box',
      width: '100%',
    };

    const keyboardDragOptions = getKeyboardDragOptions(includeTargets, this.announcements);

    // Without response areas each object has buttons to move it, unless the answer cannot be changed
    const moveProps = !includeTargets && !disabled && !showingCorrect ? { onMove: this.onMove } : {};

    const clickPlacementProps = includeTargets
      ? {
          selectedChoice: this.state.selectedChoice,
          onChoiceClick: this.onChoiceClick,
          onPlacementClick: this.onPlacementClick,
        }
      : {};

    return (
      <DragProvider
        onDragStart={this.onDragStart}
        onDragEnd={this.onDragEnd}
        onDragCancel={this.onDragCancel}
        collisionDetection={this.dragCollision.collisionDetection}
        {...keyboardDragOptions}
      >
        <PlacementOrderingContainer ref={this.containerRef} data-dragging={this.state.draggedTile ? '' : undefined}>
          {(includeTargets || moveProps.onMove) && (
            <LiveAnnouncer announcement={this.state.announcement} />
          )}
          <UiLayout extraCSSRules={extraCSSRules} style={containerStyle}>
            {showTeacherInstructions && (
              <StyledCollapsible variant="teacherInstructions" language={language} className="collapsible">
                <PreviewPrompt prompt={teacherInstructions} />
              </StyledCollapsible>
            )}

            <StyledPrompt>
              <PreviewPrompt prompt={prompt} />
            </StyledPrompt>

            <StyledToggle
              show={showToggle}
              toggled={showingCorrect}
              onToggle={this.toggleCorrect}
              language={language}
            />

            <InteractiveRegion>
              <InteractiveRegionContent>
                <OrderingTiler
                  instanceId={this.instanceId}
                  i18n={i18n}
                  choiceLabel={config.choiceLabel}
                  targetLabel={config.targetLabel}
                  ordering={ordering}
                  tiler={Tiler}
                  disabled={disabled}
                  addGuide={config.showOrdering}
                  tileSize={config.tileSize}
                  includeTargets={includeTargets}
                  choiceLabelEnabled={model.config && model.config.choiceLabelEnabled}
                  {...clickPlacementProps}
                  {...moveProps}
                />
              </InteractiveRegionContent>
            </InteractiveRegion>

            {displayNote && (
              <StyledNote
                dangerouslySetInnerHTML={{ __html: sanitizeModelHtml(authoredOrDefault(note, (locale) => catalogs.forLocale(locale).t('commonCorrectAnswerWithAlternates'), language, model.language)) }}
              />
            )}

            {showRationale && (
              <StyledCollapsible variant="rationale" language={language} className="collapsible">
                <PreviewPrompt prompt={rationale} />
              </StyledCollapsible>
            )}

            {!showingCorrect && <Feedback correctness={correctness} feedback={feedback} />}

            {/* The dragged tile is drawn here, in a layer of its own, rather than moved inside the
                interactive region: that region scrolls horizontally, so it would clip the tile at its
                edge and scroll under the drag as the tile overflowed it. Dropped tiles reflow at once,
                so there is no drop animation to slide the preview back from. */}
            <DragOverlay style={{ pointerEvents: 'none' }} dropAnimation={motionSafeDropAnimation(null)}>
              {this.state.draggedTile ? <DragPreview tile={this.state.draggedTile} /> : null}
            </DragOverlay>
          </UiLayout>
        </PlacementOrderingContainer>
      </DragProvider>
    );
  }
}

export default PlacementOrdering;
