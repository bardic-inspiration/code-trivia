import { MAX_LEVEL, MIN_LEVEL, type Problem } from "../types.ts";
import { pick, type Rng } from "./rng.ts";
import { targetLevel, type GameState } from "./state.ts";

export type Selection<P extends Problem> =
  | { kind: "fresh"; problem: P; fallbackFrom?: number }
  | {
      kind: "exhausted";
      level: number;
      /** Other levels that still have new problems, nearest first. */
      alternatives: { level: number; fresh: number }[];
      /** Problems at `level` you've already played. */
      replayable: number;
    };

function freshAt<P extends Problem>(bank: readonly P[], state: GameState, level: number): P[] {
  return bank.filter((p) => p.difficulty === level && !(p.id in state.results));
}

/** Levels ordered by distance from `level`; on a tie the harder one comes first. */
export function nearbyLevels(level: number): number[] {
  const out: number[] = [];
  for (let d = 1; d < MAX_LEVEL; d++) {
    if (level + d <= MAX_LEVEL) out.push(level + d);
    if (level - d >= MIN_LEVEL) out.push(level - d);
  }
  return out;
}

/**
 * Choose the next problem: a new one at the target level. When the target
 * level has none left, auto mode moves to the nearest level that has (harder
 * first, so progress keeps counting); manual mode stops and offers choices.
 */
export function chooseProblem<P extends Problem>(
  bank: readonly P[],
  state: GameState,
  rng: Rng,
): Selection<P> {
  const level = targetLevel(state);
  const here = pick(freshAt(bank, state, level), rng);
  if (here) return { kind: "fresh", problem: here };

  const alternatives = nearbyLevels(level)
    .map((l) => ({ level: l, fresh: freshAt(bank, state, l).length }))
    .filter((a) => a.fresh > 0);

  if (state.mode === "auto") {
    const first = alternatives[0];
    if (first) {
      const problem = pick(freshAt(bank, state, first.level), rng);
      if (problem) return { kind: "fresh", problem, fallbackFrom: level };
    }
  }

  const replayable = bank.filter((p) => p.difficulty === level && p.id in state.results).length;
  return { kind: "exhausted", level, alternatives, replayable };
}

/** The problem at `level` you played longest ago, for a no-XP replay. */
export function chooseReplay<P extends Problem>(
  bank: readonly P[],
  state: GameState,
  level: number,
): P | undefined {
  let oldest: P | undefined;
  let oldestAt = Infinity;
  for (const p of bank) {
    const result = state.results[p.id];
    if (p.difficulty !== level || !result) continue;
    if (result.at < oldestAt) {
      oldest = p;
      oldestAt = result.at;
    }
  }
  return oldest;
}

export interface LevelStats {
  level: number;
  total: number;
  played: number;
  guesses: number;
  correct: number;
}

/** Per-level counts of problems in the bank, problems played, and guesses right. */
export function levelStats(bank: readonly Problem[], state: GameState): LevelStats[] {
  const stats: LevelStats[] = [];
  for (let level = MIN_LEVEL; level <= MAX_LEVEL; level++) {
    stats.push({ level, total: 0, played: 0, guesses: 0, correct: 0 });
  }
  for (const p of bank) {
    const s = stats[p.difficulty - MIN_LEVEL];
    if (!s) continue;
    s.total += 1;
    const result = state.results[p.id];
    if (result) {
      s.played += 1;
      s.guesses += 3;
      s.correct +=
        Number(result.correct.what) + Number(result.correct.how) + Number(result.correct.why);
    }
  }
  return stats;
}
