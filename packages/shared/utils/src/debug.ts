// A namespaced logger with the call shape of the `debug` package, which it replaces. A namespace logs
// when it matches the `debug` key of localStorage in a browser, or the DEBUG environment variable
// elsewhere: comma- or space-separated names, where `*` matches any run of characters and a leading
// `-` excludes. Output goes to console.debug; the console applies the %s, %o, %O, %d and %c
// directives a format string carries.

export type Debugger = {
  (...args: unknown[]): void;
  readonly namespace: string;
  readonly enabled: boolean;
  extend: (namespace: string, delimiter?: string) => Debugger;
};

type Patterns = { include: RegExp[]; exclude: RegExp[] };

const toRegExp = (pattern: string): RegExp =>
  new RegExp(`^${pattern.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*?')}$`);

let parsedSetting: string | null = null;
let parsedPatterns: Patterns = { include: [], exclude: [] };

const parse = (setting: string): Patterns => {
  const include: RegExp[] = [];
  const exclude: RegExp[] = [];
  for (const part of setting.split(/[\s,]+/)) {
    if (!part) continue;
    if (part.startsWith('-')) exclude.push(toRegExp(part.slice(1)));
    else include.push(toRegExp(part));
  }
  return { include, exclude };
};

const readSetting = (): string => {
  try {
    const stored = globalThis.localStorage?.getItem('debug');
    if (stored) return stored;
  } catch {
    // Storage access throws in sandboxed frames and with cookies blocked: treat it as unset.
  }
  const env = (globalThis as { process?: { env?: Record<string, string | undefined> } }).process
    ?.env;
  return env?.DEBUG ?? '';
};

/** Whether `namespace` logs under the current setting. */
export const isDebugEnabled = (namespace: string): boolean => {
  const setting = readSetting();
  if (!setting) return false;
  if (setting !== parsedSetting) {
    parsedSetting = setting;
    parsedPatterns = parse(setting);
  }
  const { include, exclude } = parsedPatterns;
  if (exclude.some((re) => re.test(namespace))) return false;
  return include.some((re) => re.test(namespace));
};

/** A logger for `namespace`, silent unless the setting enables that namespace. */
export const debug = (namespace: string): Debugger => {
  const log = (...args: unknown[]): void => {
    if (!isDebugEnabled(namespace)) return;
    const [first, ...rest] = args;
    if (typeof first === 'string') console.debug(`${namespace} ${first}`, ...rest);
    else console.debug(namespace, ...args);
  };
  return Object.defineProperties(log, {
    namespace: { value: namespace, enumerable: true },
    enabled: { get: () => isDebugEnabled(namespace), enumerable: true },
    extend: {
      value: (child: string, delimiter = ':') => debug(`${namespace}${delimiter}${child}`),
    },
  }) as Debugger;
};
