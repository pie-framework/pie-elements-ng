/**
 * Whether the page runs in WebKit as Safari ships it: Safari on a Mac, every browser on an iPhone or iPad, and an
 * app's web view there. VoiceOver in WebKit needs more time than screen readers elsewhere for some of what the drag
 * elements do (see `announcementClearMs`), and only there is it given that time.
 *
 * Chrome, Edge and Opera say "AppleWebKit" and "Safari/" too, but also "Chrome/" ("HeadlessChrome/" when
 * headless). Chrome and Firefox on iOS say "CriOS/" and "FxiOS/", and are WebKit. A web view in an iOS app says "Mobile/" and no "Safari/". The test DOMs
 * (happy-dom, jsdom) say neither, so they count as other browsers.
 */
export const isWebKit = (): boolean => {
  if (typeof navigator === 'undefined' || typeof navigator.userAgent !== 'string') {
    return false;
  }

  const agent = navigator.userAgent;

  return /AppleWebKit\//.test(agent) && /\b(?:Safari|Mobile)\//.test(agent) && !/Chrom(?:e|ium)\//.test(agent);
};
