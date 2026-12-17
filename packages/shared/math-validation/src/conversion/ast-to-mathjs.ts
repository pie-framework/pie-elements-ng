/*
 * Converts the AST to a mathjs expression tree.
 *
 * Copyright 2014-2017 by
 *  Jim Fowler <kisonecat@gmail.com>
 *  Duane Nykamp <nykamp@umn.edu>
 *
 * Derived from release 2.0.0-alpha26 of the math-expressions library
 * (https://github.com/kisonecat/math-expressions), which is licensed under GPL-3.0 or Apache-2.0.
 * Used here under the Apache License, Version 2.0 (see LICENSE in this package), and changed for
 * this package.
 */

import { mathjs as mjs } from '../mathjs.js';
import { logger } from '../log.js';
const log = logger('mv:ast-to-math');
const m: any = mjs;

const isUnit = (tree: any) => Array.isArray(tree) && tree[0] === 'unit';

// Only a number times a unit is a quantity, `5mi` for 5 miles. The lexer also finds a unit at the start
// of a longer run of letters, so `5min` is 5, the unit mi and n; multiplying the first two dropped the n,
// and `5min` equalled `5mi` (PIE-1828).
const isNumberTimesUnitAndMore = (operands: any[]) =>
  operands.length > 2 &&
  typeof operands[0] === 'number' &&
  Number.isFinite(operands[0]) &&
  isUnit(operands[1]);

// With more factors, each unit in the product is read as its letters (and digits), the way the parser
// reads letters that are not a unit: `5min` is 5·m·i·n and `30cm2` is 30·c·m·2. Read as one variable of
// two letters, the unit was missed by the symbolic comparison of equations, which counts one-letter
// variables only, so `A=30cm2` equalled `A=24cm2` (PIE-1828).
const unitsAsLetters = (operands: any[]) =>
  operands.reduce(
    (factors: any[], operand: any) =>
      factors.concat(
        isUnit(operand)
          ? String(operand[1])
              .split('')
              .map((char) => (char >= '0' && char <= '9' ? Number(char) : char))
          : [operand]
      ),
    []
  );

const operators: Record<string, (operands: any) => any> = {
  '+': (operands) => new m.OperatorNode('+', 'add', operands),
  '*': (operands) => {
    const [left, right] = operands;
    if (left?.type === 'ConstantNode' && right?.isUnit && typeof left.value === 'object') {
      const leftVal = left.value.valueOf();
      const unitResult = m.multiply(leftVal, right);

      return unitResult;
    }
    return new m.OperatorNode('*', 'multiply', operands);
  },
  '/': (operands) => new m.OperatorNode('/', 'divide', operands),
  '-': (operands) => new m.OperatorNode('-', 'unaryMinus', [operands[0]]),
  '^': (operands) => new m.OperatorNode('^', 'pow', operands),
  list: (operands) => new m.ArrayNode(operands),
  // Entries in square brackets, such as the closed interval [a,b]: a list, as in parentheses or
  // without them, inside a function, so that it equals only another list in square brackets. When
  // order is ignored, sorting reorders the entries of a list but not the arguments of a function,
  // so the entries keep their order; each entry is still compared as an entry of a list is.
  brackets: (operands) => new m.FunctionNode('brackets', [new m.ArrayNode(operands)]),
  vector: (operands) => new m.ArrayNode(operands),
  and: (operands) => new m.OperatorNode('and', 'and', operands),
  or: (operands) => new m.OperatorNode('or', 'or', operands),
  not: (operands) => new m.OperatorNode('not', 'not', [operands[0]]),
  '<': (operands) => new m.OperatorNode('<', 'smaller', operands),
  '>': (operands) => new m.OperatorNode('>', 'larger', operands),
  le: (operands) => new m.OperatorNode('<=', 'smallerEq', operands),
  ge: (operands) => new m.OperatorNode('>=', 'largerEq', operands),
  _: (operands) => {
    const [arrayName, ...position] = operands;
    const result = new m.SymbolNode(`${arrayName}[${position}]`);
    return result;
  },
  ne: (operands) => new m.OperatorNode('!=', 'unequal', operands),
  tzn: (operands) => new m.FunctionNode('tzn', operands),
  '≈': (operands) => new m.FunctionNode('≈', operands),
  '≉': (operands) => new m.FunctionNode('≉', operands),
  '~': (operands) => new m.FunctionNode('~', operands),
  '≃': (operands) => new m.FunctionNode('≃', operands),
  '≁': (operands) => new m.FunctionNode('≁', operands),
  '≅': (operands) => new m.FunctionNode('≅', operands),
  '≆': (operands) => new m.FunctionNode('≆', operands),
};

