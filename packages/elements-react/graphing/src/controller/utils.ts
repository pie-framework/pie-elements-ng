import { differenceWith, isEqual, uniq, uniqWith } from '@pie-element/shared-lodash';
import {
  getAmplitudeAndFreq,
  pointsToABC,
  pointsToAForAbsolute,
  pointsToABForExponential,
} from '@pie-lib/graphing-utils';
import type { Mark, MarkPoint, MarkType, Point } from '../types.js';

/** Two endpoints: a segment, line, ray or vector mark, or one side of a polygon. */
type Segment = { from?: MarkPoint; to?: MarkPoint };

type MarkComparator = (sessAnswer: Mark, mark: Mark) => boolean;

/** Copies a point; a missing point copies to an empty object, whose coordinates read as undefined. */
const copyPoint = (point: Partial<Point> | undefined): Point => ({ ...point }) as Point;

/** The step of each axis's grid: `x` from the domain, `y` from the range. */
export type GridSteps = { x?: number; y?: number };

/** Decimals in a number's shortest form: 0.1 has 1, 0.25 has 2, 10 has 0, 1e-7 has 7. */
const decimalsOf = (value: number): number => {
  const [mantissa, exponent] = value.toExponential().split('e');
  return Math.max(0, (mantissa.split('.')[1] ?? '').length - Number(exponent));
};

/**
 * `value` at the nearest multiple of `step`, written with the step's decimals: a mark can only be
 * drawn through grid points, and 17 * 0.1 is 1.7000000000000002 until it is written as 1.7 again.
 * Without a usable step, `value` to the four decimals a drag keeps. A value that is not a finite
 * number is returned as it is.
 */
export const snapToStep = (value: number, step?: number): number => {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return value;
  }

  if (typeof step !== 'number' || !Number.isFinite(step) || step <= 0) {
    return Math.round(value * 10000) / 10000;
  }

  return Number((Math.round(value / step) * step).toFixed(Math.min(decimalsOf(step), 20)));
};

const snapPoint = <P extends Partial<Point>>(point: P, steps: GridSteps): P => {
  const snapped = { ...point };

  if ('x' in point) {
    snapped.x = snapToStep(point.x as number, steps.x);
  }

  if ('y' in point) {
    snapped.y = snapToStep(point.y as number, steps.y);
  }

  return snapped;
};

/**
 * The marks that are compared point by point. Lines, rays, circles and curves are compared by their
 * shape, which moving a key point stored off the grid onto it would change; see `orRounded` for
 * those.
 */
const SNAPPED_MARKS: ReadonlySet<string> = new Set(['point', 'segment', 'vector', 'polygon']);

/**
 * A copy of a point, segment, vector or polygon with its points on the nearest grid points, so that
 * a correct answer stored with floating-point noise (DD-14447) still matches the grid points a
 * student plots. The labelled `middle` is computed, not drawn through, and is left as it is. Any
 * other mark is returned as it is.
 */
export const snapMark = <M extends Mark | undefined>(mark: M, steps: GridSteps): M => {
  if (!mark || typeof mark !== 'object' || !SNAPPED_MARKS.has(mark.type)) {
    return mark;
  }

  const snapped: Mark = mark.type === 'point' ? snapPoint(mark, steps) : { ...mark };

  for (const key of ['from', 'to'] as const) {
    const point = mark[key];

    if (point && typeof point === 'object') {
      snapped[key] = snapPoint(point, steps);
    }
  }

  if (Array.isArray(mark.points)) {
    snapped.points = mark.points.map((point) => (point && typeof point === 'object' ? snapPoint(point, steps) : point));
  }

  return snapped as M;
};

export const equalPoint = (A: Partial<Point>, B: Partial<Point>) => {
  A = { ...A };
  B = { ...B };

  return isEqual(A.x, B.x) && isEqual(A.y, B.y);
};

export const equalPointWithLabel = (A: Partial<MarkPoint>, B: Partial<MarkPoint>) => {
  // x1 = x2 & y1 = y2
  // A point is only correct if both its position AND its label match.
  // Labels are not scored independently; a point in the correct position
  // with the wrong label is considered incorrect as a whole.
  let equalLabel = true;

  A = { ...A };
  B = { ...B };

  if (A.label || B.label) {
    equalLabel = isEqual(A.label, B.label);
  }

  return isEqual(A.x, B.x) && isEqual(A.y, B.y) && equalLabel;
};

