import type { SnippetSource } from "../types.ts";

/**
 * Turning a source file into a snippet. Shared by the app (gutter line
 * numbers) and `scripts/snippets.ts` (generating and verifying snippet
 * files), so both agree on exactly how a snippet relates to its source.
 */

const LINE_COMMENT: Record<string, string> = {
  bash: "#",
  dockerfile: "#",
  elixir: "#",
  makefile: "#",
  perl: "#",
  python: "#",
  r: "#",
  ruby: "#",
  shell: "#",
  toml: "#",
  yaml: "#",
  haskell: "--",
  lua: "--",
  sql: "--",
  clojure: ";;",
  lisp: ";;",
  scheme: ";;",
};

const BLOCK_COMMENT: Record<string, readonly [string, string]> = {
  css: ["/*", "*/"],
  html: ["<!--", "-->"],
  xml: ["<!--", "-->"],
};

/** The comment that stands in for lines left out between two ranges. */
export function elisionText(language: string): string {
  const block = BLOCK_COMMENT[language];
  if (block) return `${block[0]} ... ${block[1]}`;
  return `${LINE_COMMENT[language] ?? "//"} ...`;
}

function leadingWhitespace(line: string): string {
  return /^[ \t]*/.exec(line)?.[0] ?? "";
}

function commonPrefix(a: string, b: string): string {
  let i = 0;
  while (i < a.length && i < b.length && a[i] === b[i]) i++;
  return a.slice(0, i);
}

export function validateRanges(lines: SnippetSource["lines"], fileLength?: number): string[] {
  const errors: string[] = [];
  if (lines.length === 0) errors.push("no line ranges");
  let previousEnd = 0;
  for (const [start, end] of lines) {
    if (!Number.isInteger(start) || !Number.isInteger(end))
      errors.push(`non-integer range ${start}-${end}`);
    if (start < 1 || end < start) errors.push(`bad range ${start}-${end}`);
    if (start <= previousEnd + 1 && previousEnd > 0)
      errors.push(`range ${start}-${end} overlaps or touches the previous one`);
    if (fileLength !== undefined && end > fileLength)
      errors.push(`range ${start}-${end} runs past the end of the file (${fileLength} lines)`);
    previousEnd = end;
  }
  return errors;
}

/** Cut the snippet for `source` out of the full text of its file. */
export function extractSnippet(fileText: string, source: SnippetSource, language: string): string {
  const fileLines = fileText.replace(/\r\n/g, "\n").split("\n");
  const errors = validateRanges(source.lines, fileLines.length);
  if (errors.length > 0) throw new Error(`${source.repo}/${source.path}: ${errors.join("; ")}`);

  const blocks = source.lines.map(([start, end]) => fileLines.slice(start - 1, end));

  let indent: string | null = null;
  if (source.dedent !== false) {
    for (const line of blocks.flat()) {
      if (line.trim() === "") continue;
      const lead = leadingWhitespace(line);
      indent = indent === null ? lead : commonPrefix(indent, lead);
    }
  }
  const cut = indent ?? "";
  const dedented = blocks.map((block) =>
    block.map((line) => (line.trim() === "" ? "" : line.slice(cut.length))),
  );

  const out: string[] = [];
  dedented.forEach((block, i) => {
    if (i > 0) {
      const firstCode = block.find((line) => line.trim() !== "") ?? "";
      out.push(leadingWhitespace(firstCode) + elisionText(language));
    }
    out.push(...block);
  });
  return out.join("\n");
}

/** Original line numbers for each snippet line; `null` marks an elision line. */
export function gutterNumbers(source: SnippetSource): (number | null)[] {
  const numbers: (number | null)[] = [];
  source.lines.forEach(([start, end], i) => {
    if (i > 0) numbers.push(null);
    for (let n = start; n <= end; n++) numbers.push(n);
  });
  return numbers;
}

/** Link to the exact lines on GitHub, pinned to the commit. */
export function permalink(source: SnippetSource): string {
  const first = source.lines[0];
  const last = source.lines[source.lines.length - 1];
  const anchor = first && last ? `#L${first[0]}-L${last[1]}` : "";
  return `https://github.com/${source.repo}/blob/${source.commit}/${source.path}${anchor}`;
}

export function rawUrl(source: SnippetSource): string {
  return `https://raw.githubusercontent.com/${source.repo}/${source.commit}/${source.path}`;
}
