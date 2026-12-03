import type { Problem } from "../../types.ts";

export default {
  id: "quake-fast-inverse-sqrt",
  difficulty: 8,
  language: "c",
  project: { name: "Quake III Arena", license: "GPL-2.0" },
  context:
    "The math library of a 1999 3D game engine. It's called constantly while lighting and normalizing vectors.",
  source: {
    repo: "id-Software/Quake-III-Arena",
    commit: "dbe4ddb10315479fc00086f08e25d968b4b43c49",
    ref: "master",
    path: "code/game/q_math.c",
    lines: [[552, 572]],
  },
  questions: {
    what: {
      answer: "Approximates 1/√x for a float.",
      distractors: [
        "Approximates √x by looking up the nearest value in a table of precomputed roots.",
        "Computes the exact reciprocal 1/x using only integer arithmetic on the float's bits.",
        "Normalizes a 3D vector to unit length, returning the vector's new x component.",
      ],
    },
    how: {
      answer:
        "It reads the float's bits as an integer, halves it and subtracts from a magic constant for a first guess, then does one Newton step.",
      distractors: [
        "It uses the top bits of the float to index a 256-entry table and interpolates between neighbouring entries.",
        "It halves the float's exponent field and leaves the mantissa alone, which is exact for every power of two.",
        "It runs Newton's method from a starting guess of 1.0, looping until the error drops below 0.001.",
      ],
    },
    why: {
      prompt: "Why does doing integer math on a float's bit pattern give a usable first guess?",
      answer: "A float's bits read as an integer are roughly a scaled, offset log₂ of its value.",
      distractors: [
        "Because integers and floats share one bit layout on x86 processors.",
        "Because shifting a float's bits right by one always divides its value by exactly two.",
        "Because the magic constant exactly cancels the rounding error introduced by the pointer cast.",
      ],
    },
  },
  explanation: {
    what: "`Q_rsqrt(x)` returns approximately `1 / sqrt(x)`. Games need this all the time: dividing a vector by its length to normalize it is the same as multiplying by `1/√(length²)`. One multiply by this result replaces a square root and a division, both slow on late-1990s CPUs.",
    how: "Line by line: `x2` is half the input, for the Newton step. `*(long *)&y` reinterprets the float's 32 bits as an integer without converting the value. `0x5f3759df - (i >> 1)` produces the bit pattern of a decent guess at `1/√x`. Reinterpreting back gives a float `y`. Then one iteration of Newton's method for `f(y) = 1/y² - x`, `y = y * (1.5 - x2 * y * y)`, sharpens it to within about 0.2%, plenty for lighting. The second iteration is commented out: the precision wasn't worth the time.",
    why: "An IEEE-754 float stores an exponent and a mantissa, so its bit pattern read as an integer is approximately `2²³ × (log₂(x) + 127)`: a scaled, biased logarithm. Logs turn powers into multiplication: `log₂(1/√x) = -½ log₂(x)`. So shifting right by one halves the \"log\", subtracting negates it, and the magic constant puts back the exponent bias and trims the approximation error. Today this is a museum piece. CPUs have had a dedicated approximate reciprocal-square-root instruction since SSE (1999). The pointer cast is undefined behaviour under C's strict-aliasing rules (use `memcpy` or C++20 `std::bit_cast`), and `long` is 64 bits on 64-bit Linux, so the code as written reads past the float. It's often credited to John Carmack, but the trick predates Quake III.",
    takeaway:
      "Number representations have structure you can exploit: a float's bits are a cheap logarithm. A rough guess plus one Newton step is a general recipe for fast approximations. But type punning must be done legally, and hardware usually ends up offering a better version.",
  },
  concepts: ["IEEE-754 floating point", "Newton's method", "type punning", "approximation"],
} satisfies Problem;