export const equalSegment = (segment1: Segment, segment2: Segment) => {
  // A.from = B.from, A.to = B.to OR A.from = B.to, A.to = B.from
  // x1 = x3 & y1 = y3 & x2 = x4 & y2 = y4
  return (
    (isEqual(segment1.from, segment2.from) && isEqual(segment1.to, segment2.to)) ||
    (isEqual(segment1.to, segment2.from) && isEqual(segment1.from, segment2.to))
  );
};

export const equalVector = (vector1: Segment, vector2: Segment) => {
  // A.from = B.from, A.to = B.to;
  // x1 = x3 & y1 = y3 & x2 = x4 & y2 = y4
  return isEqual(vector1.from, vector2.from) && isEqual(vector1.to, vector2.to);
};

// this function is implemented in configure as well
export const sortedAnswers = <T>(answers: Record<string, T> | undefined) =>
  Object.keys(answers || {})
    .sort()
    .reduce<Record<string, T>>((result, key) => {
      if (answers && key !== 'correctAnswer') {
        result[key] = answers[key];
      }

      return result;
    }, {});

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

const getSignificantDecimals = (number: number) => Math.round(number * 10000) / 10000;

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

  return uniq(proportions).length === 1;

  // (y2 - y1)/(x2 - x1) = (y4 - y3)/(x4 - x3);
  // return ((Math.abs((line1.to.y - line1.from.y) / (line1.to.x - line1.from.x))) === (Math.abs((line2.to.y - line2.from.y) / (line2.to.x - line2.from.x))));
};

export const equalRay = (ray1Mark: Segment, ray2Mark: Segment) => {
  const ray1 = { from: copyPoint(ray1Mark.from), to: copyPoint(ray1Mark.to) };
  const ray2 = { from: copyPoint(ray2Mark.from), to: copyPoint(ray2Mark.to) };

  // slope: m = (y2-y1)/(x2-x1)
  // slope & x1 = x3 & y1 = y3 & angle between (x1, y1) (x2, y2) is same as angle between (x3, y3) (x4, y4)
  const mRay1 = (ray1.to.y - ray1.from.y) / (ray1.to.x - ray1.from.x);
  const mRay2 = (ray2.to.y - ray2.from.y) / (ray2.to.x - ray2.from.x);
  const angleRay1 = (Math.atan2(ray1.to.y - ray1.from.y, ray1.to.x - ray1.from.x) * 180) / Math.PI;
  const angleRay2 = (Math.atan2(ray2.to.y - ray2.from.y, ray2.to.x - ray2.from.x) * 180) / Math.PI;

  return mRay1 === mRay2 && ray1.from.x === ray2.from.x && ray1.from.y === ray2.from.y && angleRay1 === angleRay2;
};

export const constructSegmentsFromPoints = (points: MarkPoint[] | undefined): Segment[] => {
  // takes the list of points that represent a polygon and transforms it into a list of segments; eg.:
  // points: A, B, C, D => segments: AB, BC, CD, DA
  const list = points || [];

  return list.map((point, index) => ({ from: point, to: list[(index + 1) % list.length] }));
};

export const removeDuplicateSegments = (segments: Segment[] | undefined) => {
  segments = segments || [];
  // removes segments that are duplicates; eg. These segments are the same, so one will be removed:
  // segment1: from: { x: 1, y: 1 }, to: { x: 2, y: 1 }
  // segment2: from: { x: 2, y: 1 }, to: { x: 1, y: 1 }
  return uniqWith(segments, (s1, s2) => equalSegment(s1, s2));
};

export const removeInvalidSegments = (segments: Segment[] | undefined) => {
  segments = segments || [];
  // removes segments that start in a point and end in the same point (eg.: from: { x: 1, y: 1 }, to: { x: 1, y: 1 })

  return segments.filter((segment) => !isEqual(segment.from, segment.to));
};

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

export const equalCircle = (circle1: Mark, circle2: Mark) => {
  const c1 = { root: copyPoint(circle1.root), edge: copyPoint(circle1.edge) };
  const c2 = { root: copyPoint(circle2.root), edge: copyPoint(circle2.edge) };
  const equalRootAndEdge = isEqual(c2.edge, c1.edge) && isEqual(c2.root, c1.root);

  // if both edge and root are the same, it means the shapes are exactly the same
  if (equalRootAndEdge) return true;

  const rC1 = Math.sqrt((c1.edge.x - c1.root.x) ** 2 + (c1.edge.y - c1.root.y) ** 2);
  const rC2 = Math.sqrt((c2.edge.x - c2.root.x) ** 2 + (c2.edge.y - c2.root.y) ** 2);

  // if both root and radius are the same, it means the shapes are equal
  return isEqual(c2.root, c1.root) && isEqual(rC1, rC2);
};

