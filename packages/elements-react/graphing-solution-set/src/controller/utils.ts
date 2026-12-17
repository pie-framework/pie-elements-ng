import { isEqual, differenceWith, uniq, uniqWith } from '@pie-element/shared-lodash';
import { findSectionsInSolutionSet, pointInsidePolygon } from '../delivery/utils.js';
import type { GraphSettings, Mark, MarkPoint, MarkType, Point } from '../types.js';

/** Two endpoints: a line mark, or one side of a polygon. */
type Segment = { from?: MarkPoint; to?: MarkPoint; fill?: Mark['fill'] };

type MarkComparator = (sessAnswer: Mark, mark: Mark) => boolean;

/** Copies a point; a missing point copies to an empty object, whose coordinates read as undefined. */
const copyPoint = (point: Partial<Point> | undefined): Point => ({ ...point }) as Point;

/** `value` to four decimals; a value that is not a finite number is returned as it is. */
const roundValue = (value: number): number =>
  typeof value === 'number' && Number.isFinite(value) ? Math.round(value * 10000) / 10000 : value;

const roundPoint = <P extends Partial<Point>>(point: P): P => {
  const rounded = { ...point };

  if ('x' in point) {
    rounded.x = roundValue(point.x as number);
  }

  if ('y' in point) {
    rounded.y = roundValue(point.y as number);
  }

  return rounded;
};

/**
 * A copy of `mark` with its points to four decimals, so that a correct answer stored with
 * floating-point noise (DD-14447) still matches what a student draws: a line's two ends, and a
 * region's vertices, which are where lines cross. A line is not moved to the grid: that would change
 * a key line stored a fraction of a step off it into another line.
 */
export const roundMark = <M extends Mark | undefined>(mark: M): M => {
  if (!mark || typeof mark !== 'object') {
    return mark;
  }

  const rounded: Mark = { ...mark };

  if (mark.type === 'polygon') {
    if (Array.isArray(mark.points)) {
      rounded.points = mark.points.map((point) => (point && typeof point === 'object' ? roundPoint(point) : point));
    }

    return rounded as M;
  }

  for (const key of ['from', 'to'] as const) {
    const point = mark[key];

    if (point && typeof point === 'object') {
      rounded[key] = roundPoint(point);
    }
  }

  return rounded as M;
};

/*
 * Constant to check equal segments
 * @param {Object} segment1 - segment 1
 * @param {Object} segment2 - segment 2
 * */
export const equalSegment = (segment1: Segment, segment2: Segment) => {
  // A.from = B.from, A.to = B.to OR A.from = B.to, A.to = B.from
  // x1 = x3 & y1 = y3 & x2 = x4 & y2 = y4
  return (
    (isEqual(segment1.from, segment2.from) && isEqual(segment1.to, segment2.to)) ||
    (isEqual(segment1.to, segment2.from) && isEqual(segment1.from, segment2.to))
  );
};

// this function is implemented in configure as well
/*
 * Constant to get sorted answers
 * @param {Object} answers - answers
 * */
export const sortedAnswers = <T>(answers: Record<string, T> | undefined) =>
  Object.keys(answers || {})
    .sort()
    .reduce<Record<string, T>>((result, key) => {
      if (answers && key !== 'correctAnswer') {
        result[key] = answers[key];
      }
      return result;
    }, {});

/*
 * Constant to return line equation coefficients
 * @param {Object} line - line
 * */
const returnLineEquationCoefficients = (line: Segment) => {
  const from = copyPoint(line.from);
  const to = copyPoint(line.to);
  const xA = from.x;
  const yA = from.y;
  const xB = to.x;
  const yB = to.y;
  return {
    a: yB - yA,
    b: xA - xB,
    c: xB * yA - xA * yB,
  };
};

/*
 * Constant to get significant decimals
 * @param {Number} number - number
 * */
const getSignificantDecimals = (number: number) => Math.round(number * 10000) / 10000;

/*
 * Constant to check equal lines
 * @param {Object} line1 - line 1
 * @param {Object} line2 - line 2
 * */
