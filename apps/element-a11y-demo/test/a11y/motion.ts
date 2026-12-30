import type { Page } from '@playwright/test';

/**
 * The elements under `subjectSelector` that would still move with reduce motion on, one line each:
 * where the element is, and the transition or animation it computes to.
 *
 * It walks the subject, every open shadow root inside it, and each element's `::before` and
 * `::after`. It reads computed style, so the result does not depend on when it runs, and an
 * element that is hidden or whose transition nothing has triggered yet counts too. A transition is
 * reported when its duration and delay add up to more than 0s, the sum above which CSS starts one,
 * and an animation when it lasts longer than 0.01ms or runs more than once: the values pie-theme's
 * components.css sets under `prefers-reduced-motion: reduce`.
 *
 * Out of its reach: a closed shadow root, an iframe's document, an SVG `<animate>`, motion a
 * script drives, and content an element opens on `<body>`, outside the subject.
 */
export async function findMotion(page: Page, subjectSelector: string): Promise<string[]> {
  return page.locator(subjectSelector).evaluate((subject) => {
    const longestAnimation = 0.00001;
    const found: string[] = [];

    const list = (value: string) => value.split(',').map((entry) => entry.trim());
    const seconds = (value: string) =>
      Number.parseFloat(value) * (value.endsWith('ms') ? 0.001 : 1);
    // CSS repeats a shorter list until it covers the property or animation names.
    const at = (entries: string[], index: number) => entries[index % entries.length];

    function transitions(style: CSSStyleDeclaration) {
      const durations = list(style.transitionDuration);
      const delays = list(style.transitionDelay);
      return list(style.transitionProperty).flatMap((property, index) => {
        const duration = at(durations, index);
        const delay = at(delays, index);
        return seconds(duration) + seconds(delay) > 0
          ? [`transition ${property} ${duration}${seconds(delay) === 0 ? '' : ` after ${delay}`}`]
          : [];
      });
    }

    function animations(style: CSSStyleDeclaration) {
      const durations = list(style.animationDuration);
      const counts = list(style.animationIterationCount);
      return list(style.animationName).flatMap((name, index) => {
        const duration = at(durations, index);
        const count = at(counts, index);
        const moves =
          seconds(duration) > longestAnimation || count === 'infinite' || Number(count) > 1;
        return name !== 'none' && moves ? [`animation ${name} ${duration} x ${count}`] : [];
      });
    }

    function describe(element: Element) {
      const id = element.id ? `#${element.id}` : '';
      const classes = (element.getAttribute('class') ?? '').split(/\s+/).filter(Boolean);
      return [`${element.localName}${id}`, ...classes].join('.');
    }

    function visit(element: Element, path: string[], shadowHosts: string) {
      const ownPath = [...path, describe(element)];
      const where = `${shadowHosts}${ownPath.slice(-3).join(' > ')}`;

      for (const pseudo of ['', '::before', '::after']) {
        const style = window.getComputedStyle(element, pseudo || null);
        const motion = [...transitions(style), ...animations(style)];
        if (motion.length > 0) {
          found.push(`${where}${pseudo}: ${motion.join(', ')}`);
        }
      }

      for (const child of element.children) {
        visit(child, ownPath, shadowHosts);
      }
      for (const child of element.shadowRoot?.children ?? []) {
        visit(child, [], `${where} >> shadow root >> `);
      }
    }

    visit(subject, [], '');
    return found;
  });
}