export const equalSine = (sine1: Mark, sine2: Mark) => {
  const getPoints = (sine: Mark) => {
    const root = copyPoint(sine.root);
    const edge = copyPoint(sine.edge);

    const { amplitude, freq } = getAmplitudeAndFreq(root, edge);
    // the height of the sine wave
    const tY = Math.abs(root.y - edge.y) * 2;
    // the distance on x axis between edge and root
    const tXRoot = Math.abs(root.x - edge.x);
    // the distance on x axis between 2 edges for sine wave (min & max)
    const tX = tXRoot * 2;
    // the first edge placed east side of root
    let edgeAboveZeroX = edge.x;
    let edgeAboveZeroY = edge.y;

    // if edge less then 0, find out the appropriate edge placed east side of zero (0)
    while (edgeAboveZeroX < 0 && tX !== 0) {
      edgeAboveZeroX = edgeAboveZeroX + tX;
      edgeAboveZeroY = edgeAboveZeroY < root.y ? edgeAboveZeroY + tY : edgeAboveZeroY - tY;
    }

    // if edge more then 0, find out the appropriate edge placed east side of zero (0)
    while (edgeAboveZeroX - tX > 0 && tX !== 0) {
      edgeAboveZeroX = edgeAboveZeroX - tX;
      edgeAboveZeroY = edgeAboveZeroY < root.y ? edgeAboveZeroY + tY : edgeAboveZeroY - tY;
    }

    return {
      amplitude: getSignificantDecimals(amplitude),
      freq: getSignificantDecimals(freq),
      min: getSignificantDecimals(edge.y < root.y ? edge.y : edge.y - tY),
      max: getSignificantDecimals(edge.y < root.y ? edge.y + tY : edge.y),
      edgeAboveZeroX: getSignificantDecimals(edgeAboveZeroX),
      edgeAboveZeroY: getSignificantDecimals(edgeAboveZeroY),
    };
  };

  const studentAnswerBpY = getPoints(sine1);
  const correctAnswerBpY = getPoints(sine2);

  const {
    amplitude: amplitude1,
    freq: freq1,
    min: min1,
    max: max1,
    edgeAboveZeroX: edgeAboveZeroX1,
    edgeAboveZeroY: edgeAboveZeroY1,
  } = studentAnswerBpY;
  const {
    amplitude: amplitude2,
    freq: freq2,
    min: min2,
    max: max2,
    edgeAboveZeroX: edgeAboveZeroX2,
    edgeAboveZeroY: edgeAboveZeroY2,
  } = correctAnswerBpY;

  return (
    Math.abs(amplitude1) === Math.abs(amplitude2) &&
    Math.abs(freq1) === Math.abs(freq2) &&
    min1 === min2 &&
    max1 === max2 &&
    edgeAboveZeroX1 === edgeAboveZeroX2 &&
    edgeAboveZeroY1 === edgeAboveZeroY2
  );
  // rootDiff1 === rootDiff2);
};

export const equalParabola = (p1: Mark, p2: Mark) => {
  const { edge: edgeP1 } = p1;
  const { edge: edgeP2 } = p2;
  const rootP1 = copyPoint(p1.root);
  const rootP2 = copyPoint(p2.root);

  const p1edge = edgeP1 || { ...rootP1 };
  const p2edge = edgeP2 || { ...rootP2 };

  const p1mirrorEdge = { x: rootP1.x - (p1edge.x - rootP1.x), y: p1edge.y };
  const p2mirrorEdge = { x: rootP2.x - (p2edge.x - rootP2.x), y: p2edge.y };

  if (!edgeP1 || !edgeP2) return false;

  const { a: a1, b: b1, c: c1 } = pointsToABC(rootP1, edgeP1, p1mirrorEdge);
  const { a: a2, b: b2, c: c2 } = pointsToABC(rootP2, edgeP2, p2mirrorEdge);

  // sometimes numbers have this form: 1.00000000002 because of calculations, we have to round them
  const round = (number: number) => Math.round(number * 10000) / 10000;

  return round(a1) === round(a2) && round(b1) === round(b2) && round(c1) === round(c2);
};

/*
 * Function to check if given two points for absolute function
 * for correct answer and student answer are equal or not.
 * @param p1 - student answer
 * @param p2 - correct answer
 * */
