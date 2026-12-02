# Decisions

A log of the decisions this project has acted on, and why. Each entry is
added by the PR that acted on it. Newest first. How and when to add one:
[`AGENTS.md`](AGENTS.md) "Recording decisions".

<!-- Entry format — copy for each new decision, numbering upward:

## D-1 — Short name of the decision

`YYYY-MM-DD` · #PR · Accepted   (or: Superseded by D-n)

**Decision:** What was chosen, in a sentence or two.

**Why:** The reason — the constraint, goal, or evidence that settled it.

**Considered:** The alternatives, and why each lost. Omit if there were none.
-->

## D-9 — Publish the game as a private claude.ai artifact

`2026-12-02` · PR pending · Accepted

**Decision:** The built single-file page is published as a claude.ai
artifact, declaring the `db` and `user` capabilities for saved progress.

**Why:** The developer plays mostly on a phone; an artifact is private by
default, opens in the Claude app, and its per-viewer `db` document gives
progress that survives cleared browser storage and follows them across
devices.

**Considered:** GitHub Pages (the repo is public, so it's free) — works, but
progress would live only in one browser's `localStorage`. The build stays
plain static HTML, so Pages remains an option.

## D-8 — Ask what, how, why in order, revealing each answer at once

`2026-12-02` · PR pending · Accepted

**Decision:** The three questions are asked one at a time, always what → how
→ why, with one guess each. Each guess is marked right or wrong immediately
with the right answer shown; the full explanation comes after the third.

**Why:** The developer asked for one guess per question and an explanation
after all three. Showing each answer straight away scaffolds the next
question (knowing *what* helps with *how*) without giving away the
explanation.

**Considered:** All three questions at once — options for one question can
leak answers to another, and it's crowded on a phone.

## D-7 — Preact, TypeScript and Vite, built to one HTML file

`2026-12-02` · PR pending · Accepted

**Decision:** A static single-page app in Preact and TypeScript, bundled by
Vite with `vite-plugin-singlefile`, highlighted with highlight.js. `check`
runs `tsc`, ESLint, Prettier (code only, not Markdown), Vitest and the build.
Node 22.

**Why:** No server is needed; one self-contained file publishes anywhere and
works offline once loaded. Preact gives component state management for ~4 KB.

**Considered:** Plain DOM code (manual re-rendering gets messy across the
problem, settings and exhausted views); React (larger for no benefit here).

## D-6 — Save progress locally and to the artifact's per-viewer store

`2026-12-02` · PR pending · Accepted

**Decision:** Every change saves to `localStorage`; when running as an
artifact it also saves to `data/users/<id>/progress`. On load the copy with
the later `updatedAt` wins. Only the player's own actions advance
`updatedAt`; answering waits up to 10 s for the remote copy; an unreadable
remote copy is never overwritten.

**Why:** Browser storage alone is clearable and per device. Letting automatic
steps (dealing a problem) bump the timestamp would let a fresh device
overwrite real progress.

**Considered:** Merging the two copies field by field — complex and
ambiguous for XP and streaks; newest-wins is predictable.

## D-5 — When a level runs out, auto mode moves to the nearest level

`2026-12-02` · PR pending · Accepted

**Decision:** In auto mode, if no new problems remain at your level, the game
serves the nearest level that has some, preferring harder, with a notice. In
manual mode it stops and offers other levels or a no-XP replay.

**Why:** The bank starts small (3–6 per level) and the developer said more
problems can be added when it runs out. Serving harder problems keeps auto
mode moving and still counts toward progress; the notice makes the shortage
visible.

**Considered:** Stopping in auto mode too (blocks play on day one); serving
easier problems first (they don't count toward progress).

## D-4 — Problems use verbatim snippets pinned to commits

`2026-12-02` · PR pending · Accepted

**Decision:** Each problem names a GitHub repo, full commit SHA, path and line
ranges. `npm run snippets` copies the snippet from that source;
`--verify` re-fetches and fails on any difference. Options are shuffled at
play time, and a bank test fails if option length predicts the answer.

**Why:** The developer asked for code from real open-source projects; copying
by script rules out misquoting, and pinning keeps links and line numbers
stable. A first draft had the answer as the longest option 82% of the time,
which is a giveaway.

**Considered:** Pasting snippets by hand (error-prone); fetching at play time
(needs network and a third-party API).

## D-3 — XP and multiplier numbers

`2026-12-02` · PR pending · Accepted

**Decision:** A correct guess earns `10 × difficulty × multiplier`. The
multiplier rises by 0.5 for every 3 correct in a row, capped at ×3, and resets
on a miss; the streak carries across problems. Advancing from level `L` takes
`1,200 × L` level XP. Only problems at or above your level add level XP, at
your level's rate. Replays earn nothing.

**Why:** 30 problems at 90% with the misses spread evenly earns 1,215 × L, so
the threshold is reachable at the developer's stated pace; 80% falls short.
Counting above-level problems at your own rate stops lucky guesses at level
10 from skipping levels.

**Considered:** A smooth +0.25-per-guess multiplier (harder to read at a
glance); counting all XP toward the level (playing far above your level would
skip levels).

## D-2 — Progression by XP, calibrated to ~30 problems at ~90%

`2026-12-02` · PR pending · Accepted

**Decision:** Auto difficulty follows a level that rises when level XP fills
a bar sized so about 30 problems at about 90% correct clears it. Lower
accuracy still advances, more slowly. Difficulty can also be set manually.

**Why:** The developer asked for difficulty that "progresses as my XP score
increases", with "approximately 90% correct guesses across around 30
problems to advance". An XP bar calibrated to that pace satisfies both
sentences.

**Considered:** A strict gate of ≥90% over the last 30 problems — matches
the second sentence but makes XP irrelevant to progression. Whether to add an
accuracy gate on top is an open question in `SPEC.md`.

## D-1 — Adopt the lite template for this project

`2026-12-02` · PR pending · Accepted

**Decision:** This repository started from the lite agent-project template.
Its own decision log, which recorded how the template was built, was cleared
as `TEMPLATE.md` instructs, and `TEMPLATE.md` was removed.

**Why:** The template's way of working (spec, decision log, one `check` gate)
fits a one-developer, one-agent project; its history isn't this project's.
