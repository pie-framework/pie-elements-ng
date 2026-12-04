// Controllers also run server-side, so these run without a DOM.
// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { model } from '../src/controller/index.js';

const question = (extra: object = {}) =>
  ({
    ...{
      element: 'video-stimulus',
      media: {
        version: 1,
        id: 'v',
        kind: 'video',
        label: '',
        lang: '',
        sources: [{ src: 'https://cdn.example.org/v.mp4', type: 'video/mp4' }],
      },
    },
    ...extra,
  }) as any;
const env = (locale?: string) =>
  ({ mode: 'gather', role: 'student', ...(locale ? { locale } : {}) }) as any;

// `contentLanguage` is what the host stamps as `lang` and `dir`; `language` stays the chrome's
// fallback, the item's declared language, so a host that sets no interface locale renders as before.
describe('content language', () => {
  it("takes the player's env.locale for an item that declares none", async () => {
    const view = (await model(question(), undefined, env('ar'))) as any;
    expect(view.contentLanguage).toBe('ar');
    expect(view.language).toBeUndefined();
  });

  it("prefers the item's declared language over env.locale", async () => {
    const view = (await model(question({ language: 'es-ES' }), undefined, env('ar'))) as any;
    expect(view.contentLanguage).toBe('es-ES');
    expect(view.language).toBe('es-ES');
  });

  it('is unset when neither names a language', async () => {
    const view = (await model(question(), undefined, env())) as any;
    expect(view.contentLanguage).toBeUndefined();
  });
});
