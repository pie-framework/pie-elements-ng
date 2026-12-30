import { dev } from '$app/env';
import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { getA11yHtmlReportFile } from '#lib/server/a11y-runner.ts';
import { readFileSync } from 'node:fs';

export const GET: RequestHandler = async ({ params }) => {
  if (!dev) {
    return json(
      { error: 'A11y UI reports are only available in local dev mode.' },
      { status: 403 }
    );
  }

  const reportFile = getA11yHtmlReportFile(params.runId, params.path);
  if (!reportFile) {
    return json(
      { error: `Playwright report file is not available for run: ${params.runId}` },
      { status: 404 }
    );
  }

  return new Response(readFileSync(reportFile.path), {
    headers: {
      'content-type': reportFile.contentType,
    },
  });
};
