import type { Problem } from "../../types.ts";

export default {
  id: "client-go-backoff",
  difficulty: 5,
  language: "go",
  project: { name: "Kubernetes client-go", license: "Apache-2.0" },
  context:
    "The Go client library Kubernetes controllers use. A controller puts an object back on its work queue whenever reconciling it fails.",
  source: {
    repo: "kubernetes/client-go",
    commit: "ef98edcb9b36eb034c63d3139f8aad048775afe4",
    ref: "v0.31.3",
    path: "util/workqueue/default_rate_limiters.go",
    lines: [
      [50, 56],
      [84, 90],
      [116, 135],
    ],
  },
  questions: {
    what: {
      prompt:
        "What delay does `DefaultTypedControllerRateLimiter` give an item that's being retried?",
      answer: "The larger of a per-item exponential backoff and a shared 10-per-second limit.",
      distractors: [
        "A fixed 5 ms pause before every retry, whether or not the item failed before.",
        "A random delay between 5 ms and 1000 s, chosen fresh each time the item is put back on the queue.",
        "Whichever is smaller: the item's exponential backoff, or the time until the queue has fewer than 100 items in it.",
      ],
    },
    how: {
      prompt: "How does `When` compute one item's delay?",
      answer:
        "It reads that item's failure count, adds one, and returns `baseDelay × 2^count` capped at `maxDelay`.",
      distractors: [
        "It doubles one delay shared by all items each time any of them fails, and halves it on every success.",
        "It measures how long the item's last attempt took and waits twice that long before trying again.",
        "It returns `baseDelay` multiplied by the total number of items that are currently waiting in the queue.",
      ],
    },
    why: {
      prompt: "Why compute the backoff as a `float64` and compare it with `math.MaxInt64` first?",
      answer:
        "`2^exp` nanoseconds soon exceeds int64's range; checking as a float catches the overflow before converting.",
      distractors: [
        "Because `time.Duration` can't represent fractions of a nanosecond.",
        "Floating-point math is faster than integer math on most CPUs.",
        "To leave room for adding random jitter, which needs a floating-point value.",
      ],
    },
  },
  explanation: {
    what: 'Two limiters are combined with "max of". The per-item one starts at 5 ms and doubles with each failure of *that* item (5, 10, 20, 40 ms…) up to 1000 s. The shared one is a token bucket allowing 10 retries per second overall, with bursts up to 100. Each retry waits for whichever says to wait longer.',
    how: "`failures` is a map from item to failure count, guarded by a mutex because many worker goroutines call `When` concurrently. `exp` is the count *before* this failure, so the first retry waits exactly `baseDelay`. The result is capped at `maxDelay`. (Elsewhere, `Forget(item)` deletes the entry once the item succeeds, resetting its backoff.)",
    why: "Exponential growth hits the limits of integers quickly. In nanoseconds, `5ms × 2^exp` passes `MaxInt64` (about 292 years) once `exp` reaches about 41, which a permanently broken object eventually will. Converting an out-of-range float to an integer in Go doesn't fail; the spec says the result is implementation-dependent, so you could get a negative or tiny duration and retry in a hot loop. Doing the math in `float64`, which has the range, and comparing against `MaxInt64` *before* converting avoids that. The per-item map means one broken object backs off without slowing the rest, and the shared bucket protects the API server when many objects fail at once.",
    takeaway:
      "Exponential backoff needs an upper bound and overflow-safe math. Back off per item so one failure doesn't penalize everything, and add a global rate limit so many failures can't stampede a shared dependency.",
  },
  concepts: ["exponential backoff", "integer overflow", "rate limiting", "token bucket"],
} satisfies Problem;
