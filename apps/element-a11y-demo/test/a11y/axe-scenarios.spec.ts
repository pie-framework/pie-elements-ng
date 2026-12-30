import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page, type TestInfo } from '@playwright/test';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { stripVTControlCharacters } from 'node:util';
import { getAllA11yScenarios } from '../../src/lib/a11y/scenarios/catalog';
import type {
  A11yAutomatedCheck,
  A11yConcern,
  A11yScenarioDefinition,
} from '../../src/lib/a11y/scenarios/types';
import { ELEMENT_REGISTRY, type ElementMetadata } from '../../src/lib/elements/registry';
import { waitForMathRendering } from '../e2e/test-helpers';
import { findUnnamedControls } from './control-names';
import { findMotion } from './motion';
import { projectReportDir } from './report-dir';
import { waitForRenderedScanSubject } from './scan-readiness';

type ScanStatus = 'passed' | 'findings' | 'error';
type CheckStatus = 'passed' | 'failed' | 'skipped';

type AxeNodeSummary = {
  target: string[];
  html: string;
  failureSummary?: string;
};

type AxeViolationSummary = {
  id: string;
  impact?: string;
  help: string;
  helpUrl: string;
  tags: string[];
  nodes: AxeNodeSummary[];
  suggestedJiraTitle: string;
};

type RawAxeViolation = {
  id: string;
  impact?: string;
  help: string;
  helpUrl: string;
  tags: string[];
  nodes: AxeNodeSummary[];
};

type ScanTarget = {
  element: ElementMetadata;
  scenario: A11yScenarioDefinition;
  route: string;
};

type CheckResult = {
  check: A11yAutomatedCheck | 'reduced-motion' | 'screenshot';
  status: CheckStatus;
  message: string;
  details?: string[];
};

type ScanRecord = ScanTarget & {
  status: ScanStatus;
  durationMs: number;
  violationCount: number;
  violations: AxeViolationSummary[];
  checks: CheckResult[];
  error?: string;
  consoleErrors: string[];
};

const records: ScanRecord[] = [];

const elementFilter = process.env.A11Y_ELEMENT?.trim();
const scenarioFilter = process.env.A11Y_SCENARIO?.trim();
const concernFilter = process.env.A11Y_CONCERN?.trim() as A11yConcern | undefined;
const maxTargets = Number.parseInt(process.env.A11Y_MAX_TARGETS || '', 10);
const enforce = process.env.A11Y_ENFORCE === '1';
const runScenarioSuite = process.env.A11Y_SUITE !== 'inventory';

function isForcedColorsRun(testInfo: TestInfo): boolean {
  return testInfo.project.use.forcedColors === 'active';
}

function isReducedMotionRun(testInfo: TestInfo): boolean {
  return testInfo.project.use.reducedMotion === 'reduce';
}

function screenshotDir(testInfo: TestInfo): string {
  return resolve(projectReportDir(testInfo), 'screenshots');
}

function buildRoute(elementName: string, scenarioId: string): string {
  const params = new URLSearchParams({ scenario: scenarioId });
  return `/a11y/${elementName}/scan?${params.toString()}`;
}

function buildTargets(): ScanTarget[] {
  const scenarios = getAllA11yScenarios().filter((scenario) => {
    if (elementFilter && scenario.element !== elementFilter) {
      return false;
    }
    if (scenarioFilter && scenario.id !== scenarioFilter) {
      return false;
    }
    if (concernFilter && !scenario.concerns.includes(concernFilter)) {
      return false;
    }
    return true;
  });

  const targets = scenarios.flatMap((scenario) => {
    const element = ELEMENT_REGISTRY.find((entry) => entry.name === scenario.element);
    return element ? [{ element, scenario, route: buildRoute(element.name, scenario.id) }] : [];
  });

  return Number.isFinite(maxTargets) && maxTargets > 0 ? targets.slice(0, maxTargets) : targets;
}

function summarizeViolation(
  elementName: string,
  scenario: A11yScenarioDefinition,
  violation: RawAxeViolation
): AxeViolationSummary {
  const criterion = scenario.wcagCriteria[0] ?? 'wcag';
  return {
    id: violation.id,
    impact: violation.impact,
    help: violation.help,
    helpUrl: violation.helpUrl,
    tags: violation.tags,
    nodes: violation.nodes.map((node) => ({
      target: node.target,
      html: node.html,
      failureSummary: node.failureSummary,
    })),
    suggestedJiraTitle: `[a11y][${elementName}][${criterion}] ${scenario.title}`,
  };
}

