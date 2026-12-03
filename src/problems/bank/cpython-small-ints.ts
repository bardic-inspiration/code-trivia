import type { Problem } from "../../types.ts";

export default {
  id: "cpython-small-ints",
  difficulty: 5,
  language: "c",
  project: { name: "CPython", license: "PSF-2.0" },
  context:
    "The integer implementation inside the reference Python interpreter. Elsewhere, `_PY_NSMALLNEGINTS` is 5 and `_PY_NSMALLPOSINTS` is 257.",
  source: {
    repo: "python/cpython",
    commit: "0b05ead877f909b7efe712db758012d9dbece7ce",
    ref: "v3.12.7",
    path: "Objects/longobject.c",
    lines: [
      [26, 26],
      [50, 68],
      [294, 307],
    ],
  },
  questions: {
    what: {
      answer: "Hands out one shared, preallocated object for each integer from -5 to 256.",
      distractors: [
        "Rejects integers outside -5 to 256 unless the program has enabled big-integer support.",
        "Stores integers from -5 to 256 in a single byte each to keep lists of small numbers compact.",
        "Caches the result of every arithmetic operation whose operands are both between -5 and 256.",
      ],
    },
    how: {
      prompt:
        "How does `maybe_small_long` treat a freshly computed result that turns out to be small?",
      answer: "It releases the new object and returns the shared one for that value instead.",
      distractors: [
        "It copies the cached object's digits into the new object, so both of them hold the same value.",
        "It marks the new object as immortal so that it's never freed by the reference counter.",
        "It stores the new object in the cache, replacing whatever entry previously held that value.",
      ],
    },
    why: {
      prompt: "Why keep a cache of these particular integers?",
      answer: "Programs create them constantly, so sharing them saves allocations and memory.",
      distractors: [
        "Because the Python language specification requires `is` to be true for equal small integers.",
        "Because CPython's multi-digit integer format can't represent values below 257 on its own.",
        "To make integer arithmetic thread-safe without needing the global interpreter lock.",
      ],
    },
  },
  explanation: {
    what: "Every Python `int` is a heap object. For -5 to 256, CPython never makes a new one: `PyLong_FromLong(7)` returns a pointer into a static array, `_PyLong_SMALL_INTS`, built once. That's why `x = 256; y = 256; x is y` is `True` in CPython, while the same test with 257 may well be `False`.",
    how: "`IS_SMALL_INT` is a range check against the two constants. `get_small_int` indexes the array with an offset: `_PY_NSMALLNEGINTS + ival` puts -5 at index 0 and 0 at index 5. `PyLong_FromLong` checks the small range first and returns early. Arithmetic results are built as fresh objects, so `maybe_small_long` checks them afterwards: if the value is small, it drops the reference to the new object (freeing it) and returns the canonical one. That keeps the rule that small values are always the shared objects.",
    why: 'Loop counters, indexes, lengths, booleans-as-ints, `-1` sentinels and byte values are everywhere, and allocating and freeing an object for each would waste both time and memory. Sharing one immutable object per common value is the **flyweight** pattern. It\'s only safe because `int`s are immutable. The `is` behaviour is an implementation detail, not a language guarantee: compare numbers with `==`. (In 3.12 these objects are also "immortal", PEP 683, so their reference counts never need updating.)',
    takeaway:
      "Immutable values can be shared freely; caching the most common ones (flyweight) saves allocation. Identity (`is`) and equality (`==`) are different questions, and identity of values is usually an implementation detail.",
  },
  concepts: ["flyweight pattern", "immutability", "memory allocation", "identity vs equality"],
} satisfies Problem;
