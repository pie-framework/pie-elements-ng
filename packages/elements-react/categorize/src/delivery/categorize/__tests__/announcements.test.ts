/// <reference types="vite/client" />
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { loadLocale } from '@pie-element/shared-i18n';

import { catalogs } from '../../../i18n/index.js';
import {
  type Answer,
  buildConfig,
  describeAvailable,
  describeCategory,
  describeCategorySummary,
  describeChoiceTile,
  describeDeselection,
  describeFocusTarget,
  describeIntro,
  describePlacementResult,
  describeSelection,
  hasRichContent,
  plainText,
  saysRowLabel,
} from '../announcements.js';

beforeAll(() => loadLocale('en_US'));

const i18n = catalogs.forLocale('en-US');

const textChoices = ['lists specifics', 'explains ideas', 'tells about events'].map((content, i) => ({
  id: String(i),
  content,
  categoryCount: 1,
}));

const list = (extra: object = {}) =>
  buildConfig({
    categories: [
      { id: 'yes', label: 'Structure of Say Yes' },
      { id: 'no', label: '<p>Structure of Say No</p>' },
    ],
    categoriesPerRow: 2,
    rowLabels: [''],
    maxChoicesPerCategory: 2,
    choices: textChoices,
    ...extra,
  });

const matrix = (extra: object = {}) =>
  buildConfig({
    categories: ['Volume', 'Pitch', 'Volume', 'Pitch', 'Volume', 'Pitch'].map((label, i) => ({ id: `c${i}`, label })),
    categoriesPerRow: 2,
    rowLabels: ['Range', 'Unit of Measure', 'What is Measured'],
    maxChoicesPerCategory: 1,
    choices: ['soft to loud', 'low to high', 'decibel', 'hertz', 'amplitude', 'frequency'].map((content, i) => ({
      id: String(i),
      content,
      categoryCount: 1,
    })),
    ...extra,
  });

describe('plainText', () => {
  it('reads words, else the image alt, and flags math', () => {
    expect(plainText('<p>Mars&nbsp;&amp; Venus</p>')).toBe('Mars & Venus');
    expect(plainText('<img alt="Saturn" src="s.png"/>')).toBe('Saturn');
    expect(hasRichContent('\\(6+3=9\\)')).toBe(true);
    // MathML is read as speech; LaTeX can't be, so it is named by position.
    expect(hasRichContent('<math><mn>1</mn></math>')).toBe(false);
    expect(hasRichContent('plain')).toBe(false);
  });
});

describe('plainText without a DOM (server rendering)', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('decodes entities, and leaves a number past the last code point as written', () => {
    vi.stubGlobal('DOMParser', undefined);

    expect(plainText('<p>A&#x42;&#67; &amp; D</p>')).toBe('ABC & D');
    expect(plainText('a &#99999999; b &#x110000;')).toBe('a &#99999999; b &#x110000;');
  });

  it('reads a label that is a number as written', () => {
    vi.stubGlobal('DOMParser', undefined);

    expect(plainText(2020 as unknown as string)).toBe('2020');
    expect(plainText(0 as unknown as string)).toBe('0');
  });
});

describe('math', () => {
  const frac = (n: number, d: number) =>
    `<math> <mrow> <mfrac> <mn>${n}</mn> <mn>${d}</mn> </mfrac> </mrow> </math>`;

  it('reads a MathML fraction as "over", in a label and in a choice', () => {
    const config = list({
      categories: [{ id: 'less', label: `Less than ${frac(1, 2)}` }],
      choices: [{ id: '0', content: frac(5, 3) }],
    });

    expect(plainText(`Less than ${frac(1, 2)}`, i18n)).toBe('Less than 1 over 2');
    expect(describeCategory(i18n, config, 'less')).toBe('category Less than 1 over 2');
    expect(describeChoiceTile(i18n, config, { id: '0', value: frac(5, 3) })).toBe('Answer choice: 5 over 3');
  });

  it('prefers the alttext, and reads other MathML by its tokens', () => {
    expect(plainText('<math alttext="one half"><mn>1</mn></math>', i18n)).toBe('one half');
    expect(plainText('<math><mi>x</mi><mo>+</mo><mn>2</mn></math>', i18n)).toBe('x + 2');
  });
});

