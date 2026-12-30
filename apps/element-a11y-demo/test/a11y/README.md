# PIE Element Axe Accessibility Scenarios

This suite mounts dedicated WCAG 2.2 AA-oriented accessibility scenarios under `/a11y`.
Each scenario describes the specific concern it exercises, the WCAG criteria it maps to,
and the automated checks that can be run safely in Playwright.

## Run

```bash
bun run test:a11y
```

Useful filters:

```bash
A11Y_ELEMENT=multiple-choice bun run test:a11y
A11Y_ELEMENT=multiple-choice A11Y_SCENARIO=single-select-radio-group bun run test:a11y
A11Y_CONCERN=keyboard-focus bun run test:a11y
A11Y_MAX_TARGETS=10 bun run test:a11y
```

Each scenario runs in four projects, one per set of media settings: `chromium` (browser
defaults), `reduced-motion`, `forced-colors-light` and `forced-colors-dark`. Pick some with
`--project`:

```bash
bun run test:a11y --project=chromium
bun run test:a11y --project=forced-colors-light --project=forced-colors-dark
```

[Scan Projects](../../../../docs/a11y/TRACKING.md#scan-projects) states what each one checks. Read
its settings from `testInfo.project.use` in a spec, not from the project's name.

The broad demo-shadow inventory remains available as an explicit baseline:

```bash
bun run test:a11y:inventory
A11Y_SUITE=inventory A11Y_ELEMENT=multiple-choice bun run test:a11y
```

The inventory runs in the `chromium` project only.

The Playwright config starts the demo app automatically. If you already have the demo running, set `PIE_A11Y_EXTERNAL_SERVER=1`.

## Reports

Each project writes its reports to `apps/element-a11y-demo/test-results/a11y/<project>/`:

- `axe-a11y-scenarios-report.json`: machine-readable scenario coverage and findings.
- `axe-a11y-scenarios-report.md`: human-readable scenario summary grouped by element and concern.
- `axe-a11y-report.json`: stable machine-readable inventory and findings.
- `axe-a11y-report.md`: human-readable summary grouped by element and finding.
- `screenshots/<element>--<scenario>.png`: one image per scenario, in the forced-colours projects.

Playwright's HTML report covers every project of a run, screenshots included. It is written to
`playwright-a11y-report/scenarios/` or `playwright-a11y-report/inventory/`, and each run replaces
the previous one there; `A11Y_PLAYWRIGHT_REPORT_DIR` names another directory.

When a run is started from the local demo UI, reports are written under
`apps/element-a11y-demo/test-results/a11y/runs/<run-id>/` and linked directly from the page
that started the run. The primary UI link opens a formatted Svelte report with a tab per
project; raw JSON, Markdown, and Playwright HTML links remain available from that report page.

The suite records Axe violations and scenario-check failures but does not assert on them yet.
Set `A11Y_ENFORCE=1` to make curated scenario findings fail locally when experimenting
with future gating.

Each finding includes:

- Element, scenario, purpose, WCAG criteria, concern tags, mode, role, and repro route.
- Axe rule ID, impact, help URL, tags, selector target, and HTML context.
- Scenario check failures for keyboard reachability, accessible names, target sizing, or
  status-message presence when those checks apply.
- Suggested Jira title for follow-up remediation work.

`interactive-control-name` reads each control's name from Chrome's accessibility tree, so every
source the accessible-name computation allows counts, an image's `alt` inside the control among
them, and text inside `aria-hidden` does not. A focusable element with no role is a `generic`,
which takes no name from its content, so it fails unless it is labelled. The check skips a control
that is `aria-hidden` or `inert`, or sits inside an element that is: it is outside the
accessibility tree, as MUI Select's native input is. `control-names.spec.ts` covers these rules.
`media-alternative` passes an svg nested in another svg when an svg around it is named or
hidden, or when it has no role and holds text, which Chrome exposes as a generic container
whose text is read; @visx/text renders one around every tick label. A nested svg with an
image role still needs a name.
`target-size` skips elements clipped to nothing, such as hotspot's keyboard focus proxies:
they take no pointer input, so the size of what they stand for is a manual check. It also
skips `display: inline` targets, such as select-text's tokens, which the inline exception of
WCAG 2.5.8 covers.
`math-alternative` evaluates each formula once, at its outermost MathJax or MathLive node,
and counts only text that assistive technology reads. Math hidden from assistive technology is
skipped: the math input's static math hides its glyphs and exposes MathML beside them.
`reduced-motion` runs on every scenario of the `reduced-motion` project, so the catalog does not
list it. `motion.spec.ts` covers its rules.
`keyboard-tab-reach` counts focus inside an open shadow root, such as the math input's keyboard
input, as inside the scan subject.
`keyboard-tab-reach` is left off the drawing-response, extended-text-entry, likert, math-inline
and matrix evaluate scenarios: their evaluate views disable every control and render no other tab
stop. math-inline shows its show-correct-answer toggle only for a wrong answer, and its sample's
answer is empty.
Other evaluate scenarios keep it, because they render a show-correct-answer toggle, a Collapsible or another
enabled control. Rubric and complex-rubric scenarios run as instructor: for their simple-rubric
samples, the controllers return an empty model to students.

## A11y Mount

Open `/a11y` in the demo app to browse the curated scenario suite. Individual scan routes look like:

```text
/a11y/<element>/scan?scenario=<scenario-id>
```

Open `/a11y/inventory` to browse the broad demo baseline. Inventory scan routes remain:

```text
/a11y/<element>/scan?demo=<demo-id>&mode=gather
/a11y/<element>/scan?demo=<demo-id>&mode=evaluate
```

These routes intentionally avoid the normal demo chrome so Axe scans focus on the mounted assessment element. Scans load elements through the ESM player, inside the `<pie-theme>`, `data-pie-content` root and `components.css` that pie-players gives them.

A scan starts once the element has rendered: after the player's `load-complete`, the route waits
for text, a control or a media node in the mounted element, for its images to load, and for
250 ms without DOM changes, and only then sets `data-a11y-ready`. An element that renders
nothing within 15 s sets `data-a11y-render="not-rendered"`; the suite records that scenario as
a harness error whose message starts with "Not rendered", and scans nothing.

In local dev mode, `/a11y` includes a “Run full a11y suite” control. Individual scan
pages include controls to run just that scenario or all scenarios for the element. These
controls call dev-only SvelteKit endpoints that spawn the same Playwright commands used
above. They are intentionally unavailable outside local dev mode.

## CI

The `A11y Scenarios` GitHub workflow is **non-blocking**: the job uses
`continue-on-error: true`, so Axe findings never fail a check. What runs depends on the
trigger:

- **Every pull request** to `master`/`develop` runs the curated **scenarios only**, in the
  `chromium` and `reduced-motion` projects (fast per-PR feedback).
- **Release PRs into `master`** (e.g. a `develop` -> `master` PR) and **manual
  `workflow_dispatch`** additionally run the scenarios in the two **forced-colours projects**
  and the broad **inventory baseline** — the full release-boundary sweep. Both steps are
  skipped on regular PRs into `develop`.

In every case it then:

- writes each project's Markdown summary to the GitHub Actions **job step summary**, so violations
  are readable directly on the workflow run page without downloading anything, and
- uploads the JSON, Markdown, and Playwright HTML reports as the `axe-a11y-reports`
  artifact (30-day retention) for full detail — selectors, DOM context, suggested
  Jira titles, and the forced-colours screenshots.

The workflow honors the shared `[skip-heavy-ci]` PR label/title (and skips
`changeset-release/*` branches), the same escape hatch used by `ci.yml`.

Do not make it a required build/deploy gate until scenario findings and the inventory
baseline have been triaged. To promote toward blocking, run the suite with
`A11Y_ENFORCE=1` so curated scenario findings fail.
