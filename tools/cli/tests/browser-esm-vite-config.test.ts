import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { parseSync } from 'vite';
import { describe, expect, it } from 'vitest';
import { browserCjsRequireInteropPlugin } from '../../vite/browser-cjs-require-interop.ts';

const semanticErrors = (code: string): string[] =>
  parseSync('chunk.js', code, { sourceType: 'module', showSemanticErrors: true }).errors.map(
    (error) => error.message
  );

describe('shared element browser Vite config', () => {
  it('uses the shared browser ESM policy for externals and publish checks', async () => {
    const config = await readFile(
      join(process.cwd(), 'tools/vite/element-browser.config.ts'),
      'utf-8'
    );
    const policy = JSON.parse(
      await readFile(join(process.cwd(), 'tools/vite/browser-esm-policy.json'), 'utf-8')
    );
    const publishSurfaceCheck = await readFile(
      join(process.cwd(), 'scripts/check-publish-surface.mjs'),
      'utf-8'
    );

    expect(policy.allowedBareImports).toEqual([
      'react',
      'react/jsx-runtime',
      'react/jsx-dev-runtime',
      'react-dom',
      'react-dom/client',
    ]);
    expect(policy.sharedDependencyVersions).toEqual({
      react: '18.2.0',
      'react-dom': '18.2.0',
    });
    expect(policy.maxBrowserJsBytesPerPackage).toBeGreaterThan(0);
    expect(config).toContain('browser-esm-policy.json');
    expect(policy.allowedBareImports).not.toContain('use-sync-external-store');
    expect(policy.sharedDependencyVersions).not.toHaveProperty('use-sync-external-store');
    expect(config).toContain('esmExternalRequirePlugin');
    expect(config).toContain('browserCjsRequireInteropPlugin');
    expect(config).toContain('esmExternals: allowedBareImportSpecifiers');
    expect(config).toContain('strictRequires: false');
    expect(config).toContain('transformMixedEsModules: true');
    expect(config).toContain('external:');
    expect(config).toContain('allowedBareImports.has(id)');
    expect(publishSurfaceCheck).toContain('browser-esm-policy.json');
    expect(publishSurfaceCheck).toContain('allowedBrowserBareImports.has(specifier)');
    expect(publishSurfaceCheck).toContain('maxBrowserJsBytesPerPackage');
  });
});

