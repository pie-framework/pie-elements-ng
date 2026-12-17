// Controllers also run server-side, so these run without a DOM.
// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { getLogTrace, getScore } from '../src/controller/index.js';

// What 17 * 0.1 comes to in floating point: a bar height no student can drag to (DD-14447).
const X17 = 1.7000000000000002;

const bar = (label: string, value: number, extra: object = {}) => ({ label, value, interactive: true, editable: false, ...extra });

const question = (correct: number[], range: object = { min: 0, max: 3, step: 0.1, labelStep: 0.5 }, extra: object = {}) =>
  ({
    chartType: 'bar',
    range,
    data: correct.map((_, i) => bar(`C${i}`, 0)),
    correctAnswer: { data: correct.map((value, i) => bar(`C${i}`, value)) },
    ...extra,
  }) as any;

const session = (values: number[], extra: object = {}) => ({ id: '1', answer: values.map((value, i) => bar(`C${i}`, value, extra)) }) as any;

describe('a correct answer whose value carries floating-point noise', () => {
  it.each(['all or nothing', 'partial scoring'])('scores the bar the student set (%s)', (scoringType) => {
    expect(getScore(question([X17, 1], undefined, { scoringType }), session([1.7, 1])).score).toBe(1);
  });

  it('scores a bar whose label is editable as well', () => {
    const q = question([X17], undefined, { scoringType: 'partial scoring' });
    q.data = [bar('', 0, { editable: true })];
    q.correctAnswer.data = [bar('C0', X17, { editable: true })];

    expect(getScore(q, session([1.7], { editable: true })).score).toBe(1);
  });

  it('marks the bar correct for feedback', () => {
    const { answers } = getScore(question([X17], undefined, { scoringType: 'all or nothing' }), session([1.7]));

    expect(answers[0].correctness).toMatchObject({ value: 'correct' });
  });

  it('reports the bar correct in the log trace', () => {
    const trace = getLogTrace(question([X17]), session([1.7]), {} as any).join('\n');

    expect(trace).toContain('value correct');
    expect(trace).not.toMatch(/incorrect/);
    expect(trace).toContain('Score: 1.');
  });

  it('still scores a neighbouring value as wrong', () => {
    expect(getScore(question([X17], undefined, { scoringType: 'all or nothing' }), session([1.6])).score).toBe(0);
    expect(getScore(question([X17], undefined, { scoringType: 'all or nothing' }), session([1.8])).score).toBe(0);
  });

  it('snaps to the label step when the range has no step, as the chart does', () => {
    const q = question([2.5000000000000004], { min: 0, max: 5, labelStep: 0.5 }, { scoringType: 'all or nothing' });

    expect(getScore(q, session([2.5])).score).toBe(1);
  });

  it('snaps a dot plot to whole numbers, as the chart does', () => {
    const q = question([3.0000000000000004], { min: 0, max: 5, step: 0.5 }, { chartType: 'dotPlot', scoringType: 'all or nothing' });

    expect(getScore(q, session([3])).score).toBe(1);
  });
});