describe('buildConfig', () => {
  it('is a matrix only when a row label has text', () => {
    expect(list().matrix).toBe(false);
    expect(list({ rowLabels: ['<div></div>'] }).matrix).toBe(false);
    expect(matrix().matrix).toBe(true);
  });
});

describe('row 1: the intro, categories in a list', () => {
  const intro = (config = list()) => describeIntro(i18n, config);

  it('says "each" and "up to" for several categories holding several choices', () => {
    expect(intro()[0]).toBe(
      'The question has 2 categories, which can each hold up to 2 answer choices. There are 3 answer choices, which cannot be reused.',
    );
  });

  it('drops "each" for one category and "up to" for one choice', () => {
    expect(intro(list({ categories: [{ id: 'a', label: 'A' }], maxChoicesPerCategory: 3 }))[0]).toMatch(
      /^The question has 1 category, which can hold up to 3 answer choices\./,
    );
    expect(intro(list({ maxChoicesPerCategory: 1 }))[0]).toMatch(
      /^The question has 2 categories, which can each hold 1 answer choice\./,
    );
  });

  it('has a line for a category with no limit', () => {
    expect(intro(list({ maxChoicesPerCategory: 0 }))[0]).toMatch(/which can each hold any number of answer choices\./);
  });

  it('says whether choices can be reused', () => {
    const reusable = list({ choices: textChoices.map((c) => ({ ...c, categoryCount: 0 })) });

    expect(intro(reusable)[0]).toMatch(/There are 3 answer choices, which can be reused\.$/);
    expect(intro(list({ choices: [textChoices[0]] }))[0]).toMatch(/There is 1 answer choice, which cannot be reused\.$/);
  });
});

describe('a matrix with one labelled column', () => {
  const column = buildConfig({
    categories: [{ id: 'a', label: 'Purpose' }, { id: 'b', label: '' }, { id: 'c', label: '' }],
    categoriesPerRow: 1,
    rowLabels: ['1', '2', '3'],
    maxChoicesPerCategory: 1,
    choices: [],
  });

  it('names every cell by the column heading, not by its own empty label', () => {
    expect(describeCategory(i18n, column, 'a')).toBe('category in row 1 and column Purpose');
    expect(describeCategory(i18n, column, 'c')).toBe('category in row 3 and column Purpose');
    expect(describeIntro(i18n, column)[0]).toBe(
      'The question has 3 categories, arranged in a 1 by 3 matrix. Each category can hold 1 answer choice.',
    );
  });
});

describe('row 1: the intro, categories in a matrix', () => {
  it('describes the matrix, then its column and row labels', () => {
    const [structure, columns, rows, choices] = describeIntro(i18n, matrix());

    expect(structure).toBe(
      'The question has 6 categories, arranged in a 2 by 3 matrix. Each category can hold 1 answer choice.',
    );
    expect(columns).toBe('The column labels are: Column 1: Volume Column 2: Pitch');
    expect(rows).toBe('The row labels are: Row 1: Range Row 2: Unit of Measure Row 3: What is Measured');
    expect(choices).toBe('There are 6 answer choices, which cannot be reused.');
  });

  it('says "an" before eight, and "up to" for a cell holding several', () => {
    const wide = matrix({
      categoriesPerRow: 8,
      categories: Array.from({ length: 8 }, (_, i) => ({ id: `w${i}`, label: `L${i}` })),
      rowLabels: ['R'],
      maxChoicesPerCategory: 3,
    });

    expect(describeIntro(i18n, wide)[0]).toBe(
      'The question has 8 categories, arranged in an 8 by 1 matrix. Each category can hold up to 3 answer choices.',
    );
  });
});

