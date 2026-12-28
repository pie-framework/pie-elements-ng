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
 * moment it was replaced.
 *
 * A reset equals the state before the first key when that had no answers either, so it is taken for
 * an echo until that state expires.
 */
export class SessionEchoes {
  private pending = new PendingEchoes();
  private latest: MathAnswers | undefined = undefined;

  /** Write the student's changes into the element's session. */
  change(session: MathSession, changes: MathAnswers): void {
    this.pending.push(sessionKey(session));
    Object.assign(session, changes);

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

    // The host re-sent the object the element writes to.
    if (next && next === current && key === latestKey) {
      return;
    }

    const sameSession = next?.id === undefined || current?.id === undefined || next.id === current.id;

    if (!next || !this.latest || !sameSession) {
      this.clear();
      return;
    }

    if (this.pending.take(key)) {
      Object.assign(next, clone(this.latest));
      return;
    }

    // Every replaced state is older than the latest one.
    this.pending.clear();

    if (key !== latestKey) {
      this.latest = undefined;
    }
  }

  clear(): void {
    this.pending.clear();
    this.latest = undefined;
  }
}
