// The keys of a model in camelCase, as humps 2.0.1's `camelizeKeys` gives them: recursively through
// plain objects and arrays, leaving dates, regular expressions, booleans and functions alone, and
// keeping a key that reads as a number.

const tag = (value: unknown): string => Object.prototype.toString.call(value);

const isNumerical = (key: string): boolean => {
  const n = (key as unknown as number) - 0;
  return n === n;
};

/** `key` in camelCase: each run of `-`, `_` or whitespace drops and upper-cases the next character. */
export const camelize = (key: string): string => {
  if (isNumerical(key)) return key;
  const joined = key.replace(/[-_\s]+(.)?/g, (_match, chr?: string) => (chr ? chr.toUpperCase() : ''));
  return joined.substr(0, 1).toLowerCase() + joined.substr(1);
};

export function camelizeKeys<T = unknown>(value: unknown): T {
  if (
    value !== Object(value) ||
    typeof value === 'function' ||
    ['[object Date]', '[object RegExp]', '[object Boolean]'].includes(tag(value))
  ) {
    return value as T;
  }
  if (tag(value) === '[object Array]') return (value as unknown[]).map((item) => camelizeKeys(item)) as T;
  const out: Record<string, unknown> = {};
  for (const key in value as Record<string, unknown>) {
    if (Object.prototype.hasOwnProperty.call(value, key)) {
      out[camelize(key)] = camelizeKeys((value as Record<string, unknown>)[key]);
    }
  }
  return out as T;
}
