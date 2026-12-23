/**
 * The style and SVG attribute filter of `sanitizeModelHtml`, in a real browser engine: what it
 * keeps and drops depends on how the browser parses a style, and whether markup fetches or opens
 * the top layer can only be observed in one. Each fetching or opening case has an unsanitized
 * control, which shows the markup does what the filter prevents and that the wait is long enough
 * to see it.
 */
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { expect, type Page, test } from '@playwright/test';

const ORIGIN = 'http://pie.test';
const packageDir = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const require = createRequire(join(packageDir, 'package.json'));
const DIST = join(packageDir, 'dist', 'index.js');
// The package exports its ESM build only to `import`, beside the CommonJS one `require` resolves.
const PURIFY = join(dirname(require.resolve('dompurify')), 'purify.es.mjs');

const PAGE = `<!doctype html><html><head>
<script type="importmap">{"imports":{"dompurify":"/dompurify.js"}}</script>
<script type="module">
import { sanitizeModelHtml } from '/shared-utils.js';
window.sanitizeModelHtml = sanitizeModelHtml;
</script></head><body></body></html>`;

/** Opens the page and returns the requests it makes to any origin other than its own. */
async function openPage(page: Page): Promise<string[]> {
  const foreign: string[] = [];
  // Recorded from the page's request events: the route handler misses Chromium's fetch of an
  // external SVG filter.
  page.on('request', (request) => {
    if (new URL(request.url()).origin !== ORIGIN) foreign.push(request.url());
  });
  await page.route('**/*', (route) => {
    const url = new URL(route.request().url());
    if (url.origin !== ORIGIN) return route.fulfill({ status: 404 });
    const files: Record<string, string> = { '/shared-utils.js': DIST, '/dompurify.js': PURIFY };
    const file = files[url.pathname];
    if (file) {
      return route.fulfill({ contentType: 'application/javascript', body: readFileSync(file) });
    }
    return route.fulfill({ contentType: 'text/html', body: PAGE });
  });
  await page.goto(`${ORIGIN}/`);
  await page.waitForFunction(() => 'sanitizeModelHtml' in window);
  return foreign;
}

type Sanitize = (html: string) => string;

function sanitizeInPage(page: Page, html: string): Promise<string> {
  return page.evaluate(
    (html) => (window as unknown as { sanitizeModelHtml: Sanitize }).sanitizeModelHtml(html),
    html
  );
}

/** Puts `html` into the document, sanitized unless `sanitize` is false. */
async function inject(page: Page, html: string, sanitize = true) {
  await page.evaluate(
    ([html, sanitize]) => {
      const host = document.createElement('div');
      document.body.append(host);
      host.innerHTML = sanitize
        ? (window as unknown as { sanitizeModelHtml: Sanitize }).sanitizeModelHtml(html)
        : html;
    },
    [html, sanitize] as const
  );
}

/**
 * The requests to other origins after injecting `html`. A style-driven fetch is triggered by
 * layout, so one is forced and the request given time to appear.
 */
async function requestsAfterInjecting(page: Page, html: string, sanitize = true) {
  const foreign = await openPage(page);
  await inject(page, html, sanitize);
  await page.evaluate(() => document.body.getBoundingClientRect().height);
  await page.waitForTimeout(250);
  return foreign;
}