describe('rows 2 to 4', () => {
  const summary = (config: ReturnType<typeof list>, answers: Answer[], id: string) =>
    describeCategorySummary(i18n, config, answers, id);

  it('row 2: the keys, and nothing after them, as rows 3 and 4 are said where the boxes are', () => {
    const paragraphs = describeIntro(i18n, list());

    expect(paragraphs).toHaveLength(2);
    expect(paragraphs[1]).toBe(
      'Use TAB to move between answer choices and categories, ENTER to select/drop, and ESC to cancel.',
    );
  });

  it('row 3: a category that holds several says how many before them, and ends after more than one', () => {
    const answers = [{ category: 'yes', choices: ['0', '1'] }, { category: 'no', choices: ['2'] }];

    expect(summary(list(), answers, 'yes')).toEqual({
      before: 'Category 1 Structure of Say Yes contains 2 answer choices.',
      after: 'End of answer choices.',
      saysLabel: true,
    });
    expect(summary(list(), answers, 'no')).toEqual({
      before: 'Category 2 Structure of Say No contains 1 answer choice.',
      saysLabel: true,
    });
    expect(summary(list(), [], 'no').before).toBe('Category 2 Structure of Say No contains 0 answer choices.');
  });

  it('row 3: a category that holds one is empty or contains the choice', () => {
    const one = list({ maxChoicesPerCategory: 1 });

    expect(summary(one, [{ category: 'yes', choices: ['0'] }], 'yes')).toEqual({
      before: 'Category Structure of Say Yes contains answer choice lists specifics.',
      saysLabel: true,
    });
    expect(summary(one, [], 'yes').before).toBe('Category Structure of Say Yes is empty.');
  });

  it('row 3: a matrix cell is named by its row and column', () => {
    const answers = [{ category: 'c0', choices: ['0'] }];

    expect(summary(matrix(), answers, 'c0').before).toBe(
      'The category in row Range and column Volume contains answer choice soft to loud.',
    );
    expect(summary(matrix(), answers, 'c1').before).toBe('The category in row Range and column Pitch is empty.');
    expect(summary(matrix(), answers, 'c5').before).toBe('The category in row What is Measured and column Pitch is empty.');
  });

  it('row 3: a matrix cell that holds several says how many, and ends after more than one', () => {
    const several = matrix({ maxChoicesPerCategory: 2 });

    expect(summary(several, [{ category: 'c0', choices: ['0'] }], 'c0')).toEqual({
      before: 'The category in row Range and column Volume contains 1 answer choice.',
      saysLabel: true,
    });
    expect(summary(several, [{ category: 'c0', choices: ['0', '1'] }], 'c0')).toEqual({
      before: 'The category in row Range and column Volume contains 2 answer choices.',
      after: 'End of answer choices.',
      saysLabel: true,
    });
  });

  it('row 3: says whether the summary stands in for the visible labels', () => {
    const rich = list({ categories: [{ id: 'm', label: '\\(x^2\\)' }, { id: 'e', label: '' }] });

    // Math is read by its own content, and an empty label is said by its position.
    expect(summary(rich, [], 'm').saysLabel).toBe(false);
    expect(summary(rich, [], 'e').saysLabel).toBe(false);

    // A matrix cell is named by its column heading, so its own label is said only when it is the same.
    const relabelled = matrix({
      categories: ['Volume', 'Pitch', 'Loudness', 'Pitch'].map((label, i) => ({ id: `c${i}`, label })),
      rowLabels: ['Range', '\\(x\\)'],
    });

    expect(summary(relabelled, [], 'c2').saysLabel).toBe(false);
    expect(summary(relabelled, [], 'c3').saysLabel).toBe(true);
    expect(saysRowLabel(relabelled, 0)).toBe(true);
    expect(saysRowLabel(relabelled, 1)).toBe(false);
    expect(saysRowLabel(list(), 0)).toBe(false);
  });

  // The visible label is left out of what is read only where the summary's words say all of it.
  it('row 3: keeps a visible label for a screen reader when its words do not say all of it', () => {
    const labelled = (label: string) => summary(list({ categories: [{ id: 'x', label }] }), [], 'x').saysLabel;

    // Formatting reads as its words.
    expect(labelled('<div style="text-align:center;"><strong>2D Shapes</strong><br/><small>Area formulas</small></div>')).toBe(true);

    // Math stays visible, even a fraction the summary says well: MathJax's drawing of it can take focus.
    expect(labelled('Less than <math>  <mrow>   <mfrac>    <mn>1</mn>    <mn>2</mn>   </mfrac>     </mrow> </math>')).toBe(false);
    expect(labelled('Area in <math><msup><mi>m</mi><mn>2</mn></msup></math>')).toBe(false);

    // An image's alt text and a link would go unsaid, and so would a change of language.
    expect(labelled('<p>Mammals <img src="whale.png" alt="a blue whale"></p>')).toBe(false);
    expect(labelled('<p>Mammals <a href="#definition">(definition)</a></p>')).toBe(false);
    expect(labelled('<span lang="es">Mamíferos</span>')).toBe(false);

    // A row label likewise, in a matrix, and a cell's own label against its column's.
    const pictured = matrix({ rowLabels: ['Range', '<img src="ruler.png" alt="a ruler"> Size'] });

    expect(saysRowLabel(pictured, 0)).toBe(true);
    expect(saysRowLabel(pictured, 1)).toBe(false);

    const cell = matrix({
      categories: ['Volume', 'Pitch', 'Volume <img src="ear.png" alt="an ear">', 'Pitch'].map((label, i) => ({ id: `c${i}`, label })),
      rowLabels: ['Range', 'Unit of Measure'],
    });

    expect(summary(cell, [], 'c2').saysLabel).toBe(false);
  });

  // The model types labels as text, but an item from an importer or the API can carry a number.
  it('row 3: says a label that is a number as written, in a list and as a row label', () => {
    const numbered = list({ categories: [{ id: 'y', label: 2020 as unknown as string }] });

    expect(summary(numbered, [], 'y')).toEqual({
      before: 'Category 1 2020 contains 0 answer choices.',
      saysLabel: true,
    });

    const rows = matrix({ rowLabels: ['Range', 7 as unknown as string, 'What is Measured'] });

    expect(saysRowLabel(rows, 1)).toBe(true);
    expect(summary(rows, [], 'c2').before).toBe('The category in row 7 and column Volume is empty.');
  });

  it('row 4: the pool says how many are left before them, and ends after them', () => {
    expect(describeAvailable(i18n, 2)).toEqual({
      before: '2 available answer choices.',
      after: 'End of available answer choices. Use TAB to move to an answer choice.',
    });
    expect(describeAvailable(i18n, 1).before).toBe('1 available answer choice.');
    expect(describeAvailable(i18n, 0)).toEqual({ before: '0 available answer choices.' });
  });

  it('names a choice with no text, or with math, by its position', () => {
    const config = list({ choices: [{ id: 'a', content: '<img src="x.png">' }, { id: 'b', content: '\\(1+1\\)' }] });

    expect(describeChoiceTile(i18n, config, { id: 'b', value: '\\(1+1\\)' })).toBe('Answer choice: number 2');
  });
});

