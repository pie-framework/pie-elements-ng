import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../src/delivery/main.js', () => ({ default: () => null }));
vi.mock('@pie-element/shared-math-rendering-mathjax', () => ({ renderMath: () => {} }));
vi.mock('@pie-lib/render-ui', () => ({
  default: { EnableAudioAutoplayImage: () => null },
  EnableAudioAutoplayImage: () => null,
  createUniqueId: (prefix: string) => `${prefix}-test`,
}));
vi.mock('@pie-lib/drag', () => ({ answerMaskingTargets: () => [] }));
vi.mock('react-dom/client', () => ({
  createRoot: () => ({ render: () => {}, unmount: () => {} }),
}));

const { default: DragInTheBlank, isComplete } = await import('../src/delivery/index.js');

const TAG = 'pie-drag-in-the-blank-audio-complete-test';
if (!customElements.get(TAG)) {
  customElements.define(TAG, DragInTheBlank as CustomElementConstructor);
}

const PROMPT_AUDIO = '<div class="main-container"><div class="preview-prompt"><audio src="prompt.mp3"></audio></div></div>';

// A model/session pair whose response alone counts as complete.
const answeredModel = { responseAreasToBeFilled: 1 };
const answeredSession = () => ({ value: { 0: 'c1' } });

function create(modelFlags: Record<string, boolean>) {
  const element = document.createElement(TAG) as any;
  document.body.appendChild(element);
  element.session = answeredSession();
  element.model = { ...answeredModel, ...modelFlags };
  vi.advanceTimersByTime(100);
  return element;
}

describe('drag-in-the-blank audio requirement', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
    document.body.innerHTML = '';
  });

  it.each([
    // autoplay, completeAudio, audioComplete, expected
    [false, true, false, false],
    [false, true, true, true],
    [true, true, false, false],
    [true, true, true, true],
    [false, false, false, true],
    [true, false, false, true],
  ])(
    'autoplay=%s completeAudio=%s audioComplete=%s -> %s',
    (autoplayAudioEnabled, completeAudioEnabled, audioComplete, expected) => {
      const element = create({ autoplayAudioEnabled, completeAudioEnabled });
      element.innerHTML = PROMPT_AUDIO;
      if (audioComplete) element.promptAudio.recordEnd();

      expect(isComplete(element.session, element._model, element.promptAudio, element)).toBe(expected);
    },
  );

  it('ignores completeAudioEnabled when the prompt has no audio', () => {
    const element = create({ completeAudioEnabled: true });

    expect(isComplete(element.session, element._model, element.promptAudio, element)).toBe(true);
  });

  it('lets a host skip the wait through audioComplete', () => {
    const element = create({ completeAudioEnabled: true });
    element.innerHTML = PROMPT_AUDIO;
    element.audioComplete = true;

    expect(isComplete(element.session, element._model, element.promptAudio, element)).toBe(true);
    expect(element.session.audioEndTime).toBeUndefined();
  });
});

describe('drag-in-the-blank prompt audio tracking', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
    document.body.innerHTML = '';
  });

  async function mount(modelFlags: Record<string, boolean>) {
    const element = create(modelFlags);

    // The React tree is mocked, so stand in for the markup it renders around the prompt.
    element.innerHTML = PROMPT_AUDIO;
    await Promise.resolve();

    const events: CustomEvent[] = [];
    element.addEventListener('session-changed', (event: Event) => {
      events.push(event as CustomEvent);
    });
    const audio = element.querySelector('audio') as HTMLAudioElement;
    return { element, events, audio };
  }

  it('marks the item complete when the audio ends with autoplay off', async () => {
    const { element, events, audio } = await mount({
      autoplayAudioEnabled: false,
      completeAudioEnabled: true,
    });

    expect(isComplete(element.session, element._model, element.promptAudio, element)).toBe(false);

    audio.dispatchEvent(new Event('playing'));
    audio.dispatchEvent(new Event('ended'));
    vi.advanceTimersByTime(100);

    expect(element.promptAudio.hasEnded).toBe(true);
    expect(element.session.audioStartTime).toEqual(expect.any(Number));
    expect(element.session.audioEndTime).toEqual(expect.any(Number));
    expect(events.at(-1)?.detail.complete).toBe(true);
  });

  it('does not show the enable-autoplay overlay with autoplay off', async () => {
    const { element } = await mount({ autoplayAudioEnabled: false, completeAudioEnabled: true });

    vi.advanceTimersByTime(600);

    expect(element.querySelector('.play-audio-info')).toBeNull();
  });

  it('does not track the audio when neither flag is on', async () => {
    const { element, audio } = await mount({
      autoplayAudioEnabled: false,
      completeAudioEnabled: false,
    });

    audio.dispatchEvent(new Event('ended'));

    expect(element.promptAudio.hasEnded).toBe(false);
  });
});

describe('drag-in-the-blank autoplay policy', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
    document.body.innerHTML = '';
  });

  async function mount(modelFlags: Record<string, boolean>, html = PROMPT_AUDIO) {
    const element = create(modelFlags);
    element.innerHTML = html;
    await Promise.resolve();
    const events: CustomEvent[] = [];
    element.addEventListener('session-changed', (event: Event) => {
      events.push(event as CustomEvent);
    });
    return { element, events, audio: element.querySelector('audio') as HTMLAudioElement };
  }

  it('offers to enable blocked autoplay when autoplay is on', async () => {
    const { element } = await mount({ autoplayAudioEnabled: true });

    vi.advanceTimersByTime(600);

    expect(element.querySelector('.play-audio-info')).not.toBeNull();
  });

  it('treats a hold as autoplay off', async () => {
    const { element } = await mount({ autoplayAudioEnabled: true, autoplayAudioHeld: true });

    vi.advanceTimersByTime(600);

    expect(element.querySelector('.play-audio-info')).toBeNull();
  });

  it('stops waiting on audio that fails to load', async () => {
    const { element, events, audio } = await mount({ completeAudioEnabled: true });

    expect(isComplete(element.session, element._model, element.promptAudio, element)).toBe(false);

    audio.dispatchEvent(new Event('error'));
    vi.advanceTimersByTime(100);

    expect(isComplete(element.session, element._model, element.promptAudio, element)).toBe(true);
    expect(events.at(-1)?.detail.complete).toBe(true);
  });

  it('does not wait on audio the item declares but does not supply', async () => {
    const { element } = await mount(
      { completeAudioEnabled: true },
      '<div class="main-container"><div class="preview-prompt"><audio><source src=""></audio></div></div>',
    );

    expect(isComplete(element.session, element._model, element.promptAudio, element)).toBe(true);
  });

  it('does not wait on audio a resumed session already played', async () => {
    const { element } = await mount({ completeAudioEnabled: true });
    element.session = { ...answeredSession(), audioEndTime: 1 };
    element.innerHTML = PROMPT_AUDIO;

    expect(isComplete(element.session, element._model, element.promptAudio, element)).toBe(true);
  });
});
