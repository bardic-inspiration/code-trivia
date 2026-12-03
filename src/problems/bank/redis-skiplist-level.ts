import type { Problem } from "../../types.ts";

export default {
  id: "redis-skiplist-level",
  difficulty: 6,
  language: "c",
  project: { name: "Redis", license: "BSD-3-Clause" },
  context:
    "The sorted-set type (ZADD, ZRANGE, ZRANK) in an in-memory database. Elsewhere, `ZSKIPLIST_P` is 0.25 and `ZSKIPLIST_MAXLEVEL` is 32.",
  source: {
    repo: "redis/redis",
    commit: "d2c8a4b91e8c0e6aefd1f5bc0bf582cddbe046b7",
    ref: "7.2.4",
    path: "src/t_zset.c",
    lines: [
      [124, 130],
      [135, 154],
    ],
  },
  questions: {
    what: {
      prompt: "What does `zslRandomLevel` decide?",
      answer:
        "How many levels of forward pointers a new node gets; each extra level is 4× less likely.",
      distractors: [
        "Which of 32 hash buckets a new element should be stored in, chosen uniformly at random.",
        "How many existing nodes must be rebalanced after an insert to keep the structure even.",
        "The score to give a new element when the client didn't supply one in its `ZADD` command.",
      ],
    },
    how: {
      prompt: "How does `zslInsert` find where the new node goes?",
      answer:
        "From the top level down, it moves right while the next node sorts first, then drops a level.",
      distractors: [
        "It binary-searches an array of all nodes sorted by score, then shifts every later node one place to the right.",
        "It hashes the element to find its position directly, then links it into the bottom level only.",
        "It walks the bottom level from the head, comparing every node in turn until it finds the right spot.",
      ],
    },
    why: {
      prompt: "Why pick node levels at random instead of keeping the structure perfectly balanced?",
      answer:
        "It gives O(log n) search on average with no rebalancing; an insert only relinks its neighbours.",
      distractors: [
        "Because a balanced tree can't store elements with duplicate scores, which sorted sets allow.",
        "Randomness stops attackers from predicting where in memory each element will be stored.",
        "A perfectly balanced skiplist would use more memory than a hash table holding the same elements.",
      ],
    },
  },
  explanation: {
    what: "A skiplist is a sorted linked list with express lanes. Every node is on level 1; about a quarter also appear on level 2, a sixteenth on level 3, and so on. `zslRandomLevel` flips a biased coin, `random() < 0.25 * RAND_MAX`, and keeps adding levels while it comes up heads, capped at 32.",
    how: "The search starts at the header's highest level. At each level it runs forward while the next node is smaller, ordered by score and then by member name (`sdscmp`) to break ties, and records in `update[i]` the last node it passed on that level. Then it drops down. Those `update` nodes are exactly the ones whose pointers must change to splice in the new node. `rank[i]` adds up the `span` values crossed, which is how Redis keeps track of positions and can answer `ZRANK` in O(log n).",
    why: "Balanced trees (AVL, red-black) guarantee O(log n) but need rotations and fiddly rebalancing code. A skiplist gets the same *expected* O(log n) from randomness alone: an insert picks a level and relinks a few neighbours, and nothing else moves. With p = 1/4 a node averages about 1.33 pointers, so it's memory-light. Redis's author has said he chose skiplists because they're simpler to implement and debug, and range queries (`ZRANGEBYSCORE`) are just walks along level 1.",
    takeaway:
      "Randomization can replace complex balancing logic with simple code while keeping good expected performance. Skiplists are the classic example: probabilistic levels, top-down search, local relinking.",
  },
  concepts: [
    "skiplists",
    "randomized algorithms",
    "ordered data structures",
    "expected complexity",
  ],
} satisfies Problem;