describe('rows 5 to 11', () => {
  const config = list();
  const matrixConfig = matrix();

  it('rows 5 and 6: a tile in the pool, and in a category', () => {
    expect(describeChoiceTile(i18n, config, { id: '0', value: 'lists specifics' })).toBe(
      'Answer choice: lists specifics',
    );
    expect(describeChoiceTile(i18n, config, { id: '0', value: 'lists specifics', categoryId: 'yes' })).toBe(
      'Answer choice: lists specifics in category Structure of Say Yes',
    );
    expect(describeChoiceTile(i18n, matrixConfig, { id: '0', value: 'soft to loud', categoryId: 'c0' })).toBe(
      'Answer choice: soft to loud in category in row Range and column Volume',
    );
  });

  it('rows 7 and 8', () => {
    const selected = { id: '0', value: 'lists specifics' };

    expect(describeSelection(i18n, config, selected)).toBe(
      'Selected answer choice lists specifics. Use TAB to move to a drop area.',
    );
    expect(describeDeselection(i18n, config, selected)).toBe(
      'Answer choice lists specifics is no longer selected. Use TAB to move to an answer choice.',
    );
  });

  it('rows 9 to 11: where the focus is while a choice is selected', () => {
    const fromPool = { id: '0', value: 'lists specifics' };
    const placed = { ...fromPool, categoryId: 'yes' };

    expect(describeFocusTarget(i18n, config, fromPool, 'no')).toBe(
      'Selected drop area for category Structure of Say No. Press ENTER to move selected answer choice lists specifics here or TAB to move to a different drop area.',
    );
    expect(describeFocusTarget(i18n, config, placed, undefined)).toBe(
      'Press ENTER to remove selected answer choice lists specifics from drop area for category Structure of Say Yes or TAB to move to a category drop area.',
    );
    expect(describeFocusTarget(i18n, config, fromPool, undefined)).toBe(
      'Press ENTER to leave selected answer choice lists specifics unplaced or TAB to move to a category drop area.',
    );
  });
});

