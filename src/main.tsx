import { render } from "preact";
import { seededRng } from "./engine/rng.ts";
import { problems } from "./problems/index.ts";
import { connectRemote, loadLocal, saveLocal } from "./storage/save.ts";
import { App } from "./ui/App.tsx";
import "./ui/styles.css";

const WRAP_KEY = "code-trivia:wrap";

function readWrap(): boolean {
  try {
    return localStorage.getItem(WRAP_KEY) === "1";
  } catch {
    return false;
  }
}

function writeWrap(wrap: boolean): void {
  try {
    localStorage.setItem(WRAP_KEY, wrap ? "1" : "0");
  } catch {
    // A convenience only.
  }
}

const hasRuntime = typeof (globalThis as { claude?: { use?: unknown } }).claude?.use === "function";
const root = document.getElementById("app");

if (root) {
  render(
    <App
      bank={problems}
      initial={loadLocal()}
      rng={seededRng(Date.now() ^ Math.floor(Math.random() * 2 ** 31))}
      saveLocal={saveLocal}
      {...(hasRuntime
        ? { connectRemote: () => connectRemote((e) => console.warn("Progress sync:", e)) }
        : {})}
      initialWrap={readWrap()}
      onWrapChange={writeWrap}
    />,
    root,
  );
}
