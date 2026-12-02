import type { Problem } from "../../types.ts";

export default {
  id: "swisstable-group-match",
  difficulty: 9,
  language: "cpp",
  project: { name: "Abseil (SwissTable)", license: "Apache-2.0" },
  context:
    'The internals of a C++ library\'s high-performance hash map. Next to the slots it keeps a "control" array with one byte per slot; `ctrl` holds 16 of those bytes.',
  source: {
    repo: "abseil/abseil-cpp",
    commit: "4447c7562e3bc702ade25105912dce503f0c4010",
    ref: "20240722.0",
    path: "absl/container/internal/raw_hash_set.h",
    lines: [
      [614, 622],
      [680, 694],
    ],
  },
  questions: {
    what: {
      prompt: "What does `Match` compute?",
      answer:
        "Which of 16 slots hold a control byte equal to the key's 7-bit hash tag, all in one step.",
      distractors: [
        "The first empty slot among the 16, found by testing their control bytes one after another.",
        "Sixteen different hashes of the key computed in parallel, one hash for each slot in the group.",
        "A sorted order for the 16 control bytes, so a binary search can then find the key's tag.",
      ],
    },
    how: {
      answer:
        "It copies the tag into all 16 lanes of an SSE register, compares bytewise with `ctrl`, and packs each lane's result into a 16-bit mask.",
      distractors: [
        "It XORs all 16 control bytes together and checks whether the result equals the key's tag.",
        "It loops over the 16 control bytes, shifting a 16-bit mask left and setting the low bit on each match.",
        "It looks the tag up in a 128-entry table listing which of the 16 slots that tag is allowed to occupy.",
      ],
    },
    why: {
      prompt: "Why keep a 1-byte tag (H2) per slot in a separate control array?",
      answer:
        "Most non-matching slots are ruled out by tag alone, and 16 tags fit in one SIMD load.",
      distractors: [
        "Because whole keys don't fit in memory, so the table keeps only 7 bits of each key.",
        "So the table can grow without having to rehash any of the keys it already holds.",
        "Because SSE instructions can only compare values that are at most 7 bits wide.",
      ],
    },
  },
  explanation: {
    what: "A lookup computes the key's hash once and splits it. `H1` (the upper 57 bits, salted per table) chooses where probing starts. `H2` (the low 7 bits) is the tag stored in a full slot's control byte. At each group of 16 slots, `Match(H2)` returns a bitmask of candidates; only those slots' keys are actually compared with `==`. An empty slot in the group ends the search.",
    how: "`_mm_set1_epi8` broadcasts the tag into 16 byte lanes. `_mm_cmpeq_epi8` compares all 16 lanes at once, giving `0xFF` where equal and `0x00` elsewhere. `_mm_movemask_epi8` gathers the top bit of each lane into a 16-bit integer. The caller then walks the set bits (count trailing zeros, clear lowest bit) to visit just the candidates. Control bytes for empty, deleted and sentinel slots have their high bit set, which is why a tag gets only 7 bits: a full slot's control byte can never be mistaken for a special one.",
    why: "In a classic table, every probe touches a slot and compares keys, which may mean chasing a pointer to a string. Here, 16 one-byte tags sit contiguously, so one load and three instructions check 16 slots, and a false candidate survives only 1 time in 128 per slot. Real key comparisons happen almost only for true matches. That lets the table run at high load with short probes. The per-table salt in `H1` also varies iteration order between tables, discouraging code from depending on it. The same design powers Rust's standard `HashMap` (via hashbrown) and Go's built-in maps since Go 1.24.",
    takeaway:
      "Store a small fingerprint of each key next to the table and filter with it before doing expensive comparisons. Lay those fingerprints out contiguously so SIMD can check a whole group in one go.",
  },
  concepts: ["SIMD", "hash tables", "fingerprinting", "cache-friendly layout"],
} satisfies Problem;
