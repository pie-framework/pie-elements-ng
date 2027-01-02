/**
 * The ECMAScript version the bundles compile to. esbuild lowers newer syntax to it, and what it
 * cannot lower can break at run time. Raising it moves the browser floor of every element bundle.
 * Keep it the same as the pie-api-aws bundler's target; `tests/bundle-target.test.ts` runs the
 * shared scoring code and Number Line's ticks compiled with `BUNDLE_ESBUILD_OPTIONS`.
 */
export const BUNDLE_TARGET = 'es2015';

/**
 * The esbuild options every loader rule and minimizer compiles with. `**` stays native: below
 * es2016 esbuild rewrites it as `Math.pow`, which throws on a BigInt, and fraction.js 5 (mathjs 14
 * and later) raises BigInts to powers (PIE-1006). Every other syntax is still lowered to
 * `BUNDLE_TARGET`. Keep it the same as the pie-api-aws bundler's options.
 */
export const BUNDLE_ESBUILD_OPTIONS = {
  target: BUNDLE_TARGET,
  supported: { 'exponent-operator': true },
};
