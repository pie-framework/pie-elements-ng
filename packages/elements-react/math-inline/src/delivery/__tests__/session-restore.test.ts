import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';

vi.mock('@pie-element/shared-math-rendering-mathjax', () => ({ renderMath: () => {} }));
vi.mock('mathlive', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  MathfieldElement: (await import('./fake-mathlive')).FakeMathfieldElement,
}));

// Load MathLive before the first field mounts, as on a page that already shows math.
beforeAll(async () => {
  const { loadMathLive } = await import('@pie-lib/math-input-mathlive');
  await loadMathLive();
}, 10_000);

const { default: MathInline } = await import('../index.js');

type Session = { id?: string; answers?: Record<string, { value: string }>; response?: string };
type Host = HTMLElement & { model: object; session: Session };
type Field = HTMLElement & {
  value: string;
  position: number;
  getPrompts(): string[];
  getPromptValue(id: string): string;
  insert(latex: string): boolean;
};

const TAG = 'test-math-inline-session-restore';
customElements.define(TAG, MathInline as unknown as CustomElementConstructor);

const model = (responseType: 'Advanced Multi' | 'Simple', expression = 'x={{response}}+{{response}}') => ({
  id: '1',
  config: {
    id: '1',
    expression,
    responseType,
    responses: [{ id: '1', answer: 'x', alternates: {} }],
    env: { mode: 'gather', role: 'student' },
  },
});

const answers = (first: string, second = '') => ({ r1: { value: first }, r2: { value: second } });

const fields = (el: Host) => [...el.querySelectorAll<Field>('math-field')];

/** What the answer boxes show, by response id. */
const shown = (el: Host) =>
  Object.fromEntries(fields(el).flatMap((field) => field.getPrompts().map((id) => [id, field.getPromptValue(id)])));

async function mount(itemModel: object, session: Session, count: number) {
  const el = document.createElement(TAG) as Host;
  document.body.appendChild(el);
  el.model = itemModel;
  el.session = session;
  await vi.waitFor(() => expect(fields(el)).toHaveLength(count));
  return el;
}

/** Type into the first box, and wait until the element has stored it. */
async function type(el: Host, key: string) {
  const field = fields(el)[0];
  field.position = 0;
  field.insert(key);
  const typed = shown(el).r1;
  await vi.waitFor(() => expect(el.session.answers?.r1.value).toBe(typed));
}

/** Time for a session the host set to have rendered. */
const settle = () => new Promise((resolve) => setTimeout(resolve, 50));

afterEach(() => {
  vi.restoreAllMocks();
  document.body.innerHTML = '';
});

