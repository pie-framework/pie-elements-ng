# @pie-framework/math-validation

## 2.0.6

### Patch Changes

- [#835](https://github.com/pie-framework/pie-elements-ng/pull/835) [`26f9685`](https://github.com/pie-framework/pie-elements-ng/commit/26f9685d7009682d119ac9cea80b444d55ddff7c) Thanks [@dependabot](https://github.com/apps/dependabot)! - chore(deps)(deps-dev): bump vite from 8.4.1 to 8.4.2

- [#842](https://github.com/pie-framework/pie-elements-ng/pull/842) [`889a724`](https://github.com/pie-framework/pie-elements-ng/commit/889a7240763cc8a3cb55ff7b99bb0e990a8872cf) Thanks [@CarlaCostea](https://github.com/CarlaCostea)! - fix(math-validation): score intervals and sets typed with brackets in MathLive (PIE-1827)

- [#846](https://github.com/pie-framework/pie-elements-ng/pull/846) [`a174d8f`](https://github.com/pie-framework/pie-elements-ng/commit/a174d8f46f021250ed9844c028f7d5b8b68eca7e) Thanks [@CarlaCostea](https://github.com/CarlaCostea)! - fix(math-inline): score units that MathLive saves as operator names (PIE-1828)

- [#849](https://github.com/pie-framework/pie-elements-ng/pull/849) [`11b9b88`](https://github.com/pie-framework/pie-elements-ng/commit/11b9b888bf7668427c4013981c8a6ca6d2f15f29) Thanks [@CarlaCostea](https://github.com/CarlaCostea)! - fix(math-validation): score pi, != and +- keys against MathLive answers, and read ± as both signs (PIE-1830)
- Updated dependencies [[`0857e62`](https://github.com/pie-framework/pie-elements-ng/commit/0857e62c30633323c5b12de9950b08fbfc411921)]:
  - @pie-element/shared-utils@0.1.13

## 2.0.5

### Patch Changes

- [#811](https://github.com/pie-framework/pie-elements-ng/pull/811) [`d7a7ebe`](https://github.com/pie-framework/pie-elements-ng/commit/d7a7ebeaf54b876aeb348b94a9b7633cf15c16dd) Thanks [@CarlaCostea](https://github.com/CarlaCostea)! - fix(math-input-mathlive): score keypad comparison signs like typed ones (PIE-1789)
- Updated dependencies [[`a3d2e87`](https://github.com/pie-framework/pie-elements-ng/commit/a3d2e87497443f43e065859020066898ba4a64ae)]:
  - @pie-element/shared-utils@0.1.12

## 2.0.4

### Patch Changes

- [#788](https://github.com/pie-framework/pie-elements-ng/pull/788) [`7228c97`](https://github.com/pie-framework/pie-elements-ng/commit/7228c978694585e87028d91b8b4cb534e7f484aa) Thanks [@chillenious](https://github.com/chillenious)! - chore(deps): replace or drop small, rarely-changing dependencies PIE-1706
- Updated dependencies [[`f24e492`](https://github.com/pie-framework/pie-elements-ng/commit/f24e492aa90741fb1796a1e230bf1efb5c8e61db)]:
  - @pie-element/shared-utils@0.1.11

## 2.0.3

### Patch Changes

- [#760](https://github.com/pie-framework/pie-elements-ng/pull/760) [`c216707`](https://github.com/pie-framework/pie-elements-ng/commit/c216707c763cffb637f925e9e6f2d8477b41da26) Thanks [@dependabot](https://github.com/apps/dependabot)! - chore(deps)(deps-dev): bump the test-dependencies group across 1 directory with 2 updates

- [#768](https://github.com/pie-framework/pie-elements-ng/pull/768) [`4b4f178`](https://github.com/pie-framework/pie-elements-ng/commit/4b4f178222f9a5084a730a0eb3e62d0ca0ed7ede) Thanks [@dependabot](https://github.com/apps/dependabot)! - chore(deps)(deps-dev): bump vite from 8.3.8 to 8.4.0

## 2.0.2

### Patch Changes

- [#725](https://github.com/pie-framework/pie-elements-ng/pull/725) [`0179f77`](https://github.com/pie-framework/pie-elements-ng/commit/0179f77af5f5ff71c98cf990ebdca043a64b2000) Thanks [@dependabot](https://github.com/apps/dependabot)! - chore(deps)(deps): bump the test-dependencies group across 1 directory with 3 updates

- [#748](https://github.com/pie-framework/pie-elements-ng/pull/748) [`2b19b3a`](https://github.com/pie-framework/pie-elements-ng/commit/2b19b3a3375f37337e18a06c042d329eec5158ff) Thanks [@CarlaCostea](https://github.com/CarlaCostea)! - test(math-validation): safety net for verdict changes (PIE-1579)

## 2.0.1

### Patch Changes

- [#718](https://github.com/pie-framework/pie-elements-ng/pull/718) [`32d8334`](https://github.com/pie-framework/pie-elements-ng/commit/32d83340a0939d588bea7ab6297964ac68665821) Thanks [@chillenious](https://github.com/chillenious)! - chore: bump Kit, DaisyUI and Vite, share the IIFE and resolver configs, fix the dev:demo port lock

## 2.0.0

### Major Changes

- [#650](https://github.com/pie-framework/pie-elements-ng/pull/650) [`312f3b0`](https://github.com/pie-framework/pie-elements-ng/commit/312f3b082a988ca65f051d9e5ed0488ffd31b20c) Thanks [@chillenious](https://github.com/chillenious)! - Now developed in pie-elements-ng and published as an ES module only. Adds the `literal.compareNumbersByValue` option, under which a single number matches only a single number of equal value, and exports the `LiteralOpts` and `Mode` types. Licensed MIT, with the LaTeX parser derived from math-expressions under Apache-2.0.

### Patch Changes

- [#657](https://github.com/pie-framework/pie-elements-ng/pull/657) [`81c8941`](https://github.com/pie-framework/pie-elements-ng/commit/81c8941e768b04403d47620ee2d5ce835def8b95) Thanks [@chillenious](https://github.com/chillenious)! - Reads Arabic letters as variables, letters of any script inside `\text{}`, and the Arabic comma `،` as a list separator.

- [#665](https://github.com/pie-framework/pie-elements-ng/pull/665) [`99bb5f8`](https://github.com/pie-framework/pie-elements-ng/commit/99bb5f8eabf168e686af739cc65ba45e0d744b8d) Thanks [@CarlaCostea](https://github.com/CarlaCostea)! - Symbolic mode compares answers made only of numbers and arithmetic exactly, however many digits they have, so `123456789.00001` no longer matches `123456789` and `12345678901234567` no longer matches `12345678901234568` (PIE-905, PIE-1418). The small tolerance for floating-point noise now applies only to answers with a function, π, an angle or a variable, so `\sin(30°)` still matches `0.5`.

  Score changes to expect when re-scoring: a rounded decimal no longer matches the exact fraction (`0.6666666666666667` vs `\frac{2}{3}`, `0.3333333333333333` vs `\frac{1}{3}`), and a very small number no longer matches `0` (`10^{-20}` or `0.000000000000001` vs `0`).

- [#708](https://github.com/pie-framework/pie-elements-ng/pull/708) [`9845305`](https://github.com/pie-framework/pie-elements-ng/commit/9845305219ed56ce012d4650b68863038f97a974) Thanks [@CarlaCostea](https://github.com/CarlaCostea)! - In literal mode with `ignoreOrder`, a product of several fractions now matches the same fractions in another order, also with the factors inside them reordered, as `\frac{c}{d}\cdot\frac{bz}{2}` matches `\frac{zb}{2}\cdot\frac{c}{d}` (PIE-1541). Terms and factors are sorted inside out, so the sums of a product may be reordered inside too, as `(b+z)(c+w)` matches `(z+b)(w+c)`. 1.4.3 rejected these, so re-scoring can also turn answers like this from incorrect to correct. Sorting only reorders them: a numerator or denominator moved to another fraction still doesn't match, so neither `\frac{4}{3}\cdot\frac{2}{5}` nor `\frac{2\cdot4}{3\cdot5}` matches `\frac{2}{3}\cdot\frac{4}{5}`. A single fraction still takes the factors beside it into its numerator, as in 1.4.3, so `2\cdot\frac{4}{5}` matches `\frac{2\cdot4}{5}`.

- [#650](https://github.com/pie-framework/pie-elements-ng/pull/650) [`67e54ad`](https://github.com/pie-framework/pie-elements-ng/commit/67e54ad81d769577ae69b681e1439b7102ee35b2) Thanks [@chillenious](https://github.com/chillenious)! - Symbolic mode no longer scores inequalities with fractions differently once an equation has been compared earlier in the same page or process.

- [#694](https://github.com/pie-framework/pie-elements-ng/pull/694) [`c6477cc`](https://github.com/pie-framework/pie-elements-ng/commit/c6477cc179b3924b6e2a1c85f2e12dfcdb89342b) Thanks [@CarlaCostea](https://github.com/CarlaCostea)! - Symbolic mode no longer takes seconds to minutes to compare high powers and products of sums, such as `(x+1)^{8}` or `(a+b+c+d)^{3}`: past a size limit, `@pie-framework/math-validation` compares the two expressions at sample points instead of multiplying them out (PIE-1532).

  Score changes to expect when re-scoring: past that limit, some correct answers that were rejected now match, such as `(x+y)^{2}(x+y)^{3}` for `(x+y)^{5}` and `(x+1)^{7.0}` for `(1+x)^{7}`. A wrong answer that differs from the key by less than about 1e-10 of its value now matches too, such as `(x+100)^{6}+1` for `(x+100)^{6}`. With a variable in a denominator, the denominators must also be zero at the same values, complex ones included (PIE-1540). So `(x+1)^{5}x^{-1}` matches `\frac{(x+1)^{5}}{x}`, and a factor may be written out, as `\frac{(x+1)^{5}}{x^{3}+2x^{2}}` matches `\frac{(x+1)^{5}}{x^{2}(x+2)}`, while a form with a removable hole, such as `\frac{x^{6}-1}{x-1}(x+1)^{4}`, still does not match `(x^{5}+x^{4}+x^{3}+x^{2}+x+1)(x+1)^{4}`. 1.4.3 compared the multiplied-out denominators instead, so some correct answers it rejected now match, such as `(x+1)^{8}+\frac{1}{x-1}+\frac{1}{x^{2}-1}` for `(x+1)^{8}+\frac{x+2}{x^{2}-1}` and `-\frac{(x+1)^{5}}{x-1}` for `\frac{(x+1)^{5}}{1-x}`. A fraction inside a denominator can still hide a hole, as in 1.4.3: `\frac{(x+1)^{8}}{\frac{1}{x}}` matches `x(x+1)^{8}`. A sum under a variable exponent, such as `(x+1)^{y}`, keeps the verdict it gets without multiplying out. The existing fixtures keep their verdicts in both argument orders.

- [#657](https://github.com/pie-framework/pie-elements-ng/pull/657) [`859a118`](https://github.com/pie-framework/pie-elements-ng/commit/859a1182873e32d272be3996ab2b5b21e059b074) Thanks [@chillenious](https://github.com/chillenious)! - Reads `{,}` and `\,` between digit groups as thousands separators, `\dfrac` and `\tfrac` as fractions, and `2\ \frac{1}{2}` as a mixed number; `1,0000` is no longer read as `1000·0`, nor `00` as not a number. `compareNumbersByValue` compares exact values, beyond double precision.

- [#698](https://github.com/pie-framework/pie-elements-ng/pull/698) [`c335d4f`](https://github.com/pie-framework/pie-elements-ng/commit/c335d4f0e08dd47c845c173adb94a9619ba3474a) Thanks [@CarlaCostea](https://github.com/CarlaCostea)! - Ships the license notice of math-validation's LaTeX parser, which is derived from math-expressions and used under Apache-2.0, in the `THIRD_PARTY_LICENSES.txt` of math-validation's build and of every math-inline and math-templated bundle that includes the parser (PIE-1535).

- [#702](https://github.com/pie-framework/pie-elements-ng/pull/702) [`ebc82a5`](https://github.com/pie-framework/pie-elements-ng/commit/ebc82a53824fda260f0e2ab52fc918ba027801e7) Thanks [@CarlaCostea](https://github.com/CarlaCostea)! - `@pie-framework/math-validation` no longer accepts some wrong answers that sorting made identical to the key (PIE-1541), in symbolic mode and in literal mode with `ignoreOrder`. A product with a fraction or a negative power among its factors kept only the single symbols and numbers beside it, so `(x+2)x^{-1}` matched `(x+1)x^{-1}`. A nested negation, quotient or power was merged into its parent, so `-(-x)` matched `-x`, `\frac{\frac{b}{c}}{a}` matched `\frac{a}{\frac{b}{c}}` and `2^{3^{x}}` matched `(3^{x})^{2}`. 1.4.3 has the same fault, so re-scoring can turn answers like these from correct to incorrect.

- [#641](https://github.com/pie-framework/pie-elements-ng/pull/641) [`6b3a398`](https://github.com/pie-framework/pie-elements-ng/commit/6b3a3987fe0b11cc885d75168622ccbfa85d5e44) Thanks [@dependabot](https://github.com/apps/dependabot)! - chore(deps)(deps-dev): bump the test-dependencies group across 1 directory with 2 updates

## [1.4.3](https://github.com/pie-framework/math-validation/compare/v1.4.2...v1.4.3) (2026-11-04)

### Bug Fixes

- **conversion:** use Math.PI for degree and gradian conversion (PIE-905) ([d23b08c](https://github.com/pie-framework/math-validation/commit/d23b08c77ea55cda70633312407c070d8d6c8045))
- **symbolic:** accept inequalities multiplied by an even power of a variable (PIE-1419) ([7f6fd77](https://github.com/pie-framework/math-validation/commit/7f6fd77ca4aa35eaef39e12f8c0689061bc061f8))
- **symbolic:** compare two-variable inequalities by region instead of at x = 1 (PIE-1419) ([be10199](https://github.com/pie-framework/math-validation/commit/be10199f1bc894497fd87248715bb74e7fd22ef4))
- **symbolic:** match only exact multiples of 90° and keep exact values next to replaced zeros (PIE-1418) ([a98b4c0](https://github.com/pie-framework/math-validation/commit/a98b4c060c313d95d791677edc0951fa63b09f3d))
- **symbolic:** only snap exact multiples of 90° and give division by zero no sign (PIE-1418) ([254b284](https://github.com/pie-framework/math-validation/commit/254b28462bf642fa740c0f009cf2ee627826d3f4))
- **symbolic:** sample distinct non-integer values per variable in numeric checks (PIE-443) ([89ae164](https://github.com/pie-framework/math-validation/commit/89ae1647a055fb6c4af926c902fa92fdf946ae57))
- **symbolic:** sample negative values and compare numerators in numeric equation checks (PIE-443) ([5d17d47](https://github.com/pie-framework/math-validation/commit/5d17d47ae9e31cc1ca982e5f8ca893968ff83d1b))
- **symbolic:** skip the numerator comparison for high powers and long expressions (PIE-443) ([a7ca8e1](https://github.com/pie-framework/math-validation/commit/a7ca8e13cefc84ec93ffdc682aa70895e252368a))
- **symbolic:** stop rounding numeric constants to 4 decimals (PIE-905) ([cf5a580](https://github.com/pie-framework/math-validation/commit/cf5a580ac26ddd36fb5c785e007c1e852ab97602))
- **symbolic:** stop scoring unsolvable two-variable equations as equivalent (PIE-443) ([8a7c141](https://github.com/pie-framework/math-validation/commit/8a7c141cc802d5cad39a6382e5c783ee9238ab3f))
- **symbolic:** stop treating large numbers as infinity (PIE-1418) ([2e507b4](https://github.com/pie-framework/math-validation/commit/2e507b4882292de85f07d486d6863861161a3f19))
- **symbolic:** use a relative tolerance with a small floor for numeric comparisons (PIE-905) ([d6b61a9](https://github.com/pie-framework/math-validation/commit/d6b61a9957b1e673fb7617f0e52c6fccccd1967e))
