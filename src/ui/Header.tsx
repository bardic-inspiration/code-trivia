import { multiplierFor, xpToAdvance } from "../engine/scoring.ts";
import type { GameState } from "../engine/state.ts";
import { MAX_LEVEL } from "../types.ts";
import { GearIcon } from "./icons.tsx";

const fmt = new Intl.NumberFormat("en-US");

export function Header({ state, onSettings }: { state: GameState; onSettings: () => void }) {
  const atMax = state.level >= MAX_LEVEL;
  const need = xpToAdvance(state.level);
  const pct = atMax ? 100 : Math.min(100, (state.levelXp / need) * 100);
  const multiplier = multiplierFor(state.streak);

  return (
    <header class="topbar">
      <div class="topbar-inner">
        <div class="brand">
          <span class="brand-mark" aria-hidden="true">
            {"{?}"}
          </span>
          <span class="brand-name">Code Trivia</span>
        </div>

        <div class="hud">
          <div
            class="hud-level"
            title={
              atMax
                ? "Top level"
                : `${fmt.format(state.levelXp)} of ${fmt.format(need)} XP to level ${state.level + 1}`
            }
          >
            <span class="hud-label">Lv</span>
            <span class="hud-value">{state.level}</span>
            <span
              class="hud-bar"
              role="progressbar"
              aria-label="Progress to next level"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={Math.round(pct)}
            >
              <span class="hud-bar-fill" style={{ width: `${pct}%` }} />
            </span>
          </div>
          <div class="hud-xp">
            <span class="hud-value">{fmt.format(state.totalXp)}</span>
            <span class="hud-label">XP</span>
          </div>
          <div
            class={`hud-streak${multiplier > 1 ? " hud-streak--hot" : ""}`}
            title={`${state.streak} correct in a row`}
          >
            <span class="hud-value">×{multiplier}</span>
            <span class="hud-label">{state.streak} in a row</span>
          </div>
          <button
            type="button"
            class="icon-button"
            onClick={onSettings}
            aria-label="Settings and progress"
          >
            <GearIcon />
          </button>
        </div>
      </div>
    </header>
  );
}
