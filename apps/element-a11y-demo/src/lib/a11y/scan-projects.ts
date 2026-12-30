/**
 * The projects `playwright.a11y.config.ts` runs the scenarios in. Each writes its report to a
 * directory of its own name, which is where the in-app runner looks for it.
 */
export const A11Y_SCAN_PROJECTS = [
  { name: 'chromium', title: 'Default media', forcedColors: false },
  { name: 'reduced-motion', title: 'Reduced motion', forcedColors: false },
  { name: 'forced-colors-light', title: 'Forced colours, light palette', forcedColors: true },
  { name: 'forced-colors-dark', title: 'Forced colours, dark palette', forcedColors: true },
] as const;

export type A11yScanProject = (typeof A11Y_SCAN_PROJECTS)[number]['name'];

export function isA11yScanProject(value: string): value is A11yScanProject {
  return A11Y_SCAN_PROJECTS.some((project) => project.name === value);
}
