import type { Problem } from "../../types.ts";

export default {
  id: "rust-arc-drop",
  difficulty: 10,
  language: "rust",
  project: { name: "Rust standard library", license: "MIT OR Apache-2.0" },
  context:
    "The atomically reference-counted smart pointer `Arc<T>` in a systems language's standard library. This runs whenever an `Arc` handle goes out of scope, possibly on many threads at once.",
  source: {
    repo: "rust-lang/rust",
    commit: "90b35a6239c3d8bdabc530a6a0816f7ff89a0aaf",
    ref: "1.83.0",
    path: "library/alloc/src/sync.rs",
    lines: [
      [60, 64],
      [2523, 2523],
      [2527, 2530],
      [2559, 2559],
      [2569, 2572],
    ],
  },
  questions: {
    what: {
      answer: "Drops one strong reference, and frees the shared value when the last one goes away.",
      distractors: [
        "Drops one reference and frees the value right away if no other thread is reading it at that moment.",
        "Decrements the count and leaves the value for a background collector thread to free later.",
        "Drops one reference and, if others remain, gives this thread a private copy of the value.",
      ],
    },
    how: {
      prompt: "How does a thread know it's the one that must free the value?",
      answer:
        "`fetch_sub` returns the count *before* subtracting; only the thread that saw 1 goes on to `drop_slow`.",
      distractors: [
        "It reads the count again after decrementing and frees the value if that second read returns 0.",
        "It takes a global lock, decrements the count, and checks for zero while still holding the lock.",
        "Every thread calls `drop_slow`, which uses compare-and-swap so that only the first caller frees.",
      ],
    },
    why: {
      prompt:
        "Why a `Release` decrement plus an `Acquire` fence, rather than `Relaxed` everywhere?",
      answer:
        "So every thread's use of the value happens-before it's freed; a `Relaxed` count keeps the number right but orders nothing else.",
      distractors: [
        "Because `Relaxed` atomic operations aren't guaranteed to be atomic on ARM processors.",
        "So the decrement can't be moved after the early `return`, which would leak the value.",
        "To stop the compiler from merging two separate `drop` calls into a single decrement.",
      ],
    },
  },
  explanation: {
    what: "Each `Arc<T>` clone shares one heap allocation holding the value and a strong count. Dropping a clone decrements the count; the clone that takes it from 1 to 0 destroys the value (and, via the weak count, eventually the allocation) in `drop_slow`.",
    how: "`fetch_sub(1, Release)` atomically decrements and returns the *previous* value. Atomicity alone guarantees exactly one thread sees `1`, so exactly one thread frees. Everyone else returns immediately, paying only for the `Release` decrement. The `acquire!` macro is normally `fence(Acquire)`. Under ThreadSanitizer, which doesn't understand fences, it's an `Acquire` load of the counter instead, so TSan can see the synchronization.",
    why: "Counting correctly isn't the hard part; ordering is. Say thread A writes through a `Mutex<T>` inside the `Arc`, then drops its handle, and thread B drops the last handle and runs `T`'s destructor. Nothing forces A's writes, or even A's *reads*, to be visible or complete before B frees the memory; with `Relaxed` the CPU or compiler may effectively move A's accesses after its decrement, and B may free memory A is still touching. The `Release` decrement says \"all my earlier accesses happen before this\"; the `Acquire` fence in the last thread synchronizes with every earlier release-decrement in the counter's history. So all uses happen-before the free. The fence sits only on the final path, so ordinary drops don't pay for acquire. (Cloning, by contrast, uses a `Relaxed` increment: a new handle can only be made from an existing one.) The source comment cites Boost's identical reasoning.",
    takeaway:
      "Reference counting needs memory ordering, not just atomicity: release on every decrement, acquire before destroying. Put the expensive ordering only on the rare path that needs it.",
  },
  concepts: ["memory ordering", "atomics", "reference counting", "happens-before"],
} satisfies Problem;
