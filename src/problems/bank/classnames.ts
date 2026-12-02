import type { Problem } from "../../types.ts";

export default {
  id: "classnames",
  difficulty: 1,
  language: "javascript",
  project: { name: "classnames", license: "MIT" },
  context: "A small utility library used by many React front ends.",
  source: {
    repo: "JedWatson/classnames",
    commit: "2e3683264bab067d13938b5eb03a96391a089cb4",
    ref: "v2.5.1",
    path: "index.js",
    lines: [[13, 64]],
  },
  questions: {
    what: {
      answer:
        "Joins its arguments into one space-separated string of CSS class names, skipping falsy ones.",
      distractors: [
        "Splits a string of CSS class names into an array and removes duplicates.",
        "Adds or removes a CSS class on a DOM element depending on a boolean flag.",
        "Generates unique hashed class names so styles from different components never collide.",
      ],
    },
    how: {
      answer:
        "It handles each argument by type: strings and numbers as-is, arrays recursively, objects by their truthy keys.",
      distractors: [
        "It converts every argument to JSON, joins the results with spaces, then strips out the JSON punctuation and falsy words.",
        "It adds each name to a `Set` attached to the element and serializes the set when it's done.",
        "It joins all the arguments first, then uses a regex to delete leftover words like `false`, `null` and `undefined`.",
      ],
    },
    why: {
      prompt: "Why does `parseValue` accept objects like `{ active: isActive }`?",
      answer:
        "So callers can switch a class on or off with a boolean instead of building strings by hand.",
      distractors: [
        "Because React only accepts the `className` prop as an object when some classes are conditional.",
        "So the class names can be de-duplicated and sorted alphabetically before they're joined together.",
        "Because looking up keys in an object is measurably faster than concatenating strings together.",
      ],
    },
  },
  explanation: {
    what: "`classNames('btn', { 'btn-active': isActive, 'btn-disabled': false }, ['icon'])` returns `'btn btn-active icon'` when `isActive` is true. Falsy arguments (`null`, `undefined`, `false`, `''`, `0`) are dropped, which is what makes it handy inside JSX: `className={classNames('row', { selected })}`.",
    how: "`classNames` walks the `arguments` object, skips falsy values, and hands each one to `parseValue`, which dispatches on type:\n\n- strings and numbers are returned unchanged;\n- other non-objects (booleans, functions) become `''`;\n- arrays recurse through `classNames.apply(null, arg)`;\n- an object with its own custom `toString` uses that;\n- any other object contributes each key whose value is truthy.\n\nThe `for…in` loop checks `hasOwn.call(arg, key)` so inherited properties from a prototype never sneak in. `appendClass` adds a space only between names, so there's no leading or trailing space to trim.",
    why: "Conditional classes are the common case in UI code. Without this you'd write `'btn' + (isActive ? ' btn-active' : '') + (disabled ? ' btn-disabled' : '')` and get the spaces wrong eventually. An object maps each class to the condition that turns it on, which reads like a table. `hasOwn` is borrowed from `{}` instead of calling `arg.hasOwnProperty` because an object might not have that method (`Object.create(null)`) or might define its own.",
    takeaway:
      "Dispatching on the type of each argument lets one function accept many convenient input shapes. Recursion handles nesting for free, and checking own properties keeps prototype keys out of `for…in` loops.",
  },
  concepts: ["variadic functions", "type dispatch", "recursion", "own vs inherited properties"],
} satisfies Problem;
