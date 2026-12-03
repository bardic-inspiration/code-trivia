import type { Problem } from "../../types.ts";

export default {
  id: "go-sync-once",
  difficulty: 7,
  language: "go",
  project: { name: "Go standard library", license: "BSD-3-Clause" },
  context:
    "The `sync` package of a language's standard library. Programs use this for lazy, thread-safe initialization.",
  source: {
    repo: "golang/go",
    commit: "194de8fbfaf4c3ed54e1a3c1b14fc67a830b8d95",
    ref: "go1.23.4",
    path: "src/sync/once.go",
    lines: [
      [20, 20],
      [26, 28],
      [50, 50],
      [65, 78],
    ],
  },
  questions: {
    what: {
      answer:
        "Runs `f` exactly once across all goroutines; every caller returns only after `f` has finished.",
      distractors: [
        "Runs `f` at most once per goroutine, keeping a separate done flag for each goroutine that calls it.",
        "Calls `f` repeatedly until it succeeds once, then never calls it again.",
        "Runs `f` once at program start, before `main`, the way an `init` function does.",
      ],
    },
    how: {
      answer:
        "A lock-free load of `done` covers the common case; otherwise it locks, re-checks, runs `f`, then sets `done`.",
      distractors: [
        "It swaps `done` from 0 to 1 with compare-and-swap, and whichever goroutine wins the swap runs `f`.",
        "Every call takes the mutex, checks `done`, then releases the mutex before running `f` outside it.",
        "It spins on `done` in a busy loop, yielding the processor, until another goroutine finishes running `f`.",
      ],
    },
    why: {
      prompt: "Why not simply write `if o.done.CompareAndSwap(0, 1) { f() }`?",
      answer: "A losing caller would return while `f` is still running, before its setup is done.",
      distractors: [
        "Compare-and-swap isn't available on every processor architecture that Go supports.",
        "With CAS, `f` could run twice if two goroutines called `Do` within the same nanosecond.",
        "Because `atomic.Uint32` doesn't provide a `CompareAndSwap` method in the standard library.",
      ],
    },
  },
  explanation: {
    what: "`once.Do(loadConfig)` from many goroutines calls `loadConfig` once. Just as important, every call to `Do`, including the ones that didn't run it, returns only after `loadConfig` has returned, so callers can safely use what it set up. If `f` panics, it still counts as done.",
    how: "This is **double-checked locking**. The fast path is one atomic load: once `done` is 1, `Do` returns immediately with no lock. `doSlow` is a separate function so that `Do` stays small enough for the compiler to inline at every call site (the in-code comment says as much). In the slow path, the mutex makes callers queue up, and `done` is checked *again* because another goroutine may have finished `f` while this one waited. `defer o.done.Store(1)` is registered after `defer o.m.Unlock()`; defers run last-in-first-out, so `done` is set after `f` returns (even by panic) and *before* the lock is released.",
    why: 'With CAS alone, two goroutines race and one wins and starts `f`. The loser sees `done == 1` and returns immediately, then reads a config that\'s still half-built. `Once` promises more than "run once": it promises "when `Do` returns, `f` is complete". That needs waiting, so the slow path needs a lock, and `done` must be stored only after `f` finishes. The atomic load on the fast path matters too: under the Go memory model it pairs with the atomic store, making `f`\'s writes visible to goroutines that never took the lock. The source keeps the wrong version in a comment as a warning.',
    takeaway:
      '"Exactly once" usually also needs "and everyone waits for it". Double-checked locking (atomic fast path, locked slow path, re-check inside the lock, publish the flag last) delivers both cheaply.',
  },
  concepts: ["double-checked locking", "atomics", "memory model", "lazy initialization"],
} satisfies Problem;
