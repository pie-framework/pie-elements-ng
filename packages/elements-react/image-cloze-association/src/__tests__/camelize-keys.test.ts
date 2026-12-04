import { describe, expect, it } from 'vitest';
import { camelize, camelizeKeys } from '../camelize-keys';

describe('camelize', () => {
  it.each([
    ['valid_response', 'validResponse'],
    ['alt-responses', 'altResponses'],
    ['image drop target', 'imageDropTarget'],
    ['Max_Response_Per_Zone', 'maxResponsePerZone'],
    ['trailing_', 'trailing'],
    ['already', 'already'],
    ['12', '12'],
  ])('turns %s into %s', (key, expected) => {
    expect(camelize(key)).toBe(expected);
  });
});

describe('camelizeKeys', () => {
  it('camelizes keys through nested objects and arrays', () => {
    expect(
      camelizeKeys({ valid_response: { value: [{ image_id: 1 }] }, alt_responses: [[{ response_id: 'a' }]] })
    ).toEqual({ validResponse: { value: [{ imageId: 1 }] }, altResponses: [[{ responseId: 'a' }]] });
  });

  it('leaves values that are not plain objects alone', () => {
    const date = new Date(0);
    const pattern = /x/;
    const fn = () => 1;
    const out = camelizeKeys<Record<string, unknown>>({ a_date: date, a_regexp: pattern, a_fn: fn, a_null: null });
    expect(out.aDate).toBe(date);
    expect(out.aRegexp).toBe(pattern);
    expect(out.aFn).toBe(fn);
    expect(out.aNull).toBeNull();
    expect(camelizeKeys('snake_case')).toBe('snake_case');
  });
});