test.describe('style attributes', () => {
  test.beforeEach(async ({ page }) => {
    await openPage(page);
  });

  test('drops a declaration carrying url() and keeps the rest', async ({ page }) => {
    const out = await sanitizeInPage(
      page,
      '<p style="color: red; background-image: url(https://beacon.test/a.png)">x</p>'
    );
    expect(out).not.toContain('beacon.test');
    expect(out).toContain('style="color: red"');
  });

  test('drops url() behind a CSS escape, a comment or a quoted semicolon', async ({ page }) => {
    for (const style of [
      'background-image: \\75 rl(https://beacon.test/a.png)',
      'background-image: \\75&#13;&#10;rl(https://beacon.test/a.png)',
      'background: /*x*/url(https://beacon.test/a.png)',
      "background-image: url('https://beacon.test/a;b.png')",
    ]) {
      expect(await sanitizeInPage(page, `<p style="${style}">x</p>`), style).not.toContain(
        'beacon.test'
      );
    }
  });

  test('drops position: fixed and keeps the other declarations', async ({ page }) => {
    const out = await sanitizeInPage(
      page,
      '<div style="position: fixed; top: 0; left: 0; width: 100vw; height: 100vh">x</div>'
    );
    expect(out).not.toContain('fixed');
    expect(out).toContain('width: 100vw');
  });

  test('keeps the positions that stay in the element, MathJax assistive MathML included', async ({
    page,
  }) => {
    for (const style of [
      'position: absolute; width: 1px; height: 1px; overflow: hidden',
      'position: sticky; top: 0',
      'position: relative; top: 2px',
    ]) {
      expect(await sanitizeInPage(page, `<span style="${style}">x</span>`)).toContain(
        `style="${style}"`
      );
    }
  });

  test('leaves an ordinary style as written', async ({ page }) => {
    const style =
      '--gap: 4px; margin: var(--gap) auto; color: var(--pie-text, red); position: relative';
    expect(await sanitizeInPage(page, `<p style="${style}">x</p>`)).toContain(`style="${style}"`);
  });

  test('keeps a url() naming a same-document fragment', async ({ page }) => {
    const svg = (style: string) =>
      `<svg width="10" height="10"><rect width="10" height="10" style="${style}"></rect></svg>`;
    expect(await sanitizeInPage(page, svg('fill: url(#g)'))).toContain('style="fill: url(#g)"');
    // Beside a dropped declaration it goes through the rebuild, which quotes it.
    const mixed = await sanitizeInPage(
      page,
      svg('fill: url(#g); stroke: url(https://beacon.test/s.svg#s)')
    );
    expect(mixed).toContain('fill: url(&quot;#g&quot;)');
    expect(mixed).not.toContain('beacon.test');
  });

  test('marks the authored color it keeps', async ({ page }) => {
    const out = await sanitizeInPage(
      page,
      '<p style="color: red; background-image: url(https://beacon.test/a.png)">x</p>'
    );
    expect(out).toContain('data-pie-authored-ink');
  });
});

test.describe('custom properties and var()', () => {
  // The CSSOM keeps a custom property's value and a var() fallback verbatim, CSS escapes included,
  // and a shorthand written with var() reports its longhands as empty.
  const fetching = {
    'custom property':
      '<div style="--u: \\75 rl(https://beacon.test/custom.png); background-image: var(--u); width: 10px; height: 10px">x</div>',
    'longhand fallback':
      '<div style="background-image: var(--missing, \\75 rl(https://beacon.test/longhand.png)); width: 10px; height: 10px">x</div>',
    'shorthand fallback':
      '<div style="background: var(--missing, \\75 rl(https://beacon.test/shorthand.png)); color: red; width: 10px; height: 10px">x</div>',
  };

  test('the unsanitized markup fetches (control)', async ({ page }) => {
    const requested = await requestsAfterInjecting(page, Object.values(fetching).join(''), false);
    expect(requested).toHaveLength(Object.keys(fetching).length);
  });

  test('none of it fetches once sanitized', async ({ page }) => {
    expect(await requestsAfterInjecting(page, Object.values(fetching).join(''))).toEqual([]);
  });

  test('keeps the declarations beside the one it drops', async ({ page }) => {
    await openPage(page);
    for (const [name, html] of Object.entries(fetching)) {
      const out = await sanitizeInPage(page, html);
      expect(out, name).not.toContain('beacon.test');
      expect(out, name).toContain('width: 10px');
    }
  });

  test('drops a url() that only looks like a fragment', async ({ page }) => {
    await openPage(page);
    // An escaped quote or space is part of an unquoted URL, and a non-CSS space never trims one,
    // so each of these names a path on the host origin.
    for (const value of ['url(\\27#a\\27)', 'url(\\22 #a\\22)', 'url(\\20#a)', 'url(\u00a0#a)']) {
      const out = await sanitizeInPage(
        page,
        `<div style="--u: ${value}; background-image: var(--u); width: 10px">x</div>`
      );
      expect(out, value).not.toContain('--u:');
      expect(out, value).toContain('width: 10px');
    }
  });

  test('keeps a fragment written through an escape', async ({ page }) => {
    await openPage(page);
    for (const value of ['url(\\23 a)', 'url("#a\\"b")', 'url(#a\\5c b)']) {
      const out = await sanitizeInPage(
        page,
        `<svg width="10" height="10"><rect width="10" height="10" style='--u: ${value}; fill: var(--u)'></rect></svg>`
      );
      expect(out, value).toContain('--u:');
    }
  });
});

