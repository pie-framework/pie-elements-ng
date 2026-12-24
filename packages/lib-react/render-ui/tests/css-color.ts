import { channels, type RGB } from './contrast';

// Splits at the commas, or with `spaces` the whitespace, that sit outside any parentheses.
const splitTop = (s: string, spaces = false) => {
  const parts: string[] = [];
  let depth = 0;
  let start = 0;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (c === '(') depth++;
    else if (c === ')') depth--;
    else if (depth === 0 && (spaces ? /\s/.test(c) : c === ',')) {
      parts.push(s.slice(start, i));
      start = i + 1;
    }
  }
  parts.push(s.slice(start));
  return parts.map((p) => p.trim()).filter(Boolean);
};

const closing = (s: string, open: number) => {
  let depth = 0;
  for (let i = open; i < s.length; i++) {
    if (s[i] === '(') depth++;
    else if (s[i] === ')' && --depth === 0) return i;
  }
  throw new Error(`unbalanced: ${s}`);
};

const substitute = (css: string, vars: Record<string, string>): string => {
  const at = css.indexOf('var(');
  if (at < 0) return css;
  const end = closing(css, at + 3);
  const [name, ...fallback] = splitTop(css.slice(at + 4, end));
  const value = vars[name] ?? fallback.join(', ');
  return substitute(css.slice(0, at) + value + css.slice(end + 1), vars);
};

const evaluate = (css: string): RGB => {
  const fn = /^([a-z-]+)\((.*)\)$/s.exec(css);
  if (!fn) return channels(css);
  const [, name, body] = fn;
  if (name === 'color-mix') {
    const [, ...stops] = splitTop(body);
    const [[a, p], [b, q]] = stops.map((stop) => {
      const share = /\s(-?[\d.]+)%$/.exec(stop);
      return share ? [stop.slice(0, share.index), Number(share[1])] : [stop, undefined];
    }) as [string, number | undefined][];
    const pa = p ?? 100 - (q ?? 50);
    const ca = evaluate(a);
    const cb = evaluate(b);
    return ca.map((c, i) => c * (pa / 100) + cb[i] * (1 - pa / 100));
  }
  if (name === 'rgb' && body.startsWith('from ')) {
    const [, origin, ...exprs] = splitTop(body, true);
    const [r, g, b] = evaluate(origin);
    const clamp = (lo: number, x: number, hi: number) => Math.min(hi, Math.max(lo, x));
    return exprs.map((e) =>
      clamp(0, new Function('r', 'g', 'b', 'clamp', `return ${e.replace(/calc\(/g, '(')}`)(r, g, b, clamp), 255),
    );
  }
  return channels(css);
};

/** What a browser paints for a color.ts expression under `vars`: var(), color-mix and relative rgb(). */
export const paint = (css: string, vars: Record<string, string> = {}): RGB =>
  evaluate(substitute(css, vars)).map(Math.round);
