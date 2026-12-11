// The drop shadow under the icons, in the theme's shadow colour over the page. The shares match the
// warm greys it replaces on white, and a dark page darkens it along with the page.
const overPage = (share: number) =>
  `color-mix(in srgb, var(--pie-shadow, #000) ${share}%, var(--pie-background, #fff))`;

export const outerShadow = { fill: overPage(20), stroke: overPage(10) };
export const innerShadow = { fill: overPage(33), stroke: overPage(22) };
