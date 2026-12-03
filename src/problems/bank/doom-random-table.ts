import type { Problem } from "../../types.ts";

export default {
  id: "doom-random-table",
  difficulty: 3,
  language: "c",
  project: { name: "DOOM (1993)", license: "GPL-2.0" },
  context:
    "The released source code of a 1993 first-person shooter that records demos and supports network play.",
  source: {
    repo: "id-Software/DOOM",
    commit: "a77dfb96cb91780ca334d0d4cfd86957558007e0",
    ref: "master",
    path: "linuxdoom-1.10/m_random.c",
    lines: [
      [27, 35],
      [50, 72],
    ],
  },
  questions: {
    what: {
      answer: 'Hands out "random" bytes by stepping through a fixed table of 256 numbers.',
      distractors: [
        "Generates truly random numbers from the timing of the player's key presses.",
        "Reshuffles a table of 256 numbers every frame so no value repeats too soon.",
        "Seeds the C library's `rand()` from the system clock when the game first starts.",
      ],
    },
    how: {
      prompt: "How does `P_Random` pick its next number?",
      answer:
        "It adds one to an index, wraps it into 0–255 with `& 0xff`, and returns that table entry.",
      distractors: [
        "It multiplies its previous result by a constant and keeps only the low eight bits.",
        "It uses the current game tick, modulo 256, as an index into the table.",
        "It XORs the two indexes together and returns the entry at that position.",
      ],
    },
    why: {
      prompt: "Why a fixed table, with separate indexes for `P_Random` and `M_Random`?",
      answer:
        "Gameplay must replay exactly from recorded inputs, and menu randomness mustn't shift that sequence.",
      distractors: [
        "CPUs in the early 1990s had no instructions that could produce random numbers.",
        "So that every level plays out the same way no matter what the player does, which made testing easier.",
        "Because a table makes monsters harder to predict than any formula would.",
      ],
    },
  },
  explanation: {
    what: "Whenever the game needs a random value (damage rolls, monster decisions, sound variation) it calls one of these and gets the next byte from `rndtable`. After 256 calls the sequence repeats. The table itself is just 256 hand-picked values; the excerpt elides most of it.",
    how: "Each function keeps its own index. `(index + 1) & 0xff` adds one and masks to the low 8 bits, which wraps 255 back to 0 without a division or a branch: that's the power-of-two version of `% 256`. `M_ClearRandom` resets both indexes to 0, which the game does when starting a level or a demo.",
    why: 'DOOM demos don\'t record what happened, only the player\'s inputs on each tick. Replaying one means re-running the simulation and getting the same result, so every random number the simulation draws must come out the same. Network play works the same way: each machine runs the full simulation and only inputs are exchanged, so one machine drawing an extra number desynchronises the game. The "P" in `P_Random` is the play simulation; `M_Random` serves menus and other non-gameplay code, so drawing from it can\'t shift the gameplay sequence. A table lookup was also about as cheap as code gets on a 386. The original comment, "Which one is deterministic?", suggests even the authors had to look twice.',
    takeaway:
      "Reproducibility often matters more than randomness quality. If a simulation must replay from inputs, keep its random stream separate and seedable, and don't let unrelated code draw from it. `& (2ⁿ - 1)` is the cheap way to wrap a counter at a power of two.",
  },
  concepts: ["determinism", "pseudo-random numbers", "bit masking", "lockstep networking"],
} satisfies Problem;
