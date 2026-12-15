import React from 'react';

// Read by a screen reader and invisible otherwise.
const visuallyHidden = {
  position: 'absolute',
  width: 1,
  height: 1,
  margin: -1,
  padding: 0,
  overflow: 'hidden',
  clip: 'rect(0 0 0 0)',
  whiteSpace: 'nowrap',
  border: 0,
} as const;

/**
 * The eliminator's wording for an eliminated tile's state, as hidden text inside a tile named by its
 * content; a tile with a name of its own takes it through `withEliminatedText`. MathJax leaves it alone.
 */
export function EliminatedText({ text }: { text?: string }) {
  return text ? (
    <span className="mathjax_ignore" style={visuallyHidden}>
      {text}
    </span>
  ) : null;
}

export default EliminatedText;
