import type { Problem } from "../../types.ts";

export default {
  id: "ms-parse",
  difficulty: 3,
  language: "javascript",
  project: { name: "ms", license: "MIT" },
  context:
    "A tiny npm package used by thousands of tools, from loggers to HTTP servers, for timeouts and cache lifetimes.",
  source: {
    repo: "vercel/ms",
    commit: "1c6264b795492e8fdecbc82cb8802fcfbfc08d26",
    ref: "2.1.3",
    path: "index.js",
    lines: [
      [5, 10],
      [48, 71],
      [94, 103],
    ],
  },
  questions: {
    what: {
      prompt: "What does `parse` do?",
      answer: 'Turns a human-readable duration like `"2h"` or `"1.5 days"` into milliseconds.',
      distractors: [
        'Turns a number of milliseconds into a short label like `"2h"`.',
        'Parses a date string like `"2024-01-05"` into a Unix timestamp.',
        "Checks that a timeout is a whole number of seconds and rounds it if not.",
      ],
    },
    how: {
      answer:
        "One anchored regex captures a number and an optional unit; a `switch` maps unit spellings to a multiplier.",
      distractors: [
        "It splits the string on spaces and looks each word up in a table of unit names.",
        "It strips every non-digit character, then guesses the unit from how many characters the original string had.",
        "It replaces each unit name with its constant, like `h` with `3600000`, and evaluates the result as JavaScript.",
      ],
    },
    why: {
      prompt: "Why does `parse` give up on strings longer than 100 characters?",
      answer:
        "To bound how long the regex can run on hostile input, closing a denial-of-service hole.",
      distractors: [
        "Because `parseFloat` loses precision on numbers with more than 100 digits.",
        "Because durations longer than about 100 years can't be stored exactly as a number of milliseconds.",
        "To keep the error message short enough to fit on a single log line.",
      ],
    },
  },
  explanation: {
    what: "`ms('2h')` is `7200000`, `ms('1.5 days')` is `129600000`, `ms('100')` is `100` (no unit means milliseconds). Anything that doesn't parse returns `undefined` rather than throwing. The constants at the top define the units; a year is `365.25` days, the average once leap years are counted.",
    how: "The regex is anchored with `^` and `$`, so the whole string must match. `-?(?:\\d+)?\\.?\\d+` accepts `5`, `-5`, `1.5` and `.5`; ` *` allows spaces before the unit; the unit group lists every spelling and is optional; the `i` flag ignores case. `match[1]` goes through `parseFloat`, the unit is lower-cased (defaulting to `'ms'`), and the `switch` uses fall-through cases so `'years'`, `'yr'` and `'y'` share one `return n * y`.",
    why: "Regular expressions with nested or overlapping quantifiers can backtrack exponentially on carefully built input that almost matches: this is ReDoS, regular-expression denial of service. `ms` is often fed values that come from config files, headers or user input, and early versions were reported as vulnerable to exactly this on very long strings. A hard length limit bounds the work regardless of how the regex behaves: no legitimate duration needs 100 characters, so the check costs nothing.",
    takeaway:
      "When a regex runs on untrusted input, bound the input before matching. Anchors, non-overlapping groups and a length cap together keep matching time predictable. And `switch` fall-through is a tidy way to map many spellings to one value.",
  },
  concepts: ["regular expressions", "ReDoS", "input validation", "switch fall-through"],
} satisfies Problem;
