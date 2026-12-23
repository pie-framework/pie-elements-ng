import type { MathJsStatic } from 'mathjs';

/**
 * A count of the work mathjs does on expression trees, to stop a comparison that is taking too much.
 *
 * Two mathjs routines take time that grows quickly with how an expression is nested, and neither can
 * be interrupted: `simplify` compares the placeholders of its rules with `JSON.stringify`, which
 * writes each node under them through `toJSON`, and `toTex` writes the nodes under a node more than
 * once. A call count on those two measures the work whatever the machine, which a clock can't: the
 * same answer would score differently on a loaded server.
 */

/** Thrown by the next counted call once the work in a budget is used up. */
export class WorkBudgetExceeded extends Error {
  constructor() {
    super('The comparison needs more work than its budget allows');
    this.name = 'WorkBudgetExceeded';
  }
}

// What a call costs, in units of one `toJSON`: a `toTex` call takes about three times as long. A
// thousand units take between 0.4 and 1.3 ms of CPU time, depending on the expression.
const TO_JSON_COST = 1;
const TO_TEX_COST = 3;

let remaining = Number.POSITIVE_INFINITY;

const spend = (units: number) => {
  remaining -= units;

  if (remaining < 0) {
    throw new WorkBudgetExceeded();
  }
};

type Method = (this: unknown, ...args: unknown[]) => unknown;

const countCalls = (prototype: Record<string, unknown>, name: string, cost: number) => {
  const original = prototype[name] as Method | undefined;

  // a class that doesn't write the method itself gets the count of the class it takes it from; not
  // Object.hasOwn, which Chrome before 93 and Safari before 15.4 don't have, and this runs at load
  if (typeof original !== 'function' || !Object.getOwnPropertyDescriptor(prototype, name)) {
    return;
  }

  prototype[name] = function (this: unknown, ...args: unknown[]) {
    spend(cost);
    return original.apply(this, args);
  };
};

/**
 * Counts the `toJSON` and `toTex` calls on the nodes of a mathjs instance. Each instance has classes
 * of its own, so each one that a comparison uses needs this.
 */
export const countWork = (instance: MathJsStatic) => {
  const { Node } = instance as unknown as { Node: abstract new () => object };

  // Only the node classes are read: mathjs loads each of its other functions when it is first read,
  // so reading every property would load them all when this module does.
  for (const name of Object.keys(instance).filter((key) => /^[A-Z]\w*Node$|^Node$/.test(key))) {
    const value = (instance as unknown as Record<string, unknown>)[name];
    const prototype = (value as { prototype?: object } | undefined)?.prototype;

    // the node classes: Node itself and each class that extends it
    if (
      typeof value === 'function' &&
      prototype &&
      (prototype === (Node as unknown as { prototype: object }).prototype ||
        prototype instanceof Node)
    ) {
      countCalls(prototype as Record<string, unknown>, 'toJSON', TO_JSON_COST);
      countCalls(prototype as Record<string, unknown>, 'toTex', TO_TEX_COST);
    }
  }
};

/**
 * Takes work done outside mathjs from the budget, in its units: the term operations of polynomial.ts,
 * which take a comparison as long as the calls above when an answer has many parts.
 */
export const spendWork = (units: number) => {
  spend(units);
};

/**
 * Runs `work` with a budget of `units`, and throws `WorkBudgetExceeded` when it takes more. Code in
 * `work` that catches errors and carries on doesn't hide it: once the budget is gone every counted
 * call throws, and the call as a whole throws too.
 */
export const withWorkBudget = <T>(units: number, work: () => T): T => {
  const outside = remaining;
  remaining = units;

  try {
    const result = work();

    if (remaining < 0) {
      throw new WorkBudgetExceeded();
    }

    return result;
  } catch (error) {
    // a step that caught the budget error and failed another way doesn't turn the budget into a failure
    throw remaining < 0 ? new WorkBudgetExceeded() : error;
  } finally {
    remaining = outside;
  }
};
