import { useEffect, useRef } from "preact/hooks";
import type { CurrentProblem, GuessOutcome } from "../engine/state.ts";
import { nextFacet } from "../engine/state.ts";
import { permalink } from "../problems/snippet.ts";
import { FACETS, type Facet, type LoadedProblem } from "../types.ts";
import { CodeBlock } from "./CodeBlock.tsx";
import { LANGUAGE_LABELS } from "./highlight.ts";
import { CheckIcon, CrossIcon } from "./icons.tsx";
import { Inline, Markdown } from "./Markdown.tsx";

export const FACET_LABEL: Record<Facet, string> = { what: "What", how: "How", why: "Why" };

const DEFAULT_PROMPT: Record<Facet, string> = {
  what: "What does this code do?",
  how: "How does it do it?",
  why: "Why is it done this way?",
};

const EXPLANATION_HEADING: Record<Facet, string> = {
  what: "What it does",
  how: "How it works",
  why: "Why it's done this way",
};

const LETTERS = ["A", "B", "C", "D"];

export function optionText(problem: LoadedProblem, facet: Facet, option: number): string {
  const q = problem.questions[facet];
  return option === 0 ? q.answer : (q.distractors[option - 1] ?? "");
}

export function levelName(level: number): string {
  if (level <= 2) return "Junior";
  if (level <= 4) return "Mid-level";
  if (level <= 6) return "Senior";
  if (level <= 8) return "Staff";
  return level === 9 ? "Principal" : "Brutal";
}

interface Props {
  problem: LoadedProblem;
  current: CurrentProblem;
  feedback: Partial<Record<Facet, GuessOutcome>>;
  wrap: boolean;
  locked: boolean;
  onGuess: (facet: Facet, option: number) => void;
  onNext: () => void;
}

