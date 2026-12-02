import { useEffect, useRef, useState } from "preact/hooks";
import { levelStats } from "../engine/select.ts";
import { xpToAdvance } from "../engine/scoring.ts";
import type { GameState, Mode } from "../engine/state.ts";
import { MAX_LEVEL, type Problem } from "../types.ts";
import { CloseIcon } from "./icons.tsx";
import { levelName } from "./ProblemView.tsx";

const fmt = new Intl.NumberFormat("en-US");

interface Props {
  state: GameState;
  bank: readonly Problem[];
  wrap: boolean;
  onWrap: (wrap: boolean) => void;
  onDifficulty: (mode: Mode, manualLevel: number) => void;
  onReset: () => void;
  onClose: () => void;
}

export function Settings({ state, bank, wrap, onWrap, onDifficulty, onReset, onClose }: Props) {
  const [confirmReset, setConfirmReset] = useState(false);
  const closeRef = useRef<HTMLButtonElement>(null);
  const stats = levelStats(bank, state);
  const played = stats.reduce((n, s) => n + s.played, 0);
  const guesses = stats.reduce((n, s) => n + s.guesses, 0);
  const correct = stats.reduce((n, s) => n + s.correct, 0);

  useEffect(() => {
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div class="sheet-backdrop" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div class="sheet" role="dialog" aria-modal="true" aria-labelledby="settings-title">
        <div class="sheet-head">
          <h2 id="settings-title">Settings & progress</h2>
          <button
            type="button"
            class="icon-button"
            ref={closeRef}
            onClick={onClose}
            aria-label="Close"
          >
            <CloseIcon />
          </button>
        </div>

        <section class="sheet-section" aria-labelledby="difficulty-title">
          <h3 id="difficulty-title">Difficulty</h3>
          <div class="segmented" role="radiogroup" aria-label="How difficulty is chosen">
            <button
              type="button"
              role="radio"
              aria-checked={state.mode === "auto"}
              class={state.mode === "auto" ? "is-on" : ""}
              onClick={() => onDifficulty("auto", state.manualLevel)}
            >
              Follow my level
            </button>
            <button
              type="button"
              role="radio"
              aria-checked={state.mode === "manual"}
              class={state.mode === "manual" ? "is-on" : ""}
              onClick={() =>
                onDifficulty("manual", state.mode === "manual" ? state.manualLevel : state.level)
              }
            >
              Pick a level
            </button>
          </div>
          {state.mode === "auto" ? (
            <p class="sheet-note">
              You get level-{state.level} problems. Earn XP on problems at or above your level to
              move up; about 30 problems at 90% right does it.
            </p>
          ) : (
            <>
              <div class="level-grid" role="radiogroup" aria-label="Problem level">
                {stats.map((s) => (
                  <button
                    type="button"
                    role="radio"
                    aria-checked={state.manualLevel === s.level}
                    class={`level-pick${state.manualLevel === s.level ? " is-on" : ""}`}
                    onClick={() => onDifficulty("manual", s.level)}
                  >
                    <span class="level-pick-num">{s.level}</span>
                    <span class="level-pick-name">{levelName(s.level)}</span>
                    <span class="level-pick-left">{s.total - s.played} new</span>
                  </button>
                ))}
              </div>
              <p class="sheet-note">
                Changes apply from the next problem. XP still counts toward your level (level{" "}
                {state.level}) when the problem is at or above it.
              </p>
            </>
          )}
        </section>

        <section class="sheet-section" aria-labelledby="progress-title">
          <h3 id="progress-title">Progress</h3>
          <dl class="stat-row">
            <div>
              <dt>Level</dt>
              <dd>{state.level}</dd>
            </div>
            <div>
              <dt>Next level</dt>
              <dd>
                {state.level >= MAX_LEVEL
                  ? "Top"
                  : `${fmt.format(Math.max(0, xpToAdvance(state.level) - state.levelXp))} XP`}
              </dd>
            </div>
            <div>
              <dt>Accuracy</dt>
              <dd>{guesses ? `${Math.round((correct / guesses) * 100)}%` : "–"}</dd>
            </div>
            <div>
              <dt>Best streak</dt>
              <dd>{state.bestStreak}</dd>
            </div>
          </dl>
          <div class="table-wrap">
            <table class="level-table">
              <caption>
                {played} of {bank.length} problems played
              </caption>
              <thead>
                <tr>
                  <th scope="col">Level</th>
                  <th scope="col">Played</th>
                  <th scope="col">Right</th>
                </tr>
              </thead>
              <tbody>
                {stats.map((s) => (
                  <tr class={s.level === state.level ? "is-current" : ""}>
                    <th scope="row">
                      {s.level} <span class="muted">{levelName(s.level)}</span>
                    </th>
                    <td>
                      {s.played} / {s.total}
                    </td>
                    <td>{s.guesses ? `${Math.round((s.correct / s.guesses) * 100)}%` : "–"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section class="sheet-section" aria-labelledby="display-title">
          <h3 id="display-title">Display</h3>
          <label class="toggle" for="wrap-toggle">
            <input
              id="wrap-toggle"
              type="checkbox"
              checked={wrap}
              onChange={(e) => onWrap(e.currentTarget.checked)}
            />
            <span>Wrap long code lines</span>
          </label>
        </section>

        <section class="sheet-section" aria-labelledby="scoring-title">
          <h3 id="scoring-title">Scoring</h3>
          <ul class="sheet-list">
            <li>A correct guess earns 10 XP × the problem's level.</li>
            <li>Every 3 right in a row adds ×0.5 to the multiplier, up to ×3. A miss resets it.</li>
            <li>Replays of problems you've seen earn nothing and leave your streak alone.</li>
          </ul>
        </section>

        <section class="sheet-section" aria-labelledby="reset-title">
          <h3 id="reset-title">Start over</h3>
          {confirmReset ? (
            <div class="confirm">
              <p>This erases your XP, level and every result. It can't be undone.</p>
              <div class="confirm-actions">
                <button
                  type="button"
                  class="danger"
                  onClick={() => {
                    setConfirmReset(false);
                    onReset();
                  }}
                >
                  Erase my progress
                </button>
                <button type="button" class="secondary" onClick={() => setConfirmReset(false)}>
                  Keep it
                </button>
              </div>
            </div>
          ) : (
            <button type="button" class="secondary" onClick={() => setConfirmReset(true)}>
              Reset progress…
            </button>
          )}
        </section>
      </div>
    </div>
  );
}