test.describe('position values the filter cannot resolve', () => {
  // `position` keeps only static, relative, absolute and sticky. Each of these can compute to
  // `fixed`; the first two do in the control.
  const unresolved = {
    'var()': '<div style="--p: fixed; position: var(--p); top: 0">x</div>',
    'attr()':
      '<div data-p="fixed" style="position: attr(data-p type(&lt;custom-ident&gt;)); top: 0">x</div>',
    inherit: '<div style="position: inherit; top: 0">x</div>',
    revert: '<div style="position: revert; top: 0">x</div>',
    'the all shorthand': '<div style="all: inherit; top: 0">x</div>',
  };

  test.beforeEach(async ({ page }) => {
    await openPage(page);
  });

  test('drops each and keeps the other declarations', async ({ page }) => {
    for (const [name, html] of Object.entries(unresolved)) {
      const out = await sanitizeInPage(page, html);
      expect(out, name).not.toMatch(/position:|all:/);
      expect(out, name).toContain('top: 0');
    }
  });

  test('none computes to fixed once sanitized', async ({ page }) => {
    const positions = await page.evaluate((htmls) => {
      const sanitize = (window as unknown as { sanitizeModelHtml: Sanitize }).sanitizeModelHtml;
      return htmls.map((html) => {
        const raw = document.createElement('div');
        raw.innerHTML = html;
        const clean = document.createElement('div');
        clean.innerHTML = sanitize(html);
        document.body.append(raw, clean);
        return [raw, clean].map(
          (host) => getComputedStyle(host.firstElementChild as Element).position
        );
      });
    }, Object.values(unresolved));
    expect(positions.slice(0, 2).map(([raw]) => raw)).toEqual(['fixed', 'fixed']);
    expect(positions.map(([, clean]) => clean)).not.toContain('fixed');
  });
});

