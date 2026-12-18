import { afterEach, describe, expect, it, vi } from 'vitest';

import { isWebKit } from '../webkit';

const AGENTS = {
  'Safari on a Mac':
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Safari/605.1.15',
  'Safari on an iPhone':
    'Mozilla/5.0 (iPhone; CPU iPhone OS 26_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Mobile/15E148 Safari/604.1',
  'Chrome on an iPad':
    'Mozilla/5.0 (iPad; CPU OS 26_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/140.0.0.0 Mobile/15E148 Safari/604.1',
  'a web view in an iPad app':
    'Mozilla/5.0 (iPad; CPU OS 26_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148',
  'Chrome on a Mac':
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36',
  'headless Chrome (the end-to-end tests)':
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) HeadlessChrome/140.0.0.0 Safari/537.36',
  'Edge on Windows':
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36 Edg/140.0.0.0',
  'Chrome on Android':
    'Mozilla/5.0 (Linux; Android 15) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Mobile Safari/537.36',
  'Firefox on Windows': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:140.0) Gecko/20100101 Firefox/140.0',
  'happy-dom': 'Mozilla/5.0 (X11; Linux x64) AppleWebKit/537.36 (KHTML, like Gecko) HappyDOM/20.0.0',
};

const runsIn = (agent: string) => {
  vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue(agent);

  return isWebKit();
};

describe('isWebKit', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it.each(['Safari on a Mac', 'Safari on an iPhone', 'Chrome on an iPad', 'a web view in an iPad app'])(
    'is true for %s',
    (name) => {
      expect(runsIn(AGENTS[name as keyof typeof AGENTS])).toBe(true);
    },
  );

  it.each(['Chrome on a Mac', 'headless Chrome (the end-to-end tests)', 'Edge on Windows', 'Chrome on Android', 'Firefox on Windows', 'happy-dom'])(
    'is false for %s',
    (name) => {
      expect(runsIn(AGENTS[name as keyof typeof AGENTS])).toBe(false);
    },
  );
});
