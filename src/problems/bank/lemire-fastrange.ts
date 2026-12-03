import type { Problem } from "../../types.ts";

export default {
  id: "lemire-fastrange",
  difficulty: 7,
  language: "c",
  project: { name: "fastrange (Daniel Lemire)", license: "Apache-2.0" },
  context:
    "A single-header C library meant for hash tables, Bloom filters and samplers. `word` is usually a hash value.",
  source: {
    repo: "lemire/fastrange",
    commit: "a70431b21c943506f2bf790693502160d274b939",
    ref: "master",
    path: "fastrange.h",
    lines: [
      [21, 23],
      [37, 48],
    ],
  },
  questions: {
    what: {
      answer:
        "Maps a hash value fairly onto the range [0, p), like `word % p` but without dividing.",
      distractors: [
        "Clamps a value into the range [0, p) by returning `p - 1` whenever the value is too large.",
        "Produces a uniformly random number in [0, p) from the processor's hardware random source.",
        "Rounds a value down to the nearest multiple of `p`, rounding toward zero.",
      ],
    },
    how: {
      answer:
        "It multiplies `word` by `p` at double width and keeps the upper half of the product.",
      distractors: [
        "It shifts `word` right one bit at a time until the result is smaller than `p`.",
        "It subtracts `p` from `word` in a loop until whatever remains is smaller than `p`.",
        "It masks `word` with `p - 1`, which the 64-bit cast makes correct for any value of `p`.",
      ],
    },
    why: {
      prompt: "Why prefer this over `word % p` when picking a hash-table bucket?",
      answer: "Division is slow, tens of cycles on many CPUs; a multiply and shift take a few.",
      distractors: [
        "Because `%` can return negative results when given very large unsigned values.",
        "Because `%` favours small results, while this is perfectly uniform for every `p` and every input.",
        "Because compilers can't optimize `%` into a mask even when `p` is a power of two.",
      ],
    },
  },
  explanation: {
    what: "`fastrange32(hash, nbuckets)` returns a bucket index in `[0, nbuckets)` for any `nbuckets`, not just powers of two. Every output gets as close to an equal share of inputs as possible.",
    how: "Think of `word / 2³²` as a fraction in [0, 1). Multiply by `p` and you get a number in [0, p); its integer part is the answer. Computing `word * p` in 64 bits and shifting right by 32 does exactly that without floating point. The 64-bit version needs a 128-bit product: GCC and Clang provide `__uint128_t`, MSVC provides `_umul128`, which returns the high half directly. Otherwise it falls back to `%`.",
    why: "Hash tables do this on every lookup, and integer division is one of the slowest basic instructions, with long latency and poor throughput. A multiply plus a shift is several times cheaper. The trade-offs: the result depends on the **high** bits of `word`, so the hash must mix well. And the fallback is not equivalent: `word % p` and the multiply give *different* indexes for the same input. That's harmless inside one build, but anything persisted or shared between platforms must use the same path.",
    takeaway:
      "To reduce a well-mixed hash into [0, p), multiply and take the high half instead of dividing. It's fair and fast, but it reads the high bits, so mix your hash well, and don't mix it with `%` results across machines.",
  },
  concepts: ["range reduction", "integer arithmetic", "hashing", "performance"],
} satisfies Problem;
