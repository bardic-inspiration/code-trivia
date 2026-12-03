import { useMemo } from "preact/hooks";
import { gutterNumbers } from "../problems/snippet.ts";
import type { LoadedProblem } from "../types.ts";
import { highlightLines } from "./highlight.ts";

export function CodeBlock({ problem, wrap }: { problem: LoadedProblem; wrap: boolean }) {
  const lines = useMemo(() => highlightLines(problem.code, problem.language), [problem]);
  const numbers = useMemo(() => gutterNumbers(problem.source), [problem]);
  const width = String(Math.max(...numbers.map((n) => n ?? 0))).length;

  return (
    <div
      class={`code${wrap ? " code--wrap" : ""}`}
      style={{ "--gutter-ch": width }}
      role="region"
      aria-label={`Code from ${problem.source.path}`}
      tabIndex={0}
    >
      <pre class="hljs">
        {lines.map((html, i) => {
          const n = numbers[i];
          return (
            <div class={`code-line${n === null ? " code-line--gap" : ""}`}>
              <span class="code-num" aria-hidden="true">
                {n ?? "⋮"}
              </span>
              <span class="code-src" dangerouslySetInnerHTML={{ __html: html || " " }} />
            </div>
          );
        })}
      </pre>
    </div>
  );
}
