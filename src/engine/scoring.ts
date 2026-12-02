import { MAX_LEVEL } from "../types.ts";

/**
 * XP, the streak multiplier, and how much XP a level takes. SPEC.md
 * "Scoring and progression" states these rules; DECISIONS.md D-3 explains
 * the calibration.
 */

/** Base XP for one correct guess on a problem of this difficulty. */
export function baseXp(difficulty: number): number {
  return 10 * difficulty;
}

/** Correct guesses in a row before the multiplier steps up. */
export const STREAK_STEP = 3;
export const MULTIPLIER_STEP = 0.5;
export const MAX_MULTIPLIER = 3;

/** The multiplier applied to a correct guess, given the streak before it. */
export function multiplierFor(streakBefore: number): number {
  const steps = Math.floor(Math.max(0, streakBefore) / STREAK_STEP);
  return Math.min(MAX_MULTIPLIER, 1 + MULTIPLIER_STEP * steps);
}

/** XP for a correct guess: base XP times the streak multiplier, rounded. */
export function xpForCorrect(difficulty: number, streakBefore: number): number {
  return Math.round(baseXp(difficulty) * multiplierFor(streakBefore));
}

/**
 * Multiplier-weighted correct guesses that fill a level. 30 problems
 * (90 guesses) at 90% correct, with the 9 misses spread evenly — the case
 * that earns the least streak bonus — weighs 121.5; this rounds it down so
 * that pace always clears a level.
 */
export const LEVEL_WEIGHT = 120;

/** Level-progress XP needed to advance from `level` to the next. */
export function xpToAdvance(level: number): number {
  return LEVEL_WEIGHT * baseXp(level);
}

/**
 * Level-progress XP a correct guess earns. Only problems at or above your
 * level count, and above-level problems count at your level's rate, so
 * playing far above your level can't skip levels on lucky guesses.
 */
export function progressXpFor(difficulty: number, level: number, streakBefore: number): number {
  if (difficulty < level || level >= MAX_LEVEL) return 0;
  return xpForCorrect(level, streakBefore);
}
