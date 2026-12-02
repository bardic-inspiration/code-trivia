import type { ComponentChildren } from "preact";

/**
 * The light Markdown used in explanations: blank-line paragraphs, "- "
 * bullet lists, `code` and **bold**. Builds elements directly, never HTML
 * strings, so text can't inject markup.
 */

function inline(text: string): ComponentChildren[] {
  const out: ComponentChildren[] = [];
  const pattern = /`([^`]+)`|\*\*([^*]+)\*\*/g;
  let last = 0;
  for (let m = pattern.exec(text); m; m = pattern.exec(text)) {
    if (m.index > last) out.push(text.slice(last, m.index));
    if (m[1] !== undefined) out.push(<code>{m[1]}</code>);
    else out.push(<strong>{m[2]}</strong>);
    last = m.index + m[0].length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

/** Inline formatting only (`code`, **bold**), for one-line text like options and prompts. */
export function Inline({ text }: { text: string }) {
  return <>{inline(text)}</>;
}

export function Markdown({ text }: { text: string }) {
  const blocks = text.trim().split(/\n\s*\n/);
  return (
    <>
      {blocks.map((block) => {
        const lines = block.split("\n");
        if (lines.every((l) => l.startsWith("- "))) {
          return (
            <ul>
              {lines.map((l) => (
                <li>{inline(l.slice(2))}</li>
              ))}
            </ul>
          );
        }
        return <p>{inline(lines.join(" "))}</p>;
      })}
    </>
  );
}
