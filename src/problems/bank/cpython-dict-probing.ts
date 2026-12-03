import type { Problem } from "../../types.ts";

export default {
  id: "cpython-dict-probing",
  difficulty: 8,
  language: "c",
  project: { name: "CPython", license: "PSF-2.0" },
  context:
    "The built-in `dict` of the reference Python interpreter. Table sizes are powers of two, so `mask` is the size minus one; `DKIX_EMPTY` marks a never-used slot.",
  source: {
    repo: "python/cpython",
    commit: "0b05ead877f909b7efe712db758012d9dbece7ce",
    ref: "v3.12.7",
    path: "Objects/dictobject.c",
    lines: [
      [141, 141],
      [924, 946],
      [963, 965],
    ],
  },
  questions: {
    what: {
      answer:
        "Looks up a string key in a dict's hash table, probing slots until it finds the key or an empty slot.",
      distractors: [
        "Inserts a string key into the table, overwriting the first slot whose stored hash matches.",
        "Resizes the table when a lookup has to probe more than a fixed number of slots.",
        "Deletes a string key and shifts later entries back one slot to close the gap it leaves.",
      ],
    },
    how: {
      prompt: "How does it pick the next slot after a collision?",
      answer:
        "`i = 5*i + 1 + perturb`, where `perturb` starts as the full hash and loses 5 bits each step.",
      distractors: [
        "It moves to the next slot, `i + 1`, wrapping around to 0 at the end of the table.",
        "It tries `i + 1`, then `i + 4`, then `i + 9`, adding the square of the attempt number each time.",
        "It hashes the key again with a second, independent hash function and steps forward by that amount.",
      ],
    },
    why: {
      prompt: "Why mix in `perturb` instead of just using `i = 5*i + 1`?",
      answer:
        "The mask sees only low hash bits; `perturb` feeds in the high bits so colliding keys split up.",
      distractors: [
        "Without `perturb`, the recurrence would skip some slots and might never reach an empty one.",
        "It randomizes the probe order on each run, which is what protects Python from hash-flooding attacks.",
        "It lets the CPU's prefetcher predict which slot will be probed next, speeding up the loop.",
      ],
    },
  },
  explanation: {
    what: "This is the hot lookup path for dicts whose keys are all strings, the most common kind (attribute dicts, keyword arguments, JSON objects). It returns the index of the matching entry or `DKIX_EMPTY` if the key isn't there. The table uses **open addressing**: collisions are resolved by probing other slots in the same array, not by chaining linked lists.",
    how: 'Start at `hash & mask`. At each slot: if it points to an entry, compare it, cheapest test first. Pointer identity (`me_key == key`) catches interned strings, then the cached hash, and only then the full string comparison. An empty slot means the key is absent. Otherwise compute the next slot with `5*i + 1 + perturb` and shift `perturb` right by 5. The real function repeats the loop body twice ("manual loop unrolling", elided here) to shave overhead on this very hot path.',
    why: "Masking uses only the low bits of the hash. Keys whose hashes share low bits would, with a plain `5*i + 1`, follow exactly the same probe sequence and pile up. Folding in `perturb` makes the early probes depend on the higher bits too, so those keys diverge quickly. After a few steps `perturb` reaches 0 and the recurrence becomes plain `5*i + 1 mod 2ᵏ`, which visits every slot. That, plus resizing at about two-thirds full, guarantees the loop finds an empty slot. (Hash-flooding protection comes from randomized string hashing, `PYTHONHASHSEED`, not from this.) The long comment at the top of `dictobject.c` explains all of this and is a classic of the genre.",
    takeaway:
      "Open addressing needs a probe sequence that's cheap, visits every slot, and doesn't keep colliding keys in lockstep. Mixing unused hash bits into the step solves the last part. Compare cheapest-first: identity, then cached hash, then full equality.",
  },
  concepts: ["hash tables", "open addressing", "probing", "loop unrolling"],
} satisfies Problem;
