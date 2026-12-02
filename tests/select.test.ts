import { describe, expect, it } from "vitest";
import { seededRng } from "../src/engine/rng.ts";
import { chooseProblem, chooseReplay, levelStats, nearbyLevels } from "../src/engine/select.ts";
import { initialState, setDifficulty, type GameState } from "../src/engine/state.ts";
import { makeProblem } from "./fixtures.ts";

const bank = [
  makeProblem("a1", 1),
  makeProblem("b1", 1),
  makeProblem("a2", 2),
  makeProblem("a4", 4),
  makeProblem("a5", 5),
];

function played(state: GameState, ...ids: string[]): GameState {
  const results = { ...state.results };
  ids.forEach((id, i) => {
    const difficulty = bank.find((p) => p.id === id)!.difficulty;
    results[id] = { difficulty, correct: { what: true, how: true, why: false }, xp: 20, at: i };
  });
  return { ...state, results };
}

describe("choosing the next problem", () => {
  it("serves a new problem at your level", () => {
    const sel = chooseProblem(bank, initialState(0), seededRng(1));
    expect(sel.kind).toBe("fresh");
    if (sel.kind === "fresh") {
      expect(sel.problem.difficulty).toBe(1);
      expect(sel.fallbackFrom).toBeUndefined();
    }
  });

  it("never serves a problem you've played", () => {
    const s = played(initialState(0), "a1");
    for (let seed = 0; seed < 20; seed++) {
      const sel = chooseProblem(bank, s, seededRng(seed));
      expect(sel.kind === "fresh" && sel.problem.id).toBe("b1");
    }
  });

  it("in auto mode, moves to the nearest level with new problems, harder first", () => {
    const s = { ...played(initialState(0), "a1", "b1", "a2", "a4"), level: 3 };
    // Level 3 has none; 4 is played out; 2 is played out; 5 is next.
    const sel = chooseProblem(bank, s, seededRng(1));
    expect(sel).toMatchObject({ kind: "fresh", fallbackFrom: 3 });
    expect(sel.kind === "fresh" && sel.problem.id).toBe("a5");
  });

  it("in manual mode, stops and lists alternatives when the level runs out", () => {
    const s = setDifficulty(played(initialState(0), "a1", "b1"), "manual", 1, 0);
    expect(chooseProblem(bank, s, seededRng(1))).toEqual({
      kind: "exhausted",
      level: 1,
      alternatives: [
        { level: 2, fresh: 1 },
        { level: 4, fresh: 1 },
        { level: 5, fresh: 1 },
      ],
      replayable: 2,
    });
  });

  it("in auto mode, stops when every problem has been played", () => {
    const s = played(initialState(0), ...bank.map((p) => p.id));
    expect(chooseProblem(bank, s, seededRng(1))).toMatchObject({ kind: "exhausted", level: 1 });
  });

  it("orders nearby levels by distance, harder first", () => {
    expect(nearbyLevels(3)).toEqual([4, 2, 5, 1, 6, 7, 8, 9, 10]);
    expect(nearbyLevels(10)).toEqual([9, 8, 7, 6, 5, 4, 3, 2, 1]);
  });
});

describe("replays and stats", () => {
  it("replays the problem played longest ago", () => {
    const s = played(initialState(0), "b1", "a1");
    expect(chooseReplay(bank, s, 1)?.id).toBe("b1");
    expect(chooseReplay(bank, s, 2)).toBeUndefined();
  });

  it("counts problems and correct guesses per level", () => {
    const stats = levelStats(bank, played(initialState(0), "a1"));
    expect(stats[0]).toEqual({ level: 1, total: 2, played: 1, guesses: 3, correct: 2 });
    expect(stats[2]).toEqual({ level: 3, total: 0, played: 0, guesses: 0, correct: 0 });
    expect(stats).toHaveLength(10);
  });
});
