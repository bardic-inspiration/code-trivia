import type { Problem } from "../../types.ts";

export default {
  id: "requests-raise-for-status",
  difficulty: 1,
  language: "python",
  project: { name: "Requests", license: "Apache-2.0" },
  context:
    "A popular Python HTTP client library. This is a method on the object you get back from a request.",
  source: {
    repo: "psf/requests",
    commit: "0e322af87745eff34caffe4df68456ebc20d9068",
    ref: "v2.32.3",
    path: "src/requests/models.py",
    lines: [[997, 1024]],
  },
  questions: {
    what: {
      answer:
        "Raises an `HTTPError` if the response status is 4xx or 5xx, and does nothing otherwise.",
      distractors: [
        "Retries the request until it gets a 2xx status code or runs out of attempts.",
        "Returns `True` for 2xx responses and `False` for any other status.",
        "Logs a warning for 4xx and 5xx responses, then returns the decoded body so the caller can inspect it.",
      ],
    },
    how: {
      answer:
        "It builds an error message only when the status is in 400–599, then raises if a message exists.",
      distractors: [
        "It looks the status code up in a table of every registered HTTP error code and raises with that code's message.",
        'It scans the response body for the word "error" before deciding whether to raise.',
        'It parses the reason phrase sent by the server, like "Not Found", to decide whether the request failed.',
      ],
    },
    why: {
      prompt:
        "Why doesn't the library raise for 4xx/5xx automatically, instead of making you call this?",
      answer:
        "A 404 or 500 is still a valid HTTP response; whether it's an error is up to the caller.",
      distractors: [
        "Because Python exceptions can't be raised while a network connection is still open.",
        "Because servers often send the wrong status code, so it can't be trusted by default.",
        "Raising automatically would make every request about twice as slow.",
      ],
    },
  },
  explanation: {
    what: "Typical use: `r = requests.get(url); r.raise_for_status(); data = r.json()`. If the server answered 404 or 503, the second line raises `requests.HTTPError` with a message like `404 Client Error: Not Found for url: …`. A 2xx, or a 3xx that wasn't followed, passes silently.",
    how: "First it gets a printable reason phrase. If `reason` arrived as raw bytes it tries UTF-8, then falls back to ISO-8859-1, which can decode any byte sequence, so this step can't fail. Then Python's chained comparisons (`400 <= self.status_code < 500`) pick a client- or server-error message. The `if http_error_msg:` check raises only when one was built. `response=self` attaches the response to the exception, so a handler can read `e.response.status_code` or the body.",
    why: "Requests separates two kinds of failure. Transport failures (DNS errors, refused connections, timeouts) raise automatically, because there's no response at all. An HTTP error status *is* a response: a 404 might be exactly what you're checking for, and many APIs put useful details in a 4xx body. So the library returns it and leaves the decision to you, with this one-line helper for the common \"anything but success is a failure\" case.",
    takeaway:
      'Keep "the request failed" separate from "the request succeeded and the answer was no". Make the strict check opt-in and easy, and attach the context (here, the response) to the exception you raise.',
  },
  concepts: ["error handling", "HTTP status codes", "API design", "chained comparisons"],
} satisfies Problem;
