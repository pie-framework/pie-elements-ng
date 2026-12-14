import { speakContent } from '@pie-element/shared-math-rendering-mathjax';

/**
 * Marks a tile in a choices pool that the answer eliminator can mask, and is its id: the element the
 * eliminator puts its toggle in, beside the draggable tile, so the toggle neither drags nor selects it.
 */
export const ANSWER_MASKING_ID = 'data-answer-masking-id';

/**
 * Marks a placed answer, and is its id: a target that cannot be eliminated, so it takes no toggle, and
 * the masking mode blocks it with the pool. The id comes from `placedAnswerMaskingId`.
 */
export const ANSWER_MASKING_PLACED = 'data-answer-masking-placed';

/** Marks the choice's content inside that tile: what the eliminator paints. */
export const ANSWER_MASKING_CONTENT = 'data-answer-masking-content';

/** A placed answer's answer-masking id, from where it sits, so it is never a choice's id. */
export const placedAnswerMaskingId = (...where: Array<string | number>): string => `placed:${where.join(':')}`;

/** A choice as the answer eliminator reads it from `pieSupportTargets('answer-masking')`. */
export interface AnswerMaskingTarget {
  id: string;
  label: string;
  container: HTMLElement;
  content: HTMLElement;
  isSelected(): boolean;
  isEliminable(): boolean;
  setEliminated(eliminated: boolean): void;
  /** Takes the eliminator's wording for the target's eliminated state, `""` once it is not eliminated. */
  setEliminatedText(text: string): void;
}

export interface AnswerMaskingOptions {
  /**
   * The ids the eliminator blocks, which the element keeps and renders from: the pool tiles it
   * eliminated, and every target while the masking mode is on.
   */
  eliminated: Set<string>;
  /**
   * The eliminator's wording for each eliminated target, which the element keeps and adds to the tile's
   * accessible name (see `withEliminatedText`): an eliminator that has a target's wording leaves its
   * content alone, and the tile's own name would hide wording put there.
   */
  eliminatedText: Map<string, string>;
  /** Whether the learner can eliminate a pool tile now: false outside gather and while disabled. */
  isEliminable(): boolean;
  /** Told when `eliminated` changes, to render the blocks. */
  onChange(): void;
}

/**
 * The answer eliminator's targets under `root`, for a drag-and-drop element's
 * `pieSupportTargets('answer-masking')`: the pool tiles, which the learner can mask, and the placed
 * answers, which the learner cannot. Neither is selected. The masking mode blocks every target, so
 * nothing can be dragged, placed or moved while it is on, as in Learnosity's Response Masking. Each
 * target is named by what a screen reader hears of it.
 */
export function answerMaskingTargets(root: Element, options: AnswerMaskingOptions): AnswerMaskingTarget[] {
  const { eliminated, eliminatedText, isEliminable, onChange } = options;
  const marked = root.querySelectorAll<HTMLElement>(`[${ANSWER_MASKING_ID}], [${ANSWER_MASKING_PLACED}]`);

  return Array.from(marked).flatMap((container) => {
    const placed = !container.hasAttribute(ANSWER_MASKING_ID);
    const id = container.getAttribute(placed ? ANSWER_MASKING_PLACED : ANSWER_MASKING_ID);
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
        isEliminable: placed ? () => false : isEliminable,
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
        setEliminatedText: (text: string) => {
          if (text === (eliminatedText.get(id) ?? '')) {
            return;
          }
          if (text) {
            eliminatedText.set(id, text);
          } else {
            eliminatedText.delete(id);
          }
          onChange();
        },
      },
    ];
  });
}

/**
 * A tile's accessible name with the eliminator's wording for its eliminated state after it, as an
 * eliminated multiple-choice option is named. A tile without a name of its own, named by its content,
 * takes the wording as `EliminatedText` instead.
 */
export const withEliminatedText = (name: string | undefined, text: string | undefined): string | undefined =>
  name && text ? `${name} ${text}` : name;
