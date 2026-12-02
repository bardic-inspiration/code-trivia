import type { Problem } from "../../types.ts";

export default {
  id: "guava-memoize",
  difficulty: 7,
  language: "java",
  project: { name: "Guava", license: "Apache-2.0" },
  context: "A widely used Java core library. This is what `Suppliers.memoize(supplier)` returns.",
  source: {
    repo: "google/guava",
    commit: "df9602b6f1dd36414464229e0a441469d06e4575",
    ref: "v33.3.1",
    path: "guava/src/com/google/common/base/Suppliers.java",
    lines: [[175, 209]],
  },
  questions: {
    what: {
      answer:
        "Computes a supplier's value once, on the first `get()`, and returns the cached value to every thread after that.",
      distractors: [
        "Lets each thread compute and cache its own copy of the supplier's value.",
        "Computes the value eagerly in the constructor, so that `get()` never has to block.",
        "Recomputes the value whenever the previously cached one has been garbage-collected.",
      ],
    },
    how: {
      answer:
        "It compares the volatile `delegate` to a sentinel; on a miss it locks, re-checks, computes, saves `value`, then swaps in the sentinel.",
      distractors: [
        "It locks on every call, checks whether `value` is still null, and computes it inside the lock if so.",
        "It uses compare-and-set on an atomic reference, so whichever thread finishes first wins and the rest discard their results.",
        "It keeps the value in a `ThreadLocal` and copies it into the shared field after the first thread finishes.",
      ],
    },
    why: {
      prompt:
        "Why can `value` be a plain field when other threads read it without taking the lock?",
      answer:
        "It's written before the volatile write to `delegate` and read after a volatile read of it, which orders the two.",
      distractors: [
        "Because reads and writes of object references are always atomic in Java.",
        "Because `synchronized` makes every field of the object visible to all threads from then on.",
        "Because `value` is written only once, and write-once fields are automatically safe.",
      ],
    },
  },
  explanation: {
    what: "`Supplier<Config> config = Suppliers.memoize(Config::load)` gives you a lazy singleton: the first `config.get()` from any thread loads the config, and every later call returns that same object.",
    how: '`delegate` does double duty: it holds the real supplier *and* acts as the "done" flag. The fast path is a single volatile read: if `delegate` is already the `SUCCESSFULLY_COMPUTED` sentinel, return `value`. Otherwise lock, check again (another thread may have just finished), compute, store `value`, and only then write the sentinel. Using a sentinel rather than `value == null` matters because `T` may be `@Nullable`: `null` can be a legitimate computed result. Replacing the delegate also drops the reference to the original supplier, so it and anything it captured can be garbage-collected.',
    why: "The Java Memory Model doesn't guarantee that one thread's plain writes are seen by another unless something orders them. A volatile write followed by a volatile read of the same field creates a *happens-before* edge: everything the writer did before writing `delegate`, including `value = t`, is visible to a reader that sees the new `delegate`. So `value` \"piggy-backs\" on `delegate`'s ordering, as the code comment says. Atomicity alone isn't enough: a thread could see the sentinel and an old `value` without that ordering. This exact pattern was famously broken before Java 5 fixed `volatile`'s semantics.",
    takeaway:
      "Double-checked locking is correct only with a properly ordered flag (volatile in Java). Plain fields can ride on a volatile write/read pair, and a sentinel object works as a flag when `null` is a valid value.",
  },
  concepts: ["double-checked locking", "happens-before", "volatile", "memoization"],
} satisfies Problem;
