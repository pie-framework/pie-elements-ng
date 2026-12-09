/**
 * Throws an `Invariant Violation` error carrying `message` when `condition` is falsy, as the
 * `invariant` package, which it replaces, does with a message and no format arguments.
 */
export function invariant(condition: unknown, message: string): asserts condition {
  if (condition) return;
  const error = new Error(message);
  error.name = 'Invariant Violation';
  throw error;
}