export class AstToMathJs {
  // numbers become fractions, matching the Fraction config of the shared mathjs instance
  convert(tree: any): any {
    if (typeof tree === 'number') {
      if (Number.isFinite(tree)) {
        const f = new m.Fraction([new m.ConstantNode(tree), new m.ConstantNode(1)]);
        return new m.ConstantNode(f);
      }

      if (Number.isNaN(tree)) return new m.SymbolNode('NaN');
      if (tree < 0) return operators['-']([new m.SymbolNode('Infinity')]);
      return new m.SymbolNode('Infinity');
    }

    if (typeof tree === 'string') {
      return new m.SymbolNode(tree);
    }

    if (typeof tree === 'boolean') throw Error('no support for boolean');

    if (!Array.isArray(tree)) throw Error('Invalid ast');

    const operator = tree[0];
    const operands =
      operator === '*' && isNumberTimesUnitAndMore(tree.slice(1))
        ? unitsAsLetters(tree.slice(1))
        : tree.slice(1);

    if (operator === 'apply') {
      log('operands:', operands);
      log('0', operands[0]);
      if (typeof operands[0] !== 'string')
        throw Error('Non string functions not implemented for conversion to mathjs');

      if (operands[0] === 'factorial')
        return new m.OperatorNode('!', 'factorial', [this.convert(operands[1])]);

      const f = operands[0];
      const args = operands[1];
      let f_args: any;

      if (args[0] === 'tuple')
        f_args = args.slice(1).map(
          function (this: AstToMathJs, v: any) {
            return this.convert(v);
          }.bind(this)
        );
      else f_args = [this.convert(args)];

      return new m.FunctionNode(f, f_args);
    }

    if (operator === 'unit') {
      const unit = new m.Unit(1, operands[0]);

      return unit;
    }

    if (operator === 'relational') {
      // if we have more than one comparison operators return a Relational Node
      const params = operands[0];
      const strict = operands[1];

      if (params[0] !== 'tuple' || strict[0] !== 'tuple')
        // something wrong if args or strict are not tuples
        throw new Error('Badly formed ast');
      params.splice(0, 1);
      strict.splice(0, 1);
      const arg_nodes = params.map(
        function (this: AstToMathJs, v: any) {
          return this.convert(v);
        }.bind(this)
      );

      let comparisons = [];
      for (let i = 0; i < params.length - 1; i++) {
        comparisons.push(strict[i]);
      }

      let result = new m.RelationalNode(comparisons, arg_nodes);

      return result;
    }

    // if we have more than one equality operators return a Relational Node
    if (operator === '=') {
      let arg_nodes = operands.map(
        function (this: AstToMathJs, v: any) {
          return this.convert(v);
        }.bind(this)
      );

      let comparisons = [];
      for (let i = 0; i < arg_nodes.length - 1; i++) {
        comparisons.push('equal');
      }

      if (comparisons.length === 1) return new m.OperatorNode('==', 'equal', arg_nodes);

      let result = new m.RelationalNode(comparisons, arg_nodes);

      return result;
    }

    if (operator === 'in' || operator === 'notin' || operator === 'ni' || operator === 'notni') {
      let x: any, interval: any;
      if (operator === 'in' || operator === 'notin') {
        x = operands[0];
        interval = operands[1];
      } else {
        x = operands[1];
        interval = operands[0];
      }
      if (typeof x !== 'number' && typeof x !== 'string')
        throw Error('Set membership non-string variables not implemented for conversion to mathjs');
      x = this.convert(x);

      if (interval[0] !== 'interval')
        throw Error('Set membership in non-intervals not implemented for conversion to mathjs');

      let args = interval[1];
      let closed = interval[2];
      if (args[0] !== 'tuple' || closed[0] !== 'tuple') throw new Error('Badly formed ast');

      let a = this.convert(args[1]);
      let b = this.convert(args[2]);

      let comparisons = [];
      if (closed[1]) comparisons.push(new m.OperatorNode('>=', 'largerEq', [x, a]));
      else comparisons.push(new m.OperatorNode('>', 'larger', [x, a]));
      if (closed[2]) comparisons.push(new m.OperatorNode('<=', 'smallerEq', [x, b]));
      else comparisons.push(new m.OperatorNode('<', 'smaller', [x, b]));

      let result = new m.OperatorNode('and', 'and', comparisons);

      if (operator === 'notin' || operator === 'notni')
        result = new m.OperatorNode('not', 'not', [result]);

      return result;
    }

    if (
      operator === 'subset' ||
      operator === 'notsubset' ||
      operator === 'superset' ||
      operator === 'notsuperset'
    ) {
      let big: any, small: any;
      if (operator === 'subset' || operator === 'notsubset') {
        small = operands[0];
        big = operands[1];
      } else {
        small = operands[1];
        big = operands[0];
      }
      if (small[0] !== 'interval' || big[0] !== 'interval')
        throw Error('Set containment of non-intervals not implemented for conversion to mathjs');

      let small_args = small[1];
      let small_closed = small[2];
      let big_args = big[1];
      let big_closed = big[2];
      if (
        small_args[0] !== 'tuple' ||
        small_closed[0] !== 'tuple' ||
        big_args[0] !== 'tuple' ||
        big_closed[0] !== 'tuple'
      )
        throw Error('Badly formed ast');

      let small_a = this.convert(small_args[1]);
      let small_b = this.convert(small_args[2]);
      let big_a = this.convert(big_args[1]);
      let big_b = this.convert(big_args[2]);

      let comparisons = [];
      if (small_closed[1] && !big_closed[1])
        comparisons.push(new m.OperatorNode('>', 'larger', [small_a, big_a]));
      else comparisons.push(new m.OperatorNode('>=', 'largerEq', [small_a, big_a]));

      if (small_closed[2] && !big_closed[2])
        comparisons.push(new m.OperatorNode('<', 'smaller', [small_b, big_b]));
      else comparisons.push(new m.OperatorNode('<=', 'smallerEq', [small_b, big_b]));

      let result = new m.OperatorNode('and', 'and', comparisons);

      if (operator === 'notsubset' || operator === 'notsuperset')
        result = new m.OperatorNode('not', 'not', [result]);

      return result;
    }

    if (operator === 'matrix') {
      // Convert matrices into nested array nodes
      // Will become matrix on eval

      let size = operands[0];
      let nrows = size[1];
      let ncols = size[2];

      let entries = operands[1];

      if (!Number.isInteger(nrows) || !Number.isInteger(ncols))
        throw Error('Matrix must have integer dimensions');

      let result = [];

      for (let i = 1; i <= nrows; i++) {
        let row = [];
        for (let j = 1; j <= ncols; j++) {
          row.push(this.convert(entries[i][j]));
        }
        result.push(new m.ArrayNode(row));
      }

      return new m.ArrayNode(result);
    }

    if (operator === '%') {
      const dividend = this.convert(operands[0]);
      const divisor = new m.ConstantNode(100);
      const result = new m.OperatorNode('/', 'divide', [dividend, divisor]);

      return result;
    }

    if (operator in operators) {
      return operators[operator](
        operands.map(
          function (this: AstToMathJs, v: any) {
            return this.convert(v);
          }.bind(this)
        )
      );
    }

    throw Error('Operator ' + operator + ' not implemented for conversion to mathjs');
  }
}
