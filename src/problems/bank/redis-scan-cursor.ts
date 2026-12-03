import type { Problem } from "../../types.ts";

export default {
  id: "redis-scan-cursor",
  difficulty: 10,
  language: "c",
  project: { name: "Redis", license: "BSD-3-Clause" },
  context:
    "The hash table behind an in-memory database's SCAN command. Clients walk the keyspace in small steps by passing back a cursor, while the table may grow or shrink between calls. Sizes are powers of two; `m0` is the size minus one.",
  source: {
    repo: "redis/redis",
    commit: "d2c8a4b91e8c0e6aefd1f5bc0bf582cddbe046b7",
    ref: "7.2.4",
    path: "src/dict.c",
    lines: [
      [1190, 1198],
      [1310, 1310],
      [1315, 1338],
    ],
  },
  questions: {
    what: {
      answer:
        "Visits one bucket per call and returns the cursor for the next, so a client can walk the table in steps.",
      distractors: [
        "Returns a batch of random keys per call, using the cursor as the seed for the random generator.",
        "Snapshots the whole table on the first call and then pages through that snapshot on later calls.",
        "Visits buckets in ascending index order and returns 0 if the table was resized in the meantime.",
      ],
    },
    how: {
      prompt: "How does it compute the next cursor?",
      answer: "It sets the bits above the mask, reverses all bits, adds one, and reverses back.",
      distractors: [
        "It adds one to the cursor and masks the result with `m0`, visiting buckets 0, 1, 2 and so on in order.",
        "It XORs the cursor with the mask and then shifts the result left by one bit on every call.",
        "It multiplies the cursor by a large prime modulo the table size to visit the buckets in a scrambled order.",
      ],
    },
    why: {
      prompt: "Why walk the buckets in reversed-bit order instead of 0, 1, 2, …?",
      answer:
        "If the table doubles or halves mid-scan, everything already visited still maps behind the cursor, so nothing is skipped.",
      distractors: [
        "So each call's results are spread across the keyspace and look random to the client.",
        "Because the hash function puts the most frequently used keys in buckets with high bit patterns.",
        "So that two clients can scan the same table at once without seeing each other's keys.",
      ],
    },
  },
  explanation: {
    what: "`SCAN 0` starts a scan; each reply includes a new cursor, and a cursor of 0 means done. Redis keeps *no* state between calls: everything is in the cursor. The promise is that every key present for the whole scan is returned at least once (possibly more), even if the table is resized meanwhile. This function emits the entries in the bucket at `v & m0` and computes the next cursor.",
    how: "`rev` reverses a word's bits in log₂(64) = 6 rounds of swapping halves, then quarters, and so on (a classic bit hack). To advance, `v |= ~m0` fills every bit above the table's mask with 1s; reversing moves those 1s to the *bottom*, so the `+1` carries straight through them into the bits that matter; reversing again restores the order. The net effect is incrementing the cursor from its highest masked bit downward: for 8 buckets the order is 0, 4, 2, 6, 1, 5, 3, 7. When the masked bits wrap to all zeros, the cursor returns to 0 and the scan is complete. `dictPauseRehashing` keeps the table from rehashing while callbacks run.",
    why: 'When a power-of-two table doubles, bucket `b` splits into `b` and `b + size`: the same low bits plus one new high bit. In *reversed* order that new high bit is the lowest bit, so the two halves of a split bucket sit next to each other in the sequence, and "everything before cursor `c`" in the small table becomes exactly "everything before the matching cursor" in the big one. The scan continues without skipping or repeating. When the table halves, buckets merge, and the cursor may revisit some entries (duplicates are allowed) but never misses one. A plain 0, 1, 2… cursor would skip keys that moved to higher buckets after a resize. The design is credited in the source to Pieter Noordhuis.',
    takeaway:
      'Stateless iteration over a resizable power-of-two hash table works if you count in reversed-bit order: splitting and merging buckets then preserves "already visited". Encoding all iterator state in the cursor lets the server forget clients between calls.',
  },
  concepts: ["hash table resizing", "bit reversal", "stateless iteration", "invariants"],
} satisfies Problem;
