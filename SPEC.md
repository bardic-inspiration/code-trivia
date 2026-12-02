# Code Trivia — Specification

`status: current`

The design document: **what to build**, in the present tense. Why things are
the way they are lives in [`DECISIONS.md`](DECISIONS.md); how the spec got
here lives in git (`git log -- SPEC.md`).

## Purpose & non-goals

A multiple-choice trivia game for getting better at reading code and learning
fundamental engineering concepts. Each problem shows a real snippet from an
open-source project with a context clue, and asks three questions about it:
what it does, how, and why it's done that way. It's for one learner, played
mostly on a phone, starting at junior level and climbing to problems that are
hard for experienced engineers.

**Non-goals:**

- Writing or running code. You only read it.
- Multiplayer, leaderboards, or accounts beyond the host's own sign-in.
- Generating problems at play time. Problems are authored, sourced and
  checked ahead of time.
- Covering a fixed curriculum. The bank grows by adding problems.

## Concepts

| Term | Meaning |
|---|---|
| Problem | One snippet plus its context clue, three questions, and an explanation. |
| Snippet | A verbatim excerpt of a real file at a pinned commit; gaps are marked with an elision comment. |
| Context clue | What kind of app the code is in, plus the file's path in its repository. |
| Facet | One of the three questions: **what**, **how**, **why**. |
| Guess | Your single answer to one facet. Four options; one is right. |
| Difficulty | A problem's level, 1 (junior) to 10 (hard for a pro). See "Difficulty rubric". |
| Level | Your level, 1–10. Auto mode serves problems at your level. |
| XP | Points from correct guesses. **Total XP** is your score; **level XP** fills the bar to the next level. |
| Streak | Correct guesses in a row, across problems. It sets the multiplier. |
| Bank | All problems in `src/problems/bank/`. |
| Replay | Playing a problem you've already played. Earns nothing, changes nothing. |

## Design

### Playing a problem

1. The screen shows the problem's level, language, context clue, file path
   and snippet (with the original line numbers).
2. The **what** question appears with four shuffled options. You pick one.
   It's marked right or wrong at once, the right answer is shown, and the
   **how** question appears; then the **why** question. Facets are always
   asked in that order, one guess each (See D-8).
3. After the third guess the full explanation appears: a section per facet,
   a takeaway, the concepts involved, and the source (project, path, lines,
   pinned ref, license, link to GitHub).
4. "Next problem" deals the next one.

A problem on screen is saved with its option order, so a reload can't re-roll
it or its options. Changing difficulty takes effect from the next problem.

### Scoring and progression

See D-2 and D-3 for why these rules and numbers.

- A correct guess earns `10 × difficulty × multiplier` XP, rounded. A wrong
  guess earns nothing.
- The multiplier is `1 + 0.5 × floor(streak / 3)`, capped at ×3, where
  `streak` is the number of correct guesses in a row before this one. A wrong
  guess resets the streak to 0.
- **Level progress.** Correct guesses on problems at or above your level add
  level XP, computed at *your* level's rate (`10 × level × multiplier`).
  Problems below your level add none.
- Advancing from level `L` takes `120 × 10 × L` level XP. That's what 30
  problems at 90% correct earn even when the misses are spread out evenly
  (the case with the least streak bonus), so about 30 problems at about 90%
  advances you. Lower accuracy advances more slowly.
- On reaching the threshold your level goes up by one and level XP starts
  again from 0. Levels never go down. Level 10 is the top.
- Replays earn no XP and leave the streak and your recorded result alone.

### Difficulty modes

- **Follow my level** (auto, the default): problems come from your level.
- **Pick a level** (manual): problems come from the level you choose. XP
  still counts toward your level under the rules above.

### Choosing problems

- The next problem is a random one you haven't played at the target level.
- If the target level has none left:
  - in auto mode, the game serves the nearest level that has new problems,
    preferring harder levels on a tie, and says so on screen (See D-5);
  - in manual mode, it stops and offers the other levels that have new
    problems, or a replay of the level-`L` problem you played longest ago.
- When no new problems remain anywhere, it offers replays.

### Problems

Each problem is a module in `src/problems/bank/<id>.ts` (the `Problem` type
in `src/types.ts`) with its snippet in `src/problems/snippets/<id>.txt`.

- **Real code only.** Every snippet comes from a public GitHub repository at
  a full commit SHA, copied by `npm run snippets` from the listed line ranges
  (common indentation stripped; gaps between ranges become an elision
  comment). `npm run snippets -- --verify` re-fetches every source and fails
  on any difference (See D-4).
