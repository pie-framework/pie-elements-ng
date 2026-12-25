import { describe, expect, it } from 'vitest';
import { EditorAndPad } from '../src/editor-and-pad';

// editor-and-pad.tsx is untyped, so its class declares no props.
const Editor = EditorAndPad as unknown as new (props: object) => {
  props: object;
  state: object;
  input: { latex: () => string };
  shouldComponentUpdate: (props: object, state: object) => boolean;
};

describe('EditorAndPad', () => {
  const editor = (latex: string, shown: string) => {
    const pad = new Editor({ latex });
    pad.input = { latex: () => shown };
    return pad;
  };

  // The input counts the values it reported against the ones it gets back.
  it('hands its input a changed latex that the input already shows', () => {
    const pad = editor('1', '12');

    expect(pad.shouldComponentUpdate({ ...pad.props, latex: '12' }, pad.state)).toBe(true);
  });

  it('does not render again for the latex it has', () => {
    const pad = editor('12', '12');

    expect(pad.shouldComponentUpdate({ ...pad.props }, pad.state)).toBe(false);
  });
});
