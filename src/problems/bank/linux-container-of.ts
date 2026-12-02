import type { Problem } from "../../types.ts";

export default {
  id: "linux-container-of",
  difficulty: 6,
  language: "c",
  project: { name: "Linux kernel", license: "GPL-2.0" },
  context:
    "A kernel header. Kernel code embeds a `struct list_head` inside its own structs and later writes `container_of(node, struct task, list)` to get back to the `struct task`.",
  source: {
    repo: "torvalds/linux",
    commit: "ffc253263a1375a65fa6c9f62a893e9767fbebfa",
    ref: "v6.6",
    path: "include/linux/container_of.h",
    lines: [
      [8, 8],
      [18, 23],
    ],
  },
  questions: {
    what: {
      answer:
        "Given a pointer to a field inside a struct, returns a pointer to the struct that contains it.",
      distractors: [
        "Given a pointer to a struct, returns a pointer to one of its fields after checking that the field exists.",
        "Allocates a new struct of the given type and copies the pointed-to field into it.",
        "Checks at runtime whether a pointer lies inside a struct of the given type and returns NULL if it doesn't.",
      ],
    },
    how: {
      answer:
        "It subtracts the field's byte offset in the struct, from `offsetof`, from the field's address.",
      distractors: [
        "It walks backwards through memory from the field until it finds a header that marks the start of the struct.",
        "It looks the field's address up in a table the kernel keeps of every struct it has allocated.",
        "It casts the pointer to the struct type directly, since a struct and each of its fields share one address.",
      ],
    },
    why: {
      prompt:
        "Why embed a `list_head` in each struct instead of using list nodes that point at the data?",
      answer:
        "One list implementation then works for every struct, with no extra allocation per element.",
      distractors: [
        "Because C has no way to store a `void *` pointer inside a struct.",
        "So the compiler can verify at compile time that a list only ever holds one type.",
        "Embedded nodes make the CPU prefetch the next element's data automatically.",
      ],
    },
  },
  explanation: {
    what: "A `struct task` might contain `struct list_head list;`. The generic list code only ever sees pointers to those `list_head` fields. When you iterate and get a `struct list_head *node`, `container_of(node, struct task, list)` gives you the `struct task *` around it.",
    how: "Struct fields sit at fixed offsets from the start of the struct. `offsetof(type, member)` is that offset in bytes, known at compile time, so the struct begins at the member's address minus the offset. The pointer is converted to `void *` first so the subtraction counts bytes (pointer arithmetic on `void *` is a GNU extension the kernel relies on). The `static_assert` with `__same_type` checks at compile time that `ptr` really points to the type of `member`, turning a silent memory bug into a build error. The `({ … })` is a GNU statement expression, a block that yields a value. The doc comment warns that `const` is lost; `container_of_const` exists for that.",
    why: "This is an **intrusive** data structure: the link lives inside the element. The alternative, a list node holding a `void *data`, needs a second allocation per element, an extra pointer to chase on every access, and casts back from `void *` with no checking. With embedding, one list implementation (`list_add`, `list_del`, iteration) serves every type, inserting allocates nothing, and one struct can sit on several lists at once by embedding several `list_head`s.",
    takeaway:
      "Intrusive structures put the links inside the objects, so generic container code works without allocation or `void *`. `container_of` is the pointer arithmetic that gets you from the link back to the object, and compile-time type checks keep it safe.",
  },
  concepts: ["intrusive data structures", "pointer arithmetic", "C macros", "memory layout"],
} satisfies Problem;