export const equalLine = (line1: Segment, line2: Segment) => {
  // line equation: ax + by + c = 0
  // 2 lines are equal if a1/a2 = b1/b2 = c1/c2, where a, b, c are the coefficients in line equation
  // line equation knowing 2 points: (y - yA) / (yB - yA) = (x - xA) / (xB - xA)
  // extending this equation, we get: x * (yB - yA) + y * (xA - xB) + (xB * yA - xA * yB) = 0
  // where a = yB - yA; b = xA - xB; c = xB * yA - xA * yB
  const { a: a1, b: b1, c: c1 } = returnLineEquationCoefficients(line1);
  const { a: a2, b: b2, c: c2 } = returnLineEquationCoefficients(line2);
  const proportions: number[] = [];
  if (a2 !== 0) {
    proportions.push(getSignificantDecimals(a1 / a2));
  } else if (a1 !== a2) {
    return false;
  }
  if (b2 !== 0) {
    proportions.push(getSignificantDecimals(b1 / b2));
  } else if (b1 !== b2) {
    return false;
  }
  if (c2 !== 0) {
    proportions.push(getSignificantDecimals(c1 / c2));
  } else if (c1 !== c2) {
    return false;
  }
  return uniq(proportions).length === 1 && line1.fill === line2.fill;
  // (y2 - y1)/(x2 - x1) = (y4 - y3)/(x4 - x3);
  // return ((Math.abs((line1.to.y - line1.from.y) / (line1.to.x - line1.from.x))) === (Math.abs((line2.to.y - line2.from.y) / (line2.to.x - line2.from.x))));
};

/*
 * Constant to construct segments from points
 * @param {Array} points - points
 * */
export const constructSegmentsFromPoints = (points: MarkPoint[] | undefined): Segment[] => {
  // takes the list of points that represent a polygon and transforms it into a list of segments; eg.:
  // points: A, B, C, D => segments: AB, BC, CD, DA
  const list = points || [];
  return list.map((point, index) => ({ from: point, to: list[(index + 1) % list.length] }));
};

/*
 * Constant to remove duplicate segments
 * @param {Array} segments - segments
 * */
export const removeDuplicateSegments = (segments: Segment[] | undefined) => {
  segments = segments || [];
  // removes segments that are duplicates; eg. These segments are the same, so one will be removed:
  // segment1: from: { x: 1, y: 1 }, to: { x: 2, y: 1 }
  // segment2: from: { x: 2, y: 1 }, to: { x: 1, y: 1 }
  return uniqWith(segments, (s1, s2) => equalSegment(s1, s2));
};

/*
 * Constant to remove invalid segments
 * @param {Array} segments - segments
 * */
export const removeInvalidSegments = (segments: Segment[] | undefined) => {
  segments = segments || [];
  // removes segments that start in a point and end in the same point (eg.: from: { x: 1, y: 1 }, to: { x: 1, y: 1 })
  return segments.filter((segment) => !isEqual(segment.from, segment.to));
};

/*
 * Constant to check equal polygons
 * @param {Object} poly1 - polygon 1 points
 * @param {Object} poly2 - polygon 2 points
 * */
export const equalPolygon = (poly1: Mark, poly2: Mark) => {
  const { points: points1 } = poly1;
  const { points: points2 } = poly2;
  // generate segments
  const segments1 = constructSegmentsFromPoints(points1);
  const segments2 = constructSegmentsFromPoints(points2);
  const segments1NoDuplicates = removeDuplicateSegments(removeInvalidSegments(segments1));
  const segments2NoDuplicates = removeDuplicateSegments(removeInvalidSegments(segments2));
  const differentSegments1 = differenceWith(segments1NoDuplicates, segments2NoDuplicates, equalSegment);
  const differentSegments2 = differenceWith(segments2NoDuplicates, segments1NoDuplicates, equalSegment);
  return (!differentSegments1 || !differentSegments1.length) && (!differentSegments2 || !differentSegments2.length);
};

