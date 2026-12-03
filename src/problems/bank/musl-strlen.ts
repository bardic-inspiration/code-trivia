import type { Problem } from "../../types.ts";

export default {
  id: "musl-strlen",
  difficulty: 9,
  language: "c",
  project: { name: "musl libc", license: "MIT" },
  context: "A small, standards-focused C standard library used in Alpine Linux and static builds.",
  source: {
    repo: "kraj/musl",
    commit: "0784374d561435f7c787a555aeab8ede699ed298",
    ref: "v1.2.5",
    path: "src/string/strlen.c",
    lines: [[5, 22]],
  },
  questions: {
    what: {
      answer:
        "Measures a C string, scanning a whole machine word at a time once the pointer is aligned.",
      distractors: [
        "Counts the characters in a UTF-8 string, treating each multi-byte sequence as one character.",
        "Copies the string into an aligned buffer and returns the number of bytes it copied.",
        "Measures a string by scanning backwards from the end of its allocated buffer.",
      ],
    },
    how: {
      prompt: "How does `HASZERO(x)` detect a zero byte anywhere in a word?",
      answer:
        "Subtracting 1 from every byte borrows into a byte's high bit only where it was 0; `& ~x & HIGHS` keeps just those.",
      distractors: [
        "Multiplying the word by `ONES` leaves a zero in the top byte whenever any byte of the word was zero.",
        "It compares each byte of the word with the matching byte of `ONES`, stopping at the first byte that's equal.",
        "It counts the set bits in the word: a word holding a zero byte has fewer than 8 set bits per byte.",
      ],
    },
    why: {
      prompt: "Why go byte by byte until `s` is aligned before switching to whole words?",
      answer:
        "An aligned word can't straddle a page boundary, so reading past the terminator can't fault.",
      distractors: [
        "Unaligned word reads return the bytes in a different order on little-endian processors.",
        "Because `HASZERO` gives wrong answers for words that start at an odd address.",
        "To skip the string's length prefix, which is stored just before its first character.",
      ],
    },
  },
  explanation: {
    what: "Same result as the textbook `while (*s) s++;`, but after a short byte-by-byte prologue it tests 8 bytes per step on a 64-bit machine. Once it finds a word containing a zero byte, a final byte loop pins down exactly where the string ends.",
    how: "`ONES` is `0x0101…01` (computed portably as `SIZE_MAX / 255`) and `HIGHS` is `0x8080…80`. In `x - ONES`, a byte that was 0 borrows and becomes `0xFF`, high bit set. `~x` has a byte's high bit set only if that byte's high bit was clear in `x`, which rules out bytes like `0x80`–`0xFF` that would otherwise look like hits. `& HIGHS` keeps only the high bits. The result is non-zero exactly when some byte was 0. Borrows can also mark bytes *after* a real zero, but never when there's no zero, and the byte loop finds the first one anyway. `__may_alias__` tells GCC that `word` pointers may point at `char` data, which keeps the type punning clear of strict-aliasing optimizations.",
    why: "Reading a whole word can run past the string's terminating zero into bytes the program never owned. That's only safe if it can't touch an unmapped page. Memory protection works on whole pages, and pages are multiples of the word size, so an *aligned* word lies entirely within one page: if its first byte is readable, all of it is. The prologue walks to alignment first, so every word read is safe, even the one that overshoots the end. Library authors can make this guarantee; it's still outside the C abstract machine, which is why tools like Valgrind and AddressSanitizer have to special-case functions like this one.",
    takeaway:
      'SWAR ("SIMD within a register") bit tricks test several bytes in one integer operation. Word-at-a-time scanning is safe only with aligned reads, because protection is per page. The same zero-byte trick shows up in hash tables and string search.',
  },
  concepts: ["SWAR bit tricks", "memory alignment", "virtual memory pages", "strict aliasing"],
} satisfies Problem;
