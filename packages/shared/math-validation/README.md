# @pie-framework/math-validation

Decides whether two LaTeX expressions are equal, literally or symbolically. The math-inline and math-templated controllers score responses with it.

```ts
import { latexEqual } from '@pie-framework/math-validation';

latexEqual('\\frac{4}{6}', '\\frac{2}{3}', { mode: 'symbolic' }); // true
latexEqual('a+7+b', '7+a+b', { mode: 'literal', literal: { ignoreOrder: true } }); // true
```

The package is ES modules only. LaTeX is parsed into an AST (`src/conversion/latex-to-ast.ts`), converted to a mathjs expression tree (`src/conversion/ast-to-mathjs.ts`), and compared there. Both converters derive from the math-expressions library and are used under its Apache-2.0 license; `LICENSE` holds the terms.

## Input

Both modes read `\dfrac` and `\tfrac` as `\frac`, and `\lbrack`, `\rbrack`, `\lbrace` and `\rbrace`, which the MathLive editor writes for typed brackets and braces, as `[`, `]`, `\{` and `\}`. They read `,`, `{,}` or `\,` between groups of three digits as a thousands separator, so `1{,}000` is `1000`; any other comma separates list items, as does the Arabic comma `،`. Two or more items in square brackets, such as the closed interval `[a,b]`, keep their order and match only another list in square brackets, not `(a,b)` or `a,b`. A whole number before a fraction is a mixed number, also with a spacing command between them when the fraction is numeric (`2\ \frac{1}{2}`). Symbolic validation reads the number as a factor when the fraction has a letter, a name or a function in it, so `3\frac{x}{2}` is `\frac{3x}{2}`; literal validation reads that as `3+\frac{x}{2}`. Variables are single Latin or Arabic letters, and `\text{}` takes letters of any script. Digits are ASCII only: math-inline and math-templated fold other digit systems and the Arabic decimal and thousands marks before they compare.

Both modes read `pi`, `!=` and `+-` as `\pi`, `\ne` and `\pm`. MathQuill saved those characters as they were typed, and the MathLive editor turns them into the commands. The argument of `\text{}`, `\operatorname{}` and other text or name commands is kept as written; symbolic validation only drops the spaces at the ends of a `\text{}` argument and reads a run of spaces as one, so `\text{ cm}` is `\text{cm}`, and it reads an empty `\text{ }` between factors as a space, so `5\text{ }\text{cm}` is `5\text{cm}`.

## Modes

**Literal** compares the form of the expressions. It ignores spaces and parentheses that do not change the meaning, so `a+7 +b` matches `((a) + (7))+b`, and it ignores leading zeros (`0.1` matches `.1`) and thousands separators (`1,000` matches `1000`). Three options under `literal` widen it:

- `allowTrailingZeros`: `4.5` matches `4.50000`.
- `ignoreOrder`: the order of terms and factors stops mattering, inside fractions and parentheses too, so `a+7+b*c` matches `7+a+bc`, though not `ac+7+b`, and `(b+z)(c+w)` matches `(w+c)(z+b)`. Fractions in a product keep their numerators and denominators, so `\frac{c}{d}\cdot\frac{a}{b}` matches `\frac{a}{b}\cdot\frac{c}{d}` but `\frac{a}{d}\cdot\frac{c}{b}` does not. A single fraction takes the factors beside it into its numerator, so `2\cdot\frac{4}{5}` matches `\frac{2\cdot4}{5}`.
- `compareNumbersByValue`: a single number matches only a single number of equal value. A number is an integer, decimal, fraction (`\frac{2}{3}` or `2/3`) or mixed number (`2\frac{1}{2}`), with at most one sign and optionally in parentheses. `4/6` matches `2/3` and `2.5` matches `2\frac{1}{2}`, but `3+3` does not match `6`: any operation, constant (`\pi`), unit or percentage makes a side a non-number. When neither side is a number, the literal comparison decides. Values are exact, so `0.1` does not match `0.10000000000000001`.

