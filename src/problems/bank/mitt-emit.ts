import type { Problem } from "../../types.ts";

export default {
  id: "mitt-emit",
  difficulty: 4,
  language: "typescript",
  project: { name: "mitt", license: "MIT" },
  context: "A ~200-byte event emitter library for browsers and Node.js.",
  source: {
    repo: "developit/mitt",
    commit: "b240473b5707857ba2c6a8e6d707c28d1e39da49",
    ref: "3.0.1",
    path: "src/index.ts",
    lines: [
      [82, 91],
      [103, 121],
    ],
  },
  questions: {
    what: {
      answer:
        "Removes event handlers, and calls every handler registered for an event, then the `'*'` handlers.",
      distractors: [
        "Queues each event and delivers it to the registered handlers asynchronously, on the next tick of the event loop.",
        "Calls the handlers in reverse order of registration, and stops at the first one that returns `false`.",
        "Removes handlers automatically after they've been called once.",
      ],
    },
    how: {
      prompt:
        "How does `off` avoid removing the wrong handler when the one you pass isn't registered?",
      answer:
        "`indexOf` gives -1, and `-1 >>> 0` is 4294967295, so `splice` starts past the end and removes nothing.",
      distractors: [
        '`splice` treats every negative start index as "do nothing", so the -1 can safely be passed through unchanged.',
        "`>>> 0` rounds -1 up to 0, and splicing at 0 with a filtered list is a no-op.",
        "It throws a `RangeError` from inside `splice`, which `off` catches and silently ignores before returning.",
      ],
    },
    why: {
      prompt: "Why does `emit` call `.slice()` on the handler list before looping?",
      answer:
        "So a handler that calls `on` or `off` during the event can't shift the list being looped over.",
      distractors: [
        "Because `.map()` can only be called on a copy of an array, never on the original.",
        "To sort the handlers back into the order they were originally registered in, before calling each one.",
        "So the handlers run in parallel instead of one after another.",
      ],
    },
  },
  explanation: {
    what: "`off('save', fn)` removes `fn` from the `save` list, or clears the list if you pass no handler. `emit('save', data)` calls each `save` handler with `data`, then each wildcard `'*'` handler with the event type and data.",
    how: "`>>>` is unsigned right shift; shifting by 0 just reinterprets the number as an unsigned 32-bit integer, turning `-1` into `4294967295`. `splice(start, 1)` with a start past the end deletes nothing. Without the trick, `splice(-1, 1)` would count from the end and delete the *last* handler: a real bug. It's a branch-free, byte-saving way of writing `if (i !== -1) handlers.splice(i, 1)` in a library that counts its bytes. (`.map` is used where `.forEach` would be more conventional, which also saves a few bytes.)",
    why: 'Handlers often unsubscribe themselves ("run once") or subscribe others during an event. If `emit` looped over the live array, removing the current handler would shift the next one into its index and skip it, and adding one could cause it to run during the same emit. `.slice()` takes a snapshot first, so exactly the handlers registered when `emit` was called run, each once.',
    takeaway:
      'Never iterate a collection that callbacks inside the loop can change: snapshot it first. And know what `indexOf` returns on a miss; negative indexes mean "from the end" in `splice`, `slice` and `at`.',
  },
  concepts: ["observer pattern", "iteration safety", "unsigned shift", "defensive copying"],
} satisfies Problem;
