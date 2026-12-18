# @pie-lib/math-input-mathlive

## 2.0.7

### Patch Changes

- [#826](https://github.com/pie-framework/pie-elements-ng/pull/826) [`de65284`](https://github.com/pie-framework/pie-elements-ng/commit/de65284289a0ffcf29b224b955cee60081c2de50) Thanks [@CarlaCostea](https://github.com/CarlaCostea)! - fix: copy math from the equation editor as bare LaTeX, and paste it into rich text as math (PIE-1815)

- [#835](https://github.com/pie-framework/pie-elements-ng/pull/835) [`26f9685`](https://github.com/pie-framework/pie-elements-ng/commit/26f9685d7009682d119ac9cea80b444d55ddff7c) Thanks [@dependabot](https://github.com/apps/dependabot)! - chore(deps)(deps-dev): bump vite from 8.4.1 to 8.4.2

- [#847](https://github.com/pie-framework/pie-elements-ng/pull/847) [`b7079b5`](https://github.com/pie-framework/pie-elements-ng/commit/b7079b5cb391f508a6b213fd49873302dcd85718) Thanks [@CarlaCostea](https://github.com/CarlaCostea)! - fix(math-input-mathlive): paste a copied response area as its answer (PIE-1829)
- Updated dependencies [[`cd89359`](https://github.com/pie-framework/pie-elements-ng/commit/cd8935934e73f31f095f81eceb59c8ef78844399), [`eccaacc`](https://github.com/pie-framework/pie-elements-ng/commit/eccaacc198076bdcf207c515a9411598a4db7b5c), [`2244e5e`](https://github.com/pie-framework/pie-elements-ng/commit/2244e5e0310b038058ee03cee692d9c1801dfb1b), [`578f698`](https://github.com/pie-framework/pie-elements-ng/commit/578f69881b8b5f8d7d217f4c61408cd81caeb208), [`0857e62`](https://github.com/pie-framework/pie-elements-ng/commit/0857e62c30633323c5b12de9950b08fbfc411921), [`323fd89`](https://github.com/pie-framework/pie-elements-ng/commit/323fd89b79b02baef84cfb342ac7bdab998038dd)]:
  - @pie-lib/render-ui@8.1.3
  - @pie-element/shared-i18n@0.2.2
  - @pie-element/shared-lodash@0.1.8
  - @pie-element/shared-utils@0.1.13

## 2.0.6

### Patch Changes

- [#811](https://github.com/pie-framework/pie-elements-ng/pull/811) [`d7a7ebe`](https://github.com/pie-framework/pie-elements-ng/commit/d7a7ebeaf54b876aeb348b94a9b7633cf15c16dd) Thanks [@CarlaCostea](https://github.com/CarlaCostea)! - fix(math-input-mathlive): score keypad comparison signs like typed ones (PIE-1789)
- Updated dependencies [[`a3d2e87`](https://github.com/pie-framework/pie-elements-ng/commit/a3d2e87497443f43e065859020066898ba4a64ae)]:
  - @pie-element/shared-utils@0.1.12
  - @pie-lib/render-ui@8.1.2

## 2.0.5

### Patch Changes

- [#788](https://github.com/pie-framework/pie-elements-ng/pull/788) [`7228c97`](https://github.com/pie-framework/pie-elements-ng/commit/7228c978694585e87028d91b8b4cb534e7f484aa) Thanks [@chillenious](https://github.com/chillenious)! - chore(deps): replace or drop small, rarely-changing dependencies PIE-1706

- [#795](https://github.com/pie-framework/pie-elements-ng/pull/795) [`b348c14`](https://github.com/pie-framework/pie-elements-ng/commit/b348c1475174935ce8e1b508df5becf6dd7208bc) Thanks [@dependabot](https://github.com/apps/dependabot)! - chore(deps)(deps-dev): bump @vitejs/plugin-react from 6.3.0 to 6.3.1

- [#804](https://github.com/pie-framework/pie-elements-ng/pull/804) [`128794c`](https://github.com/pie-framework/pie-elements-ng/commit/128794cca7e542abe8c882cdc6e1e14f60abad7f) Thanks [@lakatosandrei](https://github.com/lakatosandrei)! - fix(math-templated): reach the keypad by keyboard, in order, fix escape key breaking input [PIE-1652]
- Updated dependencies [[`f24e492`](https://github.com/pie-framework/pie-elements-ng/commit/f24e492aa90741fb1796a1e230bf1efb5c8e61db), [`d339f63`](https://github.com/pie-framework/pie-elements-ng/commit/d339f6314f4f885b5b90acd5418700a7d4f99dca), [`6c06b39`](https://github.com/pie-framework/pie-elements-ng/commit/6c06b392c77aee13c957ff2374b916355ddffbb0), [`ff6db22`](https://github.com/pie-framework/pie-elements-ng/commit/ff6db2279ac11d44fd8b5a701677879d252a7705), [`a76eef9`](https://github.com/pie-framework/pie-elements-ng/commit/a76eef9382b6bfc0ac9a3419047c4fccc6821415), [`928d805`](https://github.com/pie-framework/pie-elements-ng/commit/928d805a7d23eb5eec2b3b03e87aed3d5f0bfee8)]:
  - @pie-element/shared-utils@0.1.11
  - @pie-lib/render-ui@8.1.1
  - @pie-element/shared-i18n@0.2.1

## 2.0.4

### Patch Changes

- [#782](https://github.com/pie-framework/pie-elements-ng/pull/782) [`4f47d41`](https://github.com/pie-framework/pie-elements-ng/commit/4f47d416440b2927892663b19ac49fa1ca2f1b2a) Thanks [@lakatosandrei](https://github.com/lakatosandrei)! - ArrowUp and ArrowDown move the caret between the numerator and the denominator of a fraction typed in an answer block, as they did in MathQuill and do in the authoring editor. That includes an empty numerator or denominator, as typing `/` or the keypad's fraction key leaves it, and a caret in a root or in the limits of a sum or integral inside the fraction. MathLive only moves vertically to another answer block in a read-only field, so in gather mode ArrowUp did nothing there and ArrowDown left the fraction. A matrix typed in an answer block gets ArrowUp and ArrowDown between its rows the same way. In math-inline, ArrowDown no longer moves into the keypad on every press: it moves into the keypad from the bottom of the field, as the keypad instructions now say in every locale, and it still opens the keypad again after Escape. Shift+ArrowDown at the bottom of the field leaves focus there.

- [#760](https://github.com/pie-framework/pie-elements-ng/pull/760) [`c216707`](https://github.com/pie-framework/pie-elements-ng/commit/c216707c763cffb637f925e9e6f2d8477b41da26) Thanks [@dependabot](https://github.com/apps/dependabot)! - chore(deps)(deps-dev): bump the test-dependencies group across 1 directory with 2 updates

- [#768](https://github.com/pie-framework/pie-elements-ng/pull/768) [`4b4f178`](https://github.com/pie-framework/pie-elements-ng/commit/4b4f178222f9a5084a730a0eb3e62d0ca0ed7ede) Thanks [@dependabot](https://github.com/apps/dependabot)! - chore(deps)(deps-dev): bump vite from 8.3.8 to 8.4.0
- Updated dependencies [[`ef6b26b`](https://github.com/pie-framework/pie-elements-ng/commit/ef6b26bb83e82546b681c726d13dcb5f17a9684f), [`9b2d275`](https://github.com/pie-framework/pie-elements-ng/commit/9b2d2750878d15c9b019e2fc910930a2556455b9), [`56f39bd`](https://github.com/pie-framework/pie-elements-ng/commit/56f39bd47f69727607b3a5325118d3a2400d0f9e), [`56c963d`](https://github.com/pie-framework/pie-elements-ng/commit/56c963d145d353528852cb819c21ede17b7f9842), [`51dba27`](https://github.com/pie-framework/pie-elements-ng/commit/51dba27ebfde842d63f1260117f95676c3e94bbe), [`a864e68`](https://github.com/pie-framework/pie-elements-ng/commit/a864e68b6dc6f247e8f467058332b90d07dedddf), [`b10f82c`](https://github.com/pie-framework/pie-elements-ng/commit/b10f82c621fcef62c3c141178d5d3b5ff53c6c55)]:
  - @pie-element/shared-i18n@0.2.0
  - @pie-lib/render-ui@8.1.0
  - @pie-element/shared-lodash@0.1.7

## 2.0.3

### Patch Changes

- [#725](https://github.com/pie-framework/pie-elements-ng/pull/725) [`0179f77`](https://github.com/pie-framework/pie-elements-ng/commit/0179f77af5f5ff71c98cf990ebdca043a64b2000) Thanks [@dependabot](https://github.com/apps/dependabot)! - chore(deps)(deps): bump the test-dependencies group across 1 directory with 3 updates

- [#726](https://github.com/pie-framework/pie-elements-ng/pull/726) [`6251543`](https://github.com/pie-framework/pie-elements-ng/commit/62515439569d6deae0f6ddadab198d122281510f) Thanks [@dependabot](https://github.com/apps/dependabot)! - chore(deps)(deps): bump mathlive from 0.110.0 to 0.111.4

- [#731](https://github.com/pie-framework/pie-elements-ng/pull/731) [`a6fdb77`](https://github.com/pie-framework/pie-elements-ng/commit/a6fdb77fbccdf1f16e0edd988323767982cb86a6) Thanks [@dependabot](https://github.com/apps/dependabot)! - chore(deps)(deps): bump @testing-library/jest-dom from 7.0.1 to 8.0.0
- Updated dependencies [[`b374f1d`](https://github.com/pie-framework/pie-elements-ng/commit/b374f1d429e17ffa530d9a3c42f30c6f04357d7a)]:
  - @pie-element/shared-i18n@0.1.5
  - @pie-element/shared-lodash@0.1.6
  - @pie-lib/render-ui@8.0.10

## 2.0.2

### Patch Changes

- [#718](https://github.com/pie-framework/pie-elements-ng/pull/718) [`32d8334`](https://github.com/pie-framework/pie-elements-ng/commit/32d83340a0939d588bea7ab6297964ac68665821) Thanks [@chillenious](https://github.com/chillenious)! - chore: bump Kit, DaisyUI and Vite, share the IIFE and resolver configs, fix the dev:demo port lock
- Updated dependencies [[`5d5d6ab`](https://github.com/pie-framework/pie-elements-ng/commit/5d5d6abcdf7d12a03700d47d6744b404bd6187d3)]:
  - @pie-element/shared-i18n@0.1.4
  - @pie-element/shared-lodash@0.1.5
  - @pie-lib/render-ui@8.0.9

## 2.0.1

### Patch Changes

- [#629](https://github.com/pie-framework/pie-elements-ng/pull/629) [`b93d1e1`](https://github.com/pie-framework/pie-elements-ng/commit/b93d1e1d4d775938abc5d51df0529d6f7fd88aa3) Thanks [@chillenious](https://github.com/chillenious)! - The show and hide toggles for teacher instructions and rationale carry their own translated labels, so every element that shows them names them the same way in each supported language. Passage labels its region and tabs in all fourteen supported languages. The editor toolbar and the math answer fields name themselves in the item language from their own catalogs; a language that is not yet loaded shows English briefly and switches once it arrives.

- [#704](https://github.com/pie-framework/pie-elements-ng/pull/704) [`fabbfd6`](https://github.com/pie-framework/pie-elements-ng/commit/fabbfd6760a323315d4cb0dacef8cafc4d62fdbb) Thanks [@lakatosandrei](https://github.com/lakatosandrei)! - Keep the first keypad key pressed in a math field. A re-render right after the key landed wrote the field's starting value back over it, so in the editor's math toolbar the first tap after "Insert math" was often lost (PIE-1509).

- [#610](https://github.com/pie-framework/pie-elements-ng/pull/610) [`bcb1514`](https://github.com/pie-framework/pie-elements-ng/commit/bcb15145be9740e5ed5f355a37c9bc0f2d9540e9) Thanks [@PatriciaRomaniuc](https://github.com/PatriciaRomaniuc)! - Keep a steady, visible cursor in the math entry area, and in a math answer block, while a keypad button has keyboard focus, and remove it when focus moves anywhere else. Tab and Shift+Tab in the math entry area now move focus on straight away and leave the cursor where it was, instead of first moving it through the expression to its end; Tab still accepts a suggestion while a latex command is typed.

- [#664](https://github.com/pie-framework/pie-elements-ng/pull/664) [`ca1d678`](https://github.com/pie-framework/pie-elements-ng/commit/ca1d678afbf8e3291f2611de49611cc13276625b) Thanks [@PatriciaRomaniuc](https://github.com/PatriciaRomaniuc)! - Accept typed input while a math keypad button has keyboard focus: letters, digits and symbols go into the math entry area, or the math answer block, at the cursor, as if typed there, and Backspace and Delete delete there; focus stays on the button. Space, Enter, Tab, the arrow keys and Ctrl, Cmd and Alt shortcuts keep their keypad roles.

- [#664](https://github.com/pie-framework/pie-elements-ng/pull/664) [`f2c076c`](https://github.com/pie-framework/pie-elements-ng/commit/f2c076c334457490e07ea3995639998f178140af) Thanks [@PatriciaRomaniuc](https://github.com/PatriciaRomaniuc)! - Turn off MathLive's autocomplete for a latex command typed after `\`, in the math entry area and in answer blocks: no suggestion popover, and no completion shown inline. With a math keypad button focused, a latex command typed after `\` now goes to the field, and Space, Enter or Escape finishes it there instead of pressing the button. Option characters on macOS (π, ≠) typed with a keypad button focused are now sent to the field. In the math toolbar, typing with the "+ Response Area" button focused, or with a keypad button reached through it, now goes to the editor, as it does from the keypad.

- [#671](https://github.com/pie-framework/pie-elements-ng/pull/671) [`63067bb`](https://github.com/pie-framework/pie-elements-ng/commit/63067bbba582453a7c93207838bb0ad4b530f32f) Thanks [@CarlaCostea](https://github.com/CarlaCostea)! - Answers typed in the MathLive editor score again as they did in MathQuill (PIE-1514). MathLive writes a single-digit argument without braces (`\frac12`, `2\frac34`, `\sqrt2`), which the math scorer does not parse, so a correct fraction or root scored 0, and an author's key typed with the fraction key matched nothing else. The editor now stores the braced form MathQuill stored (`\frac{1}{2}`). In Advanced Multi, the complete answer is the expression with the answers in place, as MathQuill gave it (`x=2`), no longer wrapped in `\MathQuillMathField[r1]{2}`, which no key matched.

- [#611](https://github.com/pie-framework/pie-elements-ng/pull/611) [`36adf8d`](https://github.com/pie-framework/pie-elements-ng/commit/36adf8de8c13d0c19ec7af57dd1599fa22e514fc) Thanks [@lakatosandrei](https://github.com/lakatosandrei)! - feat: migrate math-input-mathlive to this repo [PIE-1345]

- [#641](https://github.com/pie-framework/pie-elements-ng/pull/641) [`6b3a398`](https://github.com/pie-framework/pie-elements-ng/commit/6b3a3987fe0b11cc885d75168622ccbfa85d5e44) Thanks [@dependabot](https://github.com/apps/dependabot)! - chore(deps)(deps-dev): bump the test-dependencies group across 1 directory with 2 updates

- [#643](https://github.com/pie-framework/pie-elements-ng/pull/643) [`9db0a48`](https://github.com/pie-framework/pie-elements-ng/commit/9db0a48bd03a2d31bdb805d45258700317b6d8b7) Thanks [@dependabot](https://github.com/apps/dependabot)! - chore(deps)(deps-dev): bump @vitejs/plugin-react from 6.1.2 to 6.2.1

- [#647](https://github.com/pie-framework/pie-elements-ng/pull/647) [`7d3a323`](https://github.com/pie-framework/pie-elements-ng/commit/7d3a32301eb3393937961919256da39e57e8104f) Thanks [@dependabot](https://github.com/apps/dependabot)! - chore(deps)(deps-dev): bump vite from 8.3.5 to 8.3.6

- [#655](https://github.com/pie-framework/pie-elements-ng/pull/655) [`174a4b8`](https://github.com/pie-framework/pie-elements-ng/commit/174a4b8c7273efcf8da799eccc7cf8577bcf062e) Thanks [@chillenious](https://github.com/chillenious)! - build: ship third-party license notices in every bundling package

- [#656](https://github.com/pie-framework/pie-elements-ng/pull/656) [`ab1c731`](https://github.com/pie-framework/pie-elements-ng/commit/ab1c7310a6129afbbcfff49d9055ad726e2b9356) Thanks [@chillenious](https://github.com/chillenious)! - fix(packaging): ship the MIT LICENSE in every publishable package

- [#670](https://github.com/pie-framework/pie-elements-ng/pull/670) [`64b779e`](https://github.com/pie-framework/pie-elements-ng/commit/64b779e23cd4fb04b9be44e22e60135a84bd0f11) Thanks [@chillenious](https://github.com/chillenious)! - Exports `deepActiveElement`, which returns the focused element, looking through shadow roots. math-inline's `focusFirstInput()` uses it (PIE-1503).

- [#684](https://github.com/pie-framework/pie-elements-ng/pull/684) [`e729ead`](https://github.com/pie-framework/pie-elements-ng/commit/e729eadca70c1057ca896f84e5033d72a1fbdcff) Thanks [@dependabot](https://github.com/apps/dependabot)! - chore(deps)(deps-dev): bump @vitejs/plugin-react from 6.2.1 to 6.3.0
- Updated dependencies [[`dda73a6`](https://github.com/pie-framework/pie-elements-ng/commit/dda73a6124deccb371b9b93ab9c515495e1e7f35), [`c16bda2`](https://github.com/pie-framework/pie-elements-ng/commit/c16bda219ae96974e60e6e747809b1481c01bee8), [`c9ddebe`](https://github.com/pie-framework/pie-elements-ng/commit/c9ddebe12ab58d1d1c98a27f09aeca7005464253), [`b93d1e1`](https://github.com/pie-framework/pie-elements-ng/commit/b93d1e1d4d775938abc5d51df0529d6f7fd88aa3), [`5be734a`](https://github.com/pie-framework/pie-elements-ng/commit/5be734ab5041b69fe3b2b0f984fcb7ea00ebb428), [`3d364e6`](https://github.com/pie-framework/pie-elements-ng/commit/3d364e651386bd5ec5c03c0cbac9800dbed51ea8), [`6ac2b66`](https://github.com/pie-framework/pie-elements-ng/commit/6ac2b6616b4c49333cf0aee02d08d89b453a73cd), [`5479c19`](https://github.com/pie-framework/pie-elements-ng/commit/5479c19523118e69286e8dc8d142eb183edbdf2b), [`b0cf3ee`](https://github.com/pie-framework/pie-elements-ng/commit/b0cf3ee97bb6bce681b4aa080e5e613d49b0d9b5), [`2867c08`](https://github.com/pie-framework/pie-elements-ng/commit/2867c082419e42a211067959be12d8e310403e2e), [`ba356b8`](https://github.com/pie-framework/pie-elements-ng/commit/ba356b834b71ac81b5d54d856f3af35b4c5dd3e9), [`ba9faca`](https://github.com/pie-framework/pie-elements-ng/commit/ba9facaa40cce2266b5357e137f83108101f346d), [`1f9a93f`](https://github.com/pie-framework/pie-elements-ng/commit/1f9a93f3e43c01c1c30fc811152b87a601888fa3), [`5314efa`](https://github.com/pie-framework/pie-elements-ng/commit/5314efacd01cac72358aceaaf157ed60d7c511f0), [`37be6b8`](https://github.com/pie-framework/pie-elements-ng/commit/37be6b84f1a50dcf53f6df9dccce05fd58d54c60), [`d18d9e7`](https://github.com/pie-framework/pie-elements-ng/commit/d18d9e72bb88dc5911cbbd3dab7d314682536961), [`3317723`](https://github.com/pie-framework/pie-elements-ng/commit/33177237243a29f4bfb8956a9c4fdab336b4a353), [`db48dfd`](https://github.com/pie-framework/pie-elements-ng/commit/db48dfd851ae4385d068a9f94cc092bdd05833d3), [`f408704`](https://github.com/pie-framework/pie-elements-ng/commit/f40870446d77da573bc46584f5ffaf497d255688), [`f6e8801`](https://github.com/pie-framework/pie-elements-ng/commit/f6e880189215966f224b93da5072cfa1e8d1b839), [`358b96e`](https://github.com/pie-framework/pie-elements-ng/commit/358b96e396a55e00376733625580295905295820), [`82a155d`](https://github.com/pie-framework/pie-elements-ng/commit/82a155d26339a2830b706e154cc11360955f8c77), [`4689dfa`](https://github.com/pie-framework/pie-elements-ng/commit/4689dfac1e9d83296c77ef001eabfac58ef62d16), [`d895fde`](https://github.com/pie-framework/pie-elements-ng/commit/d895fdeb39499be8bfff64d7e6f26e647959e948), [`38838ba`](https://github.com/pie-framework/pie-elements-ng/commit/38838bae2b474a1cb629b6d47022c4b64b740850)]:
  - @pie-element/shared-i18n@0.1.3
  - @pie-lib/render-ui@8.0.8
  - @pie-element/shared-lodash@0.1.4