**Symbolic** decides mathematical equivalence. It normalises both sides (distributing coefficients, combining like terms, sorting) and, where that is not enough, solves or samples them. Powers and products of sums too large to multiply out quickly, such as `(x+1)^{8}` or `(a+b+c+d)^{3}`, are compared at sample points instead, unless a sum is raised to a variable power. When such an expression has a variable in a denominator, the denominators must also be zero at the same values, complex ones included. So a removable hole, as in `\frac{x^{6}-1}{x-1}`, still keeps two forms apart, while a factor may be written out, as `x^{3}+2x^{2}` for `x^{2}(x+2)`. Past degree 24, 100 terms or the safe integers, a written-out denominator isn't checked that way, so the two may stay apart. A fraction inside a denominator can still hide a hole: `\frac{(x+1)^{8}}{\frac{1}{x}}` matches `x(x+1)^{8}`. It takes no options; the literal options do not apply to it. It handles:

- linear equations in one or two variables, and quadratic equations
- two-way inequalities in one or two variables, and compound inequalities in one variable

Besides single letters, a Greek letter such as `\theta`, a `\text{}` unit such as `\text{cm}` and `f^{-1}` are variables too: any name but a function's, `\pi` and `\infty`. So `x=7\theta` does not match `x=5\theta`. An equation with three or more variables matches only an equation written the same way, after sorting.

It also handles:

- trigonometric and inverse trigonometric functions and identities, with angles in radians or in degrees written `°` or `\degree`
- the product, quotient and power rules for logarithms, and `\log` as `\log_{10}`
- `\pm` and `\mp`: an expression with them stands for two expressions, one with the upper signs and one with the lower signs, and two such expressions are equal when they give the same pair. So `x=\pm3` matches `\pm3=x` and `x=\mp3`, but not `x=\pm4` or `x=-3`

## Demo

```shell
bun run demo
```

Serves a page that compares two expressions in either mode; the URL records the comparison, so it can be shared. `bun run build:demo` type-checks the page and writes it to `demo/dist`.

## Tests

```shell
bun run test
```

`src/__tests__/latex-equal.test.ts` runs the fixtures under `src/fixtures/latex-equal/literal` and `src/fixtures/latex-equal/symbolic`, one suite per fixture file named by its path. Each entry has a `target`, the answers that must match it (`eq`) and those that must not (`ne`). Every pair runs in both orders: `latexEqual(target, answer)`, and `latexEqual(answer, target)`, marked `(rev)`, which is the order the elements score in. A call that takes 1 s or more of CPU time fails; CPU time, unlike wall time, doesn't grow when the machine is busy. Narrow a run with Vitest's `-t` filter:

```shell
bunx vitest run src/__tests__/latex-equal.test.ts -t src/fixtures/latex-equal/literal/PD-303.ts
```

An entry with `knownIssue: '<ticket key>'` records a bug that isn't fixed yet. Its `eq` and `ne` give the correct verdict, and its pairs run as expected failures (`it.fails`), in the written order only. They stay green while the bug is there and turn red once a fix makes them pass. The fix then removes `knownIssue`, and the pairs run in both orders like the rest. `it.fails` swallows a time-limit failure too, so for known issues only `src/__tests__/latex-equal-verdicts.test.ts` enforces the 1 s limit.

`src/__tests__/latex-equal-verdicts.test.ts` writes the verdict of every call to `src/fixtures/__verdicts__/<literal|symbolic>/<fixture>.txt`, one file per fixture file: each pair in both orders, known issues included, and each pair of two different `eq` answers of one entry (`cross`), which no assertion checks. A line holds the verdict (`true`, `false` or `throw`), the kind of pair, the mode and options, and both inputs as JSON, separated by tabs. The test fails when any verdict changes. After an intended change, refresh the files from the repository root and commit them:

```shell
bun x vitest run packages/shared/math-validation -u
```

A missing `.txt` file is written by a local run, which passes, but fails the run under `CI=true` with a message naming the file, so commit the file a new fixture file gets. Rename or delete a fixture file's `.txt` with it; a test fails on a `.txt` without a fixture file. In a fix PR, the snapshot diff is the list for the changeset's "Score changes to expect when re-scoring" section.

To debug in VS Code, add an attach configuration to `launch.json`:

```json
{
  "name": "Attach",
  "port": 9229,
  "request": "attach",
  "skipFiles": ["<node_internals>/**"],
  "type": "node"
}
```

Start the tests with `bunx vitest run --inspect-brk --no-file-parallelism`, then run the Attach configuration.

## Release

The package builds, tests and releases with the rest of [pie-elements-ng](https://github.com/pie-framework/pie-elements-ng); see `docs/PUBLISHING.md` there.
