import { describe, expect, it } from "vitest";
import { seededRng, shuffled } from "../src/engine/rng.ts";
import {
  LEVEL_WEIGHT,
  baseXp,
  multiplierFor,
  progressXpFor,
  xpForCorrect,
  xpToAdvance,
} from "../src/engine/scoring.ts";
import {
  applyGuess,
  finishProblem,
  initialState,
  isComplete,
  nextFacet,
  setDifficulty,
  startProblem,
  type GameState,
} from "../src/engine/state.ts";
import { FACETS, type Problem } from "../src/types.ts";
import { makeProblem } from "./fixtures.ts";

const rng = seededRng(42);

/** Play one problem with the given right/wrong pattern for what, how, why. */
function play(state: GameState, problem: Problem, pattern: [boolean, boolean, boolean], now = 1) {
  let s = startProblem(state, problem, rng);
  const outcomes = [];
  for (const [i, facet] of FACETS.entries()) {
    const result = applyGuess(s, problem, facet, pattern[i] ? 0 : 1, now);
    s = result.state;
    outcomes.push(result.outcome);
  }
  return { state: finishProblem(s, now), outcomes };
}

describe("streak multiplier", () => {
  it("steps up by 0.5 every 3 correct guesses in a row, capped at 3", () => {
    expect([0, 1, 2].map(multiplierFor)).toEqual([1, 1, 1]);
    expect([3, 4, 5].map(multiplierFor)).toEqual([1.5, 1.5, 1.5]);
    expect(multiplierFor(6)).toBe(2);
    expect(multiplierFor(9)).toBe(2.5);
    expect(multiplierFor(12)).toBe(3);
    expect(multiplierFor(500)).toBe(3);
  });

  it("scales XP by difficulty", () => {
    expect(baseXp(1)).toBe(10);
    expect(baseXp(10)).toBe(100);
    expect(xpForCorrect(4, 3)).toBe(60);
  });
});

describe("level calibration", () => {
  /** XP-weighted progress from 30 problems with misses spread evenly. */
  function progressFrom(correctOutOf90: number, level: number): number {
    const misses = 90 - correctOutOf90;
    let progress = 0;
    let streak = 0;
    for (let i = 0; i < 90; i++) {
      // Evenly spaced misses: guess i is a miss when it crosses the next miss boundary.
      const miss =
        misses > 0 && Math.floor(((i + 1) * misses) / 90) > Math.floor((i * misses) / 90);
      if (miss) {
        streak = 0;
      } else {
        progress += progressXpFor(level, level, streak);
        streak++;
      }
    }
    return progress;
  }

  it("clears a level in 30 problems at 90% correct, even with misses spread out", () => {
    for (let level = 1; level < 10; level++) {
      expect(progressFrom(81, level)).toBeGreaterThanOrEqual(xpToAdvance(level));
    }
  });

  it("doesn't clear a level in 30 problems at 80% correct", () => {
    for (let level = 1; level < 10; level++) {
      expect(progressFrom(72, level)).toBeLessThan(xpToAdvance(level));
    }
  });

  it("weights a level at 120 base-XP guesses", () => {
    expect(xpToAdvance(3)).toBe(LEVEL_WEIGHT * 30);
  });
});

