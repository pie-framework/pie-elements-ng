import { resolve } from 'node:path';
import type { TestInfo } from '@playwright/test';

/** Where a project writes its report: a directory of its own name, so no project overwrites another's. */
export function projectReportDir(testInfo: TestInfo): string {
  return resolve(
    process.cwd(),
    process.env.A11Y_REPORT_DIR || 'test-results/a11y',
    testInfo.project.name
  );
}
