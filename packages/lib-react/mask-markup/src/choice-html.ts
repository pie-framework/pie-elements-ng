// An image in an answer choice that has no alt text is marked decorative (`alt=""`) once drawn: a screen
// reader otherwise reads it by the end of its URL, which in our content is an opaque asset id. The choice is
// still named, by its position among the choices (see `describeChoiceTile`). Done on the drawn choice, as its
// math is typeset, so what is drawn is the sanitized HTML as it came.

/** Mark each image under `root` that has no alt attribute decorative. */
export const silenceUnnamedImages = (root: Element | null | undefined): void => {
  root?.querySelectorAll('img:not([alt])').forEach((image) => image.setAttribute('alt', ''));
};
