/**
 * Returns `html` with each top-level run of text wrapped in `<span class="{className}">`.
 *
 * For markup written into a flex or grid container. A top-level text run there is an anonymous
 * flex item, and iPad Safari paints no `::highlight()` ranges on it, so read-aloud word and
 * sentence highlights do not show. The span is the flex item the run already formed, so layout
 * is unchanged: element children stay flex items of their own, and runs of whitespace only are
 * left alone because they render nothing. Comments inside a run stay in its span, as they do in
 * the anonymous item.
 *
 * Takes sanitized markup. Returns `html` unchanged where there is no DOM or nothing to wrap.
 */
export function wrapBareFlexText(html: string, className: string): string {
  if (!html || typeof document === 'undefined') return html;
  const template = document.createElement('template');
  template.innerHTML = html;
  const root = template.content;

  let run: ChildNode[] = [];
  let wrapped = false;
  const flush = () => {
    if (run.some((node) => node.nodeType === Node.TEXT_NODE && node.textContent?.trim())) {
      const span = document.createElement('span');
      span.className = className;
      run[0].before(span);
      span.append(...run);
      wrapped = true;
    }
    run = [];
  };
  for (const node of [...root.childNodes]) {
    if (node.nodeType === Node.TEXT_NODE || node.nodeType === Node.COMMENT_NODE) run.push(node);
    else flush();
  }
  flush();
  return wrapped ? template.innerHTML : html;
}