- **Context clue** names the kind of app and anything the reader needs that
  lives outside the snippet (a constant's value, how the code is called). It
  doesn't name the project if that would give the answer away; the project is
  revealed with the explanation.
- **Questions.** Each facet has an answer and three distractors. Distractors
  are plausible to someone who misreads the code, never silly. Default
  prompts are "What does this code do?", "How does it do it?", "Why is it
  done this way?"; a problem can ask a sharper one. Option length must not
  predict the answer (tested across the bank).
- **Explanation.** A section per facet, then a takeaway that generalizes the
  lesson, then concept tags. Light Markdown: paragraphs, `- ` lists, `code`,
  **bold**.
- **Mix.** Across the bank: many languages, projects of every scale (famous
  and obscure), and the fundamentals (data structures, concurrency, security,
  performance, API design, tooling).

How to add problems: [`docs/adding-problems.md`](docs/adding-problems.md).

### Difficulty rubric

| Level | Name | A reader at this level can… |
|---|---|---|
| 1–2 | Junior | follow control flow, common idioms, and comments; know basic web and language features. |
| 3–4 | Mid-level | reason about caching, closures, async flow, framework conventions, common security basics. |
| 5–6 | Senior | see timing attacks, overflow, data-structure internals, memory layout, distributed basics. |
| 7–8 | Staff | reason about memory models, lock-free patterns, bit-level tricks, numeric representation. |
| 9 | Principal | read SIMD and SWAR tricks, wraparound arithmetic, subtle invariants in hot paths. |
| 10 | Brutal | reason about memory ordering, concurrent invariants and algorithms that survive resizing, all at once. |

### Saving progress

All progress is one `GameState` (see `src/engine/state.ts`): total XP, streak,
best streak, level, level XP, difficulty mode, first-attempt results per
problem, and the problem on screen.

- Every change is saved to the browser's `localStorage`.
- When the page runs as a claude.ai artifact with the `db` capability, the
  state is also saved to the viewer's private document
  `data/users/<id>/progress`, so it follows you between devices (See D-6).
- On load the game plays from the local copy, then loads the remote copy and
  keeps whichever has the later `updatedAt`. Only your own actions (a guess,
  "Next problem", a settings change, a reset) advance `updatedAt`. Answering
  is disabled until the remote copy has loaded, for at most 10 seconds.
- A remote copy that can't be read is left alone for that visit.
- Saved state is validated field by field; anything malformed is ignored as
  a whole.

### Interface

- One column on phones: clue, code, questions, explanation. On wide screens
  the code stays pinned on the left while you answer on the right.
- The code block scrolls sideways inside itself; a setting wraps long lines
  instead. Code is shown without font ligatures, so `!==` reads as typed.
- Light and dark themes follow the system or the host's setting.
- Keyboard: `1`–`4` or `A`–`D` answer; `Enter` or `N` moves on after the
  explanation.
- The header shows your level and progress bar, total XP, and the current
  multiplier and streak. The settings sheet holds the difficulty mode,
  progress per level, display options, scoring rules, and reset (with an
  in-page confirmation).

### Architecture

```
src/
  types.ts            Problem, Facet, level bounds
  engine/             pure game logic: scoring, state transitions, selection, persistence parsing
  problems/           bank/ (one module per problem), snippets/ (generated), loader, snippet extraction
  storage/save.ts     localStorage and artifact-db saving
  ui/                 Preact components, highlighting, styles
  main.tsx            entry point
scripts/snippets.ts   generate and verify snippets from pinned sources
tests/                engine, selection, persistence, snippet, bank, and UI tests
```

The build (`npm run build`) produces one self-contained `dist/index.html`
with all JavaScript and CSS inlined; fonts load from Google Fonts with system
fallbacks.

## Invariants

- **INV-1** Every snippet is byte-for-byte what `extractSnippet` produces from
  its pinned source. (`npm run snippets -- --verify`; line counts in
  `tests/bank.test.ts`.)
- **INV-2** Each facet takes exactly one guess, in the order what, how, why.
  (`tests/engine.test.ts`)
- **INV-3** Replays never change XP, streak, level or recorded results.
  (`tests/engine.test.ts`)
- **INV-4** Dealing a problem never advances `updatedAt`. (`tests/engine.test.ts`)

## Open questions

Undecided — don't build against these. Resolve one by writing the answer into
the sections above (and `DECISIONS.md`, if it was a real choice), then delete
it here.

- **Bank size.** The bank holds 3–6 problems per level, but a level is sized
  for about 30 problems. Until it grows, auto mode leans on its fallback to
  nearby levels. Which levels should grow first, and toward what count?
- **Accuracy gate.** Progression is by XP alone (See D-2), so low accuracy
  still advances, slowly. Should levelling up also require a minimum recent
  accuracy?
