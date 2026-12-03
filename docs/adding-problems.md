# Adding Problems

How to add a problem to the bank. The rules a problem must follow are in
[`SPEC.md`](../SPEC.md) "Problems" and "Difficulty rubric"; this is the
workflow.

## 1. Find the code

Pick a fundamental concept and a real file that shows it well. Aim for
variety: language, project size and fame, and topic (check what the bank
already covers per level with the settings sheet or `ls src/problems/bank`).

Pin it to a full commit SHA. For a tag or branch:

```bash
git ls-remote https://github.com/<owner>/<repo> refs/tags/<tag> refs/tags/<tag>^{}
```

Use the peeled (`^{}`) SHA when there is one. Fetch the file and find the
line numbers:

```bash
curl -s https://raw.githubusercontent.com/<owner>/<repo>/<sha>/<path> | cat -n | sed -n '100,160p'
```

Choose line ranges that fit a phone screen (roughly 10–45 lines). Skip
comments that would hand over an answer by leaving them out of the ranges;
each gap becomes an elision comment.

## 2. Write the problem module

Create `src/problems/bank/<id>.ts`; the file name must equal `id`. Copy an
existing problem of similar difficulty as a starting point. Fill in:

- `source`: `repo`, the full `commit`, a readable `ref` (tag or branch name),
  `path`, and `lines` as `[[start, end], ...]` with gaps between ranges.
- `context`: the kind of app, plus anything the reader needs that isn't in
  the snippet.
- `questions`: an answer and three distractors per facet. Check option lengths:
  vary which position the answer holds by length (longest, second, and so
  on); the bank test fails if one rank holds more than 40% of answers.
- `explanation`: what, how, why, and a takeaway. Accuracy matters more than
  anything else here: verify claims against the code and its docs.
- `concepts`: two to four fundamentals.

## 3. Generate and check

```bash
npm run snippets            # writes src/problems/snippets/<id>.txt
npm run snippets -- --verify
npm run check
```

Read the generated snippet once to make sure the ranges cut where you meant.
Then play the problem with `npm run dev`.

## 4. Record it

A PR that only adds problems doesn't need a `DECISIONS.md` entry unless it
changes the rules. Update `SPEC.md` "Open questions" if the bank's coverage
question changes.