export function ProblemView({ problem, current, feedback, wrap, locked, onGuess, onNext }: Props) {
  const active = nextFacet(current);
  const activeRef = useRef<HTMLElement>(null);
  const revealRef = useRef<HTMLElement>(null);
  const answered = FACETS.filter((f) => current.picks[f] !== undefined).length;

  // After a guess, bring the next question (or the explanation) into view.
  useEffect(() => {
    if (answered === 0) return;
    const target = active ? activeRef.current : revealRef.current;
    target?.scrollIntoView?.({
      behavior: matchMedia?.("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
      block: "nearest",
    });
  }, [answered, active]);

  const src = problem.source;
  const firstLine = src.lines[0]?.[0];
  const lastLine = src.lines[src.lines.length - 1]?.[1];

  return (
    <article class="problem" aria-labelledby="problem-context">
      <section class="problem-code">
        <div class="problem-meta">
          <span class="chip chip--level">
            Level {problem.difficulty} · {levelName(problem.difficulty)}
          </span>
          <span class="chip">{LANGUAGE_LABELS[problem.language] ?? problem.language}</span>
          {current.replay && <span class="chip chip--quiet">Replay · no XP</span>}
        </div>
        {current.fallbackFrom !== undefined && (
          <p class="notice">
            No new level-{current.fallbackFrom} problems are left, so this one is level{" "}
            {problem.difficulty}. Ask for more problems to fill level {current.fallbackFrom} back
            up.
          </p>
        )}
        <dl class="clue" id="problem-context">
          <div>
            <dt>Context</dt>
            <dd>
              <Inline text={problem.context} />
            </dd>
          </div>
          <div>
            <dt>File</dt>
            <dd class="clue-path">{src.path}</dd>
          </div>
        </dl>
        <CodeBlock problem={problem} wrap={wrap} />
      </section>

      <section class="problem-questions" aria-label="Questions">
        <ol class="steps" aria-label="Progress on this problem">
          {FACETS.map((f) => {
            const pick = current.picks[f];
            const state =
              pick === undefined
                ? f === active
                  ? "active"
                  : "todo"
                : pick === 0
                  ? "right"
                  : "wrong";
            return (
              <li class={`step step--${state}`}>
                <span class="step-dot" aria-hidden="true">
                  {state === "right" ? <CheckIcon /> : state === "wrong" ? <CrossIcon /> : null}
                </span>
                {FACET_LABEL[f]}
                <span class="sr-only">
                  {state === "right"
                    ? ": correct"
                    : state === "wrong"
                      ? ": wrong"
                      : state === "active"
                        ? ": now"
                        : ""}
                </span>
              </li>
            );
          })}
        </ol>

        {FACETS.map((facet) => {
          const pick = current.picks[facet];
          if (pick !== undefined) {
            return (
              <AnsweredCard
                problem={problem}
                facet={facet}
                pick={pick}
                outcome={feedback[facet]}
                replay={current.replay}
              />
            );
          }
          if (facet !== active) return null;
          return (
            <section class="question" ref={activeRef} aria-labelledby={`q-${facet}`}>
              <h2 class="question-prompt" id={`q-${facet}`}>
                <span class="question-facet">{FACET_LABEL[facet]}</span>
                <Inline text={problem.questions[facet].prompt ?? DEFAULT_PROMPT[facet]} />
              </h2>
              <div class="options">
                {current.order[facet].map((option, i) => (
                  <button
                    type="button"
                    class="option"
                    disabled={locked}
                    onClick={() => onGuess(facet, option)}
                  >
                    <span class="option-key" aria-hidden="true">
                      {LETTERS[i]}
                    </span>
                    <span class="option-text">
                      <Inline text={optionText(problem, facet, option)} />
                    </span>
                  </button>
                ))}
              </div>
              {locked && <p class="hint">Loading your saved progress…</p>}
            </section>
          );
        })}

        {active === null && (
          <section class="reveal" ref={revealRef} aria-labelledby="reveal-title">
            <div class="reveal-head">
              <h2 id="reveal-title">The explanation</h2>
              <p class="reveal-score">
                {FACETS.filter((f) => current.picks[f] === 0).length} of 3 right
                {!current.replay && <> · +{current.xp} XP</>}
              </p>
            </div>
            {FACETS.map((f) => (
              <section class="reveal-part">
                <h3>{EXPLANATION_HEADING[f]}</h3>
                <Markdown text={problem.explanation[f]} />
              </section>
            ))}
            <aside class="takeaway">
              <h3>Takeaway</h3>
              <Markdown text={problem.explanation.takeaway} />
            </aside>
            <ul class="concepts" aria-label="Concepts">
              {problem.concepts.map((c) => (
                <li class="chip chip--concept">{c}</li>
              ))}
            </ul>
            <p class="source">
              <strong>{problem.project.name}</strong> · <span class="source-path">{src.path}</span>,
              lines {firstLine}–{lastLine} at <span class="source-ref">{src.ref}</span> ·{" "}
              {problem.project.license}
              <br />
              <a href={permalink(src)} target="_blank" rel="noopener noreferrer">
                Read the full file on GitHub
              </a>
            </p>
            <button type="button" class="primary" onClick={onNext}>
              Next problem
            </button>
          </section>
        )}
      </section>
    </article>
  );
}

function AnsweredCard({
  problem,
  facet,
  pick,
  outcome,
  replay,
}: {
  problem: LoadedProblem;
  facet: Facet;
  pick: number;
  outcome: GuessOutcome | undefined;
  replay: boolean;
}) {
  const right = pick === 0;
  return (
    <section
      class={`answered answered--${right ? "right" : "wrong"}`}
      aria-label={`${FACET_LABEL[facet]}: ${right ? "correct" : "wrong"}`}
    >
      <div class="answered-head">
        <span class="question-facet">{FACET_LABEL[facet]}</span>
        <span class="answered-verdict">
          {right ? <CheckIcon /> : <CrossIcon />}
          {right ? "Right" : "Not quite"}
        </span>
        {outcome && !replay && (
          <span class="answered-xp">
            {right
              ? `+${outcome.xp} XP${outcome.multiplier > 1 ? ` · ×${outcome.multiplier}` : ""}`
              : "Streak reset"}
          </span>
        )}
      </div>
      <p class="answered-prompt">
        <Inline text={problem.questions[facet].prompt ?? DEFAULT_PROMPT[facet]} />
      </p>
      {!right && (
        <p class="answered-line answered-line--yours">
          <span>You said</span> <Inline text={optionText(problem, facet, pick)} />
        </p>
      )}
      <p class="answered-line answered-line--answer">
        <span>{right ? "You said" : "Answer"}</span>{" "}
        <Inline text={problem.questions[facet].answer} />
      </p>
    </section>
  );
}
