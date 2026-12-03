# Code Trivia

A multiple-choice trivia game for learning to read code. Each problem shows a
real snippet from an open-source project (Redis, the Linux kernel, Django,
React hooks, Go's standard library and many smaller ones) with a clue about
where it lives. You guess what it does, how, and why it's built that way,
earn XP with a streak multiplier, and climb from junior-level problems to
ones that are hard for experienced engineers. Built mobile-first.
[`SPEC.md`](SPEC.md) holds the detail.

## How this repo works

- [`SPEC.md`](SPEC.md) is the design: what to build.
- [`DECISIONS.md`](DECISIONS.md) records what was decided, and why.
- [`AGENTS.md`](AGENTS.md) is how work is done — read it first.
- [`docs/adding-problems.md`](docs/adding-problems.md) is how to grow the
  problem bank.
- Every change lands through a PR with a green `check`.

## Getting started

Needs Node.js 22 (see `.nvmrc`).

```bash
npm ci
npm run check   # typecheck, lint, format check, tests, build
npm run dev     # play locally
```

`npm run build` writes a single self-contained `dist/index.html` you can open
directly or publish anywhere static.

## License

MIT — see [`LICENSE`](LICENSE). Snippets are short excerpts of open-source
projects under their own licenses; each problem names the project, its
license, and links to the exact source lines.
