import type { Problem } from "../../types.ts";

export default {
  id: "java-string-hashcode",
  difficulty: 8,
  language: "java",
  project: { name: "OpenJDK", license: "GPL-2.0-with-classpath-exception" },
  context:
    "The `String` class of a language's core library. Strings are immutable and shared freely between threads.",
  source: {
    repo: "openjdk/jdk",
    commit: "890adb6410dab4606a4f26a942aed02fb2f55387",
    ref: "jdk-21-ga",
    path: "src/java.base/share/classes/java/lang/String.java",
    lines: [
      [173, 180],
      [2354, 2354],
      [2363, 2374],
    ],
  },
  questions: {
    what: {
      answer:
        "Returns the string's hash code, computing it on first use and caching it on the object.",
      distractors: [
        "Returns the string's hash code, computing it fresh on each call so it's never stale.",
        "Returns a hash code that the class computed for every string at construction time, before anyone asked.",
        "Returns a random hash code chosen the first time it's requested, then kept for that object.",
      ],
    },
    how: {
      prompt: "How does it avoid recomputing the hash of a string whose hash really is 0?",
      answer:
        'A separate `hashIsZero` flag records that case, since `hash == 0` also means "not computed yet".',
      distractors: [
        "It stores a zero hash as -1 in the field and converts it back to 0 just before returning.",
        "It keeps rehashing the string with a different multiplier until the result isn't 0 anymore.",
        "It doesn't: such strings are rehashed on every call, which is fine because they're so rare.",
      ],
    },
    why: {
      prompt: "Threads can run this at the same time with no lock or `volatile`. Why is that safe?",
      answer:
        "All threads compute the same value from immutable data, and each field only goes from its default to that value.",
      distractors: [
        "Because `int` and `boolean` fields are treated as volatile by default in Java.",
        "Because every method on `String` is implicitly synchronized on the string object itself.",
        "Because the JIT compiler detects the race at runtime and inserts the memory fences it needs.",
      ],
    },
  },
  explanation: {
    what: "Strings are hashed constantly, as map keys and in sets, and long strings are expensive to hash. So the first call computes `s[0]·31ⁿ⁻¹ + … + s[n-1]` (with `int` overflow) and stores it in the object; later calls return the stored value. Immutability makes caching correct: the contents, and so the hash, can never change.",
    how: 'The `int` field defaults to 0, so 0 has to mean "not computed". But some strings genuinely hash to 0, and without help they\'d be rehashed on every call (older JDKs behaved exactly that way). `hashIsZero` covers that case. Note the code only ever writes *one* of the two fields for a given string: `hashIsZero = true` if the hash is 0, `hash = h` otherwise. And it reads `hash` into the local `h` exactly once, then returns `h`.',
    why: "This is a *benign data race*, the \"racy single-check\" idiom. Two threads might both see 0 and both compute. That wastes work but gives the same answer, because the input is immutable and the computation is deterministic. The other worst case is a thread that doesn't see another's write yet, which just means one more recomputation. What makes it safe without fences: a field only ever goes from its default to the one correct value, never to anything else; and the field is read once into a local. Read it twice and the Java Memory Model allows the second read to return 0 even after the first returned the real hash, so the method could return 0. The source's own comment (elided here) spells out these constraints.",
    takeaway:
      "Caching a deterministic result derived from immutable data can tolerate a data race: the worst outcome is duplicate work. Read shared racy fields exactly once, and design so that every value a reader can observe is correct.",
  },
  concepts: ["benign data races", "immutability", "caching", "memory model"],
} satisfies Problem;
