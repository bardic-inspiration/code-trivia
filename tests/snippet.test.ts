import { describe, expect, it } from "vitest";
import {
  elisionText,
  extractSnippet,
  gutterNumbers,
  permalink,
  validateRanges,
} from "../src/problems/snippet.ts";
import type { SnippetSource } from "../src/types.ts";

const file = [
  "package main", // 1
  "",
  "func main() {", // 3
  "\tif ok {", // 4
  "\t\tfirst()", // 5
  "\t\tsecond()", // 6
  "", // 7
  "\t\tthird()", // 8
  "\t}", // 9
  "}", // 10
].join("\n");

function source(lines: SnippetSource["lines"], dedent?: boolean): SnippetSource {
  const s: SnippetSource = {
    repo: "o/r",
    commit: "a".repeat(40),
    ref: "v1",
    path: "main.go",
    lines,
  };
  if (dedent !== undefined) s.dedent = dedent;
  return s;
}

describe("extracting snippets", () => {
  it("copies a range and strips the indentation the lines share", () => {
    expect(extractSnippet(file, source([[5, 8]]), "go")).toBe("first()\nsecond()\n\nthird()");
  });

  it("can keep the original indentation", () => {
    expect(extractSnippet(file, source([[5, 6]], false), "go")).toBe("\t\tfirst()\n\t\tsecond()");
  });

  it("joins ranges with an elision comment at the next line's indentation", () => {
    expect(
      extractSnippet(
        file,
        source([
          [3, 4],
          [8, 10],
        ]),
        "go",
      ),
    ).toBe("func main() {\n\tif ok {\n\t\t// ...\n\t\tthird()\n\t}\n}");
  });

  it("uses each language's comment syntax", () => {
    expect(elisionText("python")).toBe("# ...");
    expect(elisionText("sql")).toBe("-- ...");
    expect(elisionText("css")).toBe("/* ... */");
    expect(elisionText("rust")).toBe("// ...");
  });

  it("numbers the gutter with original line numbers", () => {
    expect(
      gutterNumbers(
        source([
          [3, 4],
          [8, 9],
        ]),
      ),
    ).toEqual([3, 4, null, 8, 9]);
  });

  it("rejects ranges that are empty, out of order, overlapping or past the end", () => {
    expect(validateRanges([])).not.toEqual([]);
    expect(validateRanges([[5, 3]])).not.toEqual([]);
    expect(
      validateRanges([
        [1, 5],
        [5, 8],
      ]),
    ).not.toEqual([]);
    expect(
      validateRanges([
        [1, 5],
        [6, 8],
      ]),
    ).not.toEqual([]);
    expect(validateRanges([[1, 50]], 10)).not.toEqual([]);
    expect(
      validateRanges(
        [
          [1, 5],
          [7, 8],
        ],
        10,
      ),
    ).toEqual([]);
    expect(() => extractSnippet(file, source([[9, 12]]), "go")).toThrow();
  });

  it("links to the exact lines at the pinned commit", () => {
    expect(
      permalink(
        source([
          [3, 4],
          [8, 9],
        ]),
      ),
    ).toBe(`https://github.com/o/r/blob/${"a".repeat(40)}/main.go#L3-L9`);
  });
});
