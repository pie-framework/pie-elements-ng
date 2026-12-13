# Real-device testing

The element-demo `touch` projects emulate a tablet in desktop Chromium. That
emulation shows whether a finger drives an element at all, but not how iOS
Safari or a real Android browser handles the gesture. A test tagged
`@real-device` also runs on the physical tablets BrowserStack hosts. This page
holds the rules for that tag. The device list lives in the root
[`browserstack.yml`](../browserstack.yml), and the runner lives in
[`scripts/run-browserstack.mjs`](../scripts/run-browserstack.mjs). pie-players
runs the same setup for its section player.

## What earns the tag

A touch test is tagged when its result depends on the device: Safari's or
Chrome's own touch handling, gesture recognition, tooltips that open on a touch,
and the on-screen keypad. A parametrised spec tags single cases with a
`realDevice` flag in its case list, through `realDeviceTag` in
`apps/element-demo/test/e2e/touch-helpers.ts`. Tag one representative case: every
tagged case costs a session on every device.

The tagged test still runs in its local Playwright projects, so it has to pass
there too.

## What a tagged test may use

BrowserStack drives iOS Safari through its own bridge, which supports less of
Playwright than a local browser does. A tagged test:

- uses the one page the fixture gives it. iOS allows one browser context per
  session, so a `test.use` of a context option such as `viewport` opens a second
  one and fails.
- uses no `page.addInitScript`, which ends an iOS session before the navigation.
  It installs page hooks with `page.evaluate` after the page loads, as
  `tap-elements.touch.spec.ts` counts session changes.
- listens for no requests beyond navigations, because `page.on('request')` fires
  only for those on iOS.
- does not wait for `networkidle`, which iPadOS can miss on a rendered page.
  `openDeliverRoute` skips it on BrowserStack and waits for the player instead.

`touchTap` sends a tap through `page.touchscreen` in WebKit and through CDP in
Chromium. The long-press, double-tap and drag helpers need CDP, so a test using
them skips when `supportsTrustedTouch` is false. On BrowserStack, the iPad skips
it and the Android tablet runs it, because Chrome on Android is driven over CDP.
The SDK opens the Android context through Playwright's `_android` API, which
gives it no `Browser` and no `hasTouch`, so `supportsTrustedTouch` reads the
engine from the user agent there, and `page.touchscreen` does not work on it.

On the iOS devices a tap is scripted: `page.touchscreen.tap` arrives as an
untrusted `touchstart` and `touchend`, then mouse events and a `click`, with no
pointer events, and the browser moves no focus. A `click` operates a choice, so
the multiple-choice tap test runs there. An element that acts on pointer events
(the hotspot stage) or on the focus a tap moves (the math keypad) does not
respond, so those tests skip on BrowserStack through `tapsAreSynthetic` and run
on the Android tablet, whose taps are trusted. Their failures there say nothing
about iPads, whose taps are trusted too. `scripts/run-browserstack.mjs` sets
`PIE_BROWSERSTACK=1` for the check.

A drag grabs a handle where a finger can take it. Charting's handle is clipped
to its top half, so its box centre is the edge of its hit area, and a touch there
lands on the bar on the Galaxy Tab: the case sets `grab` to take it 10px higher.

## Runs and session budget

The [BrowserStack workflow](../.github/workflows/browserstack.yml) runs nightly on
`develop` at 04:00 UTC, on demand, and on a pull request labelled `browserstack`.
It is not a required check, and forks get no secrets, so it skips their pull
requests.

The SDK keeps one session per worker, and iOS allows one context per session, so
the runner starts one worker per test and platform, with retries off: a retry
could land on a worker whose session is spent. Every tagged test therefore costs
one session per platform. The account runs five sessions at once and queues the
rest. It is shared with pie-players, whose nightly run is at 03:00 UTC. The
runner refuses to start when the tagged tests outnumber `parallelsPerPlatform`.

The SDK replaces the Playwright config's projects with one per platform and drops
their `grep`. That is why the runner passes `--grep @real-device` itself.

The SDK loads Playwright from the root `node_modules/playwright`, and Bun's
isolated linker links only declared packages there, so the root `package.json`
declares `playwright` beside `@playwright/test`. Without it the SDK logs
`playwright/lib/common/index.js doesn't exist` and hangs until the job's
45-minute timeout.

## Running locally

Build the workspace as for the other e2e runs (`bun run --cwd apps/element-demo
generate-imports && bun run build`). Then set `BROWSERSTACK_USERNAME` and
`BROWSERSTACK_ACCESS_KEY` in the environment and run:

```bash
bun run test:e2e:browserstack
```

The script starts the demo's Vite server on `bs-local.com`, a name that resolves
to 127.0.0.1. iOS Safari reaches BrowserStack Local only under that name. A
server already running on port 5222 answers only `localhost`, so the run starts
its own. The navigation timeout rises to 60s, because the device loads the dev
server's modules through the tunnel. Results appear in the BrowserStack Automate
dashboard under the `pie-elements-ng` project.

The SDK writes its logs to `log/`, which is ignored by git. When the tunnel fails
to start, those logs contain the access key in plain text. Delete them, and never
attach or paste them. For the same reason, the workflow uploads only Playwright's
`test-results`.
