import { dev } from '$app/env';
import { error } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import { A11Y_SCAN_PROJECTS, type A11yScanProject } from '#lib/a11y/scan-projects.ts';
import { getA11yReportFile } from '#lib/server/a11y-runner.ts';
import { readFileSync } from 'node:fs';

type ReportType = 'scenarios' | 'inventory';

function readJsonReport(runId: string, project: A11yScanProject) {
  const scenarioReport = getA11yReportFile(runId, project, 'scenario-json');
  if (scenarioReport) {
    const report = JSON.parse(readFileSync(scenarioReport.path, 'utf-8'));
    const { scenariosWithFindings, errorScenarios } = report.summary.totals;
    return {
      type: 'scenarios' as ReportType,
      report,
      findingCount: Number(scenariosWithFindings) + Number(errorScenarios),
    };
  }

  const inventoryReport = getA11yReportFile(runId, project, 'inventory-json');
  if (inventoryReport) {
    const report = JSON.parse(readFileSync(inventoryReport.path, 'utf-8'));
    const { targetsWithViolations, errorTargets } = report.summary.totals;
    return {
      type: 'inventory' as ReportType,
      report,
      findingCount: Number(targetsWithViolations) + Number(errorTargets),
    };
  }

  return null;
}

export const load: PageServerLoad = async ({ params, url }) => {
  if (!dev) {
    throw error(403, 'A11y UI reports are only available in local dev mode.');
  }

  const projectReports = A11Y_SCAN_PROJECTS.flatMap((project) => {
    const loadedReport = readJsonReport(params.runId, project.name);
    return loadedReport ? [{ project, ...loadedReport }] : [];
  });
  const requestedProject = url.searchParams.get('project');
  const activeReport =
    projectReports.find(({ project }) => project.name === requestedProject) ?? projectReports[0];
  if (!activeReport) {
    throw error(404, `No formatted a11y report is available for run: ${params.runId}`);
  }

  const reportsPrefix = `/a11y/api/reports/${params.runId}`;
  const rawPrefix = `${reportsPrefix}/${activeReport.project.name}`;
  const rawLinks =
    activeReport.type === 'inventory'
      ? [
          { label: 'Raw JSON', href: `${rawPrefix}/inventory-json` },
          { label: 'Markdown', href: `${rawPrefix}/inventory-md` },
        ]
      : [
          { label: 'Raw JSON', href: `${rawPrefix}/scenario-json` },
          { label: 'Markdown', href: `${rawPrefix}/scenario-md` },
        ];

  return {
    runId: params.runId,
    project: activeReport.project,
    projects: projectReports.map(({ project, findingCount }) => ({
      name: project.name,
      title: project.title,
      findingCount,
    })),
    reportType: activeReport.type,
    summary: activeReport.report.summary,
    records: activeReport.report.records ?? [],
    rawLinks: [...rawLinks, { label: 'Playwright HTML', href: `${reportsPrefix}/html/index.html` }],
  };
};
