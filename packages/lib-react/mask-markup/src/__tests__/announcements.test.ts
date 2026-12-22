import { describe, expect, it } from 'vitest';
import {
  applyPlacement,
  describeBlank,
  describeChoiceTile,
  describeFocusTarget,
  describeIntro,
  describePlacementResult,
  translatorFor,
} from '../announcements';

const t = translatorFor('en-US');
const config = {
  markup: 'A {{0}} b {{1}} c {{2}}',
  duplicates: false,
  choices: [
    { id: 'a', value: 'In fact' },
    { id: 'b', value: '<p>key</p>' },
    { id: 'c', value: 'kings' },
    { id: 'd', value: '<img src="x.png">' },
  ],
};
const fromPool = (id: string) => ({ id, choice: config.choices.find((c) => c.id === id), fromChoice: true });
const fromBlank = (blank: string, id: string) => ({ id: blank, choice: config.choices.find((c) => c.id === id), fromChoice: false });

describe('drag-in-the-blank announcements', () => {
  it('reads the intro of row 1', () => {
    expect(describeIntro(t, config, { '1': 'b' })).toBe(
      'This question has 3 blanks and 4 answer choices. Each blank is a drop area that must be filled with a single answer choice. Answer choices cannot be reused. Use TAB to move between answer choices and blanks, ENTER to select/drop, and ESC to cancel. 1 of 3 blanks have an answer choice.',
    );
    expect(describeIntro(t, { ...config, duplicates: true }, {})).toContain('Answer choices can be reused.');
  });

  it('names each blank by its state, leaving rich content to speak for itself', () => {
    expect(describeBlank(t, '0')).toBe('Blank 1 is empty');
    expect(describeBlank(t, '1', config.choices[1])).toBe('Blank 2 contains the answer choice key end of answer choice');
    expect(describeBlank(t, '1', config.choices[3])).toBeUndefined();
    // An image without alt text is named by its position, as the announcements name it.
    expect(describeBlank(t, '1', config.choices[3], 4)).toBe('Blank 2 contains the answer choice Answer 4 end of answer choice');
  });

  it('names a tile in the pool and in a blank', () => {
    expect(describeChoiceTile(t, config.choices[0])).toBe('Answer choice: In fact');
    expect(describeChoiceTile(t, config.choices[0], '2')).toBe('Answer choice: In fact in blank 3');
    expect(describeChoiceTile(t, config.choices[3])).toBeUndefined();
    expect(describeChoiceTile(t, config.choices[3], undefined, 4)).toBe('Answer choice: Answer 4');
    expect(describeChoiceTile(t, config.choices[3], '0', 4)).toBe('Answer choice: Answer 4 in blank 1');
  });

  it('places, moves and removes without touching the session it was given', () => {
    const value = { '0': 'a' };

    expect(applyPlacement(value, fromPool('b'), '1')).toEqual({ '0': 'a', '1': 'b' });
    expect(applyPlacement(value, fromBlank('0', 'a'), '2')).toEqual({ '2': 'a' });
    expect(applyPlacement(value, fromBlank('0', 'a'), undefined)).toEqual({});
    expect(value).toEqual({ '0': 'a' });
  });

  it('hands back the very same value when nothing changes', () => {
    const value = { '0': 'a' };

    expect(applyPlacement(value, fromBlank('0', 'a'), '0')).toBe(value);
    expect(applyPlacement(value, fromPool('a'), '0')).toBe(value);
    expect(applyPlacement(value, fromPool('b'), undefined)).toBe(value);
  });

  it('describes the outcome and what is left (rows 13 to 17)', () => {
    expect(describePlacementResult(t, config, { '0': 'a' }, fromPool('b'), '1')).toBe(
      'Placed answer choice key in blank 2. 2 of 3 blanks have an answer choice. 2 available answer choices. Use TAB to move to an answer choice.',
    );
    expect(describePlacementResult(t, config, { '0': 'a', '1': 'b' }, fromPool('c'), '2')).toBe(
      'Placed answer choice kings in blank 3. Answer is complete. 3 of 3 blanks have an answer choice.',
    );
    expect(describePlacementResult(t, config, { '0': 'a' }, fromBlank('0', 'a'), '2')).toBe(
      'Moved answer choice In fact from blank 1 to blank 3. 1 of 3 blanks have an answer choice. 3 available answer choices. Use TAB to move to an answer choice.',
    );
    expect(describePlacementResult(t, config, { '0': 'a' }, fromBlank('0', 'a'), undefined)).toBe(
      'Removed answer choice In fact from blank 1. 0 of 3 blanks have an answer choice. 4 available answer choices. Use TAB to move to an answer choice.',
    );
  });

  it('says the selection ended when nothing moved (row 18)', () => {
    expect(describePlacementResult(t, config, { '0': 'a' }, fromBlank('0', 'a'), '0')).toBe(
      'Answer choice In fact is no longer selected. Use TAB to move to an answer choice.',
    );
  });

  it('says what ENTER does on the blank or the pool in focus (rows 10 to 12)', () => {
    expect(describeFocusTarget(t, config, fromPool('a'), { id: '1' })).toContain('Selected blank 2. Press ENTER to move selected answer choice In fact here');
    expect(describeFocusTarget(t, config, fromBlank('1', 'b'), { toChoiceBoard: true })).toContain('remove selected answer choice from blank 2');
    expect(describeFocusTarget(t, config, fromPool('a'), { toChoiceBoard: true })).toContain('leave selected answer choice unplaced');
  });

  it('reads a choice as text: entities decoded, blocks apart, an image by position', () => {
    const rich = {
      ...config,
      choices: [
        { id: 'x', value: '<p>Tom &amp; Jerry</p><p>5&nbsp;cm</p>' },
        { id: 'y', value: '<img src="a.png">' },
      ],
    };

    expect(describeChoiceTile(t, rich.choices[0])).toBe('Answer choice: Tom & Jerry 5 cm');
    expect(describePlacementResult(t, rich, {}, { id: 'y', choice: rich.choices[1], fromChoice: true }, '0')).toContain(
      'Placed answer choice Answer 2 in blank 1',
    );
  });

  it('reads an entity outside the Unicode range as the tile shows it, instead of throwing', () => {
    const choice = { id: 'x', value: 'A &#x110000; B &#99999999; C &#65;' };

    // The browser draws such an entity as the replacement character, and so the name has it too.
    expect(describeChoiceTile(t, choice)).toBe('Answer choice: A \ufffd B \ufffd C A');
  });

  it('decodes any named entity, not just the common ones', () => {
    const choice = { id: 'x', value: 'caf&eacute; it&rsquo;s 5 &minus; 3' };

    expect(describeChoiceTile(t, choice)).toBe('Answer choice: café it’s 5 − 3');
  });

  it('leaves math in any delimiter to name itself while the math renderer cannot speak it', () => {
    for (const value of ['\\(a^2\\)', '\\[\\pi r^2\\]', '$$x+1$$', '<mjx-container>a</mjx-container>']) {
      expect(describeChoiceTile(t, { id: 'm', value })).toBeUndefined();
      // Math is not a choice with nothing to say, so its position does not stand in for it either.
      expect(describeChoiceTile(t, { id: 'm', value }, undefined, 1)).toBeUndefined();
    }
  });

  it('counts the pool as the pool shows it, even with a stale entry for a removed blank', () => {
    expect(describeIntro(t, config, { '9': 'a' })).toContain('0 of 3 blanks');
    expect(describePlacementResult(t, config, { '9': 'a' }, fromPool('b'), '0')).toContain('2 available answer choices');
  });
});
