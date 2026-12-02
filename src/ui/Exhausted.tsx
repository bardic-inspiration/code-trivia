import type { Selection } from "../engine/select.ts";
import type { Problem } from "../types.ts";

type Exhausted = Extract<Selection<Problem>, { kind: "exhausted" }>;

interface Props {
  selection: Exhausted;
  total: number;
  onLevel: (level: number) => void;
  onReplay: () => void;
}

export function ExhaustedView({ selection, total, onLevel, onReplay }: Props) {
  const everything = selection.alternatives.length === 0;
  return (
    <section class="exhausted" aria-labelledby="exhausted-title">
      <h2 id="exhausted-title">
        {everything
          ? `You've played all ${total} problems`
          : `No new level-${selection.level} problems left`}
      </h2>
      <p>
        The bank grows by asking for more problems. Until then, you can
        {everything ? "" : " try another level, or"} replay a problem you've seen. Replays earn no
        XP.
      </p>
      <div class="exhausted-actions">
        {selection.alternatives.slice(0, 4).map((a) => (
          <button type="button" class="secondary" onClick={() => onLevel(a.level)}>
            Play level {a.level} <span class="muted">({a.fresh} new)</span>
          </button>
        ))}
        {selection.replayable > 0 && (
          <button type="button" class="secondary" onClick={onReplay}>
            Replay a level-{selection.level} problem
          </button>
        )}
      </div>
    </section>
  );
}
