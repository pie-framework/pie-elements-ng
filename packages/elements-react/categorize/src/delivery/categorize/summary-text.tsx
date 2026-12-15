import React from 'react';
import type { ReactNode } from 'react';
import { MATHJAX_IGNORE, visuallyHidden } from './visually-hidden.js';

/**
 * Words a screen reader reads where they sit, as it reads down the page, and that are not shown: what a box
 * holds, said around its choices (rows 3 and 4). They are words, with any math already spoken, so MathJax
 * leaves them alone.
 */
export const SummaryText = ({ children }: { children: ReactNode }) => (
  <div className={MATHJAX_IGNORE} style={visuallyHidden} data-categorize-summary="">
    {children}
  </div>
);

export default SummaryText;
