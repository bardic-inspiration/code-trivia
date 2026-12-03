import type { Problem } from "../../types.ts";

export default {
  id: "go-signal-nonblocking",
  difficulty: 4,
  language: "go",
  project: { name: "Go standard library", license: "BSD-3-Clause" },
  context:
    "The package that lets Go programs receive OS signals (like Ctrl-C) on channels they register with `Notify`.",
  source: {
    repo: "golang/go",
    commit: "194de8fbfaf4c3ed54e1a3c1b14fc67a830b8d95",
    ref: "go1.23.4",
    path: "src/os/signal/signal.go",
    lines: [
      [121, 124],
      [232, 249],
    ],
  },
  questions: {
    what: {
      prompt: "What does `process` do with an incoming signal?",
      answer:
        "Delivers it to every registered channel that asked for it, skipping channels that are full.",
      distractors: [
        "Delivers it to the first registered channel only, then marks the signal as handled so no one else sees it.",
        "Queues it until every registered channel has room, then delivers it to all of them at once.",
        "Restarts the whole program when no channel has been registered to receive that particular signal.",
      ],
    },
    how: {
      prompt: "How does the `select` on lines 244–247 behave when `c` has no free buffer space?",
      answer:
        "The send can't proceed, so `default` runs immediately and the signal is dropped for that channel.",
      distractors: [
        "It blocks until a receiver reads from `c`, still holding the handlers lock the whole time it waits.",
        'It panics with "send on full channel", which `process` recovers from silently.',
        "It grows the channel's buffer by one and then completes the send.",
      ],
    },
    why: {
      prompt: "Why drop the signal instead of waiting for the channel to have room?",
      answer:
        "One slow or forgotten receiver would otherwise stall signal delivery for the whole program.",
      distractors: [
        "Because sending on a channel from inside a signal handler is undefined behaviour in Go.",
        "Signals are rare enough that losing one doesn't matter to most programs.",
        "Waiting would prevent the garbage collector from running until the send completed.",
      ],
    },
  },
  explanation: {
    what: "`signal.Notify(c, os.Interrupt)` registers channel `c` for Ctrl-C. When a signal arrives, a runtime goroutine calls `process`, which walks the registered channels and sends the signal to each one that wants it. A nil channel is rejected up front with a panic, since sending to nil would block forever.",
    how: "A `select` with a `default` case never blocks: if no other case can proceed right now, `default` runs. For a send, \"can proceed\" means a receiver is waiting or the buffer has space. So `case c <- sig:` succeeds only if there's room; otherwise the empty `default` drops it. This is Go's idiom for a non-blocking send (and, with `<-c`, a non-blocking receive).",
    why: "`process` runs on the single goroutine that delivers *all* signals, while holding `handlers`' lock. If it blocked on one full channel (an unbuffered channel nobody is reading, say), every later signal to every channel would stall behind it, and so would `Notify` and `Stop`, which need the lock. Dropping is acceptable because signals are notifications, not data: the OS itself merges repeats of a pending signal. That's why the docs tell you to pass a buffered channel; a buffer of 1 is enough for \"tell me at least once\".",
    takeaway:
      "A producer that serves many consumers shouldn't block on any one of them. Use `select` with `default` for best-effort sends, and push the buffering responsibility to the receiver, documenting it clearly.",
  },
  concepts: ["channels", "non-blocking I/O", "backpressure", "concurrency"],
} satisfies Problem;