export const equalAbsolute = (p1: Mark, p2: Mark) => {
  const { edge: edgeP1 } = p1;
  const { edge: edgeP2 } = p2;
  const rootP1 = copyPoint(p1.root);
  const rootP2 = copyPoint(p2.root);

  const p1edge = edgeP1 || { ...rootP1 };
  const p2edge = edgeP2 || { ...rootP2 };

  const p1a1 = pointsToAForAbsolute(rootP1, p1edge);
  const p2a2 = pointsToAForAbsolute(rootP2, p2edge);

  // if both root and a value are equal
  return isEqual(rootP2, rootP1) && isEqual(p2a2, p1a1);
};

/*
 * Function to check if given two points for exponential function
 * for correct answer and student answer are equal or not.
 * @param p1 - student answer
 * @param p2 - correct answer
 * */
export const equalExponential = (p1: Mark, p2: Mark) => {
  const { edge: edgeP1 } = p1;
  const { edge: edgeP2 } = p2;
  const rootP1 = copyPoint(p1.root);
  const rootP2 = copyPoint(p2.root);

  const p1edge = edgeP1 || { ...rootP1 };
  const p2edge = edgeP2 || { ...rootP2 };

  const { a: a1, b: b1 } = pointsToABForExponential(rootP1, p1edge);
  const { a: a2, b: b2 } = pointsToABForExponential(rootP2, p2edge);

  // if both a and b value are equal
  return isEqual(a2, a1) && isEqual(b2, b1);
};

/** A copy of a line, ray, circle or curve with the points it is drawn through to four decimals. */
const roundMark = (mark: Mark): Mark => {
  const rounded: Mark = { ...mark };

  for (const key of ['from', 'to', 'root', 'edge'] as const) {
    const point = mark[key];

    if (point && typeof point === 'object') {
      rounded[key] = snapPoint(point, {});
    }
  }

  return rounded;
};

/**
 * Compares two marks as they are stored or, failing that, with their points to four decimals, so
 * that a key stored with floating-point noise (DD-14447) still matches. The mark keeps its shape:
 * its points are not moved to the grid, and what the comparison computes from them is compared as
 * before, so rounding only adds matches.
 */
const orRounded =
  (equal: MarkComparator): MarkComparator =>
  (sessAnswer, mark) =>
    equal(sessAnswer, mark) || equal(roundMark(sessAnswer), roundMark(mark));

export const equalMarks: Record<MarkType, MarkComparator> = {
  circle: orRounded((sessAnswer, mark) => equalCircle(sessAnswer, mark)),
  line: orRounded((sessAnswer, mark) => equalLine(sessAnswer, mark)),
  parabola: (sessAnswer, mark) => equalParabola(sessAnswer, mark),
  absolute: orRounded((sessAnswer, mark) => equalAbsolute(sessAnswer, mark)),
  exponential: orRounded((sessAnswer, mark) => equalExponential(sessAnswer, mark)),
  point: (sessAnswer, mark) => equalPoint(sessAnswer, mark),
  polygon: (sessAnswer, poly) => equalPolygon(sessAnswer, poly),
  ray: orRounded((sessAnswer, mark) => equalRay(sessAnswer, mark)),
  segment: (sessAnswer, mark) => equalSegment(sessAnswer, mark),
  sine: (sessAnswer, mark) => equalSine(sessAnswer, mark),
  vector: (sessAnswer, mark) => equalVector(sessAnswer, mark),
};

const completePoint = (point: Partial<Point> | undefined): boolean | undefined => point && Number.isFinite(point.x) && Number.isFinite(point.y);
const completeFromTo = (item: Mark | undefined): boolean | undefined => item && completeMark.point(item.from) && completeMark.point(item.to);
const completeRootEdge = (item: Mark | undefined): boolean | undefined => item && completeMark.point(item.edge) && completeMark.point(item.root);
const completePoints = (item: Mark | undefined): boolean | number | undefined =>
  item &&
  item.points &&
  item.points.length &&
  (item.points.filter((point) => completePoint(point)) || []).length === item.points.length;

const completeMark = {
  point: completePoint,
  line: completeFromTo,
  ray: completeFromTo,
  segment: completeFromTo,
  vector: completeFromTo,
  circle: completeRootEdge,
  parabola: completeRootEdge,
  absolute: completeRootEdge,
  exponential: completeRootEdge,
  sine: completeRootEdge,
  polygon: completePoints,
};