describe('browser CJS require interop plugin', () => {
  const runBundle = (chunks: Record<string, string>): Record<string, string> => {
    const plugin = browserCjsRequireInteropPlugin();
    const bundle = Object.fromEntries(
      Object.entries(chunks).map(([fileName, code]) => [
        fileName,
        {
          type: 'chunk',
          fileName,
          code,
        },
      ])
    );
    plugin.generateBundle?.call(
      {
        error(message: string) {
          throw new Error(message);
        },
      } as never,
      {} as never,
      bundle as never,
      false as never
    );
    return Object.fromEntries(
      Object.entries(bundle).map(([fileName, output]) => [
        fileName,
        (output as { code: string }).code,
      ])
    );
  };

  const render = (code: string): string | null => {
    return runBundle({ 'entry.js': code })['entry.js'];
  };

  it('maps known Rolldown require helper targets to browser-safe values', () => {
    const transformed = render(`import { jsx } from "react/jsx-runtime";
var req = /* @__PURE__ */ ((fallback) => typeof require < "u" ? require : fallback)(function(id) {
  throw Error("Calling \`require\` for \\"" + id + "\\" in an environment that doesn't expose the \`require\` function.");
});
var React = req("react");
var classnames = req("classnames");
var PropTypes = req("prop-types");
`);

    expect(transformed).toContain('import * as __pieBrowserCjsReactRequire from "react";');
    expect(transformed).toContain('const __pieBrowserCjsClassnamesRequire = (...inputs) =>');
    expect(transformed).toContain('const __pieBrowserCjsPropTypesRequire = new Proxy');
    expect(transformed).toContain('case "react": return __pieBrowserCjsReactRequire;');
    expect(transformed).not.toContain('case "react-dom":');
    expect(transformed).not.toContain('case "react-dom/client":');
    expect(transformed).toContain('case "classnames": return __pieBrowserCjsClassnamesRequire;');
    expect(transformed).toContain('case "prop-types": return __pieBrowserCjsPropTypesRequire;');
    expect(transformed).toContain('var req = __pieBrowserCjsRequire;');
  });

  it('fails the build when an unsupported require helper target leaks', () => {
    expect(() =>
      render(`var req = /* @__PURE__ */ ((fallback) => typeof require < "u" ? require : fallback)(function(id) {
  throw Error("Calling \`require\` for \\"" + id + "\\" in an environment that doesn't expose the \`require\` function.");
});
var fs = req("fs");`)
    ).toThrow('Unsupported browser CJS require helper target(s): fs');
  });

  it('rewrites helper-only chunks that are imported by other browser chunks', () => {
    const transformed =
      render(`var req = /* @__PURE__ */ ((fallback) => typeof require < "u" ? require : fallback)(function(id) {
  throw Error("Calling \`require\` for \\"" + id + "\\" in an environment that doesn't expose the \`require\` function.");
});
export { req as $ };`);

    expect(transformed).toContain('var req = __pieBrowserCjsRequire;');
    expect(transformed).toContain('case "react": return __pieBrowserCjsReactRequire;');
    expect(transformed).toContain('case "react-dom": return __pieBrowserCjsReactDomRequire;');
    expect(transformed).toContain(
      'case "react-dom/client": return __pieBrowserCjsReactDomClientRequire;'
    );
    expect(transformed).toContain('case "classnames": return __pieBrowserCjsClassnamesRequire;');
    expect(transformed).toContain('case "prop-types": return __pieBrowserCjsPropTypesRequire;');
  });

  it('rewrites only the require helper when Rolldown declares another pure helper just before it', () => {
    // Rolldown 1.4's runtime chunk for hotspot's browser build: the cached `__toCommonJS` (`f`) is
    // a `/* @__PURE__ */` arrow call declared right before the require helper (`p`).
    const runtime = `var e = Object.create, t = Object.defineProperty, n = Object.getOwnPropertyDescriptor, r = Object.getOwnPropertyNames, i = Object.getPrototypeOf, a = Object.prototype.hasOwnProperty, o = (e, t, n) => () => {
  if (n) throw n[0];
  try {
    return e && (t = e(e = 0)), t;
  } catch (e) {
    throw n = [e], e;
  }
}, s = (e, t) => () => (t || (e((t = { exports: {} }).exports, t, t.exports), e = null), t.exports), c = (e, n) => {
  let r = Object.setPrototypeOf({}, null);
  for (var i in e) t(r, i, {
    get: e[i],
    enumerable: !0
  });
  return n & 1 || t(r, Symbol.toStringTag, { value: "Module" }), n & 2 ? r : Object.preventExtensions(r);
}, l = (e, i, o, s) => {
  if (i && typeof i == "object" || typeof i == "function") for (let c of r(i)) !a.call(e, c) && c !== o && (s = n(i, c), t(e, c, {
    get: s && s.get && !s.configurable ? s.get : () => i[c],
    enumerable: !s || s.enumerable
  }));
  return e;
}, u = (n, r, o) => (o = n == null ? {} : e(i(n)), l(r || !n || !n.__esModule || !a.call(n, "default") ? t(o, "default", {
  value: n,
  enumerable: !0
}) : o, n)), d = (e) => a.call(e, "module.exports") ? e["module.exports"] : l(t({}, "__esModule", { value: !0 }), e), f = /* @__PURE__ */ (() => {
  var e = /* @__PURE__ */ new WeakMap();
  return (t) => {
    var n = e.get(t);
    return n || (n = d(t), e.set(t, n), n);
  };
})(), p = /* @__PURE__ */ ((e) => typeof require < "u" ? require : typeof Proxy < "u" ? new Proxy(e, { get: (e, t) => (typeof require < "u" ? require : e)[t] }) : e)(function(e) {
  if (typeof require < "u") return require.apply(this, arguments);
  throw Error("Calling \`require\` for \\"" + e + "\\" in an environment that doesn't expose the \`require\` function. See https://rolldown.rs/in-depth/bundling-cjs#require-external-modules for more details.");
});
export { f as a, p as i, o as n, u as o, c as r, s as t };`;
    expect(semanticErrors(runtime)).toEqual([]);

    const transformed = runBundle({
      'rolldown-runtime.js': runtime,
      'delivery/index.js': `import { i as e } from "../rolldown-runtime.js";
var React = e("react");`,
    })['rolldown-runtime.js'];

    expect(transformed).toContain(', p = __pieBrowserCjsRequire;');
    expect(transformed).toContain('f = /* @__PURE__ */ (() => {');
    expect(transformed).toContain('var e = /* @__PURE__ */ new WeakMap();');
    expect(transformed).not.toContain('f = __pieBrowserCjsRequire');
    expect(transformed).not.toContain('Calling `require` for');
    expect(transformed).toContain('export { f as a, p as i, o as n, u as o, c as r, s as t };');
    expect(semanticErrors(transformed)).toEqual([]);
  });

  it('finds a bundled copy of the require helper whose `require` Rolldown bound to an import', () => {
    // multi-trait-rubric's mathjax chunk inlines math-rendering-mathjax's browser build, whose own
    // require helper now reads the bundle's helper, imported as `i`. It is never called here.
    const chunk = `import { Yt as i } from "./Typography.js";
var te = /* @__PURE__ */ ((e) => typeof i < "u" ? i : typeof Proxy < "u" ? new Proxy(e, { get: (e, t) => (typeof i < "u" ? i : e)[t] }) : e)(function(e) {
  if (typeof i < "u") return i.apply(this, arguments);
  throw Error("Calling \`require\` for \\"" + e + "\\" in an environment that doesn't expose the \`require\` function.");
});
function ne(e) { return e; }
export { ne as a };`;

    expect(render(chunk)).toBe(chunk);
  });

  it('fails the build when a chunk carries the require proxy message but no helper it can rewrite', () => {
    expect(() =>
      render(`var req = function(id) {
  throw Error("Calling \`require\` for \\"" + id + "\\" in an environment that doesn't expose the \`require\` function.");
};
var React = req("react");
export { req as $ };`)
    ).toThrow('could not find the Rolldown require helper');
  });

  it('fails the build when a rewritten helper chunk is not a valid module', () => {
    expect(() =>
      render(`var req = /* @__PURE__ */ ((fallback) => typeof require < "u" ? require : fallback)(function(id) {
  throw Error("Calling \`require\` for \\"" + id + "\\" in an environment that doesn't expose the \`require\` function.");
});
export { req as $, missing as m };`)
    ).toThrow("Export 'missing' is not defined");
  });

  it('fails when a separate chunk calls an imported helper with an unsupported target', () => {
    expect(() =>
      runBundle({
        'shared.js': `var req = /* @__PURE__ */ ((fallback) => typeof require < "u" ? require : fallback)(function(id) {
  throw Error("Calling \`require\` for \\"" + id + "\\" in an environment that doesn't expose the \`require\` function.");
});
export { req as $ };`,
        'consumer.js': `import { $ as req } from "./shared.js";
var fs = req("fs");`,
      })
    ).toThrow('Unsupported browser CJS require helper target(s): fs');
  });

  it('ignores non-module strings passed to a minified imported helper alias', () => {
    expect(() =>
      runBundle({
        'shared.js': `var req = /* @__PURE__ */ ((fallback) => typeof require < "u" ? require : fallback)(function(id) {
  throw Error("Calling \`require\` for \\"" + id + "\\" in an environment that doesn't expose the \`require\` function.");
});
export { req as $ };`,
        'consumer.js': `import { $ as i } from "./shared.js";
var message = i("overridden or never called on this node");`,
      })
    ).not.toThrow();
  });

  it('keeps prop-types compatible with default-import interop checks', () => {
    const transformed =
      render(`var req = /* @__PURE__ */ ((fallback) => typeof require < "u" ? require : fallback)(function(id) {
  throw Error("Calling \`require\` for \\"" + id + "\\" in an environment that doesn't expose the \`require\` function.");
});
var mod = req("prop-types");
var wrapped = mod && mod.__esModule ? mod : { default: mod };
if (!wrapped.default.string.isRequired) throw new Error("missing default prop-types validator");`);

    expect(transformed).toContain('if (property === "__esModule") return false;');
    expect(() => new Function(transformed)()).not.toThrow();
  });
});