test.describe('SVG attributes', () => {
  // SVG presentation attributes are CSS values spelled as attributes, and the browser fetches a
  // url() in one as it does in a style.
  const ATTRIBUTES = [
    'fill',
    'stroke',
    'mask',
    'filter',
    'clip-path',
    'marker-start',
    'marker-mid',
    'marker-end',
    'cursor',
  ];
  const svgWith = (attributes = '') =>
    `<svg width="10" height="10"><path d="M0 0H10V10Z"${attributes ? ` ${attributes}` : ''}></path></svg>`;
  // `cursor` is invalid, and fetches nothing, without a closing keyword.
  const external = ATTRIBUTES.map((name) =>
    svgWith(`${name}="url(https://beacon.test/${name}.svg#a)${name === 'cursor' ? ', auto' : ''}"`)
  );

  // The character references keep a CR LF in the attribute, which CSS reads as one newline: the
  // whitespace that may end an escape.
  const crlfEscaped = svgWith('fill="\\75&#13;&#10;rl(https://beacon.test/crlf.svg#a)"');

  test('an escape ended by CR LF fetches unsanitized (control)', async ({ page }) => {
    const requested = await requestsAfterInjecting(page, crlfEscaped, false);
    expect(requested.map((url) => new URL(url).pathname)).toEqual(['/crlf.svg']);
  });

  test('an escape ended by CR LF fetches nothing once sanitized', async ({ page }) => {
    expect(await requestsAfterInjecting(page, crlfEscaped)).toEqual([]);
  });

  // A comment hides only outside strings and unquoted URLs, so the external url() between the two
  // comments is the one the browser reads, and the quoted "fragment" spanning it is comment text.
  const commentHidden = [
    ...['filter', 'fill', 'mask'].map((name) =>
      svgWith(`${name}='/* url("#a */ url(https://beacon.test/hidden-${name}.svg#c) /* ") */'`)
    ),
    svgWith('filter="url(#a/*) url(https://beacon.test/unquoted-star.svg#c) /* */"'),
    svgWith('filter=\'url("#a/*") url(https://beacon.test/quoted-star.svg#c) /* */\''),
    svgWith('filter="/* \\*/ url(https://beacon.test/escaped-comment.svg#c) /* */"'),
  ];

  test('an external url() between comments fetches unsanitized (control)', async ({ page }) => {
    const requested = await requestsAfterInjecting(page, commentHidden.join(''), false);
    expect(new Set(requested.map((url) => new URL(url).pathname))).toEqual(
      new Set([
        '/hidden-filter.svg',
        '/hidden-fill.svg',
        '/hidden-mask.svg',
        '/unquoted-star.svg',
        '/quoted-star.svg',
        '/escaped-comment.svg',
      ])
    );
  });

  test('an external url() between comments fetches nothing once sanitized', async ({ page }) => {
    expect(await requestsAfterInjecting(page, commentHidden.join(''))).toEqual([]);
    await openPage(page);
    for (const html of commentHidden) {
      expect(await sanitizeInPage(page, html), html).toBe(svgWith());
    }
  });

  test('the unsanitized attributes fetch (control)', async ({ page }) => {
    const requested = await requestsAfterInjecting(page, external.join(''), false);
    expect(new Set(requested.map((url) => new URL(url).pathname))).toEqual(
      new Set(ATTRIBUTES.map((name) => `/${name}.svg`))
    );
  });

  test('none of them fetches once sanitized', async ({ page }) => {
    expect(await requestsAfterInjecting(page, external.join(''))).toEqual([]);
  });

  test('drops each external, escaped or relative url() and keeps the element', async ({ page }) => {
    await openPage(page);
    for (const html of [
      ...external,
      svgWith('fill="\\75 rl(https://beacon.test/escaped.svg#a)"'),
      crlfEscaped,
      svgWith('fill="url(gradients.svg#a)" stroke="url(/x.svg#b)"'),
      svgWith('fill="url(\\27#g\\27)"'),
      svgWith('filter="url(#a)url(#b)url(https://beacon.test/filter.svg#c)"'),
    ]) {
      expect(await sanitizeInPage(page, html), html).toBe(svgWith());
    }
  });

  test('keeps url() naming a same-document fragment, and inert attributes', async ({ page }) => {
    await openPage(page);
    for (const attributes of [
      'fill="url(#g)"',
      'stroke="url(\'#g\')"',
      'clip-path="url( #c )"',
      'marker-end="url(#arrow)"',
      'filter="url(#a)url(#b)"',
      'fill="url(#g) red"',
      'filter="url(#f) /* note */"',
      'mask="url(#m)" fill="none"',
      'id="URL(Shape)" data-example="url(https://beacon.test)" aria-label="URL(Label)"',
    ]) {
      expect(await sanitizeInPage(page, svgWith(attributes)), attributes).toBe(svgWith(attributes));
    }
  });

  test('a gradient referenced by fragment still paints', async ({ page }) => {
    await openPage(page);
    await inject(
      page,
      '<svg width="10" height="10"><defs><linearGradient id="g"><stop offset="0" stop-color="red"></stop></linearGradient></defs><rect width="10" height="10" fill="url(#g)"></rect></svg>'
    );
    expect(
      await page.evaluate(() => getComputedStyle(document.querySelector('rect') as Element).fill)
    ).toBe('url("#g")');
  });
});

test.describe('top-layer attributes', () => {
  const HTML =
    '<button id="b1" popovertarget="p" popovertargetaction="show">open</button>' +
    '<div id="p" popover>covers</div>' +
    '<button id="b2" commandfor="d" command="show-modal">open</button><dialog id="d">covers</dialog>';

  async function openedByClicks(page: Page, sanitize: boolean) {
    await openPage(page);
    await inject(page, HTML, sanitize);
    await page.click('#b1');
    const popovers = await page.locator(':popover-open').count();
    await page.click('#b2');
    const modals = await page.locator('dialog:modal').count();
    return { popovers, modals };
  }

  test('clicks open a popover and a modal dialog in unsanitized markup (control)', async ({
    page,
  }) => {
    expect(await openedByClicks(page, false)).toEqual({ popovers: 1, modals: 1 });
  });

  test('clicks open neither once sanitized, and the content stays in place', async ({ page }) => {
    expect(await openedByClicks(page, true)).toEqual({ popovers: 0, modals: 0 });
    await expect(page.locator('#p')).toBeVisible();
  });
});
