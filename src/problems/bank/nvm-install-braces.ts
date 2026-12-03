import type { Problem } from "../../types.ts";

export default {
  id: "nvm-install-braces",
  difficulty: 2,
  language: "bash",
  project: { name: "nvm (Node Version Manager)", license: "MIT" },
  context:
    "The install script for a Node.js version manager. Its README tells you to run it with `curl -o- <url> | bash`.",
  source: {
    repo: "nvm-sh/nvm",
    commit: "179d45050be0a71fd57591b0ed8aedf9b177ba10",
    ref: "v0.40.1",
    path: "install.sh",
    lines: [
      [1, 7],
      [107, 111],
      [493, 495],
    ],
  },
  questions: {
    what: {
      prompt: "What does `nvm_has` do?",
      answer: "Reports, silently, whether a command is available to the shell.",
      distractors: [
        "Prints the full path of a command, or an error message if it can't be found.",
        "Installs a missing command and returns its version string.",
        "Checks whether a file with the given name exists in the current directory.",
      ],
    },
    how: {
      prompt: "How does `nvm_has` produce its answer?",
      answer: "It runs `type` on the name, discards all output, and returns `type`'s exit status.",
      distractors: [
        "It loops over each directory in `$PATH` and returns 0 at the first match.",
        "It runs `which` and compares its output to an empty string with `[ -n ]`.",
        "It runs the named command with no arguments and checks for any output.",
      ],
    },
    why: {
      prompt: "Why is the whole script wrapped in `{` on line 3 and `}` on the last line?",
      answer:
        "Bash can't run a `{ … }` group until it has parsed the closing `}`, so a cut-off download runs nothing.",
      distractors: [
        "The `{` tells curl to buffer the entire response in memory before it starts piping anything at all into bash.",
        "It lets the script compare its own length against a checksum before running.",
        "It runs the whole script in a subshell, so it can't change the calling shell's environment variables or directory.",
      ],
    },
  },
  explanation: {
    what: '`nvm_has "curl"` succeeds if `curl` can be run, whether it\'s a program on the `PATH`, a builtin, an alias or a function. `nvm_download` uses it to prefer `curl` and fall back to `wget`, so the installer works on machines that have only one of them.',
    how: '`type` is a shell builtin that says how a name would be interpreted, and exits 0 if the name resolves to anything. `> /dev/null 2>&1` throws away both standard output and standard error; the order matters, because `2>&1` points stderr at wherever stdout points *at that moment*. A shell function returns the exit status of its last command, so there\'s no explicit `return`, and `if nvm_has "curl"` branches on that status directly. `type` (like `command -v`) is preferred over `which` because `which` is an external program whose output and exit codes differ between systems.',
    why: "When you pipe a script into `bash`, bash executes it as it arrives, a line at a time. If the connection drops halfway, bash would happily run whatever partial text it received, and a line cut short can mean something different from the full line. A `{ … }` group is one compound command, so bash has to parse all of it, up to the closing `}`, before running anything. A truncated download then fails with a syntax error instead of half-installing. Braces run in the *current* shell; parentheses would start a subshell. Braces also don't create a scope, which is why the script defines `nvm_reset` to unset its helper functions.",
    takeaway:
      'Any script meant for `curl | bash` must survive a partial download. Wrap the body in one compound command (or define everything in functions and call the entry point on the last line). And `type`/`command -v` with output discarded is the portable way to ask "is this command available?"',
  },
  concepts: ["exit status", "I/O redirection", "shell parsing", "defensive scripting"],
} satisfies Problem;
