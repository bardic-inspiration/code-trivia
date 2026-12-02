import { FACETS, type Facet } from "../types.ts";
import { clampLevel, type CurrentProblem, type GameState, type ProblemResult } from "./state.ts";

/**
 * Reading saved state back. Anything saved is untrusted (an older version,
 * a hand edit, a partial write), so it's validated field by field; a state
 * that doesn't fit is rejected whole rather than half-loaded.
 */

type Json = Record<string, unknown>;

function isObject(v: unknown): v is Json {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

function isCount(v: unknown): v is number {
  return typeof v === "number" && Number.isFinite(v) && v >= 0;
}

function parseResult(v: unknown): ProblemResult | null {
  if (!isObject(v) || !isObject(v.correct)) return null;
  const correct = v.correct;
  if (!FACETS.every((f) => typeof correct[f] === "boolean")) return null;
  if (!isCount(v.difficulty) || !isCount(v.xp) || !isCount(v.at)) return null;
  return {
    difficulty: v.difficulty,
    correct: correct as Record<Facet, boolean>,
    xp: v.xp,
    at: v.at,
  };
}

function isPermutation(v: unknown): v is number[] {
  return Array.isArray(v) && v.length === 4 && [0, 1, 2, 3].every((i) => v.includes(i));
}

function parseCurrent(v: unknown): CurrentProblem | null {
  if (!isObject(v) || typeof v.id !== "string" || !isObject(v.order) || !isObject(v.picks))
    return null;
  const order = v.order;
  if (!FACETS.every((f) => isPermutation(order[f]))) return null;
  const picks: Partial<Record<Facet, number>> = {};
  for (const f of FACETS) {
    const p = v.picks[f];
    if (p === undefined) continue;
    if (typeof p !== "number" || ![0, 1, 2, 3].includes(p)) return null;
    picks[f] = p;
  }
  if (!isCount(v.xp) || typeof v.replay !== "boolean") return null;
  const current: CurrentProblem = {
    id: v.id,
    order: order as Record<Facet, number[]>,
    picks,
    xp: v.xp,
    replay: v.replay,
  };
  if (typeof v.fallbackFrom === "number") current.fallbackFrom = clampLevel(v.fallbackFrom);
  return current;
}

export function parseState(v: unknown): GameState | null {
  if (!isObject(v) || v.version !== 1) return null;
  const counts = ["totalXp", "streak", "bestStreak", "levelXp", "updatedAt"] as const;
  if (!counts.every((k) => isCount(v[k]))) return null;
  if (typeof v.level !== "number" || typeof v.manualLevel !== "number") return null;
  if (v.mode !== "auto" && v.mode !== "manual") return null;
  if (!isObject(v.results)) return null;

  const results: Record<string, ProblemResult> = {};
  for (const [id, raw] of Object.entries(v.results)) {
    const result = parseResult(raw);
    if (!result) return null;
    results[id] = result;
  }

  let current: CurrentProblem | null = null;
  if (v.current !== null && v.current !== undefined) {
    current = parseCurrent(v.current);
    if (!current) return null;
  }

  return {
    version: 1,
    totalXp: v.totalXp as number,
    streak: v.streak as number,
    bestStreak: v.bestStreak as number,
    level: clampLevel(v.level),
    levelXp: v.levelXp as number,
    mode: v.mode,
    manualLevel: clampLevel(v.manualLevel),
    results,
    current,
    updatedAt: v.updatedAt as number,
  };
}

/** Of two saved copies, the one changed most recently; `b` on a tie. */
export function newer(a: GameState | null, b: GameState | null): GameState | null {
  if (!a) return b;
  if (!b) return a;
  return b.updatedAt >= a.updatedAt ? b : a;
}