/**
 * The audit input for forced colours, which axe does not judge. It goes to the project's report
 * directory under the scenario's name, and to the Playwright report as an attachment.
 *
 * Content behind a "Show ..." button, such as a rubric or a rationale, is opened for the image and
 * closed again, so the checks read the page every other project reads. A failure is reported as a
 * failed check, because throwing would discard the rest of the scan.
 */
async function attachScreenshot(
  page: Page,
  target: ScanTarget,
  testInfo: TestInfo
): Promise<CheckResult> {
  const name = `${target.element.name}--${target.scenario.id}.png`;
  const path = resolve(screenshotDir(testInfo), name);
  const subject = page.locator('[data-testid="a11y-scan-subject"]');
  // Handles, because the button's name changes to "Hide ..." once it is open.
  const toggles = await subject
    .getByRole('button', { name: /^show /i, expanded: false })
    .elementHandles();
  const clickToggles = async () => {
    for (const toggle of toggles) {
      // A dispatched click leaves no hover or focus style in the image.
      await toggle.dispatchEvent('click');
    }
    if (toggles.length > 0) {
      await waitForMathRendering(page);
    }
  };

  try {
    await clickToggles();
    await subject.screenshot({ path, animations: 'disabled' });
    await testInfo.attach(name, { path, contentType: 'image/png' });
    return { check: 'screenshot', status: 'passed', message: `Screenshot attached: ${name}` };
  } catch (err) {
    return {
      check: 'screenshot',
      status: 'failed',
      message: 'No screenshot was taken, so forced colours are unreviewed for this scenario',
      details: [stripVTControlCharacters(err instanceof Error ? err.message : String(err))],
    };
  } finally {
    await clickToggles();
  }
}

async function runAxeScan(page: Page, target: ScanTarget, testInfo: TestInfo): Promise<ScanRecord> {
  const started = Date.now();
  const consoleErrors: string[] = [];
  // Outside the `try`, so an error record keeps the results the project's own checks reached.
  const projectChecks: CheckResult[] = [];
  const onConsole = (message: { type: () => string; text: () => string }) => {
    if (message.type() === 'error') {
      consoleErrors.push(message.text());
    }
  };

  page.on('console', onConsole);

  try {
    await page.goto(target.route);
    await page.waitForLoadState('domcontentloaded');
    await waitForRenderedScanSubject(page);
    await waitForMathRendering(page);

    // Ahead of the scenario's checks, which move focus.
    if (isForcedColorsRun(testInfo)) {
      projectChecks.push(await attachScreenshot(page, target, testInfo));
    }
    if (isReducedMotionRun(testInfo)) {
      projectChecks.push(await checkReducedMotion(page));
    }

    const axe = new AxeBuilder({ page })
      .include('[data-testid="a11y-scan-subject"]')
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']);
    // Under forced colours the palette is the user's, so its contrast is no finding of ours.
    if (isForcedColorsRun(testInfo)) {
      axe.disableRules(['color-contrast']);
    }
    const results = await axe.analyze();

    const violations = (results.violations as RawAxeViolation[]).map((violation) =>
      summarizeViolation(target.element.name, target.scenario, violation)
    );
    const checks = [...projectChecks, ...(await runScenarioChecks(page, target.scenario))];
    const failedChecks = checks.filter((check) => check.status === 'failed');

    if (violations.length > 0) {
      testInfo.annotations.push({
        type: 'a11y',
        description: `${violations.length} Axe violation(s) recorded in report`,
      });
    }
    if (failedChecks.length > 0) {
      testInfo.annotations.push({
        type: 'a11y-check',
        description: `${failedChecks.length} scenario check failure(s) recorded in report`,
      });
    }

    return {
      ...target,
      status: violations.length > 0 || failedChecks.length > 0 ? 'findings' : 'passed',
      durationMs: Date.now() - started,
      violationCount: violations.length,
      violations,
      checks,
      consoleErrors,
    };
  } catch (err) {
    return {
      ...target,
      status: 'error',
      durationMs: Date.now() - started,
      violationCount: 0,
      violations: [],
      checks: projectChecks,
      error: err instanceof Error ? err.message : String(err),
      consoleErrors,
    };
  } finally {
    page.off('console', onConsole);
  }
}

