import { FACETS, MAX_LEVEL, MIN_LEVEL, type Facet, type Problem } from "../types.ts";
import { shuffled, type Rng } from "./rng.ts";
import { multiplierFor, progressXpFor, xpForCorrect, xpToAdvance } from "./scoring.ts";

export type Mode = "auto" | "manual";

/** Your first attempt at a problem. Replays never change it. */
export interface ProblemResult {
  difficulty: number;
  correct: Record<Facet, boolean>;
  xp: number;
  at: number;
}

/** The problem on screen. Persisted so a reload can't re-roll it. */
export interface CurrentProblem {
  id: string;
  /** Per facet, option indices in display order. Index 0 is the answer. */
  order: Record<Facet, number[]>;
  /** Per facet, the option index picked (0 = the answer). */
  picks: Partial<Record<Facet, number>>;
  /** XP earned on this problem so far. */
  xp: number;
  /** A replay of a problem already seen: no XP, streak untouched. */
  replay: boolean;
  /** Set when auto mode served another level because this one had no new problems. */
  fallbackFrom?: number;
}

export interface GameState {
  version: 1;
  totalXp: number;
  /** Consecutive correct guesses, across problems. */
  streak: number;
  bestStreak: number;
  /** Your level: the difficulty auto mode serves. */
  level: number;
  /** Progress toward the next level, in XP. */
  levelXp: number;
  mode: Mode;
  /** The difficulty manual mode serves. */
  manualLevel: number;
  results: Record<string, ProblemResult>;
  current: CurrentProblem | null;
  updatedAt: number;
}

export interface GuessOutcome {
  correct: boolean;
  xp: number;
  /** The multiplier this guess earned (or would have earned, if wrong). */
  multiplier: number;
  /** The new level, when this guess completed one. */
  levelUp?: number;
}

export function clampLevel(level: number): number {
  if (!Number.isFinite(level)) return MIN_LEVEL;
  return Math.min(MAX_LEVEL, Math.max(MIN_LEVEL, Math.round(level)));
}

export function initialState(now: number): GameState {
  return {
    version: 1,
    totalXp: 0,
    streak: 0,
    bestStreak: 0,
    level: MIN_LEVEL,
    levelXp: 0,
    mode: "auto",
    manualLevel: MIN_LEVEL,
    results: {},
    current: null,
    updatedAt: now,
  };
}

/** The difficulty the next problem should have. */
export function targetLevel(state: GameState): number {
  return state.mode === "auto" ? state.level : state.manualLevel;
}

export function nextFacet(current: CurrentProblem): Facet | null {
  return FACETS.find((facet) => current.picks[facet] === undefined) ?? null;
}

export function isComplete(current: CurrentProblem): boolean {
  return nextFacet(current) === null;
}

/**
 * Put a problem on screen. Doesn't touch `updatedAt`: only your own actions
 * do, so a problem dealt automatically never makes this copy look newer than
 * a saved copy that has real progress in it.
 */
export function startProblem(
  state: GameState,
  problem: Problem,
  rng: Rng,
  options: { replay?: boolean; fallbackFrom?: number } = {},
): GameState {
  const order = {} as Record<Facet, number[]>;
  for (const facet of FACETS) order[facet] = shuffled([0, 1, 2, 3], rng);
  const current: CurrentProblem = {
    id: problem.id,
    order,
    picks: {},
    xp: 0,
    replay: options.replay ?? false,
  };
  if (options.fallbackFrom !== undefined) current.fallbackFrom = options.fallbackFrom;
  return { ...state, current };
}

/**
 * Record a guess for the next unanswered facet of the current problem.
 * Facets are answered in order (what, how, why), one guess each.
 */
export function applyGuess(
  state: GameState,
  problem: Problem,
  facet: Facet,
  option: number,
  now: number,
): { state: GameState; outcome: GuessOutcome } {
  const current = state.current;
  if (!current || current.id !== problem.id)
    throw new Error("guess for a problem that isn't current");
  if (nextFacet(current) !== facet) throw new Error(`"${facet}" isn't the next question`);
  if (!Number.isInteger(option) || option < 0 || option > 3)
    throw new Error(`bad option ${option}`);

  const correct = option === 0;
  const streakBefore = state.streak;
  const multiplier = multiplierFor(streakBefore);
  const picks = { ...current.picks, [facet]: option };

  if (current.replay) {
    return {
      state: { ...state, current: { ...current, picks }, updatedAt: now },
      outcome: { correct, xp: 0, multiplier: 1 },
    };
  }

  let { totalXp, streak, bestStreak, level, levelXp } = state;
  let xp = 0;
  let levelUp: number | undefined;
  if (correct) {
    xp = xpForCorrect(problem.difficulty, streakBefore);
    totalXp += xp;
    streak += 1;
    bestStreak = Math.max(bestStreak, streak);
    levelXp += progressXpFor(problem.difficulty, level, streakBefore);
    if (level < MAX_LEVEL && levelXp >= xpToAdvance(level)) {
      level += 1;
      levelXp = 0;
      levelUp = level;
    }
  } else {
    streak = 0;
  }

  const nextCurrent: CurrentProblem = { ...current, picks, xp: current.xp + xp };
  let results = state.results;
  if (isComplete(nextCurrent)) {
    const record: ProblemResult = {
      difficulty: problem.difficulty,
      correct: {
        what: nextCurrent.picks.what === 0,
        how: nextCurrent.picks.how === 0,
        why: nextCurrent.picks.why === 0,
      },
      xp: nextCurrent.xp,
      at: now,
    };
    results = { ...results, [problem.id]: record };
  }

  const outcome: GuessOutcome = { correct, xp, multiplier };
  if (levelUp !== undefined) outcome.levelUp = levelUp;
  return {
    state: {
      ...state,
      totalXp,
      streak,
      bestStreak,
      level,
      levelXp,
      results,
      current: nextCurrent,
      updatedAt: now,
    },
    outcome,
  };
}

/** Leave a finished problem so the next one can be chosen. */
export function finishProblem(state: GameState, now: number): GameState {
  if (state.current && !isComplete(state.current)) throw new Error("problem isn't finished");
  return { ...state, current: null, updatedAt: now };
}

/** Change how difficulty is chosen. Takes effect from the next problem. */
export function setDifficulty(
  state: GameState,
  mode: Mode,
  manualLevel: number,
  now: number,
): GameState {
  return { ...state, mode, manualLevel: clampLevel(manualLevel), updatedAt: now };
}
