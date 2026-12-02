import type { Problem } from "../../types.ts";

export default {
  id: "leveldb-bloom-filter",
  difficulty: 8,
  language: "cpp",
  project: { name: "LevelDB", license: "BSD-3-Clause" },
  context:
    "An embedded key-value store. Each on-disk table file stores one of these per block, so a read can skip blocks that can't hold the key.",
  source: {
    repo: "google/leveldb",
    commit: "99b3c03b3284f5886f9ef9a4ef703d57373e61be",
    ref: "1.23",
    path: "util/bloom.cc",
    lines: [
      [19, 24],
      [28, 28],
      [43, 53],
      [56, 56],
      [72, 80],
    ],
  },
  questions: {
    what: {
      prompt: "What does it mean when `KeyMayMatch` returns `false`?",
      answer: "The key is definitely not in that block; `true` only means it might be.",
      distractors: [
        "The key is definitely not in the block, and `true` means it definitely is there.",
        "The key was in the block once but has been deleted since the filter was built.",
        "The filter is corrupt and should be rebuilt from the block's keys before it's used again.",
      ],
    },
    how: {
      prompt: "How does it get `k` different bit positions out of one hash?",
      answer: "Double hashing: each probe adds `delta`, the hash rotated by 17 bits, to `h`.",
      distractors: [
        "It hashes the key `k` separate times, each time with a different seed value.",
        "It cuts the 32-bit hash into `k` equal-width slices and uses each slice as one bit position.",
        "It uses `h`, `h + 1`, `h + 2` and so on, so the `k` bits sit next to each other in the same byte.",
      ],
    },
    why: {
      prompt: "Why is the number of probes set to about `bits_per_key × 0.69`?",
      answer:
        "With a fixed number of bits per key, k ≈ ln 2 × bits per key gives the lowest false-positive rate.",
      distractors: [
        "So that about 69% of the filter's bits end up set to 1 once every key has been added.",
        "Because about 69% of lookups are expected to be for keys that aren't in the table at all.",
        "To keep every probe for one key inside the same 64-byte CPU cache line.",
      ],
    },
  },
  explanation: {
    what: 'A **Bloom filter** answers "might this key be here?" using a few bits per key. Adding a key sets `k` bits; checking a key tests the same `k` bits. If any is 0, the key was never added: no false negatives. If all are 1, it was probably added, but other keys might have set those bits, so false positives are possible. LevelDB checks the filter before reading a block from disk, which skips most pointless reads for missing keys.',
    how: "Rather than computing `k` independent hashes, it computes one hash `h` and a second value `delta` (the same hash rotated right 17 bits), then probes `h`, `h + delta`, `h + 2·delta`, and so on. Kirsch and Mitzenmacher (2006), cited in the source, showed this double hashing performs essentially as well as truly independent hashes. Each position is `h % bits`, set or tested with `bitpos / 8` and `1 << (bitpos % 8)`. `k` is stored in the filter's last byte, so filters built with different settings stay readable.",
    why: "With `m` bits for `n` keys, too few probes means each key leaves a weak fingerprint; too many fills the array with 1s. The false-positive rate is minimised at `k = (m/n) · ln 2 ≈ 0.69 · bits_per_key`, the point where about half the bits are set (not 69%). With LevelDB's usual 10 bits per key that gives `k = 6` and roughly a 1% false-positive rate. The code rounds down on purpose, since fewer probes are cheaper, and clamps `k` to 1–30. A minimum of 64 bits prevents terrible false-positive rates for tiny blocks.",
    takeaway:
      "Bloom filters trade a small false-positive rate for big savings in space and I/O, with no false negatives. Use k ≈ ln 2 × bits per key, and generate the k probes with double hashing instead of k hash functions.",
  },
  concepts: ["Bloom filters", "probabilistic data structures", "double hashing", "I/O avoidance"],
} satisfies Problem;
