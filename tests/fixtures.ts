import type { Problem } from "../src/types.ts";

/** A minimal valid problem for engine tests. */
export function makeProblem(id: string, difficulty: number): Problem {
  const q = (topic: string) => ({
    answer: `${topic} answer`,
    distractors: [`${topic} wrong 1`, `${topic} wrong 2`, `${topic} wrong 3`] as const,
  });
  return {
    id,
    difficulty,
    language: "javascript",
    project: { name: "Example", license: "MIT" },
    context: "An example app.",
    source: {
      repo: "example/example",
      commit: "0".repeat(40),
      ref: "main",
      path: "index.js",
      lines: [[1, 3]],
    },
    questions: { what: q("what"), how: q("how"), why: q("why") },
    explanation: { what: "w", how: "h", why: "y", takeaway: "t" },
    concepts: ["testing"],
  };
}
