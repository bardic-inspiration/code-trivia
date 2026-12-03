import type { Problem } from "../../types.ts";

export default {
  id: "java-hashmap-hash",
  difficulty: 6,
  language: "java",
  project: { name: "OpenJDK", license: "GPL-2.0-with-classpath-exception" },
  context:
    "The standard hash map in a language's core library. `table` is the bucket array; its length is always a power of two.",
  source: {
    repo: "openjdk/jdk",
    commit: "890adb6410dab4606a4f26a942aed02fb2f55387",
    ref: "jdk-21-ga",
    path: "src/java.base/share/classes/java/util/HashMap.java",
    lines: [
      [336, 339],
      [573, 591],
    ],
  },
  questions: {
    what: {
      prompt: "What does `hash` produce?",
      answer:
        "The key's `hashCode()` with its top 16 bits XORed into its bottom 16 (0 for `null`).",
      distractors: [
        "A 64-bit hash formed by joining the key's hash code with its bitwise complement.",
        "The key's hash code with the sign bit cleared, so it can be used directly as an array index.",
        "The key's hash code rotated left by 16 bits, so its high half and low half swap places.",
      ],
    },
    how: {
      prompt: "How does `getNode` choose the bucket for a key?",
      answer: "`(n - 1) & hash`: with `n` a power of two, that keeps exactly the low bits.",
      distractors: [
        "It computes `hash % n` and then applies `Math.abs` to fix up negative results.",
        "It binary-searches the table for the first bucket whose stored hash is at least `hash`.",
        "It scans the table from index 0, comparing each bucket's first key using `equals`.",
      ],
    },
    why: {
      prompt: "Why mix the high bits into the low bits at all?",
      answer:
        "The mask keeps only low bits, so hash codes differing only in high bits would all share a bucket.",
      distractors: [
        "To make hash codes unpredictable, so attackers can't craft keys that collide on purpose.",
        "Because `hashCode()` can be negative, and negative numbers can't be used to index an array.",
        "So that a `null` key hashes differently from keys whose hash code happens to be 0.",
      ],
    },
  },
  explanation: {
    what: "`h ^ (h >>> 16)` leaves the top half of the hash code as it was and folds it into the bottom half. `>>>` is the unsigned shift, so zeros come in from the left whatever the sign. A `null` key, which `HashMap` allows, always hashes to 0.",
    how: "When `n` is a power of two, `n - 1` is a run of 1-bits (`0b1111` for 16), so `(n - 1) & hash` keeps the low bits: the same result as a non-negative `hash % n`, in one cheap instruction, with no sign problems. Within the bucket, each node is checked cheaply first: compare the stored `int` hash, then `==` (same object), and only then call `equals`, which can be expensive. A bucket that has grown large is converted into a red-black tree (`TreeNode`), so even a bad hash degrades to O(log n) lookups instead of O(n).",
    why: "Masking throws away every bit above the table size. A 16-bucket table only looks at 4 bits. Some common keys have hash codes that differ only in their high bits; the JDK's own comment gives `Float` keys holding consecutive whole numbers. Without spreading, all of them collide into a few buckets. A single shift and XOR brings high-bit variation down to where the mask can see it. It's deliberately the cheapest mixing that fixes the systematic problem: well-distributed hashes don't need more, and tree bins limit the damage from the rest.",
    takeaway:
      "Power-of-two tables make indexing a cheap AND but only use the low bits, so mix high bits down first. Check cheap things (stored hash, identity) before expensive ones (`equals`).",
  },
  concepts: ["hash tables", "bit manipulation", "power-of-two sizing", "collision handling"],
} satisfies Problem;