async function runScenarioChecks(
  page: Page,
  scenario: A11yScenarioDefinition
): Promise<CheckResult[]> {
  const checks = scenario.automatedChecks.filter((check) => check !== 'axe');
  const results: CheckResult[] = [];

  for (const check of checks) {
    if (check === 'group-label') {
      results.push(await checkGroupLabels(page));
    } else if (check === 'interactive-control-name') {
      results.push(await checkInteractiveControlNames(page));
    } else if (check === 'keyboard-tab-reach') {
      results.push(await checkKeyboardTabReach(page));
    } else if (check === 'math-alternative') {
      results.push(await checkMathAlternatives(page));
    } else if (check === 'media-alternative') {
      results.push(await checkMediaAlternatives(page));
    } else if (check === 'target-size') {
      results.push(await checkTargetSize(page));
    } else if (check === 'status-message') {
      results.push(await checkStatusMessage(page));
    }
  }

  return results;
}

async function checkReducedMotion(page: Page): Promise<CheckResult> {
  const details = await findMotion(page, '[data-testid="a11y-scan-subject"]');

  return {
    check: 'reduced-motion',
    status: details.length > 0 ? 'failed' : 'passed',
    message:
      details.length > 0
        ? `${details.length} element(s) or pseudo-element(s) keep a transition or animation with reduce motion on`
        : 'No element keeps a transition or animation with reduce motion on',
    details,
  };
}

async function checkGroupLabels(page: Page): Promise<CheckResult> {
  const details = await page.locator('[data-testid="a11y-scan-subject"]').evaluate((subject) => {
    const groupSelector = [
      'fieldset',
      '[role="group"]',
      '[role="radiogroup"]',
      '[role="listbox"]',
      '[role="grid"]',
      '[role="table"]',
    ].join(',');

    function isVisible(element: Element) {
      const rect = element.getBoundingClientRect();
      const style = window.getComputedStyle(element);
      return (
        rect.width > 0 &&
        rect.height > 0 &&
        style.visibility !== 'hidden' &&
        style.display !== 'none'
      );
    }

    function textFromIdRefs(ids: string | null) {
      if (!ids) {
        return '';
      }
      return ids
        .split(/\s+/)
        .map((id) => document.getElementById(id)?.textContent?.trim() ?? '')
        .filter(Boolean)
        .join(' ');
    }

    function groupName(element: Element) {
      if (element instanceof HTMLFieldSetElement) {
        const legend = element.querySelector('legend')?.textContent?.trim();
        if (legend) {
          return legend;
        }
      }

      return (
        element.getAttribute('aria-label')?.trim() ||
        textFromIdRefs(element.getAttribute('aria-labelledby')) ||
        element.getAttribute('title')?.trim() ||
        ''
      );
    }

    return [...subject.querySelectorAll(groupSelector)]
      .filter(isVisible)
      .filter((element) => !groupName(element))
      .slice(0, 10)
      .map((element) => element.outerHTML.slice(0, 300));
  });

  return {
    check: 'group-label',
    status: details.length > 0 ? 'failed' : 'passed',
    message:
      details.length > 0
        ? `${details.length} visible group(s) appear to lack a programmatic label`
        : 'Visible fieldsets and ARIA groups have label signals',
    details,
  };
}

async function checkInteractiveControlNames(page: Page): Promise<CheckResult> {
  const details = await findUnnamedControls(page, '[data-testid="a11y-scan-subject"]');

  return {
    check: 'interactive-control-name',
    status: details.length > 0 ? 'failed' : 'passed',
    message:
      details.length > 0
        ? `${details.length} visible interactive control(s) lack an accessible name`
        : 'Visible interactive controls have accessible names',
    details,
  };
}

