/** How long a reported value is still recognized when the parent hands it back. */
export const ECHO_LIFETIME_MS = 5000;

interface Echo {
  value: string;
  expires: number;
}

/** What a student entered, as `math-inline` and `math-templated` store it. */
interface MathAnswers {
  answers?: unknown;
  response?: unknown;
  completeAnswer?: unknown;
}

interface MathSession extends MathAnswers {
  id?: string;
}

/**
 * The values a component reported to its parent and may still get back.
 *
 * A parent that stores what it is told hands each value back, and may do so after the student typed
 * more. Written into the field, such a late echo removes the newer keys, while a value the
 * component never reported was set by the parent and has to be shown.
 */
export class PendingEchoes {
  entries: Echo[] = [];

  /** Record a value, before telling the parent. */
  push(value: string): void {
    this.forgetExpired();
    this.entries.push({ value, expires: Date.now() + ECHO_LIFETIME_MS });
  }

  /**
   * Whether `value` is an echo. Echoes arrive in the order they were reported, so this forgets
   * everything reported before it. It keeps the value itself: a parent may hand it back twice.
   */
  take(value: string | undefined): boolean {
    this.forgetExpired();

    const index = this.entries.findIndex((entry) => entry.value === value);

    if (index === -1) {
      return false;
    }

    this.entries = this.entries.slice(index);

    return true;
  }

  /** Whether `value` is an echo, for a parent whose copies can arrive in any order. */
  has(value: string | undefined): boolean {
    this.forgetExpired();

    return this.entries.some((entry) => entry.value === value);
  }

  clear(): void {
    this.entries = [];
  }

  forgetExpired(): void {
    const now = Date.now();

    this.entries = this.entries.filter(({ expires }) => expires > now);
  }
}

const clone = <T>(value: T): T => (value === undefined ? value : JSON.parse(JSON.stringify(value)));

/** The same text for the same content, whatever order a store returned the keys in. */
const signature = (value: unknown): string =>
  JSON.stringify(value, (_key, v: unknown) =>
    v && typeof v === 'object' && !Array.isArray(v)
      ? Object.fromEntries(Object.entries(v).sort(([a], [b]) => (a < b ? -1 : 1)))
      : v,
  );

const sessionKey = ({ answers, response }: MathAnswers = {}): string => signature({ answers, response });

/**
 * `PendingEchoes` for the session of a math element: a host that keeps its own copy hands it back
 * through the element's `session` property. A host may copy a state at any time until the next key,
 * so `pending` holds the states that keys replaced, the one the host set included, each from the
 * moment it was replaced. A player hands each state back at once while a host behind it returns its
 * copies later, so echoes come in any order and the latest state coming back ends none of them.
 *
 * A new attempt is no echo: the player around the element then holds a session with another id, while
 * a late copy keeps the id. Without that id, typed answers win over a reset. A reset equals the state
 * before the first key when that had no answers either, so it is taken for an echo, and shows the
 * typed answers, until that state expires. The latest state coming back does not shorten this: a host
 * can still hold a copy from before it.
 */
export class SessionEchoes {
  private pending = new PendingEchoes();
  private latest: MathAnswers | undefined = undefined;
  /** The id last seen: a host can give the object the element writes to another one. */
  private sessionId: string | undefined = undefined;
  /** The id of the player's session that the element's session came from. */
  private attemptId: string | undefined = undefined;

  /** `element` is the math element, whose player tells one attempt from another. */
  constructor(private element?: Element) {}

  /** Write the student's changes into the element's session. */
  change(session: MathSession, changes: MathAnswers): void {
    if (!this.isSameSession(session)) {
      this.clear();
    }

    // The player can hold the next attempt before the element receives it, so an id stays as received.
    this.attemptId ??= this.playerSessionId();
    this.pending.push(sessionKey(session));
    Object.assign(session, changes);
    this.sessionId = session.id;

    const { answers, response, completeAnswer } = session;
    this.latest = clone({ answers, response, completeAnswer });
  }

  /**
   * Receive the session a host sets. A late echo gets the newer answers written into it; any other
   * session is left as the host set it.
   */
  receive(next: MathSession | null | undefined): void {
    const key = next ? sessionKey(next) : undefined;
    const latestKey = this.latest && sessionKey(this.latest);
    const attemptId = this.playerSessionId();
    const newAttempt = !!attemptId && !!this.attemptId && attemptId !== this.attemptId;
    const sameSession = !newAttempt && this.isSameSession(next);

    this.sessionId = next?.id;
    this.attemptId = attemptId ?? this.attemptId;

    if (!next || !this.latest || !sameSession) {
      this.clear();
      return;
    }

    if (key === latestKey) {
      return;
    }

    if (this.pending.has(key)) {
      Object.assign(next, clone(this.latest));
      return;
    }

    this.clear();
  }

  clear(): void {
    this.pending.clear();
    this.latest = undefined;
  }

  /** A player without an id, or with an empty one, does not tell attempts apart. */
  private playerSessionId(): string | undefined {
    const player = this.element?.closest<Element & { session?: { id?: string } }>('pie-item-player, pie-player');

    return player?.session?.id || undefined;
  }

  private isSameSession(session: MathSession | null | undefined): boolean {
    return session?.id === undefined || this.sessionId === undefined || session.id === this.sessionId;
  }
}
