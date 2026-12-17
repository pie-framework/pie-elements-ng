import { describe, expect, it } from 'vitest';
import { latexEqual } from '../latex-equal.js';
import { plusMinusReadings, typedAsCommands } from '../typed-shortcuts.js';

// PIE-1830. The scoring cases are fixtures (latex-equal/*/PIE-1830.ts); these check the rewrite itself.
describe('typedAsCommands', () => {
  it.each([
    ['2pi', '2\\pi'],
    ['pir^{2}', '\\pi r^{2}'],
    ['spin', 's\\pi n'],
    ['c=\\frac{pi}{b}', 'c=\\frac{\\pi}{b}'],
    ['x!=3', 'x\\ne3'],
    ['x!=y', 'x\\ne y'],
    ['x=+-3', 'x=\\pm3'],
    ['+-x', '\\pm x'],
    // After a `\\` line break the letters are typed, not a command.
    ['a\\\\pi', 'a\\\\\\pi'],
  ])('writes %s as %s', (typed, saved) => {
    expect(typedAsCommands(typed)).toBe(saved);
  });

  it.each([
    '2\\pi',
    '\\varpi',
    '\\pitchfork',
    'x\\ne3',
    'x=\\pm3',
    // `\!` is a negative thin space, then `=`.
    'x\\!=3',
    '\\text{spin}',
    '\\text{x!=3, +-2}',
    '\\text {pi}',
    '\\text{a{b}pi}',
    '\\operatorname{spin}',
    '\\begin{pmatrix}1\\end{pmatrix}',
    '\\color{pink}x',
    // An unclosed text argument is kept to the end.
    '\\text{pi',
    '2p',
    '',
  ])('keeps %s', (latex) => {
    expect(typedAsCommands(latex)).toBe(latex);
  });

  it('still rewrites after a text argument', () => {
    expect(typedAsCommands('\\text{pi}+pi')).toBe('\\text{pi}+\\pi');
    expect(typedAsCommands('\\text{a\\}pi}pi')).toBe('\\text{a\\}pi}\\pi');
  });
});

describe('plusMinusReadings', () => {
  it.each([
    ['x=\\pm3', ['x=+3', 'x=-3']],
    ['x=\\mp3', ['x=-3', 'x=+3']],
    ['2\\pm\\sqrt{5}', ['2+\\sqrt{5}', '2-\\sqrt{5}']],
    ['a\\pm b\\mp c', ['a+ b- c', 'a- b+ c']],
  ])('reads %s as %j', (latex, readings) => {
    expect(plusMinusReadings(latex)).toEqual(readings);
  });

  it.each(['x=3', 'a\\\\pm', '\\pmb{x}', 'x=+-3'])('finds no sign in %s', (latex) => {
    expect(plusMinusReadings(latex)).toBeUndefined();
  });
});

// math-templated passes no mode for a response without a validation, which compares symbolically.
describe('a ± sign without a mode', () => {
  it('reads both signs, as in symbolic mode', () => {
    expect(latexEqual('x=\\pm4', 'x=\\pm3', {})).toBe(false);
    expect(latexEqual('x=\\pm4', 'x=+-3', {})).toBe(false);
    expect(latexEqual('\\pm3=x', 'x=\\pm3', {})).toBe(true);
  });
});

describe('a ± sign the parser cannot read as + or -', () => {
  it('compares as before', () => {
    expect(latexEqual('x\\pm', 'x\\pm', { mode: 'symbolic' })).toBe(true);
    expect(() => latexEqual('x\\pm', 'x\\pm3', { mode: 'symbolic' })).not.toThrow();
  });
});

describe('the time is linear in the length', () => {
  const N = 100_000;
  it.each([
    ['letters', 'pi'.repeat(N / 2)],
    ['backslashes', `${'\\'.repeat(N)}pi`],
    ['unclosed text', '\\text{'.repeat(N / 6)],
    ['unclosed braces', `\\text${'{'.repeat(N)}`],
    ['signs', '+-!='.repeat(N / 4)],
    ['commands', '\\pm'.repeat(N / 3)],
    ['long command', `\\${'a'.repeat(N)}`],
  ])('%s', (_name, latex) => {
    const start = performance.now();
    typedAsCommands(latex);
    plusMinusReadings(latex);
    expect(performance.now() - start).toBeLessThan(200);
  });
});
