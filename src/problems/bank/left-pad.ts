import type { Problem } from "../../types.ts";

export default {
  id: "left-pad",
  difficulty: 1,
  language: "javascript",
  project: { name: "left-pad", license: "WTFPL" },
  context: "A one-function npm package that other packages install as a dependency.",
  source: {
    repo: "stevemao/left-pad",
    commit: "ff8e7ba8b4122829cf66125ca8445cac7f073bce",
    ref: "v1.3.0",
    path: "index.js",
    lines: [[9, 52]],
  },
  questions: {
    what: {
      answer: "Pads the start of a string with a fill character until it reaches a target length.",
      distractors: [
        "Trims a string down to a maximum length, filling the cut with a marker character.",
        "Centers a string in a fixed-width field by adding fill characters on both sides.",
        "Appends a fill character to the end of a string a fixed number of times.",
      ],
    },
    how: {
      answer:
        "It reads the missing length bit by bit, adding the fill on 1-bits and doubling the fill each round.",
      distractors: [
        "It appends one copy of the fill character per loop iteration, stopping once the pad is finally long enough.",
        "It slices exactly the needed length out of a long precomputed string, kept in a cache for each fill character.",
        "It calls itself recursively with half the length, then joins two copies of the result plus one extra if odd.",
      ],
    },
    why: {
      prompt: "Why does the loop double `ch` instead of adding one character at a time?",
      answer: "To build the pad in about log₂(n) concatenations instead of n.",
      distractors: [
        "Because JavaScript strings can only grow in power-of-two sizes.",
        "To avoid overflowing the call stack on long strings.",
        "So that fill strings longer than one character still come out the right length.",
      ],
    },
  },
  explanation: {
    what: "`leftPad('5', 3, '0')` returns `'005'`. It turns `str` and `ch` into strings, works out how many characters are missing (`len - str.length`), and returns the input unchanged if nothing is missing. The fill character defaults to a space, but `0` is allowed: `!ch && ch !== 0` treats `0` as a real fill even though it's falsy.",
    how: "Two paths. The **fast path**: for the most common case, fewer than 10 spaces, it returns a prebuilt string from `cache`. The **general path** is binary decomposition of the missing length. Each round it checks the lowest bit (`len & 1`); if it's set, the current `ch` goes onto `pad`. Then it shifts the length right (`len >>= 1`) and doubles `ch`, so `ch` holds 1, 2, 4, 8… copies of the fill. To pad 13 (binary `1101`) it appends blocks of 1, 4 and 8.",
    why: "Appending one character at a time takes `n` string operations; doubling takes about `log₂(n)`. It's the same trick as exponentiation by squaring, applied to string repetition. In practice modern engines represent concatenations as ropes, so the naive loop isn't as slow as it looks, and the cache matters more for the typical tiny pad. The comments say as much: they're written for a reader who's never seen the trick.",
    takeaway:
      "When work can be split by the bits of a number, doubling turns O(n) steps into O(log n). And read the comments first: here they explain every line. This package is also the one whose removal from npm in March 2016 broke thousands of builds, which is why npm now limits unpublishing. Modern JavaScript has `String.prototype.padStart` built in.",
  },
  concepts: ["bitwise operators", "exponentiation by squaring", "fast paths and caching", "big-O"],
} satisfies Problem;
