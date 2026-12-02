import type { Problem } from "../../types.ts";

export default {
  id: "flask-route-decorator",
  difficulty: 2,
  language: "python",
  project: { name: "Flask", license: "BSD-3-Clause" },
  context:
    "A lightweight Python web framework. These methods are what you call as `@app.route(...)` and `@app.get(...)`.",
  source: {
    repo: "pallets/flask",
    commit: "c12a5d874c5a014495eb2db8a73f40037bc813ac",
    ref: "3.0.3",
    path: "src/flask/sansio/scaffold.py",
    lines: [
      [284, 293],
      [336, 336],
      [360, 365],
    ],
  },
  questions: {
    what: {
      prompt: 'What does `@app.route("/")` do to the function written below it?',
      answer:
        "Registers the function as the handler for that URL and leaves the function unchanged.",
      distractors: [
        "Wraps the function so that it only runs when the URL matches, and returns the wrapper in its place.",
        "Calls the function once at startup and caches what it returns as that URL's page.",
        "Turns the function into a class-based view with one method for each HTTP verb.",
      ],
    },
    how: {
      answer:
        "`route` returns an inner `decorator`; Python calls it with the view, and it records the rule and returns the view.",
      distractors: [
        "`route` rewrites the function's compiled bytecode so that it checks the request path before any of its own code runs.",
        "`route` stores the rule in a module-level global variable, and the next function defined in the file picks it up.",
        "`route` replaces the function with a subclass whose `__call__` matches the URL before calling through.",
      ],
    },
    why: {
      prompt: "Why does `decorator` return `f` itself instead of a wrapper function?",
      answer:
        "Registering is the whole job; the view stays a plain function you can call, test or decorate further.",
      distractors: [
        "Because Python requires a decorator to return exactly the object it was given.",
        "Returning a wrapper would make Flask register the same route a second time, under the wrapper's own name.",
        "Because a wrapper function couldn't receive URL parameters such as `<int:id>`.",
      ],
    },
  },
  explanation: {
    what: '`@app.route("/")` above `def index(): ...` adds a URL rule mapping `/` to `index`. After the decorator runs, the name `index` still refers to the original function. `app.get("/")` is the same thing with `methods=["GET"]` filled in, via `_method_route`.',
    how: 'A decorator that takes arguments is really a decorator *factory*. `@app.route("/")` first calls `app.route("/")`, which returns `decorator`, a closure over `rule` and `options`. Python then does `index = decorator(index)`. Inside, `options.pop("endpoint", None)` pulls out an optional endpoint name (when it\'s missing, `add_url_rule` uses the function\'s name), the rule is registered, and `f` is returned untouched. `_method_route` refuses an explicit `methods=` with a `TypeError`, because `@app.get(..., methods=["POST"])` would be contradictory.',
    why: 'Some decorators wrap behaviour around a function (timing, caching, auth checks). This one only needs a side effect: put the function in the app\'s routing table. Returning the original keeps its name, docstring and signature intact, keeps it directly callable in unit tests, and lets other decorators stack on it without surprises. The same "registration decorator" pattern shows up in CLI frameworks, event systems and plugin registries.',
    takeaway:
      '`@x(args)` means "call `x(args)`, then apply the result as a decorator". When a decorator exists to register something, return the function unchanged so it stays an ordinary function.',
  },
  concepts: ["decorators", "closures", "registries", "higher-order functions"],
} satisfies Problem;