async function checkKeyboardTabReach(page: Page): Promise<CheckResult> {
  await page.locator('[data-testid="a11y-scan-subject"]').evaluate((subject) => {
    if (subject instanceof HTMLElement) {
      subject.setAttribute('tabindex', '-1');
      subject.focus();
    }
  });

  let reached = false;
  for (let index = 0; index < 30; index += 1) {
    await page.keyboard.press('Tab');
    reached = await page.evaluate(() => {
      const subject = document.querySelector('[data-testid="a11y-scan-subject"]');
      let active = document.activeElement;

      while (active?.shadowRoot?.activeElement) {
        active = active.shadowRoot.activeElement;
      }

      // `contains` stops at a shadow root, and the focused element can be inside one (the math
      // input's keyboard input is): walk up through shadow hosts instead.
      for (
        let node: Node | null = active;
        node;
        node = node.parentNode ?? (node as ShadowRoot).host ?? null
      ) {
        if (node === subject) {
          return true;
        }
      }

      return false;
    });
    if (reached) {
      break;
    }
  }

  return {
    check: 'keyboard-tab-reach',
    status: reached ? 'passed' : 'failed',
    message: reached
      ? 'Tab navigation reached an interactive target inside the scan subject'
      : 'Tab navigation did not reach the scan subject within 30 steps',
  };
}

async function checkMathAlternatives(page: Page): Promise<CheckResult> {
  const result = await page.locator('[data-testid="a11y-scan-subject"]').evaluate((subject) => {
    // `math-field` is the math input's editable field, and `.ML__latex` its static math, both
    // MathLive's, which it renders in place of MathJax.
    const mathSelector = [
      'math',
      '.MathJax',
      'math-field',
      '.ML__latex',
      '[data-latex]',
      '[data-math]',
    ].join(',');

    function isVisible(element: Element) {
      const rect = element.getBoundingClientRect();
      const style = window.getComputedStyle(element);
      return (
        rect.width > 0 &&
        rect.height > 0 &&
        style.visibility !== 'hidden' &&
        style.display !== 'none'
      );
    }

    function textFromIdRefs(ids: string | null) {
      if (!ids) {
        return '';
      }
      return ids
        .split(/\s+/)
        .map((id) => document.getElementById(id)?.textContent?.trim() ?? '')
        .filter(Boolean)
        .join(' ');
    }

    // Text assistive technology reads: aria-hidden subtrees and zero-width characters carry none.
    function exposedText(element: Element) {
      const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
      let text = '';
      for (let node = walker.nextNode(); node; node = walker.nextNode()) {
        if (!node.parentElement?.closest('[aria-hidden="true"]')) {
          text += node.textContent ?? '';
        }
      }
      return text.replace(/[\u200B-\u200D\uFEFF]/g, '').trim();
    }

    // A formula is evaluated once, at its outermost node: MathJax's assistive `math` belongs to
    // the formula around it. Math hidden from assistive technology is not evaluated: its
    // alternative is exposed beside it (the math input's static math hides its glyphs behind
    // MathML).
    const mathNodes = [...subject.querySelectorAll(mathSelector)]
      .filter((element) => !element.parentElement?.closest(mathSelector))
      .filter((element) => !element.closest('[aria-hidden="true"]'))
      .filter(isVisible);
    const missing = mathNodes
      .filter((element) => {
        const hasAccessibleName =
          !!element.getAttribute('aria-label')?.trim() ||
          !!textFromIdRefs(element.getAttribute('aria-labelledby'));
        const hasNativeAlternative = !!element.querySelector('annotation, annotation-xml, title');
        const hasText = !!exposedText(element);
        return !hasAccessibleName && !hasNativeAlternative && !hasText;
      })
      .slice(0, 10)
      .map((element) => element.outerHTML.slice(0, 300));

    return { count: mathNodes.length, missing };
  });

  return {
    check: 'math-alternative',
    status: result.count === 0 || result.missing.length > 0 ? 'failed' : 'passed',
    message:
      result.count === 0
        ? 'No rendered math nodes were found for this math-alternative scenario'
        : result.missing.length > 0
          ? `${result.missing.length} rendered math node(s) appear to lack a text alternative`
          : 'Rendered math nodes expose text or accessible-name signals',
    details: result.missing,
  };
}

