import { useCallback, useEffect, useMemo, useRef, useState } from "preact/hooks";
import type { Rng } from "../engine/rng.ts";
import { chooseProblem, chooseReplay } from "../engine/select.ts";
import {
  applyGuess,
  finishProblem,
  initialState,
  nextFacet,
  setDifficulty,
  startProblem,
  type GameState,
  type GuessOutcome,
  type Mode,
} from "../engine/state.ts";
import type { Remote } from "../storage/save.ts";
import { reconcile } from "../storage/save.ts";
import type { Facet, LoadedProblem } from "../types.ts";
import { ExhaustedView } from "./Exhausted.tsx";
import { Header } from "./Header.tsx";
import { ProblemView } from "./ProblemView.tsx";
import { Settings } from "./Settings.tsx";

export interface AppProps {
  bank: LoadedProblem[];
  initial: GameState | null;
  rng: Rng;
  now?: () => number;
  saveLocal: (state: GameState) => void;
  /** Present when the page may have a remote save (it runs as an artifact). */
  connectRemote?: () => Promise<Remote | null>;
  initialWrap?: boolean;
  onWrapChange?: (wrap: boolean) => void;
}

/** Longest wait for the remote save before letting you play anyway. */
const SYNC_TIMEOUT_MS = 10_000;

