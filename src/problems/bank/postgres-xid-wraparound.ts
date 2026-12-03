import type { Problem } from "../../types.ts";

export default {
  id: "postgres-xid-wraparound",
  difficulty: 9,
  language: "c",
  project: { name: "PostgreSQL", license: "PostgreSQL" },
  context:
    'The transaction manager of a relational database. Each writing transaction gets a 32-bit transaction ID (XID) from an ever-increasing counter; a few small XIDs are reserved, "permanent" IDs.',
  source: {
    repo: "postgres/postgres",
    commit: "6304632eaa2107bb1763d29e213ff166ff6104c0",
    ref: "REL_17_2",
    path: "src/backend/access/transam/transam.c",
    lines: [
      [279, 281],
      [286, 293],
    ],
  },
  questions: {
    what: {
      answer:
        "Decides whether transaction `id1` logically came before `id2`, even after the 32-bit counter wraps.",
      distractors: [
        "Decides whether `id1` committed before `id2` by looking both of them up in the commit log.",
        "Checks that two transaction IDs belong to the same database before comparing them as numbers.",
        "Returns whether `id1` is smaller than `id2` when both are read as unsigned 32-bit integers.",
      ],
    },
    how: {
      answer:
        "For normal IDs it subtracts with unsigned wraparound and reads the result as signed: negative means behind.",
      distractors: [
        "It widens both IDs to 64 bits by adding the current epoch, then compares the widened values directly.",
        "It compares the IDs as unsigned numbers, then flips the answer if either one is above 2³¹.",
        "It looks up the start time of each transaction and compares those timestamps instead.",
      ],
    },
    why: {
      prompt:
        "Why must the database keep every XID still in use within about 2 billion of the newest?",
      answer:
        "Past half the 32-bit space the signed difference flips sign, so old XIDs would look like future ones.",
      distractors: [
        "Because a 32-bit counter crashes the server when it overflows past about 2 billion.",
        "So the subtraction can't overflow, which would be undefined behaviour in C.",
        "Because the commit log only has room for about 2 billion entries at a time.",
      ],
    },
  },
  explanation: {
    what: "PostgreSQL decides which row versions a transaction can see by comparing XIDs: rows written by transactions that precede yours (and committed) are visible. A 32-bit counter runs out after about 4 billion transactions, so XIDs wrap around and are reused. This comparison treats them as points on a circle instead of a number line.",
    how: 'Reserved IDs (invalid, bootstrap, and "frozen", all below 3) are compared as plain unsigned numbers, which makes them older than everything. For normal IDs, `id1 - id2` is computed in unsigned arithmetic, where wraparound is well defined, and then read as a signed 32-bit integer. If `id1` is up to 2³¹ behind `id2` around the circle, the difference is negative. This is *serial number arithmetic*, the same trick TCP uses for sequence numbers (and RFC 1982 for DNS serials).',
    why: 'On a circle, "before" only makes sense within half a turn. Once two live XIDs are more than 2³¹ apart, the sign flips and a very old committed transaction suddenly compares as being in the *future*, so its rows would vanish from view. PostgreSQL prevents this by **freezing**: VACUUM marks old rows as belonging to the permanent `FrozenTransactionId`, which precedes everything. Anti-wraparound autovacuum forces this before the window closes, and if it falls dangerously behind the server refuses new XIDs rather than risk data loss. This is a well-known cause of production outages on very busy databases.',
    takeaway:
      "Fixed-width counters that wrap can still be ordered by comparing the signed difference, but only within half the range, so the system must actively retire old values. Serial number arithmetic shows up wherever counters run forever: TCP, DNS, databases.",
  },
  concepts: ["integer wraparound", "serial number arithmetic", "MVCC", "two's complement"],
} satisfies Problem;
