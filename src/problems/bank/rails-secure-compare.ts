import type { Problem } from "../../types.ts";

export default {
  id: "rails-secure-compare",
  difficulty: 5,
  language: "ruby",
  project: { name: "Ruby on Rails (Active Support)", license: "MIT" },
  context:
    "A web framework's security helpers. They're used to check signed cookies, CSRF tokens and HMAC signatures.",
  source: {
    repo: "rails/rails",
    commit: "d0dcb8fa6073a0c4d42600c15e82e3bb386b27d3",
    ref: "v7.2.2",
    path: "activesupport/lib/active_support/security_utils.rb",
    lines: [
      [10, 25],
      [33, 36],
    ],
  },
  questions: {
    what: {
      answer: "Checks two strings for equality in time that doesn't depend on where they differ.",
      distractors: [
        "Compares two password hashes and re-hashes them when they use an outdated algorithm.",
        "Checks two strings for equality while ignoring case and Unicode normalization differences.",
        "Encrypts both strings with the same key and compares the two ciphertexts byte by byte.",
      ],
    },
    how: {
      prompt: "How does the pure-Ruby fallback compare the bytes?",
      answer:
        "It XORs each byte pair, ORs every result into `res`, and tests for zero only at the end.",
      distractors: [
        "It walks both strings byte by byte and returns `false` at the first pair that differs.",
        "It sums the bytes of each string and compares the two totals once both loops have finished.",
        "It hashes both strings with SHA-256 and compares the two hex digests with `==`.",
      ],
    },
    why: {
      prompt: "Why not just compare a secret token with `a == b`?",
      answer: "`==` stops at the first mismatch, so timing reveals how much of a guess is right.",
      distractors: [
        "Because `==` compares object identity in Ruby, so equal strings from different sources compare false.",
        "Because `==` normalizes Unicode first, which can make different byte sequences look equal to each other.",
        "Because `==` raises an error when a frozen string literal is compared with user input.",
      ],
    },
  },
  explanation: {
    what: "`secure_compare(params[:token], expected)` returns true or false like `==`, but its running time doesn't reveal *where* the strings differ. When OpenSSL provides `fixed_length_secure_compare` (implemented in C) Rails uses it; otherwise it falls back to the Ruby loop. `secure_compare` adds a length check in front for strings that might differ in length.",
    how: "`a.unpack \"C#{n}\"` turns `a` into an array of byte values. For each byte of `b`, `byte ^ l.shift` is 0 when the bytes match and non-zero when they don't, and `res |=` accumulates any non-zero bits. Every byte is visited no matter what; there's no early `return`. Only at the end does `res == 0` decide the answer. A length mismatch raises, because the fixed-length version is only meaningful for equal lengths.",
    why: "A normal string comparison stops at the first differing byte, so comparing `\"aXXX…\"` to the secret takes slightly longer when the first byte is right. Over many requests an attacker can measure that difference statistically and recover a secret one byte at a time: a **timing attack**. Making the work independent of the contents removes the signal. Note what's still leaked: `secure_compare` checks `bytesize` first, so timing can reveal the *length* of the secret. The original comment says exactly that, and it's fine for HMAC digests, whose length is public anyway.",
    takeaway:
      "When comparing secrets (tokens, signatures, MACs), use a constant-time comparison from your platform. XOR-and-OR accumulation is the classic way to compare without branching on the data. And know what your comparison still leaks.",
  },
  concepts: ["timing attacks", "constant-time code", "bitwise operators", "side channels"],
} satisfies Problem;
