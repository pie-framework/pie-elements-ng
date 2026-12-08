// A TypeScript port of @mapbox/point-geometry 1.1.0 (ISC, see licenses/point-geometry.txt): the same
// methods with the same arithmetic. Methods without a leading underscore return a new point; those
// with one change this point and return it.

export type PointLike = { x: number; y: number };

export class Point {
  x: number;
  y: number;

  constructor(x: number, y: number) {
    this.x = x;
    this.y = y;
  }

  /** `p` as a Point: a Point as it is, `[x, y]` or `{ x, y }` converted. */
  static convert(p: Point | PointLike | [number, number]): Point {
    if (p instanceof Point) return p;
    if (Array.isArray(p)) return new Point(+p[0], +p[1]);
    if (p.x !== undefined && p.y !== undefined) return new Point(+p.x, +p.y);
    throw new Error('Expected [x, y] or {x, y} point format');
  }

  clone(): Point {
    return new Point(this.x, this.y);
  }

  add(p: PointLike): Point {
    return this.clone()._add(p);
  }

  sub(p: PointLike): Point {
    return this.clone()._sub(p);
  }

  multByPoint(p: PointLike): Point {
    return this.clone()._multByPoint(p);
  }

  divByPoint(p: PointLike): Point {
    return this.clone()._divByPoint(p);
  }

  mult(k: number): Point {
    return this.clone()._mult(k);
  }

  div(k: number): Point {
    return this.clone()._div(k);
  }

  /** Rotated around the origin by `a` radians. */
  rotate(a: number): Point {
    return this.clone()._rotate(a);
  }

  /** Rotated around `p` by `a` radians. */
  rotateAround(a: number, p: PointLike): Point {
    return this.clone()._rotateAround(a, p);
  }

  /** Multiplied by the 2x2 matrix `m`, given row by row. */
  matMult(m: readonly [number, number, number, number]): Point {
    return this.clone()._matMult(m);
  }

  unit(): Point {
    return this.clone()._unit();
  }

  perp(): Point {
    return this.clone()._perp();
  }

  round(): Point {
    return this.clone()._round();
  }

  mag(): number {
    return Math.sqrt(this.x * this.x + this.y * this.y);
  }

  equals(other: PointLike): boolean {
    return this.x === other.x && this.y === other.y;
  }

  dist(p: PointLike): number {
    return Math.sqrt(this.distSqr(p));
  }

  distSqr(p: PointLike): number {
    const dx = p.x - this.x;
    const dy = p.y - this.y;
    return dx * dx + dy * dy;
  }

  angle(): number {
    return Math.atan2(this.y, this.x);
  }

  angleTo(b: PointLike): number {
    return Math.atan2(this.y - b.y, this.x - b.x);
  }

  angleWith(b: PointLike): number {
    return this.angleWithSep(b.x, b.y);
  }

  angleWithSep(x: number, y: number): number {
    return Math.atan2(this.x * y - this.y * x, this.x * x + this.y * y);
  }

  _matMult(m: readonly [number, number, number, number]): this {
    const x = m[0] * this.x + m[1] * this.y;
    const y = m[2] * this.x + m[3] * this.y;
    this.x = x;
    this.y = y;
    return this;
  }

  _add(p: PointLike): this {
    this.x += p.x;
    this.y += p.y;
    return this;
  }

  _sub(p: PointLike): this {
    this.x -= p.x;
    this.y -= p.y;
    return this;
  }

  _mult(k: number): this {
    this.x *= k;
    this.y *= k;
    return this;
  }

  _div(k: number): this {
    this.x /= k;
    this.y /= k;
    return this;
  }

  _multByPoint(p: PointLike): this {
    this.x *= p.x;
    this.y *= p.y;
    return this;
  }

  _divByPoint(p: PointLike): this {
    this.x /= p.x;
    this.y /= p.y;
    return this;
  }

  _unit(): this {
    this._div(this.mag());
    return this;
  }

  _perp(): this {
    const y = this.y;
    this.y = this.x;
    this.x = -y;
    return this;
  }

  _rotate(angle: number): this {
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    const x = cos * this.x - sin * this.y;
    const y = sin * this.x + cos * this.y;
    this.x = x;
    this.y = y;
    return this;
  }

  _rotateAround(angle: number, p: PointLike): this {
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    const x = p.x + cos * (this.x - p.x) - sin * (this.y - p.y);
    const y = p.y + sin * (this.x - p.x) + cos * (this.y - p.y);
    this.x = x;
    this.y = y;
    return this;
  }

  _round(): this {
    this.x = Math.round(this.x);
    this.y = Math.round(this.y);
    return this;
  }
}