/**
 * Marks that match as stored, or with their points rounded by `roundMark`. Rounding alone would lose a
 * key line stored with more than four decimals on the line the student draws: rounded, its ends no
 * longer lie on that line.
 */
const orRounded =
  (equal: MarkComparator): MarkComparator =>
  (sessAnswer, mark) =>
    equal(sessAnswer, mark) || equal(roundMark(sessAnswer), roundMark(mark));

/*
 * Constant to compare equal marks
 * */
export const equalMarks: Record<MarkType, MarkComparator> = {
  line: orRounded((sessAnswer, mark) => equalLine(sessAnswer, mark)),
  polygon: orRounded((sessAnswer, poly) => equalPolygon(sessAnswer, poly)),
};

const inside = (points: MarkPoint[] | undefined, region: Mark) =>
  !!points?.length && points.every((point) => pointInsidePolygon(point, region.points ?? []));

/** The mean of a section's vertices, which lies inside it, since sections are convex. */
const centroid = (points: Point[]): Point => ({
  x: points.reduce((sum, point) => sum + point.x, 0) / points.length,
  y: points.reduce((sum, point) => sum + point.y, 0) / points.length,
});

const polygon = (points: Point[]): Mark => ({ type: 'polygon', points });

/**
 * Today's sections each key region stands for, for keys stored before sections were recomputed. A region
 * covering one section stands for it: the key outlines it with other vertices, or runs past today's grid.
 * A region covering every section stands for all of them, as the older element's whole-grid region did.
 * A region covering some but not all is one of the older element's overlapping sections. That element
 * stored its sections with the item and resolved a click to the first one containing it, so the region
 * stands for the sections whose clicks resolved to it.
 */
export const keyRegionSections = (
  marks: Mark[],
  domain?: GraphSettings,
  range?: GraphSettings,
  storedSections?: Point[][],
): Map<Mark, Mark[]> => {
  const regions = new Map<Mark, Mark[]>();
  if (!domain || !range) {
    return regions;
  }
  const lines = marks.filter((mark) => mark.type === 'line');
  const { sections } = findSectionsInSolutionSet({ numberOfLines: lines.length }, lines, domain, range);
  const resolvesTo = (section: MarkPoint[], region: Mark) => {
    const stored = storedSections?.find((points) => pointInsidePolygon(centroid(section), points));
    return !!stored && equalPolygon(polygon(stored), region);
  };
  marks.forEach((mark) => {
    if (mark.type !== 'polygon') {
      return;
    }
    const covered: MarkPoint[][] = sections.filter((section: MarkPoint[]) => inside(section, mark));
    const standsFor =
      covered.length === 1 || covered.length === sections.length
        ? covered
        : covered.filter((section) => resolvesTo(section, mark));
    if (standsFor.length) {
      regions.set(mark, standsFor.map(polygon));
    }
  });
  return regions;
};

/*
 * Check if a point is correct and complete
 * @param {Object} point - point object
 * */
const completePoint = (point: Partial<Point> | undefined): boolean | undefined =>
  point && Number.isFinite(point.x) && Number.isFinite(point.y);

/*
 * Check if a line is complete
 * @param {Object} item - mark object
 * */
const completeFromTo = (item: Partial<Mark> | undefined): boolean | undefined =>
  item && completeMark.point(item.from) && completeMark.point(item.to);

/*
 * Check if a point is correct and complete
 * @param {Object} item - mark object
 * */
const completePoints = (item: Partial<Mark> | undefined): boolean | number | undefined =>
  item &&
  item.points &&
  item.points.length &&
  (item.points.filter((point) => completePoint(point)) || []).length === item.points.length;

/*
 * Complete mark object for line and point
 * */
const completeMark = {
  point: completePoint,
  line: completeFromTo,
  polygon: completePoints,
};

/*
 * Function to remove invalid answers
 * @param {Array} answers - answers array
 * */
export const removeInvalidAnswers = (answers: Mark[] | undefined): Mark[] =>
  answers
    ? (answers || []).filter(({ type, ...answer }) => (completeMark[type] ? completeMark[type](answer) : false))
    : [];
