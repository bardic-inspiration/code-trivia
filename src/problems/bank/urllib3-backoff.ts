import type { Problem } from "../../types.ts";

export default {
  id: "urllib3-backoff",
  difficulty: 4,
  language: "python",
  project: { name: "urllib3", license: "MIT" },
  context:
    "The HTTP connection library underneath Python's Requests. This is a method on its retry policy object.",
  source: {
    repo: "urllib3/urllib3",
    commit: "2458bfcd3dacdf6c196e98d077fc6bb02a5fc1df",
    ref: "2.2.3",
    path: "src/urllib3/util/retry.py",
    lines: [[289, 306]],
  },
  questions: {
    what: {
      answer:
        "Works out how long to wait before the next retry, growing exponentially with consecutive failures.",
      distractors: [
        "Works out the timeout for the next request from how long the previous attempt took.",
        "Decides whether another retry is still allowed, based on the number of attempts made so far for this request.",
        "Parses the server's `Retry-After` header into a number of seconds to sleep.",
      ],
    },
    how: {
      answer:
        "It counts the latest run of non-redirect attempts, doubles a base factor per failure, adds jitter, and clamps.",
      distractors: [
        "It averages the durations of all the earlier attempts and multiplies that average by how many attempts remain.",
        "It looks the delay up in a fixed table indexed by retry count, using the last entry once it runs out.",
        "It doubles the previous sleep value stored on the object, and resets it back to the base factor after any success.",
      ],
    },
    why: {
      prompt: "Why add a random `backoff_jitter` on top of the exponential delay?",
      answer:
        "So clients that failed together don't all retry at the same instant and overload the server again.",
      distractors: [
        "To make the retry timing harder for an attacker to predict and block.",
        "Because `time.sleep` can't sleep for exact powers of two seconds.",
        "To spread one request's retries across different servers behind a load balancer.",
      ],
    },
  },
  explanation: {
    what: "With `backoff_factor=0.5` the waits go 0, 1, 2, 4, 8… seconds, never more than `backoff_max` (120 s by default). The first retry is immediate: as the class docs put it, most errors are resolved by a second try without a delay.",
    how: "`self.history` lists earlier attempts. Walking it backwards with `takewhile` and stopping at the first redirect counts only the current streak of errors, so a redirect resets the count. One or zero errors means no wait. Otherwise the delay is `factor * 2 ** (n - 1)`, plus `random.random() * jitter` if jitter is set, clamped into `[0, backoff_max]`.",
    why: "Exponential backoff gives a struggling server room to recover: each failure doubles the pause instead of hammering it at a fixed rate. But when an outage hits many clients at once they all fail at the same moment, and with identical backoff they'd all retry at the same moments too, in synchronized waves that can knock the server over again (a *thundering herd*). Random jitter spreads those retries out over time. The cap keeps the wait bounded however many failures pile up.",
    takeaway:
      "Retry with exponential backoff, a cap, and jitter. Count only the failures that matter (here, the latest streak), and make the first retry cheap because transient errors are common.",
  },
  concepts: ["exponential backoff", "jitter", "thundering herd", "resilience"],
} satisfies Problem;
