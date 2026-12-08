import { describe, expect, it } from 'vitest';
import { toStyleObject } from '../style-object';

describe('toStyleObject', () => {
  it('camelizes property names and keeps values as written', () => {
    expect(toStyleObject({ 'font-size': '12px', color: 'red', 'line-height': '1.5' })).toEqual({
      fontSize: '12px',
      color: 'red',
      lineHeight: '1.5',
    });
  });

  it('keeps vendor prefixes as React expects them', () => {
    expect(toStyleObject({ '-webkit-transition': 'none' })).toEqual({ WebkitTransition: 'none' });
  });

  it('reads a bare number on a border side as its width', () => {
    expect(toStyleObject({ border: '0', 'border-top': '2', 'border-left-color': 'red' })).toEqual({
      borderWidth: '0',
      borderTopWidth: '2',
      borderLeftColor: 'red',
    });
  });

  it('expands border-radius sides into their corners', () => {
    expect(toStyleObject({ 'border-radius-top': '4px', 'border-radius-bottom-right': '2px' })).toEqual({
      borderTopLeftRadius: '4px',
      borderTopRightRadius: '4px',
      borderBottomRightRadius: '2px',
    });
  });

  it('drops a declaration without a property name', () => {
    expect(toStyleObject({ '': 'red', color: '' })).toEqual({ color: '' });
  });
});
