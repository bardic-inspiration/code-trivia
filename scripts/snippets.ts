/**
 * Generate and verify snippet files from their pinned sources.
 *
 *   npm run snippets                 write snippets that don't exist yet
 *   npm run snippets -- <id> ...     (re)write these problems' snippets
 *   npm run snippets -- --verify     check every snippet still matches its source
 *
 * Needs network access to raw.githubusercontent.com. Fetched files are
 * cached in node_modules/.cache/code-trivia so reruns are fast.
 */
import { createHash } from "node:crypto";
import { existsSync } from "node:fs";
import { mkdir, readFile, readdir, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import type { Problem } from "../src/types.ts";
import { extractSnippet, rawUrl } from "../src/problems/snippet.ts";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const bankDir = join(root, "src/problems/bank");
const snippetDir = join(root, "src/problems/snippets");
const cacheDir = join(root, "node_modules/.cache/code-trivia");

async function loadBank(): Promise<Problem[]> {
  const files = (await readdir(bankDir)).filter((f) => f.endsWith(".ts")).sort();
  const problems: Problem[] = [];
  for (const file of files) {
    const mod = (await import(join(bankDir, file))) as { default: Problem };
    problems.push(mod.default);
  }
  return problems;
}

async function fetchSource(url: string): Promise<string> {
  const cached = join(cacheDir, createHash("sha256").update(url).digest("hex"));
  if (existsSync(cached)) return readFile(cached, "utf8");
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${url}: HTTP ${res.status}`);
  const text = await res.text();
  await mkdir(cacheDir, { recursive: true });
  await writeFile(cached, text);
  return text;
}

async function snippetFor(problem: Problem): Promise<string> {
  const text = await fetchSource(rawUrl(problem.source));
  return extractSnippet(text, problem.source, problem.language) + "\n";
}

async function main(): Promise<void> {
  const args = process.argv.slice(2);
  const verify = args.includes("--verify");
  const ids = new Set(args.filter((a) => !a.startsWith("--")));
  const bank = await loadBank();
  await mkdir(snippetDir, { recursive: true });

  const unknown = [...ids].filter((id) => !bank.some((p) => p.id === id));
  if (unknown.length > 0) throw new Error(`no such problem: ${unknown.join(", ")}`);

  let failures = 0;
  for (const problem of bank) {
    const file = join(snippetDir, `${problem.id}.txt`);
    if (verify) {
      const expected = await snippetFor(problem);
      const actual = existsSync(file) ? await readFile(file, "utf8") : null;
      if (actual !== expected) {
        failures++;
        console.error(
          `✗ ${problem.id}: snippet ${actual === null ? "missing" : "differs from source"}`,
        );
      } else {
        console.log(`✓ ${problem.id}`);
      }
      continue;
    }
    const wanted = ids.size > 0 ? ids.has(problem.id) : !existsSync(file);
    if (!wanted) continue;
    await writeFile(file, await snippetFor(problem));
    console.log(`wrote ${problem.id}.txt`);
  }
  if (failures > 0) {
    console.error(`${failures} snippet(s) don't match their source.`);
    process.exit(1);
  }
}

await main();
