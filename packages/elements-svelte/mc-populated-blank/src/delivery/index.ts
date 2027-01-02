import McPopulatedBlankComponent from './McPopulatedBlank.svelte';
import { defineDeliveryElement } from '@pie-lib/delivery-events-svelte';
import type { McPopulatedBlankModel, McPopulatedBlankSession } from '../types.js';
import { selectedChoiceId } from '../shared/session.js';
import { subscribeReadsMarkedHiddenText } from '@pie-element/shared-player-events';
import { PromptAudioTracker } from '@pie-element/shared-utils';

const DeliveryElement = defineDeliveryElement<McPopulatedBlankModel, McPopulatedBlankSession>(
  McPopulatedBlankComponent,
  { isComplete: (_model, session) => !!selectedChoiceId(session) }
);

/**
 * Audio the learner must hear to the end before a pick counts as complete,
 * whether autoplay or the learner started it. An item declaring audio without
 * an `audioUrl` has none to hear.
 */
function requiresAudioCompletion(model: McPopulatedBlankModel | undefined): boolean {
  return !!model?.completeAudioEnabled && !!model?.hasAudio && !!model?.audioUrl;
}

class McPopulatedBlankElement extends DeliveryElement {
  readonly promptAudio = new PromptAudioTracker<McPopulatedBlankSession>({
    session: () => this.session,
    // Timing reaches the component too, which builds the learner's next pick from the session it renders.
    writeSession: (next) => this.writeSession(next),
    announce: () => this.dispatchSessionChanged(),
  });
  declare onAudioStarted: () => void;
  declare onAudioEnded: () => void;
  declare onAudioFailed: () => void;
  declare readsMarkedHiddenText: boolean;
  #disconnectReadAloud: (() => void) | null = null;

  constructor() {
    super();
    this.onAudioStarted = () => this.promptAudio.recordStart();
    this.onAudioEnded = () => this.promptAudio.recordEnd();
    this.onAudioFailed = () => this.promptAudio.recordFailure();
  }

  connectedCallback(): void {
    super.connectedCallback();
    this.#disconnectReadAloud ??= subscribeReadsMarkedHiddenText(this, (reads) => {
      this.readsMarkedHiddenText = reads;
    });
  }

  disconnectedCallback(): void {
    super.disconnectedCallback();
    this.#disconnectReadAloud?.();
    this.#disconnectReadAloud = null;
    // The next host may never answer.
    this.readsMarkedHiddenText = false;
  }

  set model(m: McPopulatedBlankModel | undefined) {
    // Autoplay re-fires only for a new `audioUrl`, so a re-set of the same
    // model must keep a finished playback counted.
    this.promptAudio.follow(m?.audioUrl);
    super.model = m;
  }

  get model(): McPopulatedBlankModel | undefined {
    return super.model;
  }

  /** Whether the prompt audio counts as played. A host sets it to skip the `completeAudioEnabled` wait. */
  get audioComplete(): boolean {
    return this.promptAudio.hasEnded;
  }

  set audioComplete(value: boolean) {
    this.promptAudio.markPlayed(!!value);
  }

  isComplete(): boolean {
    return super.isComplete() && !(requiresAudioCompletion(this.model) && this.promptAudio.pending);
  }
}

export default McPopulatedBlankElement;
