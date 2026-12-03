import type { Problem } from "../../types.ts";

export default {
  id: "groupcache-consistent-hash",
  difficulty: 6,
  language: "go",
  project: { name: "groupcache", license: "Apache-2.0" },
  context:
    "A distributed caching library. Every server runs the same code and must agree, without talking to each other, on which peer owns each cache key.",
  source: {
    repo: "golang/groupcache",
    commit: "2c02b8208cf8c02a3e358cb1d9b60950647543fc",
    ref: "master",
    path: "consistenthash/consistenthash.go",
    lines: [
      [28, 33],
      [52, 81],
    ],
  },
  questions: {
    what: {
      prompt: "What does `Get` return?",
      answer:
        "The peer that owns a key: the first point on a hash ring at or after the key's hash.",
      distractors: [
        "The peer with the fewest keys assigned so far, so that load stays balanced across the cluster.",
        "The peer at index `hash(key) % number of peers` in the list that was passed to `Add`.",
        "A random peer, weighted by how many replicas each one was registered with in `Add`.",
      ],
    },
    how: {
      prompt: "How does `Add` give each peer a fair share of the keys?",
      answer:
        'It puts `replicas` points per peer on the ring, hashing `"0"+name`, `"1"+name`, and so on.',
      distractors: [
        "It divides the 32-bit hash space into equal slices and gives each peer one contiguous slice.",
        "It hashes each peer's name once and stores that point twice, once at each end of the ring.",
        "It hands keys to peers in round-robin order as they're first looked up, and remembers each choice.",
      ],
    },
    why: {
      prompt: "Why use a ring instead of `hash(key) % len(peers)`?",
      answer:
        "Adding or removing a peer then moves only the keys near its points; with modulo, most keys move.",
      distractors: [
        "Modulo is too slow to compute on every lookup, while a binary search over sorted points is constant time.",
        "The ring guarantees exactly equal numbers of keys per peer, which modulo can't do when keys are uneven.",
        "With modulo, two different keys could map to the same peer, which the ring makes impossible.",
      ],
    },
  },
  explanation: {
    what: "Picture the hash space as a circle. Each peer owns several points on it. A key hashes to some position, and its owner is the first peer point clockwise from there. Every server computes the same answer from the same peer list, so they agree on who owns `user:42` without any coordination.",
    how: "`Add` hashes `strconv.Itoa(i) + key` for `i` from 0 to `replicas - 1`. These are **virtual nodes**: many points per peer, so each peer owns many small arcs instead of one big, unevenly sized one. The points go into `keys`, which is kept sorted, and `hashMap` maps each point back to its peer. `Get` hashes the key and binary-searches (`sort.Search`) for the first point at or above it. If there's none, it wraps around to index 0: that's what makes it a ring. One subtlety: if two points ever collide, the later peer silently wins that point in `hashMap`.",
    why: "With `hash(key) % N`, changing `N` from 4 to 5 changes the owner of about 80% of keys, and for a cache that means a sudden storm of misses hitting the backing store. On a ring, a new peer's points split existing arcs, and only the keys on those slices change owner: roughly `1/N` of them. Removing a peer hands its arcs to its neighbours, and nothing else moves. Virtual nodes keep the shares even and spread a departing peer's load across many others instead of one neighbour.",
    takeaway:
      "Consistent hashing maps keys to nodes so that membership changes move only a small fraction of keys. Use many virtual points per node for balance, and binary search over sorted points for lookup.",
  },
  concepts: ["consistent hashing", "distributed systems", "binary search", "load balancing"],
} satisfies Problem;
