import type { Problem } from "../../types.ts";

export default {
  id: "vite-ci-workflow",
  difficulty: 3,
  language: "yaml",
  project: { name: "Vite", license: "MIT" },
  context: "The continuous-integration workflow of a widely used front-end build tool's monorepo.",
  source: {
    repo: "vitejs/vite",
    commit: "c54c860f9d90e4074e5321648f9c5ee9fbda7038",
    ref: "v5.4.11",
    path: ".github/workflows/ci.yml",
    lines: [[12, 58]],
  },
  questions: {
    what: {
      prompt: "What does the `changed` job decide?",
      answer:
        "Whether this push or PR touches only docs, templates and other files that don't need the test suite.",
      distractors: [
        "Which packages in the monorepo need a new version published to npm.",
        "Whether the last 50 commits on the branch all passed their tests.",
        "Which operating systems and Node.js versions the test matrix should run on.",
      ],
    },
    how: {
      prompt: "How does `concurrency` behave when you push twice to the same pull request?",
      answer:
        "Both runs land in one group keyed by the PR number, so the newer run cancels the one still in progress.",
      distractors: [
        "The second run waits in a pending queue until the first one finishes, and then it runs on its own afterwards.",
        "Each push gets its own concurrency group keyed by its commit SHA, so both runs carry on side by side to completion.",
        "GitHub merges the two runs into one that tests only the newest commit's diff.",
      ],
    },
    why: {
      prompt:
        "Why is `tj-actions/changed-files` referenced by a commit hash instead of a tag like `@v45`?",
      answer: "A tag can be moved to point at different code later; a commit hash can't.",
      distractors: [
        "Hashes download faster because GitHub doesn't have to resolve the tag first.",
        "Third-party actions can only be referenced by hash; tags work only for `actions/*`.",
        "The hash selects which version of Node.js the action runs on inside the job.",
      ],
    },
  },
  explanation: {
    what: "Vite's test matrix is expensive, so the first job asks `tj-actions/changed-files` whether *only* matching paths changed: docs, `.github/**` (but not this workflow, thanks to the `!` negation), project templates and Markdown. The `test` job further down runs only when that output isn't `'true'`. `fetch-depth: 50` fetches enough history to diff a typical PR without cloning everything.",
    how: '`concurrency.group` is an expression: `github.workflow` ("CI") plus `github.event.number`, the PR number on `pull_request` events. On a plain push there\'s no PR number, so `||` falls back to the commit SHA, which makes every push its own group. With `cancel-in-progress: true`, a new run in an existing group cancels the older one. So on a PR, pushing a fix cancels the now-stale run instead of burning runner time on it.',
    why: "Tags in git are movable labels. Whoever controls a repository can repoint `v45` at any commit, and every workflow using `@v45` runs the new code on its next run, with access to that workflow's secrets. This isn't hypothetical: in March 2025 an attacker repointed `tj-actions/changed-files` version tags to a commit that dumped CI secrets into build logs. A full commit SHA is content-addressed and can't be moved. The trailing `# v45.0.1` comment keeps it readable, and tools like Dependabot can still bump it. Related: `permissions: {}` strips the default `GITHUB_TOKEN` permissions so a compromised step can do less.",
    takeaway:
      "Treat third-party CI steps as code you run with your secrets: pin them to commit hashes and grant the token the least permission it needs. Use concurrency groups to cancel runs that a newer push has made pointless.",
  },
  concepts: ["supply-chain security", "least privilege", "CI concurrency", "content addressing"],
} satisfies Problem;
