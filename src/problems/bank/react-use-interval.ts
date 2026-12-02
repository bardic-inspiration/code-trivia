import type { Problem } from "../../types.ts";

export default {
  id: "react-use-interval",
  difficulty: 4,
  language: "typescript",
  project: { name: "react-use", license: "Unlicense" },
  context:
    "A collection of reusable React hooks. Components call this as `useInterval(() => …, 1000)`.",
  source: {
    repo: "streamich/react-use",
    commit: "7b1ab1923a1d30c7c82b856ce17c90eeda6ee0f5",
    ref: "v17.5.1",
    path: "src/useInterval.ts",
    lines: [[1, 20]],
  },
  questions: {
    what: {
      answer: "A hook that calls a callback on a repeating timer, paused while `delay` is `null`.",
      distractors: [
        "A hook that holds off rendering a component until a timer has fired once.",
        "A hook that debounces a callback so it only runs after calls stop coming in for `delay` milliseconds.",
        "A hook that forces the component to re-render every `delay` milliseconds.",
      ],
    },
    how: {
      answer:
        "The timer calls whatever function is in a ref, and a separate effect updates that ref after every render.",
      distractors: [
        "It clears and restarts `setInterval` on every single render, passing the newest version of the callback each time.",
        "It keeps the callback in state and reads it inside the timer through the state setter's updater function.",
        "It wraps the callback in `useCallback` so that the timer always sees one stable function identity across renders.",
      ],
    },
    why: {
      prompt:
        "Why keep the callback in a ref instead of listing it in the timer effect's dependencies?",
      answer:
        "The timer keeps running without resets, yet always calls the latest callback with current props and state.",
      distractors: [
        "Refs are faster to read than props, which matters for code that runs on a timer.",
        "Because `useEffect` doesn't allow functions in its dependency array.",
        "So the callback keeps running on schedule after the component unmounts, until the browser tab is finally closed.",
      ],
    },
  },
  explanation: {
    what: "`useInterval(() => setCount(count + 1), 1000)` increments a counter every second. Passing `null` as the delay stops the timer; changing the delay restarts it at the new rate; unmounting clears it.",
    how: "Two effects with different jobs. The first has **no** dependency array, so it runs after every render and copies the newest `callback` into `savedCallback.current`. The second depends only on `[delay]`: it starts a `setInterval` whose tick calls `savedCallback.current()` (a lookup at call time, not a captured function) and returns `clearInterval` as cleanup. React runs that cleanup before re-running the effect when `delay` changes, and on unmount.",
    why: 'There are two naive versions, and both break. If the timer captured `callback` once, it would keep calling the first render\'s function forever and see stale `count`: a stale closure. If `callback` were in the dependency list, an inline arrow function is a new object on every render, so the interval would be torn down and recreated on every render; and when renders happen more often than `delay` (a counter that re-renders every tick, say) the timer can fall behind or never fire. The ref separates "what to call" (changes every render) from "when to call it" (changes only with `delay`). This pattern was popularised by Dan Abramov\'s 2019 post "Making setInterval Declarative with React Hooks".',
    takeaway:
      "Closures capture the values from the render that created them. To let long-lived things (timers, subscriptions) call fresh code, keep the code in a ref and look it up at call time; keep effect dependencies to what should actually restart the effect.",
  },
  concepts: ["stale closures", "React hooks", "effects and cleanup", "refs"],
} satisfies Problem;