async function checkMediaAlternatives(page: Page): Promise<CheckResult> {
  const details = await page.locator('[data-testid="a11y-scan-subject"]').evaluate((subject) => {
    function isVisible(element: Element) {
      const rect = element.getBoundingClientRect();
      const style = window.getComputedStyle(element);
      return (
        rect.width > 0 &&
        rect.height > 0 &&
        style.visibility !== 'hidden' &&
        style.display !== 'none'
      );
    }

    function textFromIdRefs(ids: string | null) {
      if (!ids) {
        return '';
      }
      return ids
        .split(/\s+/)
        .map((id) => document.getElementById(id)?.textContent?.trim() ?? '')
        .filter(Boolean)
        .join(' ');
    }

    /** An svg's `<title>` names it only as a direct child. */
    function hasAccessibleName(element: Element) {
      return (
        !!element.getAttribute('aria-label')?.trim() ||
        !!textFromIdRefs(element.getAttribute('aria-labelledby')) ||
        !!element.querySelector(':scope > title')?.textContent?.trim()
      );
    }

    function hasNameOrDecorativeRole(element: Element) {
      return (
        element.getAttribute('aria-hidden') === 'true' ||
        element.getAttribute('role') === 'presentation' ||
        element.getAttribute('role') === 'none' ||
        hasAccessibleName(element)
      );
    }

    const imageRoles = ['img', 'image', 'graphics-document', 'graphics-symbol'];

    /**
     * A nested svg needs no alternative of its own when an svg around it is hidden or named, or
     * when it has no role and holds text: Chrome then exposes it as a generic container whose
     * text is read, which is what @visx/text renders around every tick label. A nested svg with
     * an image role still needs a name, unless an svg around it is hidden.
     */
    function isCoveredNestedSvg(graphic: Element) {
      const ancestors: Element[] = [];
      for (
        let svg = graphic.parentElement?.closest('svg');
        svg;
        svg = svg.parentElement?.closest('svg')
      ) {
        ancestors.push(svg);
      }
      if (ancestors.length === 0) {
        return false;
      }
      if (ancestors.some((svg) => svg.getAttribute('aria-hidden') === 'true')) {
        return true;
      }
      const role = graphic.getAttribute('role');
      if (role && imageRoles.includes(role)) {
        return false;
      }
      return ancestors.some(hasAccessibleName) || (!role && !!graphic.textContent?.trim());
    }

    const missing: string[] = [];

    for (const image of [...subject.querySelectorAll('img')].filter(isVisible)) {
      if (image.getAttribute('alt') === null && !hasNameOrDecorativeRole(image)) {
        missing.push(image.outerHTML.slice(0, 300));
      }
    }

    for (const graphic of [...subject.querySelectorAll('svg, canvas')].filter(isVisible)) {
      if (!hasNameOrDecorativeRole(graphic) && !isCoveredNestedSvg(graphic)) {
        missing.push(graphic.outerHTML.slice(0, 300));
      }
    }

    for (const media of [...subject.querySelectorAll('audio, video')].filter(isVisible)) {
      if (!hasNameOrDecorativeRole(media) && media.querySelectorAll('track').length === 0) {
        missing.push(media.outerHTML.slice(0, 300));
      }
    }

    return {
      count: subject.querySelectorAll('img, svg, canvas, audio, video').length,
      missingCount: missing.length,
      missing: missing.slice(0, 10),
    };
  });

  return {
    check: 'media-alternative',
    status: details.count === 0 || details.missingCount > 0 ? 'failed' : 'passed',
    message:
      details.count === 0
        ? 'No media or graphic nodes were found for this media-alternative scenario'
        : details.missingCount > 0
          ? `${details.missingCount} visible media/graphic node(s) appear to lack an alternative or decorative marker`
          : 'Visible media and graphics expose alternatives or decorative markers',
    details: details.missing,
  };
}

