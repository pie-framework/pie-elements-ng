// @vitest-environment node
/**
 * Runs the shared scoring code and Number Line's ticks compiled with the bundle options and checks
 * they give exactly the results the uncompiled code does. Vitest and the repo's Vite builds run the
 * code at es2020 or newer, so a dependency upgrade or new code that breaks only once lowered
 * (`10n ** n` becomes `Math.pow`, which throws on a BigInt: PIE-1006, PIE-1513) would pass every
 * other check and ship.
 *
 * The whole bundle, dependencies included, compiles to the target: the pie-api-aws bundler
 * lowers dependencies too. To guard another shared package, add a probe.
 */
import { globSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { Worker } from 'node:worker_threads';
import { describe, expect, it } from 'vitest';
import { BUNDLE_ESBUILD_OPTIONS } from '../src/target.js';

// The esbuild that esbuild-loader, and so the bundler, compiles with. It is not a dependency of
// this package, so its types are not either; this is the part the test uses.
type Esbuild = {
  build(options: Record<string, unknown>): Promise<{ outputFiles: { text: string }[] }>;
};
const esbuild: Esbuild = createRequire(createRequire(import.meta.url).resolve('esbuild-loader'))(
  'esbuild'
);

type Probe = {
  name: string;
  /** The directory the entry's imports resolve from. */
  resolveDir: string;
  /**
   * The entry module. Its default export returns `[case, result]` pairs, recording a thrown
   * error as a result so one error does not hide the cases after it.
   */
  entry: () => string;
};

const mathValidationSrc = fileURLToPath(new URL('../../math-validation/src/', import.meta.url));
const numberLineSrc = fileURLToPath(
  new URL('../../../elements-react/number-line/src/', import.meta.url)
);

const probes: Probe[] = [
  {
    // The operator itself, so `**` cannot be lowered to `Math.pow` again even while no dependency
    // raises a BigInt to a power.
    name: 'BigInt powers',
    resolveDir: fileURLToPath(new URL('.', import.meta.url)),
    entry: () => `
      export default () => {
        try {
          return [['BigInt(2) ** BigInt(3)', String(BigInt(2) ** BigInt(3))]];
        } catch (e) {
          return [['BigInt(2) ** BigInt(3)', 'threw ' + e]];
        }
      };
    `,
  },
  {
    // Number Line bundles mathjs, whose fraction.js 5 (mathjs 14 and later) raises BigInts to
    // powers in floor, ceil and round: at es2015 every tick calculation threw (PIE-1006).
    name: 'Number Line tick calculations',
    resolveDir: numberLineSrc,
    entry: () => `
      import { reloadTicksData } from './controller/utils.ts';
      const graphs = [
        { domain: { min: -5, max: 5 }, width: 600, ticks: { minor: 1, major: 2, tickIntervalType: 'Integer' } },
        { domain: { min: -1, max: 3 }, width: 650, ticks: { minor: 0.25, major: 1, tickIntervalType: 'Fraction' } },
        { domain: { min: 0, max: 3 }, width: 500, ticks: { minor: 0.1, major: 0.5, tickIntervalType: 'Decimal' } },
        { domain: { min: 0, max: 1 }, width: 600, ticks: { minor: 0.125, major: 0.25, tickIntervalType: 'Fraction' } },
        { domain: { min: -100, max: 100 }, width: 500, ticks: { minor: 5, major: 10, tickIntervalType: 'Integer' } },
      ];
      const json = (v) => JSON.stringify(v, (_, x) => (typeof x === 'bigint' ? x + 'n' : x));
      export default () =>
        graphs.map((graph) => {
          const name = json(graph);
          try {
            return [name, json(reloadTicksData(graph))];
          } catch (e) {
            return [name, 'threw ' + e];
          }
        });
    `,
  },
  {
    name: 'math-validation latexEqual fixtures',
    resolveDir: mathValidationSrc,
    entry: () => {
      const files = globSync('fixtures/latex-equal/**/*.ts', { cwd: mathValidationSrc }).sort();
      return `
        import { latexEqual } from './index.ts';
        ${files.map((f, i) => `import f${i} from './${f}';`).join('\n')}
        const fixtures = [${files.map((f, i) => `[${JSON.stringify(f)}, f${i}]`).join(', ')}];
        export default () => {
          const results = [];
          for (const [file, fixture] of fixtures) {
            for (const t of fixture.tests) {
              const mode = t.mode || fixture.mode;
              for (const y of [].concat(t.eq || [], t.ne || [])) {
                const name = file + ' [' + mode + '] ' + t.target + ' vs ' + y + ' ' + JSON.stringify(t.opts || {});
                try {
                  results.push([name, latexEqual(t.target, y, { mode, ...t.opts })]);
                } catch (e) {
                  results.push([name, 'threw ' + e]);
                }
              }
            }
          }
          return results;
        };
      `;
    },
  },
];

const run = async (
  probe: Probe,
  options: { target: string; supported?: Record<string, boolean> }
): Promise<[string, unknown][]> => {
  const { outputFiles } = await esbuild.build({
    stdin: { contents: probe.entry(), resolveDir: probe.resolveDir, loader: 'ts' },
    bundle: true,
    write: false,
    format: 'iife',
    globalName: 'probe',
    platform: 'browser',
    ...options,
    // es2015 has no BigInt literals; esbuild warns and writes them as `BigInt(…)` calls.
    logLevel: 'silent',
  });
  // A worker per bundle: each runs in a fresh realm, and the reference and the compiled bundle run
  // side by side. `node:vm` contexts run this code about half as fast.
  const worker = new Worker(
    `${outputFiles[0].text}\nrequire('node:worker_threads').parentPort.postMessage(probe.default());`,
    { eval: true }
  );
  try {
    return await new Promise((resolve, reject) => {
      worker.once('message', resolve);
      worker.once('error', reject);
      worker.once('exit', (code) =>
        reject(new Error(`the ${options.target} bundle exited with ${code}`))
      );
    });
  } finally {
    await worker.terminate();
  }
};

describe(`code compiled with the bundle options (${JSON.stringify(BUNDLE_ESBUILD_OPTIONS)})`, () => {
  for (const probe of probes) {
    it(`${probe.name} give the results they give uncompiled`, { timeout: 120_000 }, async () => {
      const [reference, lowered] = await Promise.all([
        run(probe, { target: 'esnext' }),
        run(probe, BUNDLE_ESBUILD_OPTIONS),
      ]);
      expect(reference.length).toBeGreaterThan(0);
      expect(lowered.map(([name]) => name)).toEqual(reference.map(([name]) => name));
      const changed = lowered.flatMap(([name, result], i) =>
        result === reference[i][1]
          ? []
          : [
              `${name}: ${JSON.stringify(reference[i][1])} uncompiled, ${JSON.stringify(result)} compiled`,
            ]
      );
      expect(changed).toEqual([]);
    });
  }
});
