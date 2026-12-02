import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/preact";
import { afterEach, describe, expect, it, vi } from "vitest";
import { seededRng } from "../src/engine/rng.ts";
import { initialState, type GameState } from "../src/engine/state.ts";
import type { Remote } from "../src/storage/save.ts";
import type { LoadedProblem } from "../src/types.ts";
import { App } from "../src/ui/App.tsx";
import { makeProblem } from "./fixtures.ts";

afterEach(cleanup);

function loaded(id: string, difficulty: number): LoadedProblem {
  return { ...makeProblem(id, difficulty), code: "const a = 1;\nconst b = 2;\nconst c = a + b;" };
}

function clickOption(text: string) {
  fireEvent.click(screen.getByText(text).closest("button")!);
}

describe("playing a problem", () => {
  it("shows the clue and code, takes three guesses, then reveals the explanation", () => {
    const saves: GameState[] = [];
    render(
      <App
        bank={[loaded("p1", 1)]}
        initial={null}
        rng={seededRng(1)}
        saveLocal={(s) => saves.push(s)}
      />,
    );

    expect(screen.getByText("An example app.")).toBeTruthy();
    expect(screen.getByText("index.js")).toBeTruthy();
    expect(screen.getByText("What does this code do?")).toBeTruthy();
    expect(screen.queryByText("The explanation")).toBeNull();

    clickOption("what answer");
    expect(screen.getByText("+10 XP")).toBeTruthy();
    clickOption("how wrong 2");
    expect(screen.getByText("Streak reset")).toBeTruthy();
    clickOption("why answer");

    expect(screen.getByText("The explanation")).toBeTruthy();
    expect(screen.getByText(/2 of 3 right/)).toBeTruthy();
    expect(screen.getByText("Read the full file on GitHub").getAttribute("href")).toContain(
      "github.com/example/example/blob/",
    );
    expect(saves.at(-1)?.results.p1?.correct).toEqual({ what: true, how: false, why: true });
  });

  it("answers with the number keys", () => {
    render(<App bank={[loaded("p1", 1)]} initial={null} rng={seededRng(1)} saveLocal={() => {}} />);
    fireEvent.keyDown(document, { key: "1" });
    fireEvent.keyDown(document, { key: "2" });
    fireEvent.keyDown(document, { key: "3" });
    expect(screen.getByText("The explanation")).toBeTruthy();
  });

  it("offers other levels once the bank runs out at the chosen level", () => {
    const state = { ...initialState(5), mode: "manual" as const, manualLevel: 1 };
    state.results = {
      p1: { difficulty: 1, correct: { what: true, how: true, why: true }, xp: 30, at: 1 },
    };
    render(
      <App
        bank={[loaded("p1", 1), loaded("p3", 3)]}
        initial={state}
        rng={seededRng(1)}
        saveLocal={() => {}}
      />,
    );
    expect(screen.getByText("No new level-1 problems left")).toBeTruthy();
    fireEvent.click(screen.getByText(/Play level 3/));
    expect(screen.getByText("Level 3 · Mid-level")).toBeTruthy();
  });
});

describe("saved progress", () => {
  it("waits for the remote copy and plays from it when it's newer", async () => {
    const remoteState: GameState = {
      ...initialState(100),
      totalXp: 420,
      level: 2,
    };
    const remote: Remote = { load: async () => remoteState, save: vi.fn() };
    render(
      <App
        bank={[loaded("p1", 1), loaded("p2", 2)]}
        initial={null}
        rng={seededRng(1)}
        saveLocal={() => {}}
        connectRemote={async () => remote}
      />,
    );
    await waitFor(() => expect(screen.getByText("420")).toBeTruthy());
    expect(screen.getByText("Level 2 · Junior")).toBeTruthy();
    expect(remote.save).not.toHaveBeenCalled();
  });

  it("pushes the local copy when it's newer than the remote one", async () => {
    const local: GameState = { ...initialState(200), totalXp: 50 };
    const remote: Remote = { load: async () => initialState(100), save: vi.fn() };
    render(
      <App
        bank={[loaded("p1", 1)]}
        initial={local}
        rng={seededRng(1)}
        saveLocal={() => {}}
        connectRemote={async () => remote}
      />,
    );
    await waitFor(() => expect(remote.save).toHaveBeenCalledTimes(1));
    expect(vi.mocked(remote.save).mock.calls[0]![0].totalXp).toBe(50);
  });

  it("leaves the remote copy alone when it can't be read", async () => {
    const remote: Remote = {
      load: async () => {
        throw new Error("unavailable");
      },
      save: vi.fn(),
    };
    render(
      <App
        bank={[loaded("p1", 1)]}
        initial={{ ...initialState(200), totalXp: 50 }}
        rng={seededRng(1)}
        saveLocal={() => {}}
        connectRemote={async () => remote}
      />,
    );
    await waitFor(() =>
      expect((screen.getAllByRole("button")[1] as HTMLButtonElement).disabled).toBe(false),
    );
    clickOption("what answer");
    expect(remote.save).not.toHaveBeenCalled();
  });
});
