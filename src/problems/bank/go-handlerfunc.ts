import type { Problem } from "../../types.ts";

export default {
  id: "go-handlerfunc",
  difficulty: 3,
  language: "go",
  project: { name: "Go standard library", license: "BSD-3-Clause" },
  context: "The HTTP server package in a programming language's standard library.",
  source: {
    repo: "golang/go",
    commit: "194de8fbfaf4c3ed54e1a3c1b14fc67a830b8d95",
    ref: "go1.23.4",
    path: "src/net/http/server.go",
    lines: [
      [88, 90],
      [2216, 2221],
      [2767, 2773],
    ],
  },
  questions: {
    what: {
      prompt: "What does `HandlerFunc` make possible?",
      answer: "Using a plain function anywhere the server expects a `Handler`.",
      distractors: [
        "Running each handler function in its own goroutine with a timeout.",
        "Registering several handler functions for one URL pattern, called in order.",
        "Catching panics in handler functions and turning them into 500 responses.",
      ],
    },
    how: {
      answer:
        "It's a named function type with a `ServeHTTP` method that just calls the function, so it satisfies the interface.",
      distractors: [
        "It's a struct that stores the function in a field, then uses the `reflect` package to call it on each incoming request.",
        "The compiler automatically treats any top-level function named `ServeHTTP` as an implementation of the `Handler` interface.",
        "It wraps the function in a goroutine and forwards requests to it through a channel.",
      ],
    },
    why: {
      prompt: "Why define an adapter type instead of making `Handle` accept functions directly?",
      answer:
        "The rest of the package only has to know one interface, and stateful handler types still fit it.",
      distractors: [
        "Because Go has no way to store a function value in a variable or a map.",
        "Functions can't be compared with `==` in Go, so the mux couldn't detect duplicate handlers if it took them directly.",
        "Calling a method is faster in Go than calling a function value.",
      ],
    },
  },
  explanation: {
    what: 'Anything with a `ServeHTTP(ResponseWriter, *Request)` method is a `Handler`. Most handlers are just functions, though, so `HandlerFunc(myFunc)` turns one into a `Handler`. `mux.HandleFunc("/hi", myFunc)` does that conversion for you, and that\'s the call most Go web code starts with.',
    how: "`type HandlerFunc func(ResponseWriter, *Request)` declares a new named type whose underlying type is that function signature. In Go any named type can have methods, function types included. Its `ServeHTTP` method calls the receiver `f` with the same arguments. Go interfaces are satisfied implicitly, so `HandlerFunc` is a `Handler` with no `implements` declaration. `HandleFunc` converts with `HandlerFunc(handler)`, a type conversion that costs nothing at runtime. The `use121` branch only keeps the Go 1.21 routing behaviour available behind a setting.",
    why: "With one interface, the mux, middleware, the server and the test helpers all deal with exactly one kind of thing. A handler that needs state (a database handle, a template cache) can be a struct with a `ServeHTTP` method; a stateless one can stay a function. The adapter gets both into the same slot. Middleware is written once as `func(Handler) Handler` and works for either kind.",
    takeaway:
      'In Go, a method on a function type is the idiomatic adapter from "plain function" to "single-method interface". Keep the interface small and give convenience entry points that convert into it.',
  },
  concepts: ["interfaces", "adapter pattern", "first-class functions", "structural typing"],
} satisfies Problem;
