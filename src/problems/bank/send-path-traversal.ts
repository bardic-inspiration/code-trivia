import type { Problem } from "../../types.ts";

export default {
  id: "send-path-traversal",
  difficulty: 5,
  language: "javascript",
  project: { name: "send", license: "MIT" },
  context:
    "The static-file server underneath Express's `express.static`. `this.path` is the path from the request URL.",
  source: {
    repo: "pillarjs/send",
    commit: "9d2db99518b366d20783fe1c08a1b9bd418929ce",
    ref: "0.19.0",
    path: "index.js",
    lines: [
      [63, 63],
      [512, 543],
    ],
  },
  questions: {
    what: {
      answer: "Rejects requested paths that could reach files outside the folder being served.",
      distractors: [
        "Rewrites requested paths without a file extension so they map onto `index.html`.",
        "Compresses the requested file and caches the compressed copy under its normalized path.",
        "Resolves symbolic links in the requested path so the same file is never served twice under two different URLs.",
      ],
    },
    how: {
      answer:
        "It decodes the path, rejects null bytes, normalizes it, and refuses any `..` segment left before joining it to `root`.",
      distractors: [
        "It joins the raw path to the root folder and checks that the result exists on disk before opening it.",
        "It deletes every `..` and `.` it finds in the path, then joins whatever is left onto the root folder.",
        "It compares the path against an allow-list of file names collected when the server started up.",
      ],
    },
    why: {
      prompt: "Why test for `..` only *after* `decode` and `normalize`, not on the raw URL?",
      answer:
        "Encodings like `%2e%2e` hide `..`; only the decoded form shows what the filesystem will see.",
      distractors: [
        "Because the regex can't match `..` while the string still contains percent signs.",
        "Normalizing first makes the check faster, because by then the path is usually shorter.",
        "So that the debug log shows a readable path instead of the percent-encoded one from the URL.",
      ],
    },
  },
  explanation: {
    what: "With `root` set to `public/`, a request for `/css/site.css` serves `public/css/site.css`. A request for `/../../etc/passwd`, or any disguised version of it, gets a 403 instead. That attack is **path traversal**, also called directory traversal.",
    how: "Step by step: `decode` undoes percent-encoding (a malformed encoding returns `-1`, so 400). `~path.indexOf('\\0')` is a compact \"contains\" test, since `~(-1)` is `0`; a null byte is rejected because lower-level file APIs can treat it as the end of the string. `normalize('.' + sep + path)` collapses `a/./b` and `a/x/../b`, so any `..` that survives is trying to climb above the start. The regex `UP_PATH_REGEXP` matches `..` only as a whole segment (bounded by a slash or the string's ends), so a name like `..foo` is fine. Only after all that is the path joined to `root`.",
    why: "Attackers rarely send a plain `../`. They send `%2e%2e%2f`, double-encoded forms, or backslashes on Windows, all of which become `..` by the time the filesystem sees the path. A check on the raw string misses them. The safe order is: decode fully, normalize, *then* validate the exact form you're about to use. A tempting alternative, stripping out `..`, is a classic mistake: removing `../` once from `....//` leaves `../`. Rejecting is safer than repairing.",
    takeaway:
      "Validate input in the same form the sensitive operation will use it: decode and canonicalize first, then check. Reject suspicious input instead of trying to clean it up.",
  },
  concepts: ["path traversal", "canonicalization", "input validation", "defense in depth"],
} satisfies Problem;
