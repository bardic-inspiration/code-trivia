import { newer, parseState } from "../engine/persist.ts";
import type { GameState } from "../engine/state.ts";

/**
 * Where progress is saved. Two places, newest wins:
 *
 * - this browser's localStorage, always (instant, but per device and
 *   clearable);
 * - when the page runs as a claude.ai artifact, the viewer's private
 *   document in the artifact's `db` capability (follows you across devices).
 *
 * Either can be missing; the game works with neither.
 */

export const LOCAL_KEY = "code-trivia:state:v1";

export function loadLocal(storage: Storage | undefined = safeLocalStorage()): GameState | null {
  try {
    const raw = storage?.getItem(LOCAL_KEY);
    return raw ? parseState(JSON.parse(raw)) : null;
  } catch {
    return null;
  }
}

export function saveLocal(
  state: GameState,
  storage: Storage | undefined = safeLocalStorage(),
): void {
  try {
    storage?.setItem(LOCAL_KEY, JSON.stringify(state));
  } catch {
    // Storage full, blocked, or a private window: the cloud copy (if any) still saves.
  }
}

function safeLocalStorage(): Storage | undefined {
  try {
    return globalThis.localStorage;
  } catch {
    return undefined;
  }
}

/** The slice of the artifact `db` document API this uses. */
export interface RemoteDoc {
  get(): Promise<{ exists: boolean; data(): Record<string, unknown> | undefined }>;
  set(data: Record<string, unknown>): Promise<void>;
}

export interface Remote {
  load(): Promise<GameState | null>;
  save(state: GameState): void;
}

/**
 * Wrap a remote document so saves never overlap: one write in flight at a
 * time, and a burst of saves while it's in flight collapses into one
 * write of the latest state.
 */
export function remoteStore(doc: RemoteDoc, onError: (e: unknown) => void = () => {}): Remote {
  let inFlight = false;
  let pending: GameState | null = null;

  async function flush(): Promise<void> {
    while (pending) {
      const state = pending;
      pending = null;
      inFlight = true;
      try {
        await doc.set({ state: state as unknown as Record<string, unknown> });
      } catch (e) {
        onError(e);
      } finally {
        inFlight = false;
      }
    }
  }

  return {
    async load() {
      const snap = await doc.get();
      return snap.exists ? parseState(snap.data()?.state) : null;
    },
    save(state) {
      pending = state;
      if (!inFlight) void flush();
    },
  };
}

interface ClaudeRuntime {
  use(name: string): Promise<unknown>;
}

interface DbLike {
  doc(path: string): RemoteDoc;
}

interface UserLike {
  id(): Promise<string | null>;
}

/** Connect to the viewer's private progress document, if this page runs as an artifact. */
export async function connectRemote(onError?: (e: unknown) => void): Promise<Remote | null> {
  const claude = (globalThis as { claude?: ClaudeRuntime }).claude;
  if (!claude || typeof claude.use !== "function") return null;
  try {
    const [db, user] = (await Promise.all([claude.use("db"), claude.use("user")])) as [
      DbLike | null,
      UserLike | null,
    ];
    if (!db || !user) return null;
    const id = await user.id();
    if (!id) return null;
    return remoteStore(db.doc(`data/users/${id}/progress`), onError);
  } catch (e) {
    onError?.(e);
    return null;
  }
}

/**
 * Settle which saved copy to play from once the remote one has loaded, and
 * whether the remote copy needs to catch up.
 */
export function reconcile(
  local: GameState | null,
  remote: GameState | null,
): { state: GameState | null; pushRemote: boolean } {
  const state = newer(local, remote);
  return { state, pushRemote: state !== null && state !== remote };
}
