import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { debug, invariant, isDebugEnabled, Point, pluralize } from '../src/index.js';

describe('debug', () => {
  let spy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    spy = vi.spyOn(console, 'debug').mockImplementation(() => {});
  });

  afterEach(() => {
    localStorage.removeItem('debug');
    spy.mockRestore();
  });

  it('is silent when no namespace is enabled', () => {
    debug('pie:a')('hello');
    expect(spy).not.toHaveBeenCalled();
    expect(debug('pie:a').enabled).toBe(false);
  });

  it('logs a namespace the localStorage setting enables, prefixing a format string', () => {
    localStorage.setItem('debug', 'pie:a');
    debug('pie:a')('value %o', 1);
    debug('pie:b')('ignored');
    expect(spy).toHaveBeenCalledTimes(1);
    expect(spy).toHaveBeenCalledWith('pie:a value %o', 1);
  });

  it('passes a non-string first argument after the namespace', () => {
    localStorage.setItem('debug', '*');
    const value = { a: 1 };
    debug('pie:a')(value);
    expect(spy).toHaveBeenCalledWith('pie:a', value);
  });

  it('matches wildcards, separators and exclusions', () => {
    localStorage.setItem('debug', 'pie-lib:*, -pie-lib:graphing:*  @pie-element:x');
    expect(isDebugEnabled('pie-lib:tools')).toBe(true);
    expect(isDebugEnabled('pie-lib:graphing:sine')).toBe(false);
    expect(isDebugEnabled('@pie-element:x')).toBe(true);
    expect(isDebugEnabled('@pie-element:xy')).toBe(false);
  });

  it('treats regular-expression characters in a setting literally', () => {
    localStorage.setItem('debug', 'a.b');
    expect(isDebugEnabled('a.b')).toBe(true);
    expect(isDebugEnabled('axb')).toBe(false);
  });

  it('reads a setting change without recreating the logger', () => {
    const log = debug('pie:a');
    log('before');
    localStorage.setItem('debug', 'pie:a');
    log('after');
    expect(spy).toHaveBeenCalledTimes(1);
    expect(spy).toHaveBeenCalledWith('pie:a after');
  });

  it('extends a namespace', () => {
    const child = debug('pie').extend('child');
    expect(child.namespace).toBe('pie:child');
    expect(debug('pie').extend('x', '/').namespace).toBe('pie/x');
  });
});

describe('invariant', () => {
  it('passes a truthy condition', () => {
    expect(() => invariant(1, 'never')).not.toThrow();
  });

  it('throws an Invariant Violation carrying the message', () => {
    expect(() => invariant(false, 'min must be less than max')).toThrowError(
      expect.objectContaining({ name: 'Invariant Violation', message: 'min must be less than max' })
    );
  });
});

describe('Point', () => {
  it('returns new points from the non-underscored methods', () => {
    const a = new Point(3, 4);
    const b = a.add(new Point(1, 1));
    expect(b).toEqual(new Point(4, 5));
    expect(a).toEqual(new Point(3, 4));
    expect(a.sub({ x: 1, y: 2 })).toEqual(new Point(2, 2));
    expect(a.multByPoint({ x: -1, y: 2 })).toEqual(new Point(-3, 8));
    expect(a.mag()).toBe(5);
    expect(new Point(1.4, 2.6).round()).toEqual(new Point(1, 3));
  });

  it('rotates around another point', () => {
    const p = new Point(2, 1).rotateAround(Math.PI / 2, { x: 1, y: 1 });
    expect(p.x).toBeCloseTo(1);
    expect(p.y).toBeCloseTo(2);
  });

  it('converts arrays and point-like objects', () => {
    expect(Point.convert([1, 2])).toEqual(new Point(1, 2));
    expect(Point.convert({ x: 3, y: 4 })).toEqual(new Point(3, 4));
  });
});

describe('pluralize', () => {
  it.each([
    ['Choice', 'Choices'],
    ['Tile', 'Tiles'],
    ['category', 'categories'],
    ['person', 'people'],
    ['Child', 'Children'],
    ['quiz', 'quizzes'],
    ['sheep', 'sheep'],
    ['index', 'indices'],
    ['knife', 'knives'],
  ])('pluralizes %s as %s and back', (single, plural) => {
    expect(pluralize.plural(single)).toBe(plural);
    expect(pluralize.singular(plural)).toBe(single);
    expect(pluralize.isPlural(plural)).toBe(true);
  });

  it('picks the form by count', () => {
    expect(pluralize('tile', 1, true)).toBe('1 tile');
    expect(pluralize('tile', 3, true)).toBe('3 tiles');
    expect(pluralize('tiles', 1)).toBe('tile');
  });
});
