import type { Problem } from "../../types.ts";

export default {
  id: "linux-likely-unlikely",
  difficulty: 5,
  language: "c",
  project: { name: "Linux kernel", license: "GPL-2.0" },
  context:
    "A header included by nearly every file in an operating system kernel. Code elsewhere writes `if (unlikely(!ptr)) return -ENOMEM;`.",
  source: {
    repo: "torvalds/linux",
    commit: "ffc253263a1375a65fa6c9f62a893e9767fbebfa",
    ref: "v6.6",
    path: "include/linux/compiler.h",
    lines: [
      [17, 20],
      [22, 36],
      [43, 47],
      [75, 80],
    ],
  },
  questions: {
    what: {
      answer:
        "Defines `likely`/`unlikely`, hints telling the compiler which way a condition usually goes.",
      distractors: [
        "Defines `likely`/`unlikely`, which skip evaluating a condition when the predicted result is cached.",
        "Defines `likely`/`unlikely`, which log a kernel warning whenever a condition goes the unexpected way.",
        "Defines `likely`/`unlikely` as runtime assertions that crash on a wrong guess.",
      ],
    },
    how: {
      prompt: "How does the branch-profiling build measure whether each hint is right?",
      answer:
        "Each call site gets its own static record, filled with function, file and line, and updated with every outcome.",
      distractors: [
        "It samples the CPU's hardware branch-miss counter once a second and blames whichever `likely` call ran most recently.",
        "All call sites share one global counter, which the macro increments on each wrong prediction.",
        "It recompiles the function with the opposite hint and compares how long each version takes.",
      ],
    },
    why: {
      prompt: "Why write `__builtin_expect(!!(x), 1)` rather than `__builtin_expect(x, 1)`?",
      answer:
        "The builtin compares against exactly 1 or 0; `!!` turns any non-zero value, like a pointer, into 1.",
      distractors: [
        "Double negation forces `x` to be evaluated twice, which warms up the branch predictor.",
        "`!!` stops the compiler from optimizing the condition away when it's a constant.",
        "Without it, the macro would change the type of the surrounding `if` expression to `long`.",
      ],
    },
  },
  explanation: {
    what: "`if (unlikely(err))` tells GCC or Clang that `err` is almost always false. The compiler then lays out machine code so the expected path falls straight through and the rare path (error handling) is moved out of the way. It doesn't change what the code does, only how it's arranged.",
    how: "Normally (the `#else` branch) the macros are one line each. With `CONFIG_TRACE_BRANCH_PROFILING`, `likely(x)` expands to a GNU statement expression `({ … })`. It declares a `static` struct, so there's exactly one per call site, placed in a dedicated linker section, `_ftrace_annotated_branch`, and pre-filled with `__func__`, `__FILE__` and `__LINE__`. Each evaluation passes the outcome to `ftrace_likely_update`, which counts correct and incorrect predictions. Developers can then read the stats and find annotations that are wrong. `__builtin_constant_p(x)` flags conditions the compiler already knows, which tell you nothing.",
    why: '`__builtin_expect(exp, c)` means "expect `exp == c`". Kernel conditions are often pointers or bit masks: `likely(ptr)` with `ptr` = `0xffff8880…` doesn\'t equal 1, so the hint would be meaningless. `!!x` collapses every non-zero value to exactly 1 and zero to 0, so the comparison means what the author meant. The profiling variant exists because humans guess wrong. A wrong `likely` actively slows down the hot path, so the kernel built a way to check.',
    takeaway:
      'Branch hints are a micro-optimization: worth it on very hot paths, harmful when wrong, so measure. `!!x` is the C idiom for "normalise to a boolean 0 or 1". And a `static` inside a macro gives you per-call-site state.',
  },
  concepts: ["branch prediction", "compiler hints", "C macros", "profiling"],
} satisfies Problem;
