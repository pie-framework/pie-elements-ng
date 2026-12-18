import { describe, expect, it } from 'vitest';
import { browserstackPlaywrightArgs, countSpecs } from '../scripts/lib/browserstack-run.mjs';

const flag = (args: string[], name: string) =>
  args.slice(args.indexOf(name), args.indexOf(name) + 2);

describe('countSpecs', () => {
  it('counts each test once across nested suites, whatever its projects', () => {
    const report = {
      suites: [
        {
          specs: [{ tests: [{ projectName: 'chromium' }, { projectName: 'webkit' }] }],
          suites: [{ specs: [{ tests: [] }, { tests: [] }], suites: [{ specs: [{ tests: [] }] }] }],
        },
        { suites: [] },
      ],
    };
    expect(countSpecs(report)).toBe(4);
  });

  it('counts nothing in an empty report', () => {
    expect(countSpecs({})).toBe(0);
  });
});

describe('browserstackPlaywrightArgs', () => {
  const run = { config: 'apps/x/playwright.config.ts', platforms: 2, parallelsPerPlatform: 5 };

  it('gives every test on every platform its own worker, without retries', () => {
    const args = browserstackPlaywrightArgs({ ...run, specs: 3 });
    expect(flag(args, '--workers')).toEqual(['--workers', '6']);
    expect(args).toContain('--fully-parallel');
    expect(flag(args, '--retries')).toEqual(['--retries', '0']);
    expect(flag(args, '--grep')).toEqual(['--grep', '@real-device']);
  });

  it('refuses a run with no tagged test or no platform', () => {
    expect(() => browserstackPlaywrightArgs({ ...run, specs: 0 })).toThrow(/No test tagged/);
    expect(() => browserstackPlaywrightArgs({ ...run, specs: 1, platforms: 0 })).toThrow(
      /no platform/
    );
  });

  it('refuses more tests than parallelsPerPlatform', () => {
    expect(() => browserstackPlaywrightArgs({ ...run, specs: 6 })).toThrow(
      /more than browserstack.yml's parallelsPerPlatform/
    );
  });
});
