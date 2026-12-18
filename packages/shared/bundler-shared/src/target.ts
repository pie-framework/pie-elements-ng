/**
 * The ECMAScript version the bundles compile to. esbuild lowers newer syntax to it, and what it
 * cannot lower can break at run time: below es2016, `**` becomes `Math.pow`, which throws on a
 * BigInt, and fraction.js 5 (mathjs 14 and later) raises BigInts to powers. es2020 is the first
 * version with BigInt. Keep it the same as the pie-api-aws bundler's target;
 * `tests/bundle-target.test.ts` runs the shared scoring code and Number Line's ticks compiled to it.
 */
export const BUNDLE_TARGET = 'es2020';