async function checkTargetSize(page: Page): Promise<CheckResult> {
  const details = await page.locator('[data-testid="a11y-scan-subject"]').evaluate((subject) => {
    const selector = [
      'button',
      'input:not([type="hidden"])',
      'select',
      'textarea',
      'a[href]',
      '[role="button"]',
      '[role="checkbox"]',
      '[role="radio"]',
      '[role="slider"]',
      '[role="switch"]',
      '[tabindex]:not([tabindex="-1"])',
    ].join(',');

    function isVisible(element: Element) {
      const rect = element.getBoundingClientRect();
      const style = window.getComputedStyle(element);
      return (
        rect.width > 0 &&
        rect.height > 0 &&
        style.visibility !== 'hidden' &&
        style.display !== 'none'
      );
    }

    // A visually hidden element, clipped to nothing, shows no region that accepts a pointer, so
    // it is no pointer target. Hotspot's keyboard focus proxies are such elements.
    function isClippedAway(element: Element) {
      const style = window.getComputedStyle(element);
      const clip =
        style.position === 'absolute' || style.position === 'fixed'
          ? /^rect\((-?[\d.]+)px,? (-?[\d.]+)px,? (-?[\d.]+)px,? (-?[\d.]+)px\)$/.exec(style.clip)
          : null;
      if (clip) {
        const [top, right, bottom, left] = clip.slice(1).map(Number);
        if (right <= left || bottom <= top) {
          return true;
        }
      }
      return style.clipPath === 'inset(50%)';
    }

    // WCAG 2.5.8 exempts a target in a sentence, whose size the line height of the text sets.
    // select-text's tokens are such inline spans.
    function isInline(element: Element) {
      return window.getComputedStyle(element).display === 'inline';
    }

    return [...subject.querySelectorAll(selector)]
      .filter(isVisible)
      .filter((element) => !isClippedAway(element))
      .filter((element) => !isInline(element))
      .map((element) => {
        const rect = element.getBoundingClientRect();
        return {
          width: Math.round(rect.width),
          height: Math.round(rect.height),
          html: element.outerHTML.slice(0, 200),
        };
      })
      .filter((target) => target.width < 24 || target.height < 24)
      .slice(0, 10)
      .map((target) => `${target.width}x${target.height}: ${target.html}`);
  });

  return {
    check: 'target-size',
    status: details.length > 0 ? 'failed' : 'passed',
    message:
      details.length > 0
        ? `${details.length} visible target(s) are smaller than 24x24 CSS pixels`
        : 'Visible interactive targets meet the automated 24x24 size check',
    details,
  };
}

async function checkStatusMessage(page: Page): Promise<CheckResult> {
  const count = await page
    .locator(
      '[data-testid="a11y-scan-subject"] [role="status"], [data-testid="a11y-scan-subject"] [role="alert"], [data-testid="a11y-scan-subject"] [aria-live]'
    )
    .count();

  return {
    check: 'status-message',
    status: count > 0 ? 'passed' : 'failed',
    message:
      count > 0
        ? 'Status or live-region semantics are present'
        : 'No status, alert, or aria-live region was found for the feedback scenario',
  };
}

function reportSummary(testInfo: TestInfo) {
  const byStatus = records.reduce<Record<ScanStatus, number>>(
    (summary, record) => {
      summary[record.status] += 1;
      return summary;
    },
    { passed: 0, findings: 0, error: 0 }
  );

  const byElement = records.reduce<
    Record<string, { title: string; passed: number; findings: number; error: number }>
  >((summary, record) => {
    if (!summary[record.element.name]) {
      summary[record.element.name] = {
        title: record.element.title,
        passed: 0,
        findings: 0,
        error: 0,
      };
    }
    const entry = summary[record.element.name];
    entry[record.status] += 1;
    return summary;
  }, {});

  const coverageMatrix = records.reduce<Record<string, A11yConcern[]>>((summary, record) => {
    const current = new Set(summary[record.element.name] ?? []);
    for (const concern of record.scenario.concerns) {
      current.add(concern);
    }
    summary[record.element.name] = [...current].sort();
    return summary;
  }, {});

  return {
    generatedAt: new Date().toISOString(),
    project: testInfo.project.name,
    totals: {
      scenarios: records.length,
      passedScenarios: byStatus.passed,
      scenariosWithFindings: byStatus.findings,
      errorScenarios: byStatus.error,
      axeViolations: records.reduce((sum, record) => sum + record.violationCount, 0),
      automatedCheckFailures: records.reduce(
        (sum, record) => sum + record.checks.filter((check) => check.status === 'failed').length,
        0
      ),
    },
    byElement,
    coverageMatrix,
  };
}

function escapeMarkdownCell(value: string): string {
  return value.replace(/\|/g, '\\|').replace(/\n/g, '<br>');
}

function writeReports(testInfo: TestInfo) {
  const reportDir = projectReportDir(testInfo);
  mkdirSync(reportDir, { recursive: true });

  const summary = reportSummary(testInfo);
  const jsonReport = {
    summary,
    records,
  };

  writeFileSync(
    resolve(reportDir, 'axe-a11y-scenarios-report.json'),
    JSON.stringify(jsonReport, null, 2)
  );
  writeFileSync(
    resolve(reportDir, 'axe-a11y-scenarios-report.md'),
    renderMarkdownReport(summary, isForcedColorsRun(testInfo))
  );
}

