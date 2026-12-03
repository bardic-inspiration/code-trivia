import type { Problem } from "../../types.ts";

export default {
  id: "sqlite-varint",
  difficulty: 7,
  language: "c",
  project: { name: "SQLite", license: "blessing" },
  context:
    "The file format layer of an embedded SQL database. Record headers and B-tree cells store huge numbers of integers, most of them small.",
  source: {
    repo: "sqlite/sqlite",
    commit: "f5fb820c0f4781337faf02ed871be68d13a83d94",
    ref: "version-3.47.0",
    path: "src/util.c",
    lines: [[1172, 1207]],
  },
  questions: {
    what: {
      answer: "Writes a 64-bit integer using 1 to 9 bytes, fewer for smaller values.",
      distractors: [
        "Writes a 64-bit integer in exactly 8 big-endian bytes, so database files are portable between machines.",
        "Compresses a run of repeated integers into a count followed by the repeated value.",
        "Converts a 64-bit integer into decimal text for storage in a text column.",
      ],
    },
    how: {
      prompt: "How is each byte laid out for values that fit in 8 bytes or fewer?",
      answer:
        '7 data bits per byte, high bit set for "more follows", most significant group first.',
      distractors: [
        "The first byte says how many bytes follow, and the value comes after it in little-endian order.",
        '7 data bits per byte, high bit set for "more follows", least significant group first, as Protocol Buffers does it.',
        "The value is split into 4-bit nibbles, each one stored in the low half of its own byte.",
      ],
    },
    why: {
      prompt:
        "Why handle values up to `0x3fff` in `sqlite3PutVarint` before calling `putVarint64`?",
      answer:
        "Most stored integers are small, so the 1- and 2-byte cases run inline and the rare long path stays out of line.",
      distractors: [
        "Because `putVarint64` writes the wrong bytes for any value below 16384.",
        "So small values are stored little-endian, which x86 processors can read faster.",
        "Because values below `0x3fff` are stored uncompressed and need separate code.",
      ],
    },
  },
  explanation: {
    what: "`sqlite3PutVarint(p, 100)` writes one byte; `300` takes two; a value using all 64 bits takes nine. It returns how many bytes it wrote. SQLite uses this format for row IDs, record header sizes, column type codes and more, all over the database file.",
    how: "`putVarint64` builds the 7-bit groups from least significant upward into `buf`, setting the continuation bit `0x80` on each. `buf[0] &= 0x7f` clears that bit on the lowest group, the one that will come *last*. Then the loop copies `buf` out in reverse, so the most significant group comes first, which is the opposite of Protocol Buffers' LEB128. The special case at the top: if any of the top 8 bits are set, nine 7-bit groups (63 bits) wouldn't be enough, so byte 9 stores a full 8 bits and the first eight bytes carry 7 each, which totals 64 bits in at most 9 bytes.",
    why: 'In a real database most of these integers are tiny: type codes, lengths of short strings, small row counts. The 1-byte and 2-byte cases cover values up to 16383 with a couple of comparisons and stores, and that code is small enough to inline wherever it\'s called. `SQLITE_NOINLINE` keeps the general loop out of the callers so the fast path stays compact. Varints themselves are the larger "why": a fixed 8-byte integer would waste 7 bytes on most values, making the file bigger and every page hold fewer rows.',
    takeaway:
      "Variable-length integers trade a little CPU for a lot of space when most values are small. Fast-path the common sizes inline, push the general case out of line, and pin down byte order, since varint formats differ.",
  },
  concepts: ["variable-length encoding", "file formats", "fast paths", "bit manipulation"],
} satisfies Problem;
