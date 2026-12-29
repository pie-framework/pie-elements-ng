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

  forget(value: string): void {
    this.entries = this.entries.filter((entry) => entry.value !== value);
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

const NO_ANSWERS = sessionKey();

/**
 * `PendingEchoes` for the session of a math element: a host that keeps its own copy hands it back
 * through the element's `session` property. A host may copy a state at any time until the next key,
 * so `pending` holds the states that keys replaced, the one the host set included, each from the
 * moment it was replaced. A player hands each state back at once while a host behind it returns its
 * copies later, so echoes come in any order and the latest state coming back ends none of them.
 *
 * A reset equals the state before the first key when that had no answers either, so it is taken for
 * an echo until that state expires or the host hands the latest answers back.
 */
export class SessionEchoes {
  private pending = new PendingEchoes();
  private latest: MathAnswers | undefined = undefined;
  /** The id last seen: a host can give the object the element writes to another one. */
  private sessionId: string | undefined = undefined;

  /** Write the student's changes into the element's session. */
  change(session: MathSession, changes: MathAnswers): void {
    if (!this.isSameSession(session)) {
      this.clear();
    }

    this.pending.push(sessionKey(session));
    Object.assign(session, changes);
    this.sessionId = session.id;

    const { answers, response, completeAnswer } = session;
    this.latest = clone({ answers, response, completeAnswer });
  }

  /**
   * Receive the session a host sets. A late echo gets the newer answers written into it; any other
   * session is left as the host set it.
   *
   * @param next the session being set
   * @param current the element's session until now
   */
  receive(next: MathSession | null | undefined, current?: MathSession | null): void {
    const key = next ? sessionKey(next) : undefined;
    const latestKey = this.latest && sessionKey(this.latest);
    const sameSession = this.isSameSession(next);

    this.sessionId = next?.id;

    // The host re-sent the object the element writes to.
    if (next && next === current && sameSession && key === latestKey) {
      return;
    }

    if (!next || !this.latest || !sameSession) {
      this.clear();
      return;
    }

    if (key === latestKey) {
      // The host has the answers, so a session without them is a new attempt from here on.
      this.pending.forget(NO_ANSWERS);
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

  private isSameSession(session: MathSession | null | undefined): boolean {
    return session?.id === undefined || this.sessionId === undefined || session.id === this.sessionId;
  }
}
