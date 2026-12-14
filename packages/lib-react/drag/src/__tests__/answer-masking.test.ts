import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  ANSWER_MASKING_CONTENT,
  ANSWER_MASKING_ID,
  ANSWER_MASKING_PLACED,
  answerMaskingTargets,
  placedAnswerMaskingId,
} from '../answer-masking';

const root = (html: string) => {
  const element = document.createElement('div');
  element.innerHTML = html;
  document.body.appendChild(element);
  return element;
};

const tile = (id: string, content: string) =>
  `<span ${ANSWER_MASKING_ID}="${id}"><span role="button"><span ${ANSWER_MASKING_CONTENT}>${content}</span></span></span>`;

const placedTile = (id: string, content: string) =>
  `<span ${ANSWER_MASKING_PLACED}="${id}"><span ${ANSWER_MASKING_CONTENT}>${content}</span></span>`;

describe('answerMaskingTargets', () => {
  afterEach(() => {
    document.body.innerHTML = '';
  });

  it('supplies each marked container by its id, named by its content', () => {
    const element = root(tile('a', 'Jupiter') + tile('b', '<img src="m.png" alt="Mercury">'));

    const targets = answerMaskingTargets(element, { eliminated: new Set(), isEliminable: () => true, onChange: vi.fn() });

    expect(targets.map(({ id, label }) => [id, label])).toEqual([
      ['a', 'Jupiter'],
      ['b', 'Mercury'],
    ]);
    for (const { container, content } of targets) {
      expect(container.hasAttribute(ANSWER_MASKING_ID)).toBe(true);
      expect(container.contains(content)).toBe(true);
      expect(content).not.toBe(container);
      expect(container.closest('[role="button"]')).toBeNull();
    }
  });

  it('leaves out a container without content', () => {
    const element = root(`<span ${ANSWER_MASKING_ID}="a">Jupiter</span>${tile('b', 'Mercury')}`);

    const targets = answerMaskingTargets(element, { eliminated: new Set(), isEliminable: () => true, onChange: vi.fn() });

    expect(targets.map(({ id }) => id)).toEqual(['b']);
  });

  it('reports no target selected, and eliminability as the element answers it', () => {
    const element = root(tile('a', 'Jupiter'));
    let eliminable = true;

    const [target] = answerMaskingTargets(element, {
      eliminated: new Set(),
      isEliminable: () => eliminable,
      onChange: vi.fn(),
    });

    expect(target.isSelected()).toBe(false);
    expect(target.isEliminable()).toBe(true);
    eliminable = false;
    expect(target.isEliminable()).toBe(false);
  });

  it('keeps the eliminated ids and reports a change only when one changes', () => {
    const element = root(tile('a', 'Jupiter'));
    const eliminated = new Set<string>();
    const onChange = vi.fn();
    const [target] = answerMaskingTargets(element, { eliminated, isEliminable: () => true, onChange });

    target.setEliminated(true);
    target.setEliminated(true);
    expect([...eliminated]).toEqual(['a']);
    expect(onChange).toHaveBeenCalledTimes(1);

    target.setEliminated(false);
    target.setEliminated(false);
    expect([...eliminated]).toEqual([]);
    expect(onChange).toHaveBeenCalledTimes(2);
  });

  it('supplies placed answers after their marks, which can never be eliminated', () => {
    const element = root(placedTile(placedAnswerMaskingId(0), 'Jupiter') + tile('b', 'Mercury'));

    const targets = answerMaskingTargets(element, { eliminated: new Set(), isEliminable: () => true, onChange: vi.fn() });

    expect(targets.map(({ id, label }) => [id, label])).toEqual([
      ['placed:0', 'Jupiter'],
      ['b', 'Mercury'],
    ]);
    expect(targets.map((target) => [target.isSelected(), target.isEliminable()])).toEqual([
      [false, false],
      [false, true],
    ]);
  });

  it('keeps the masking mode block on a placed answer with the eliminated ids', () => {
    const element = root(placedTile(placedAnswerMaskingId('cat', 1), 'Jupiter'));
    const eliminated = new Set<string>();
    const onChange = vi.fn();
    const [target] = answerMaskingTargets(element, { eliminated, isEliminable: () => true, onChange });

    target.setEliminated(true);
    expect([...eliminated]).toEqual(['placed:cat:1']);
    target.setEliminated(false);
    expect([...eliminated]).toEqual([]);
    expect(onChange).toHaveBeenCalledTimes(2);
  });
});
