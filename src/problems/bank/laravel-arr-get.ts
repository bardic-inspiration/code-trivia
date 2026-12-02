import type { Problem } from "../../types.ts";

export default {
  id: "laravel-arr-get",
  difficulty: 2,
  language: "php",
  project: { name: "Laravel", license: "MIT" },
  context:
    "A PHP web framework's array helper class, used for reading config values and request input.",
  source: {
    repo: "laravel/framework",
    commit: "dff716442d9c229d716be82ccc9a7de52eb97193",
    ref: "v11.30.0",
    path: "src/Illuminate/Collections/Arr.php",
    lines: [[331, 358]],
  },
  questions: {
    what: {
      answer:
        "Reads a value from nested arrays by a dotted path like `'db.mysql.host'`, falling back to a default.",
      distractors: [
        "Flattens a nested array into a single level whose keys are dotted paths.",
        "Writes a value deep into nested arrays using a dotted path, creating any levels that are missing along the way.",
        "Returns every key in a nested array whose name contains a dot.",
      ],
    },
    how: {
      answer:
        "It tries the whole key first, then splits it on dots and steps one level deeper per segment.",
      distractors: [
        "It flattens the entire array into dotted keys first, then performs a single hash lookup on the result.",
        "It encodes the whole array as JSON and runs a JSONPath query built from the dotted key against it.",
        "It searches every nested level recursively for a key equal to the last segment.",
      ],
    },
    why: {
      prompt: "Why check `static::exists($array, $key)` before splitting the key on dots?",
      answer: "Keys can contain real dots, like `'example.com'`, and an exact match should win.",
      distractors: [
        "Splitting strings is slow in PHP, so the check exists purely for speed.",
        "Because `explode` throws an error when the key contains no dots.",
        "To make sure the array can't be changed while it's being read.",
      ],
    },
  },
  explanation: {
    what: "`Arr::get($config, 'database.connections.mysql.host', 'localhost')` walks `$config['database']['connections']['mysql']['host']` and returns `'localhost'` if any level is missing. A `null` key returns the whole array. The first argument can be a real array or any object implementing `ArrayAccess`.",
    how: "It checks cheap cases in order. Not array-like at all: return the default. Null key: return everything. Exact key exists: return it. No dot in the key: return the value or the default. Only then does it `explode('.', $key)` and descend, re-checking at every step that the current level is still array-like and has the segment, and bailing out to the default the moment it isn't.",
    why: "Array keys are just strings, so `['example.com' => 1]` is legal, and so is `['1.5' => 'x']`. If the helper always split on dots, those keys would be unreachable. Checking the literal key first makes exact matches win. One more detail: the default goes through `value($default)`, which calls it if it's a `Closure`. You can pass `fn () => expensiveLookup()` and it's only computed when the key is missing: a lazy default.",
    takeaway:
      "Convenience syntax (dot paths) shouldn't make legitimate data unreachable: try the literal interpretation first. Order guard clauses from cheapest to most expensive, and let defaults be lazy when computing them costs something.",
  },
  concepts: ["guard clauses", "nested data access", "lazy evaluation", "duck typing"],
} satisfies Problem;
