import type { Problem } from "../../types.ts";

export default {
  id: "linux-seqlock",
  difficulty: 10,
  language: "c",
  project: { name: "Linux kernel", license: "GPL-2.0" },
  context:
    "Kernel synchronization primitives. A classic user is the system clock: many readers want the time, and a timer interrupt updates it. Readers loop: `do { seq = read_seqbegin(&lock); /* copy data */ } while (read_seqretry(&lock, seq));`",
  source: {
    repo: "torvalds/linux",
    commit: "69973b830859bc6529a7a0468ba0d80ee5117826",
    ref: "v4.9",
    path: "include/linux/seqlock.h",
    lines: [
      [107, 118],
      [202, 205],
      [217, 221],
      [225, 235],
      [446, 456],
    ],
  },
  questions: {
    what: {
      answer:
        "A lock where writers bump a counter around each update and readers retry if it changed, so readers never block writers.",
      distractors: [
        "A reader-writer lock where readers share a lock that keeps writers out until every reader has left.",
        "A lock that queues writers in arrival order and lets readers proceed only in the gaps between writers.",
        "A lock-free queue where writers append updates and readers replay them starting from a sequence number.",
      ],
    },
    how: {
      prompt: "How does a reader detect that it may have read a half-finished update?",
      answer:
        "It waits for an even count, reads, then rechecks the count; if it changed, a writer overlapped, so it retries.",
      distractors: [
        "Writers set a dirty flag on each field they change, and the reader checks those flags after copying.",
        "The reader takes the spinlock briefly and checks a checksum of the data before releasing it.",
        "The writer keeps a complete copy of the data beside the counter, and readers only ever read that copy.",
      ],
    },
    why: {
      prompt:
        "Why does the writer put `smp_wmb()` after the first increment and before the second?",
      answer:
        "So no CPU sees new data without the odd count first, or the final even count before the data is done.",
      distractors: [
        "To flush the CPU caches out to memory so that the change survives a crash or power loss.",
        "To make the increment atomic, since `++` on a plain integer isn't atomic in C.",
        "To keep interrupts from firing on this CPU while the writer is holding the lock.",
      ],
    },
  },
  explanation: {
    what: "A **seqlock** guards small data that's read constantly and written rarely, like the current time. Writers take a spinlock (so writers don't collide) and increment `sequence` before and after changing the data, so the count is odd while a write is in progress. Readers take no lock at all.",
    how: "`__read_seqcount_begin` spins (`cpu_relax()`) while the count is odd, then returns it. The reader copies the data, and `read_seqcount_retry` checks whether the count is still the same; any change means a writer ran during the copy, so the reader loops and tries again. The `unlikely` hints mark retries as rare. The public `read_seqcount_begin` (not shown) adds an `smp_rmb()` after the read, pairing with the one in retry, so the data reads stay between the two counter reads. This excerpt is from an older kernel (v4.9), before newer variants added lockdep annotations; the core idea hasn't changed.",
    why: "On weakly ordered CPUs, stores from one core can become visible to another core in a different order than they were written. The writer's first `smp_wmb()` makes the odd count visible before any data change; the second makes all data changes visible before the count turns even again. Paired with the readers' `smp_rmb()`, a reader that sees the same even count before and after its copy is guaranteed the copy wasn't torn. The trade-offs: readers never write to shared memory, so they scale perfectly and never delay the writer, but under constant writes they can retry forever, and since they may see torn data mid-copy, the protected data mustn't contain pointers a reader would follow.",
    takeaway:
      "Optimistic concurrency: read without locking, then validate with a version counter and retry on conflict. It needs paired write and read barriers to be correct, and it fits small, pointer-free data with many readers and few writers.",
  },
  concepts: ["optimistic concurrency", "memory barriers", "seqlocks", "weak memory models"],
} satisfies Problem;