describe('math-inline session set while the answer box is shown', () => {
  it('shows each answer the host sets, also one typed earlier and none at all', async () => {
    const el = await mount(model('Advanced Multi'), { id: 's', answers: answers('1') }, 1);
    await type(el, '2');

    for (const next of ['5', '', '12']) {
      el.session = { id: 's', answers: answers(next, '9') };
      await vi.waitFor(() => expect(shown(el)).toEqual({ r1: next, r2: '9' }));
    }

    el.session = { id: 's' };
    await vi.waitFor(() => expect(shown(el)).toEqual({ r1: '', r2: '' }));
  });

  it('keeps newer keys when the host hands an earlier session back late', async () => {
    const el = await mount(model('Advanced Multi'), { id: 's' }, 1);
    await type(el, '1');
    const earlier = structuredClone(el.session);
    await type(el, '2');
    await type(el, '3');

    // A host that polls hands the same session back more than once.
    for (const late of [earlier, structuredClone(earlier)]) {
      el.session = late;
      await settle();
      expect(shown(el).r1).toBe('123');
      expect(late.answers?.r1.value).toBe('123');
    }

    await type(el, '4');
    expect(el.session.answers?.r1.value).toBe('1234');
  });

  it('keeps newer keys on a late copy after a player handed back the latest session', async () => {
    const el = await mount(model('Advanced Multi'), { id: 's' }, 1);
    // The player sets a copy of the session after each key.
    const typeInPlayer = async (key: string) => {
      await type(el, key);
      el.session = structuredClone(el.session);
      await settle();
      return structuredClone(el.session);
    };
    const first = await typeInPlayer('1');
    const second = await typeInPlayer('2');

    el.session = first;
    await settle();
    expect(shown(el).r1).toBe('12');

    await typeInPlayer('3');
    el.session = second;
    await settle();
    expect(shown(el).r1).toBe('123');
    expect(el.session.answers?.r1.value).toBe('123');

    // A new attempt, once the session without answers from before the first key expired.
    const later = Date.now() + 5000;
    vi.spyOn(Date, 'now').mockReturnValue(later);
    el.session = { id: 's' };
    await settle();
    expect(shown(el)).toEqual({ r1: '', r2: '' });
  });

  it('opens a new attempt empty right after the first keys when the player has another session id', async () => {
    const el = await mount(model('Advanced Multi'), { id: 's' }, 1);
    const player = Object.assign(document.createElement('pie-item-player'), { session: { id: 'attempt-1' } });
    document.body.appendChild(player).appendChild(el);
    await vi.waitFor(() => expect(fields(el)).toHaveLength(1));
    el.session = { id: 's' };
    await type(el, '1');
    await type(el, '2');

    player.session = { id: 'attempt-2' };
    el.session = { id: 's' };
    await settle();
    expect(shown(el)).toEqual({ r1: '', r2: '' });

    await type(el, '7');
    expect(el.session.answers?.r1.value).toBe('7');
  });

  it.each([
    ['', undefined],
    [', after a player set a copy of the latest one', (session: Session) => structuredClone(session)],
    [', after a player set the latest one again', (session: Session) => session],
  ])('keeps the first keys when the host hands back a session copied before them%s', async (_name, handBack) => {
    const el = await mount(model('Advanced Multi'), { id: 's' }, 1);
    const untouched = structuredClone(el.session);
    await type(el, '1');
    await type(el, '2');

    if (handBack) {
      el.session = handBack(el.session);
      await settle();
    }

    el.session = untouched;
    await settle();
    expect(shown(el).r1).toBe('12');

    await type(el, '3');
    expect(el.session.answers?.r1.value).toBe('123');
  });

  it('shows the answers to another question, even when they equal earlier keys', async () => {
    const el = await mount(model('Advanced Multi'), {}, 1);
    await type(el, '1');
    const earlier = structuredClone(el.session);
    await type(el, '2');

    el.model = { ...model('Advanced Multi'), id: '2' };
    el.session = earlier;

    await settle();
    expect(shown(el).r1).toBe('1');
  });

  it('shows the answers to another question of the controller with the same boxes', async () => {
    // The controller puts the question's id in `config`.
    const controllerModel = (id: string) => {
      const { config } = model('Advanced Multi');
      return { config: { ...config, id } };
    };
    const el = await mount(controllerModel('1'), {}, 1);
    await type(el, '1');
    const earlier = structuredClone(el.session);
    await type(el, '2');

    el.model = controllerModel('2');
    el.session = earlier;

    await settle();
    expect(shown(el).r1).toBe('1');
  });

  it('shows the answers to another question when the host changed the model in place', async () => {
    const itemModel = model('Advanced Multi');
    const el = await mount(itemModel, {}, 1);
    await type(el, '1');
    const earlier = structuredClone(el.session);
    await type(el, '2');

    itemModel.config.id = '2';
    el.model = itemModel;
    el.session = earlier;

    await settle();
    expect(shown(el).r1).toBe('1');
  });

  it('shows each Simple response the host sets, and keeps newer keys on a late echo', async () => {
    const el = await mount(model('Simple'), { id: 's' }, 1);
    const field = fields(el)[0];
    const typeSimple = async (value: string) => {
      field.value = value;
      field.dispatchEvent(new InputEvent('input', { bubbles: true }));
      await vi.waitFor(() => expect(el.session.response).toBe(value));
    };

    const untouched = structuredClone(el.session);
    await typeSimple('1');
    el.session = untouched;
    await settle();
    expect(field.value).toBe('1');

    const earlier = structuredClone(el.session);
    await typeSimple('12');
    el.session = earlier;
    await settle();
    expect(field.value).toBe('12');

    for (const response of ['5', '', '12']) {
      el.session = { id: 's', response };
      await vi.waitFor(() => expect(field.value).toBe(response));
    }

    el.session = { id: 's' };
    await vi.waitFor(() => expect(field.value).toBe(''));
  });
});