describe("guessing", () => {
  const p1 = makeProblem("p1", 1);

  it("asks what, how, why in order, one guess each (INV-2)", () => {
    let s = startProblem(initialState(0), p1, rng);
    expect(nextFacet(s.current!)).toBe("what");
    expect(() => applyGuess(s, p1, "how", 0, 0)).toThrow();
    s = applyGuess(s, p1, "what", 0, 0).state;
    expect(() => applyGuess(s, p1, "what", 0, 0)).toThrow();
    expect(nextFacet(s.current!)).toBe("how");
  });

  it("awards XP and grows the streak on a correct guess", () => {
    const { state, outcomes } = play(initialState(0), p1, [true, true, true]);
    expect(outcomes.map((o) => o.xp)).toEqual([10, 10, 10]);
    expect(state.totalXp).toBe(30);
    expect(state.streak).toBe(3);
    expect(state.bestStreak).toBe(3);
  });

  it("resets the streak on a wrong guess and awards nothing", () => {
    const { state, outcomes } = play(initialState(0), p1, [true, false, true]);
    expect(outcomes.map((o) => o.correct)).toEqual([true, false, true]);
    expect(outcomes[1]!.xp).toBe(0);
    expect(state.streak).toBe(1);
    expect(state.bestStreak).toBe(1);
  });

  it("carries the streak across problems", () => {
    const first = play(initialState(0), p1, [true, true, true]).state;
    const { outcomes } = play(first, makeProblem("p2", 1), [true, true, true]);
    expect(outcomes.map((o) => o.multiplier)).toEqual([1.5, 1.5, 1.5]);
    expect(outcomes.map((o) => o.xp)).toEqual([15, 15, 15]);
  });

  it("records the first attempt when all three guesses are in", () => {
    let s = startProblem(initialState(0), p1, rng);
    s = applyGuess(s, p1, "what", 0, 5).state;
    expect(s.results.p1).toBeUndefined();
    s = applyGuess(s, p1, "how", 2, 5).state;
    s = applyGuess(s, p1, "why", 0, 6).state;
    expect(isComplete(s.current!)).toBe(true);
    expect(s.results.p1).toEqual({
      difficulty: 1,
      correct: { what: true, how: false, why: true },
      xp: 20,
      at: 6,
    });
  });

  it("won't leave a problem before all three guesses", () => {
    const s = startProblem(initialState(0), p1, rng);
    expect(() => finishProblem(s, 0)).toThrow();
  });

  it("gives no XP for a replay and leaves the streak and first result alone (INV-3)", () => {
    const played = play(initialState(0), p1, [false, false, false]).state;
    let s = startProblem(played, p1, rng, { replay: true });
    for (const facet of FACETS) s = applyGuess(s, p1, facet, 0, 9).state;
    expect(s.totalXp).toBe(0);
    expect(s.streak).toBe(0);
    expect(s.results.p1!.correct).toEqual({ what: false, how: false, why: false });
  });

  it("never advances updatedAt when dealing a problem (INV-4)", () => {
    expect(startProblem(initialState(7), p1, rng).updatedAt).toBe(7);
    expect(startProblem(initialState(7), p1, rng, { replay: true }).updatedAt).toBe(7);
  });

  it("shuffles each question's options into a permutation of all four", () => {
    const s = startProblem(initialState(0), p1, rng);
    for (const facet of FACETS) expect([...s.current!.order[facet]].sort()).toEqual([0, 1, 2, 3]);
  });

  it("puts the answer in each position about equally often", () => {
    const counts = [0, 0, 0, 0];
    const r = seededRng(7);
    for (let i = 0; i < 4000; i++) counts[shuffled([0, 1, 2, 3], r).indexOf(0)]!++;
    for (const c of counts) expect(c).toBeGreaterThan(850);
  });
});

describe("level progress", () => {
  it("counts only problems at or above your level", () => {
    const s = { ...initialState(0), level: 3 };
    const below = play(s, makeProblem("low", 2), [true, true, true]).state;
    expect(below.levelXp).toBe(0);
    expect(below.totalXp).toBe(60);
    const at = play(s, makeProblem("at", 3), [true, true, true]).state;
    expect(at.levelXp).toBe(90);
  });

  it("counts above-level problems at your level's rate", () => {
    const s = { ...initialState(0), level: 2 };
    const above = play(s, makeProblem("high", 9), [true, true, true]).state;
    expect(above.totalXp).toBe(270);
    expect(above.levelXp).toBe(60);
  });

  it("counts problems played in manual mode", () => {
    const s = setDifficulty(initialState(0), "manual", 1, 0);
    expect(play(s, makeProblem("m", 1), [true, false, false]).state.levelXp).toBe(10);
  });

  it("levels up when the bar fills, and starts the next bar empty", () => {
    const s = { ...initialState(0), level: 1, levelXp: xpToAdvance(1) - 5 };
    const { state, outcomes } = play(s, makeProblem("x", 1), [true, false, false]);
    expect(outcomes[0]!.levelUp).toBe(2);
    expect(state.level).toBe(2);
    expect(state.levelXp).toBe(0);
  });

  it("stops at level 10", () => {
    const s = { ...initialState(0), level: 10 };
    const { state } = play(s, makeProblem("top", 10), [true, true, true]);
    expect(state.level).toBe(10);
    expect(state.levelXp).toBe(0);
    expect(state.totalXp).toBe(300);
  });
});

describe("difficulty settings", () => {
  it("clamps manual levels to 1–10", () => {
    expect(setDifficulty(initialState(0), "manual", 14, 0).manualLevel).toBe(10);
    expect(setDifficulty(initialState(0), "manual", 0, 0).manualLevel).toBe(1);
  });
});
