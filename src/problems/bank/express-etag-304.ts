import type { Problem } from "../../types.ts";

export default {
  id: "express-etag-304",
  difficulty: 3,
  language: "javascript",
  project: { name: "Express", license: "MIT" },
  context:
    "A Node.js web framework. This is the middle of `res.send()`, after the body has been prepared.",
  source: {
    repo: "expressjs/express",
    commit: "8e229f92752ad51462c868b99f6e6c2e559801b0",
    ref: "4.21.1",
    path: "lib/response.js",
    lines: [[178, 218]],
  },
  questions: {
    what: {
      answer:
        "Sets Content-Length and an ETag, and answers 304 with no body if the client's cached copy is current.",
      distractors: [
        "Compresses the body and sets headers telling the browser to cache the page for a year.",
        "Splits large bodies into chunks and streams them using chunked transfer encoding.",
        "Stores each response in a server-side cache keyed by URL for later requests.",
      ],
    },
    how: {
      prompt: "How does it tell that the client's copy is still current?",
      answer:
        "It hashes the body into an ETag, and `req.fresh` compares that with the `If-None-Match` header.",
      distractors: [
        "It compares the template file's modification time on disk with the time of that client's previous request.",
        "It keeps a record of the bodies it has sent to each client and diffs the new body against the last one.",
        "It reads a hash of the cached copy that the browser sends in a cookie.",
      ],
    },
    why: {
      prompt: "Why build the whole response and *then* drop the body for a 304?",
      answer:
        "The ETag is a hash of the body, so the body must exist to compare it; the saving is bandwidth.",
      distractors: [
        "Because HTTP requires the full body to be generated on the server even when the status sent is 304.",
        "So the server can refresh its own in-memory cache with the newest version of the page for the next visitor.",
        "To measure how long the page took to render for the request log.",
      ],
    },
  },
  explanation: {
    what: 'On a first visit the browser gets the page with `ETag: W/"1a2b-…"`. On a revisit it sends `If-None-Match` with that tag. If the new body hashes to the same tag, Express replies `304 Not Modified` with an empty body, and the browser uses its cached copy.',
    how: "Content-Length is computed first, and that requires the body's size in bytes, not characters. For a small string with no ETag needed it's just `Buffer.byteLength`; otherwise the string is converted to a `Buffer` once, since the ETag function hashes bytes anyway. `etagFn` (configurable, weak ETags by default) produces the tag. `req.fresh` checks the request's `If-None-Match` (and `If-Modified-Since`) against the response headers. For 204 and 304 the body-describing headers are removed and the body is emptied, as HTTP requires, and `HEAD` requests never get a body.",
    why: "This is a deliberate trade-off. A generated ETag is derived from the content, so the server still does all the work of producing the page, and only the transfer is saved. For dynamic pages that's usually still worth it on slow networks. When generating the body is the expensive part, you can set your own `ETag` or `Last-Modified` from something cheaper, like a database row's version, and check freshness before rendering. The `!this.get('ETag')` check is what lets your own value win.",
    takeaway:
      "Conditional requests (ETag / If-None-Match) save bandwidth, not server work, unless the validator can be computed without building the response. Choose the validator by what's expensive.",
  },
  concepts: ["HTTP caching", "conditional requests", "hashing", "performance trade-offs"],
} satisfies Problem;
