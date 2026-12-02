/** The three things you guess about every problem, in the order they're asked. */
export type Facet = "what" | "how" | "why";

export const FACETS: readonly Facet[] = ["what", "how", "why"];

export const MIN_LEVEL = 1;
export const MAX_LEVEL = 10;

/** One multiple-choice question. Options are shuffled when shown. */
export interface Question {
  /** Overrides the default prompt for this facet ("What does this code do?"). */
  prompt?: string;
  answer: string;
  distractors: readonly [string, string, string];
}

/**
 * Where a snippet comes from. The snippet text is a verbatim copy of these
 * lines (see `src/problems/snippet.ts`), generated and checked by
 * `scripts/snippets.ts`.
 */
export interface SnippetSource {
  /** GitHub `owner/name`. */
  repo: string;
  /** Full commit SHA the lines are pinned to. */
  commit: string;
  /** Human-readable name for that commit: a tag, or `main@2026-11-30`. */
  ref: string;
  /** File path within the repository. */
  path: string;
  /** Inclusive 1-based line ranges, e.g. `[[10, 24], [40, 52]]`. Gaps become an elision line. */
  lines: readonly (readonly [number, number])[];
  /** Strip the indentation common to every selected line. Default true. */
  dedent?: boolean;
}

export interface Problem {
  /** Stable slug; also the snippet file name. */
  id: string;
  difficulty: number;
  /** highlight.js language name, also used to pick the elision comment style. */
  language: string;
  project: {
    name: string;
    /** SPDX identifier of the project's license. */
    license: string;
  };
  /** The context clue: what kind of app this is. The path comes from `source`. */
  context: string;
  source: SnippetSource;
  questions: Record<Facet, Question>;
  /** Revealed after all three guesses. Light Markdown: paragraphs, `code`, **bold**, "- " lists. */
  explanation: Record<Facet, string> & { takeaway: string };
  /** Fundamental concepts the problem exercises; shown after the reveal. */
  concepts: readonly string[];
}

/** A problem with its snippet text attached, ready to play. */
export interface LoadedProblem extends Problem {
  code: string;
}
