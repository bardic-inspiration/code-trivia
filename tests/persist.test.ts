import { describe, expect, it, vi } from "vitest";
import { newer, parseState } from "../src/engine/persist.ts";
import { seededRng } from "../src/engine/rng.ts";
import { applyGuess, initialState, startProblem } from "../src/engine/state.ts";
import {
  LOCAL_KEY,
  loadLocal,
  reconcile,
  remoteStore,
  saveLocal,
  type RemoteDoc,
} from "../src/storage/save.ts";
import { makeProblem } from "./fixtures.ts";

function midProblemState() {
  const p = makeProblem("p", 2);
  const s = startProblem(initialState(10), p, seededRng(3));
  return applyGuess(s, p, "what", 0, 11).state;
}

describe("parsing saved state", () => {
  it("round-trips through JSON, including a problem in progress", () => {
    const s = midProblemState();
    expect(parseState(JSON.parse(JSON.stringify(s)))).toEqual(s);
  });

  it("rejects anything that isn't a whole, valid state", () => {
    const good = JSON.parse(JSON.stringify(midProblemState()));
    expect(parseState(null)).toBeNull();
    expect(parseState({ ...good, version: 2 })).toBeNull();
    expect(parseState({ ...good, totalXp: -1 })).toBeNull();
    expect(parseState({ ...good, mode: "hard" })).toBeNull();
    expect(parseState({ ...good, results: { x: { correct: {} } } })).toBeNull();
    expect(parseState({ ...good, current: { ...good.current, picks: { what: 7 } } })).toBeNull();
    expect(
      parseState({
        ...good,
        current: { ...good.current, order: { ...good.current.order, how: [0, 0, 1, 2] } },
      }),
    ).toBeNull();
  });

  it("clamps levels into range", () => {
    const good = JSON.parse(JSON.stringify(initialState(0)));
    expect(parseState({ ...good, level: 99, manualLevel: -3 })).toMatchObject({
      level: 10,
      manualLevel: 1,
    });
  });

  it("prefers the copy changed most recently", () => {
    const a = initialState(1);
    const b = initialState(2);
    expect(newer(a, b)).toBe(b);
    expect(newer(b, a)).toBe(b);
    expect(newer(null, a)).toBe(a);
    expect(newer(a, null)).toBe(a);
  });
});

describe("local save", () => {
  it("saves and loads through storage, and ignores garbage", () => {
    const store = new Map<string, string>();
    const storage = {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => void store.set(k, v),
    } as unknown as Storage;
    expect(loadLocal(storage)).toBeNull();
    const s = midProblemState();
    saveLocal(s, storage);
    expect(loadLocal(storage)).toEqual(s);
    store.set(LOCAL_KEY, "{not json");
    expect(loadLocal(storage)).toBeNull();
  });

  it("survives storage that throws", () => {
    const storage = {
      getItem: () => {
        throw new Error("blocked");
      },
      setItem: () => {
        throw new Error("blocked");
      },
    } as unknown as Storage;
    expect(loadLocal(storage)).toBeNull();
    expect(() => saveLocal(initialState(0), storage)).not.toThrow();
  });
});

describe("remote save", () => {
  it("keeps one write in flight and collapses a burst into the latest state", async () => {
    const writes: number[] = [];
    let release: () => void = () => {};
    const doc: RemoteDoc = {
      get: async () => ({ exists: false, data: () => undefined }),
      set: vi.fn(
        (data: Record<string, unknown>) =>
          new Promise<void>((resolve) => {
            writes.push((data.state as { updatedAt: number }).updatedAt);
            release = resolve;
          }),
      ),
    };
    const remote = remoteStore(doc);
    remote.save(initialState(1));
    remote.save(initialState(2));
    remote.save(initialState(3));
    expect(writes).toEqual([1]);
    release();
    await vi.waitFor(() => expect(writes).toEqual([1, 3]));
    release();
  });

  it("loads a saved state, or nothing when the document is missing or bad", async () => {
    const s = midProblemState();
    const make = (exists: boolean, state: unknown): RemoteDoc => ({
      get: async () => ({ exists, data: () => ({ state }) }),
      set: async () => {},
    });
    expect(await remoteStore(make(true, JSON.parse(JSON.stringify(s)))).load()).toEqual(s);
    expect(await remoteStore(make(false, undefined)).load()).toBeNull();
    expect(await remoteStore(make(true, { version: 9 })).load()).toBeNull();
  });

  it("reconciles to the newest copy and pushes it when the remote is behind", () => {
    const old = initialState(1);
    const fresh = initialState(2);
    expect(reconcile(fresh, old)).toEqual({ state: fresh, pushRemote: true });
    expect(reconcile(old, fresh)).toEqual({ state: fresh, pushRemote: false });
    expect(reconcile(null, null)).toEqual({ state: null, pushRemote: false });
  });
});
