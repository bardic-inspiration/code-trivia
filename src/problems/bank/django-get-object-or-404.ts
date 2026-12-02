import type { Problem } from "../../types.ts";

export default {
  id: "django-get-object-or-404",
  difficulty: 1,
  language: "python",
  project: { name: "Django", license: "BSD-3-Clause" },
  context:
    "A full-stack Python web framework. These are helpers that views call while handling a request.",
  source: {
    repo: "django/django",
    commit: "373cb3037fe4e67adbac9ac43340391e859aa957",
    ref: "5.1",
    path: "django/shortcuts.py",
    lines: [[52, 90]],
  },
  questions: {
    what: {
      prompt: "What does `get_object_or_404` do?",
      answer: 'Fetches the one object matching a query, or turns "not found" into an HTTP 404.',
      distractors: [
        "Fetches every object matching a query, or an empty list when nothing matches.",
        "Creates the object when no match exists, then returns the new object.",
        "Returns `None` instead of raising when no object matches the query.",
      ],
    },
    how: {
      answer:
        "It calls `.get()` on a queryset and catches the model's `DoesNotExist`, raising `Http404` in its place.",
      distractors: [
        "It runs a `COUNT(*)` query first, and only calls `.get()` afterwards when exactly one matching row exists.",
        "It catches every exception the query might raise, duplicates included, and replaces each one with `Http404`.",
        "It loads every row of the table into memory and searches through them in Python.",
      ],
    },
    why: {
      prompt: "Why translate `DoesNotExist` into `Http404` rather than letting it propagate?",
      answer:
        'The framework turns `Http404` into a proper "not found" page; an uncaught model error becomes a 500.',
      distractors: [
        "Because model exceptions can't be caught inside a view function, only in middleware that runs later.",
        "So that the database transaction opened for the request gets rolled back automatically before responding.",
        "Because raising `Http404` is faster than raising a model exception.",
      ],
    },
  },
  explanation: {
    what: "In a view: `article = get_object_or_404(Article, slug=slug)`. If an article with that slug exists you get it; if not, the visitor gets a 404 page. The extra arguments go straight into the query, so any lookup `.get()` accepts works here.",
    how: "`_get_queryset` accepts a model class, a manager or a queryset. If the argument has a `_default_manager` (a model class), it takes `.all()` from it; otherwise it trusts the argument to be query-like. That's duck typing: anything with a `.get()` method works. A clear `ValueError` guards against passing something else. Then it's `try: return queryset.get(...)` with `except queryset.model.DoesNotExist`, re-raised as `Http404` with a readable message. Note what it *doesn't* catch: `MultipleObjectsReturned` still propagates, because two matches for a lookup that should be unique is a bug, not a missing page.",
    why: "`DoesNotExist` is a database-layer fact. It doesn't know about HTTP. Django's request handler knows `Http404` and renders the site's 404 page for it; any other uncaught exception becomes a 500 Internal Server Error, which would be wrong here: the server is fine, the thing just isn't there. This shortcut sits at the boundary and translates one layer's error into the other's.",
    takeaway:
      "Translate errors at layer boundaries: catch the specific exception you expect and re-raise it in the vocabulary of the layer above. Catch narrowly, so real bugs (like duplicate matches) still surface.",
  },
  concepts: ["error translation", "duck typing", "HTTP status codes", "layered architecture"],
} satisfies Problem;