describe('rows 12 to 15: the result of a drop', () => {
  const one = matrix();
  const soft = { id: '0', value: 'soft to loud' };
  const low = { id: '1', value: 'low to high' };

  it('row 12: placed, and what it displaced', () => {
    expect(describePlacementResult(i18n, one, [], soft, 'c0')).toBe(
      'Placed answer choice soft to loud in drop area for category in row Range and column Volume.',
    );
    expect(describePlacementResult(i18n, one, [{ category: 'c1', choices: ['0'] }], low, 'c1')).toBe(
      'Placed answer choice low to high in drop area for category in row Range and column Pitch. To make room for it, answer choice soft to loud was removed.',
    );
  });

  it('row 12: a list says "To make room for it" too', () => {
    const one = list({ maxChoicesPerCategory: 1 });

    expect(
      describePlacementResult(i18n, one, [{ category: 'yes', choices: ['1'] }], { id: '0', value: 'lists specifics' }, 'yes'),
    ).toBe(
      'Placed answer choice lists specifics in drop area for category Structure of Say Yes. To make room for it, answer choice explains ideas was removed.',
    );
  });

  it('row 12: a category holding several displaces nothing', () => {
    const several = list();

    expect(
      describePlacementResult(i18n, several, [{ category: 'yes', choices: ['1'] }], { id: '0', value: 'lists specifics' }, 'yes'),
    ).toBe('Placed answer choice lists specifics in drop area for category Structure of Say Yes.');
  });

  it('row 13: moved', () => {
    expect(describePlacementResult(i18n, one, [], { ...low, categoryId: 'c0' }, 'c1')).toBe(
      'Moved answer choice low to high from drop area for category in row Range and column Volume to drop area for category in row Range and column Pitch.',
    );
  });

  it('row 14: removed', () => {
    expect(describePlacementResult(i18n, one, [], { ...low, categoryId: 'c1' }, undefined)).toBe(
      'Removed answer choice low to high from drop area for category in row Range and column Pitch.',
    );
  });

  it('row 15: nothing moved is a deselection', () => {
    expect(describePlacementResult(i18n, one, [], low, undefined)).toBe(
      'Answer choice low to high is no longer selected. Use TAB to move to an answer choice.',
    );
    expect(describePlacementResult(i18n, one, [], { ...low, categoryId: 'c1' }, 'c1')).toBe(
      'Answer choice low to high is no longer selected. Use TAB to move to an answer choice.',
    );
  });

  it('names a category with no label by its position', () => {
    const bare = list({ categories: [{ id: 'x' }, { id: 'y' }] });

    expect(describeCategory(i18n, bare, 'y')).toBe('category number 2');
  });
});