function renderMarkdownReport(
  summary: ReturnType<typeof reportSummary>,
  forcedColors: boolean
): string {
  const lines = [
    '# PIE Axe Accessibility Scenarios',
    '',
    `Generated: ${summary.generatedAt}`,
    '',
    `Project: \`${summary.project}\``,
    '',
    ...(forcedColors
      ? [
          'Axe does not judge how forced colours render, so a passed scenario says nothing about it: review the images in `screenshots/`.',
          '',
        ]
      : []),
    '## Summary',
    '',
    `- Scenarios: ${summary.totals.scenarios}`,
    `- Passed scenarios: ${summary.totals.passedScenarios}`,
    `- Scenarios with findings: ${summary.totals.scenariosWithFindings}`,
    `- Scenarios with harness errors: ${summary.totals.errorScenarios}`,
    `- Total Axe violations: ${summary.totals.axeViolations}`,
    `- Automated check failures: ${summary.totals.automatedCheckFailures}`,
    '',
    '## Element Coverage',
    '',
    '| Element | Passed | Findings | Errors | Concerns |',
    '| --- | ---: | ---: | ---: | --- |',
  ];

  for (const [elementName, elementSummary] of Object.entries(summary.byElement)) {
    lines.push(
      `| ${escapeMarkdownCell(`${elementSummary.title} (${elementName})`)} | ${elementSummary.passed} | ${elementSummary.findings} | ${elementSummary.error} | ${escapeMarkdownCell(summary.coverageMatrix[elementName]?.join(', ') ?? '')} |`
    );
  }

  lines.push('', '## Findings', '');

  const findings = records.filter((record) => record.status !== 'passed');
  if (findings.length === 0) {
    lines.push('No Axe violations, automated check failures, or harness errors were recorded.');
  } else {
    for (const record of findings) {
      lines.push(
        `### ${record.element.title} / ${record.scenario.title}`,
        '',
        `- Route: \`${record.route}\``,
        `- Status: ${record.status}`,
        `- Purpose: ${record.scenario.purpose}`,
        `- WCAG: ${record.scenario.wcagCriteria.join(', ')}`,
        `- Concerns: ${record.scenario.concerns.join(', ')}`,
        `- Suggested ticket scope: \`[a11y][${record.element.name}] ${record.scenario.title}\``
      );

      if (record.error) {
        lines.push(`- Harness error: ${record.error}`);
      }

      const failedChecks = record.checks.filter((check) => check.status === 'failed');
      for (const check of failedChecks) {
        lines.push('', `- Automated check failed: ${check.check}`, `  - ${check.message}`);
        for (const detail of check.details ?? []) {
          lines.push(`  - ${escapeMarkdownCell(detail)}`);
        }
      }

      for (const violation of record.violations) {
        lines.push(
          '',
          `- ${violation.impact ?? 'unknown'}: ${violation.help} (\`${violation.id}\`)`,
          `  - Help: ${violation.helpUrl}`,
          `  - Suggested Jira title: \`${violation.suggestedJiraTitle}\``,
          `  - Nodes: ${violation.nodes.length}`
        );
      }

      lines.push('');
    }
  }

  return `${lines.join('\n')}\n`;
}

const targets = runScenarioSuite ? buildTargets() : [];

test.describe.configure({ mode: 'serial' });

test.describe('Axe accessibility scenarios', () => {
  if (!runScenarioSuite) {
    return;
  }

  test.beforeAll(() => {
    // A filtered run writes some of the screenshots, so an earlier run's would pass for current.
    rmSync(screenshotDir(test.info()), { recursive: true, force: true });
  });

  test('scenario catalog covers every registered element', () => {
    const scenarioElements = new Set(getAllA11yScenarios().map((scenario) => scenario.element));
    const missing = ELEMENT_REGISTRY.filter((element) => !scenarioElements.has(element.name)).map(
      (element) => element.name
    );

    expect(missing).toEqual([]);
  });

  for (const target of targets) {
    test(`${target.element.name} / ${target.scenario.id}`, async ({ page }, testInfo) => {
      const record = await runAxeScan(page, target, testInfo);
      records.push(record);

      if (enforce) {
        expect(record.status).toBe('passed');
      }
    });
  }

  test.afterAll(() => {
    writeReports(test.info());
  });
});
