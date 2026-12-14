import { speakContent } from '@pie-element/shared-math-rendering-mathjax';

/**
 * Marks a tile in a choices pool that the answer eliminator can mask, and is its id: the element the
 * eliminator puts its toggle in, beside the draggable tile, so the toggle neither drags nor selects it.
 */
export const ANSWER_MASKING_ID = 'data-answer-masking-id';

/** Marks the choice's content inside that tile: what the eliminator paints. */
export const ANSWER_MASKING_CONTENT = 'data-answer-masking-content';

/** A choice as the answer eliminator reads it from `pieSupportTargets('answer-masking')`. */
export interface AnswerMaskingTarget {
  id: string;
  label: string;
  container: HTMLElement;
  content: HTMLElement;
  isSelected(): boolean;
  isEliminable(): boolean;
  setEliminated(eliminated: boolean): void;
}

export interface AnswerMaskingOptions {
  /** The ids of the choices the eliminator blocks, which the element keeps and renders from. */
  eliminated: Set<string>;
  /** Whether the learner can eliminate a choice now: false outside gather and while disabled. */
  isEliminable(): boolean;
  /** Told when `eliminated` changes, to render the blocks. */
  onChange(): void;
}

/**
 * The pool tiles under `root` the answer eliminator can mask, for a drag-and-drop element's
 * `pieSupportTargets('answer-masking')`. A pool tile is a choice the learner has not placed, so none
 * is selected. A placed answer is no target, so it stays movable while masking mode blocks the pool.
 * Learnosity's Response Masking blocks placed answers too; doing so here needs the eliminator to tell
 * an element its mode, which its contract does not. Each choice is named by what a screen reader
 * hears of it.
 */
export function answerMaskingTargets(root: Element, options: AnswerMaskingOptions): AnswerMaskingTarget[] {
  const { eliminated, isEliminable, onChange } = options;

  return Array.from(root.querySelectorAll<HTMLElement>(`[${ANSWER_MASKING_ID}]`)).flatMap((container) => {
    const id = container.getAttribute(ANSWER_MASKING_ID);
    const content = container.querySelector<HTMLElement>(`[${ANSWER_MASKING_CONTENT}]`);
    if (!id || !content) {
      return [];
    }

    return [
      {
        id,
        label: speakContent(content),
        container,
        content,
        isSelected: () => false,
        isEliminable,
        setEliminated: (value: boolean) => {
          if (value === eliminated.has(id)) {
            return;
          }
          if (value) {
            eliminated.add(id);
          } else {
            eliminated.delete(id);
          }
          onChange();
        },
      },
    ];
  });
}
