import type { Problem } from "../../types.ts";

export default {
  id: "koa-compose",
  difficulty: 4,
  language: "javascript",
  project: { name: "koa-compose", license: "MIT" },
  context:
    "The core of a Node.js web framework's middleware system. Middleware there look like `async (ctx, next) => { …; await next(); … }`.",
  source: {
    repo: "koajs/compose",
    commit: "06e82e65a368ac12cd6405beaf19fd5d208a1477",
    ref: "4.1.0",
    path: "index.js",
    lines: [[19, 48]],
  },
  questions: {
    what: {
      answer:
        "Combines a list of middleware into one, where each can run code before and after everything after it.",
      distractors: [
        "Runs every middleware function concurrently, then waits for all of their returned promises to settle.",
        "Picks the first middleware whose route matches the request and runs only that one.",
        "Chains the middleware so that each one's return value is passed along as the next one's input argument.",
      ],
    },
    how: {
      answer:
        "`dispatch(i)` calls middleware `i`, passing `dispatch(i + 1)` as its `next`, and wraps the result in a promise.",
      distractors: [
        "It reduces the array into one long `.then()` chain once, before any request arrives.",
        "It pushes each middleware onto a stack, then pops them off one at a time and runs them in reverse once the response is sent.",
        "It runs the middleware in a `for` loop, awaiting each one before moving on to the next index.",
      ],
    },
    why: {
      prompt: "Why track `index` and reject when `i <= index`?",
      answer:
        "Calling `next()` twice would run the rest of the chain twice; this turns that bug into an error.",
      distractors: [
        "To stop infinite recursion when the middleware array happens to contain itself.",
        "Because a function made with `bind` can only be called once in JavaScript.",
        "To guarantee the middleware run in exactly the order they were added to the array, even when some are async.",
      ],
    },
  },
  explanation: {
    what: 'Given `[logger, auth, router]`, `compose` returns one function. Each request flows *in* through `logger`, `auth`, `router`, then back *out* in reverse as each `await next()` resolves. That\'s the "onion" model: a logger can note the start time before `await next()` and log the duration after it.',
    how: "Nothing runs until a request arrives. `dispatch(0)` calls the first middleware with `next` set to `dispatch.bind(null, 1)`. When that middleware calls `next()`, `dispatch(1)` runs the second, and so on. Past the end, `fn` becomes the outer `next` (so a composed stack can itself be used as middleware), and if there's none the chain ends with a resolved promise. `Promise.resolve(fn(...))` accepts both sync and async middleware, and the `try/catch` turns a synchronous `throw` into a rejected promise, so callers handle every error the same way.",
    why: "`next` is just a function, so nothing stops a middleware from calling it twice, say once in a `try` and again in a `catch`. That would run every downstream middleware a second time on the same request: double writes, double responses. `index` remembers the furthest step reached; a call to `dispatch(i)` with `i` at or below it can only come from a repeated `next()`, so it's rejected with a clear message instead of misbehaving quietly.",
    takeaway:
      'Middleware chains are recursion through continuation functions: each step gets a callback for "the rest". Normalise sync and async results into promises, and guard callbacks that must only run once.',
  },
  concepts: ["middleware", "continuations", "promises", "guarding invariants"],
} satisfies Problem;
