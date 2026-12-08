// A React style object from CSS declarations, as to-style 1.3.3's `object(styles, { camelize: true,
// addUnits: false })` builds it from string values: property names in camelCase, a bare number on
// `border` or a `border-*` side becoming its width, and `border-radius-*` becoming the corner
// properties.

const hyphenate = (name: string): string =>
  name
    .replace(/::/g, '/')
    .replace(/([A-Z]+)([A-Z][a-z])/g, '$1_$2')
    .replace(/([a-z\d])([A-Z])/g, '$1_$2')
    .replace(/_/g, '-')
    .toLowerCase();

const camelize = (name: string): string =>
  name.replace(/[-\s]+(.)?/g, (_match, letter?: string) => (letter ? letter.toUpperCase() : ''));

const RADIUS_SIDES: Record<string, [string, string]> = {
  '-top': ['-top-left', '-top-right'],
  '-left': ['-top-left', '-bottom-left'],
  '-right': ['-top-right', '-bottom-right'],
  '-bottom': ['-bottom-left', '-bottom-right'],
};

/** The CSS property names `styleName` stands for. */
const propertyNames = (styleName: string, isNumber: boolean): string[] => {
  const isBorderSide =
    styleName === 'border' ||
    (styleName.startsWith('border') && !styleName.includes('radius') && !styleName.includes('width'));
  const name = isBorderSide && isNumber ? `${styleName}-width` : styleName;
  const radius = name.match(/^border-radius(-.*)$/);
  if (!radius) return [name];
  const corners = RADIUS_SIDES[radius[1]];
  return corners ? corners.map((corner) => `border${corner}-radius`) : [`border${radius[1]}-radius`];
};

export const toStyleObject = (styles: Record<string, string>): Record<string, string> => {
  const result: Record<string, string> = {};
  for (const name of Object.keys(styles)) {
    const value = styles[name];
    const styleName = hyphenate(name);
    if (value == null || styleName === '') continue;
    // to-style's loose test: "12", "1.5" and "0x1f" count as numbers.
    // biome-ignore lint/suspicious/noDoubleEquals: matches to-style's coercing comparison
    const isNumber = value !== '' && (value as unknown) == Number(value);
    for (const property of propertyNames(styleName, isNumber)) result[camelize(property)] = value;
  }
  return result;
};