export function App({
  bank,
  initial,
  rng,
  now = Date.now,
  saveLocal,
  connectRemote,
  initialWrap = false,
  onWrapChange,
}: AppProps) {
  const byId = useMemo(() => new Map(bank.map((p) => [p.id, p])), [bank]);

  /** Drop a current problem the bank no longer has, then deal one if none is on screen. */
  const settle = useCallback(
    (s: GameState): GameState => {
      let next = s.current && !byId.has(s.current.id) ? { ...s, current: null } : s;
      if (!next.current) {
        const sel = chooseProblem(bank, next, rng);
        if (sel.kind === "fresh") {
          const options = sel.fallbackFrom === undefined ? {} : { fallbackFrom: sel.fallbackFrom };
          next = startProblem(next, sel.problem, rng, options);
        }
      }
      return next;
    },
    [bank, byId, rng],
  );

  // A fresh device starts at updatedAt 0, so any saved copy with progress wins.
  const [state, setState] = useState<GameState>(() => settle(initial ?? initialState(0)));
  const [feedback, setFeedback] = useState<{
    id: string;
    byFacet: Partial<Record<Facet, GuessOutcome>>;
  }>({
    id: "",
    byFacet: {},
  });
  const [levelUp, setLevelUp] = useState<number | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [wrap, setWrap] = useState(initialWrap);
  const [syncing, setSyncing] = useState(Boolean(connectRemote));

  const stateRef = useRef(state);
  stateRef.current = state;
  const remoteRef = useRef<Remote | null>(null);
  const remoteSavedAt = useRef<number | null>(null);

  // Save every change locally; save to the remote copy when you've done something.
  useEffect(() => {
    saveLocal(state);
    const remote = remoteRef.current;
    if (remote && !syncing && state.updatedAt !== remoteSavedAt.current && state.updatedAt > 0) {
      remoteSavedAt.current = state.updatedAt;
      remote.save(state);
    }
  }, [state, syncing, saveLocal]);

  // Load the remote copy once, and play from whichever copy is newer.
  useEffect(() => {
    if (!connectRemote) return;
    let cancelled = false;
    const timer = setTimeout(() => setSyncing(false), SYNC_TIMEOUT_MS);
    void (async () => {
      const remote = await connectRemote();
      let saved: GameState | null = null;
      let loaded = false;
      try {
        saved = remote ? await remote.load() : null;
        loaded = true;
      } catch {
        // Couldn't read the remote copy: leave it alone for this visit rather
        // than overwrite progress we never saw.
      }
      if (cancelled) return;
      if (remote && loaded) {
        remoteRef.current = remote;
        const local = stateRef.current;
        const { state: winner } = reconcile(local, saved);
        if (winner && winner !== local) {
          remoteSavedAt.current = winner.updatedAt;
          setState(settle(winner));
        }
        // When the local copy won, the save effect pushes it once syncing ends.
      }
      clearTimeout(timer);
      setSyncing(false);
    })();
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [connectRemote, settle]);

  const current = state.current;
  const problem = current ? byId.get(current.id) : undefined;

  const guess = useCallback(
    (facet: Facet, option: number) => {
      const s = stateRef.current;
      const p = s.current ? byId.get(s.current.id) : undefined;
      if (!p || !s.current || nextFacet(s.current) !== facet) return;
      const { state: next, outcome } = applyGuess(s, p, facet, option, now());
      setState(next);
      setFeedback((f) => ({
        id: p.id,
        byFacet: { ...(f.id === p.id ? f.byFacet : {}), [facet]: outcome },
      }));
      if (outcome.levelUp !== undefined) setLevelUp(outcome.levelUp);
    },
    [byId, now],
  );

  const nextProblem = useCallback(() => {
    setState((s) => settle(s.current ? finishProblem(s, now()) : s));
    window.scrollTo?.({ top: 0 });
  }, [settle, now]);

  const changeDifficulty = useCallback(
    (mode: Mode, level: number) => setState((s) => settle(setDifficulty(s, mode, level, now()))),
    [settle, now],
  );

  const playLevel = useCallback(
    (level: number) => changeDifficulty("manual", level),
    [changeDifficulty],
  );

  const replay = useCallback(() => {
    setState((s) => {
      const level = s.mode === "auto" ? s.level : s.manualLevel;
      const p = chooseReplay(bank, s, level);
      return p ? startProblem(s, p, rng, { replay: true }) : s;
    });
  }, [bank, rng]);

  const reset = useCallback(() => {
    setFeedback({ id: "", byFacet: {} });
    setLevelUp(null);
    setState(settle(initialState(now())));
    setSettingsOpen(false);
  }, [settle, now]);

  const changeWrap = useCallback(
    (w: boolean) => {
      setWrap(w);
      onWrapChange?.(w);
    },
    [onWrapChange],
  );

  // Keyboard: 1–4 or A–D answer, Enter or N moves on after the explanation.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (settingsOpen || syncing || e.metaKey || e.ctrlKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      if (target && /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName)) return;
      const s = stateRef.current;
      if (!s.current) return;
      const facet = nextFacet(s.current);
      if (facet) {
        const index =
          "1234".indexOf(e.key) >= 0 ? "1234".indexOf(e.key) : "abcd".indexOf(e.key.toLowerCase());
        const option = index >= 0 && e.key.length === 1 ? s.current.order[facet][index] : undefined;
        if (option !== undefined) {
          e.preventDefault();
          guess(facet, option);
        }
      } else if (e.key === "Enter" || e.key.toLowerCase() === "n") {
        if (target?.tagName === "BUTTON" || target?.tagName === "A") return;
        e.preventDefault();
        nextProblem();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [settingsOpen, syncing, guess, nextProblem]);

  useEffect(() => {
    if (levelUp === null) return;
    const t = setTimeout(() => setLevelUp(null), 5000);
    return () => clearTimeout(t);
  }, [levelUp]);

  const selection = !current ? chooseProblem(bank, state, rng) : null;

  return (
    <div class="app">
      <Header state={state} onSettings={() => setSettingsOpen(true)} />
      {levelUp !== null && (
        <div class="toast" role="status" onClick={() => setLevelUp(null)}>
          <strong>Level {levelUp}</strong> unlocked. Problems get harder from here.
        </div>
      )}
      <main class="main">
        {current && problem ? (
          <ProblemView
            key={`${problem.id}:${current.replay}`}
            problem={problem}
            current={current}
            feedback={feedback.id === problem.id ? feedback.byFacet : {}}
            wrap={wrap}
            locked={syncing}
            onGuess={guess}
            onNext={nextProblem}
          />
        ) : selection?.kind === "exhausted" ? (
          <ExhaustedView
            selection={selection}
            total={bank.length}
            onLevel={playLevel}
            onReplay={replay}
          />
        ) : (
          <p class="empty">No problems in the bank yet.</p>
        )}
      </main>
      {settingsOpen && (
        <Settings
          state={state}
          bank={bank}
          wrap={wrap}
          onWrap={changeWrap}
          onDifficulty={changeDifficulty}
          onReset={reset}
          onClose={() => setSettingsOpen(false)}
        />
      )}
    </div>
  );
}
