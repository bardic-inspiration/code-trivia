import type { Problem } from "../../types.ts";

export default {
  id: "escape-html",
  difficulty: 2,
  language: "javascript",
  project: { name: "escape-html", license: "MIT" },
  context: "A dependency of the Express web framework, used when it writes text into HTML pages.",
  source: {
    repo: "component/escape-html",
    commit: "7ac2ea3977fcac3d4c5be8d2a037812820c65f28",
    ref: "v1.0.3",
    path: "index.js",
    lines: [
      [16, 16],
      [33, 78],
    ],
  },
  questions: {
    what: {
      answer:
        "Replaces the characters that are special in HTML with entities, so text can't be read as markup.",
      distractors: [
        "Removes every HTML tag from a string, keeping only the text between the tags so it can't run as markup.",
        "Decodes entities like `&amp;` back into the characters they stand for.",
        "Percent-encodes a string so it can be used safely inside a URL query parameter.",
      ],
    },
    how: {
      answer:
        "A regex finds the first special character; a loop then copies safe runs and swaps each special one for its entity.",
      distractors: [
        "It calls `str.replace` five times in a row, once with a global regex for each special character, `&` first.",
        "It creates a DOM text node holding the string and reads back the node's `innerHTML`.",
        "It converts every character in the string to a numeric entity such as `&#60;`, skipping only letters and digits.",
      ],
    },
    why: {
      prompt: "Why run `matchHtmlRegExp` before the loop?",
      answer:
        "Most strings need no escaping; returning early skips the loop and builds no new string.",
      distractors: [
        "The regex does the escaping; the loop only counts how many characters changed.",
        "Because `charCodeAt` throws on strings that contain no special characters.",
        "To reject strings that contain HTML outright, so that they never reach the rendered page at all.",
      ],
    },
  },
  explanation: {
    what: "`escapeHtml('<b>\"Tom & Jerry\"</b>')` returns `&lt;b&gt;&quot;Tom &amp; Jerry&quot;&lt;/b&gt;`. Inserted into a page, that displays as the literal text instead of becoming a bold tag. This is the core defence against cross-site scripting (XSS) when user-provided text is placed in HTML: `<script>` becomes harmless characters.",
    how: "`'' + string` coerces the input to a string. `exec` finds the first special character; if there's none the original string comes straight back. Otherwise the loop starts *at that position*, not at 0, and switches on character codes (`34` is `\"`, `38` is `&`, and so on). Ordinary characters hit `default: continue`. When it finds a special character it appends the untouched run since the last one (`substring(lastIndex, index)`) and then the entity. After the loop it appends whatever tail is left.",
    why: "This sits on a hot path: a template engine may call it for every interpolated value on every page. Most values (names, numbers, IDs) contain none of the five characters, so the regex check makes the common case a single scan with no allocation. When escaping is needed, copying whole runs with `substring` creates far fewer intermediate strings than appending character by character, and comparing integer char codes in a `switch` is cheaper than comparing one-character strings. `'` becomes `&#39;` rather than `&apos;` because `&apos;` isn't defined in HTML 4.",
    takeaway:
      "Escape untrusted text for the context it's going into (HTML here; URLs and JavaScript need different rules). For hot paths, check whether there's any work to do before doing it, and copy unchanged runs in bulk.",
  },
  concepts: ["XSS", "output encoding", "fast paths", "string building"],
} satisfies Problem;
