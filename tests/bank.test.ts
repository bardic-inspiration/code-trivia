import { describe, expect, it } from "vitest";
import { bankErrors, problems } from "../src/problems/index.ts";
import { gutterNumbers, validateRanges } from "../src/problems/snippet.ts";
import { FACETS, MAX_LEVEL, MIN_LEVEL } from "../src/types.ts";
import { SUPPORTED_LANGUAGES } from "../src/ui/highlight.ts";

/**
 * The problem bank's shape and quality bar. Whether each snippet still
 * matches its source upstream is checked by `npm run snippets -- --verify`,
 * which needs the network.
 */

describe("problem bank", () => {
  it("loads every problem with its snippet", () => {
    expect(bankErrors).toEqual([]);
    expect(problems.length).toBeGreaterThan(0);
  });

  it("has unique ids", () => {
    const ids = problems.map((p) => p.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("covers every level", () => {
    for (let level = MIN_LEVEL; level <= MAX_LEVEL; level++) {
      expect(
        problems.some((p) => p.difficulty === level),
        `level ${level}`,
      ).toBe(true);
    }
  });

  describe.each(problems.map((p) => [p.id, p] as const))("%s", (_id, p) => {
    it("has a valid level, language, and source", () => {
      expect(
        Number.isInteger(p.difficulty) && p.difficulty >= MIN_LEVEL && p.difficulty <= MAX_LEVEL,
      ).toBe(true);
      expect(SUPPORTED_LANGUAGES.has(p.language), p.language).toBe(true);
      expect(p.source.repo).toMatch(/^[\w.-]+\/[\w.-]+$/);
      expect(p.source.commit).toMatch(/^[0-9a-f]{40}$/);
      expect(p.source.ref.trim()).not.toBe("");
      expect(p.source.path.trim()).not.toBe("");
      expect(validateRanges(p.source.lines)).toEqual([]);
      expect(p.project.name.trim()).not.toBe("");
      expect(p.project.license.trim()).not.toBe("");
      expect(p.context.trim().length).toBeGreaterThan(10);
    });

    it("has a snippet whose lines match its source ranges", () => {
      expect(p.code.split("\n")).toHaveLength(gutterNumbers(p.source).length);
      expect(p.code.trim()).not.toBe("");
    });

    it("asks three questions with four distinct options each", () => {
      for (const facet of FACETS) {
        const q = p.questions[facet];
        const options = [q.answer, ...q.distractors].map((o) => o.trim().toLowerCase());
        expect(
          options.every((o) => o.length > 0),
          facet,
        ).toBe(true);
        expect(new Set(options).size, facet).toBe(4);
      }
    });

    it("explains all three answers and names its concepts", () => {
      for (const part of [...FACETS, "takeaway"] as const) {
        expect(p.explanation[part].trim().length, part).toBeGreaterThan(40);
      }
      expect(p.concepts.length).toBeGreaterThan(0);
    });

    it("doesn't give the answer away by length", () => {
      for (const facet of FACETS) {
        const q = p.questions[facet];
        const longestDistractor = Math.max(...q.distractors.map((d) => d.length));
        expect(q.answer.length, facet).toBeLessThanOrEqual(longestDistractor * 1.6);
      }
    });
  });

  it("doesn't let option length predict the answer", () => {
    // Rank of the answer by length among its four options: 0 = longest, 3 = shortest.
    // If answers clustered at one rank, "pick the longest" (or second-longest) would win.
    // Chance alone puts 25% at each rank.
    const questions = problems.flatMap((p) => FACETS.map((f) => p.questions[f]));
    const ranks = [0, 0, 0, 0];
    for (const q of questions)
      ranks[q.distractors.filter((d) => d.length > q.answer.length).length]!++;
    for (const count of ranks) expect(count / questions.length).toBeLessThanOrEqual(0.4);
  });
});
