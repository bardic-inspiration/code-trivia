import type { Problem } from "../../types.ts";

export default {
  id: "docker-layer-cache",
  difficulty: 3,
  language: "dockerfile",
  project: { name: "Excalidraw", license: "MIT" },
  context:
    "A collaborative whiteboard web app. This file builds the container image it's deployed with.",
  source: {
    repo: "excalidraw/excalidraw",
    commit: "ddb75850573f6fef9a0786ced32ae63ab913f0e0",
    ref: "v0.17.0",
    path: "Dockerfile",
    lines: [[1, 17]],
  },
  questions: {
    what: {
      answer:
        "Builds the app with Node, then serves the resulting static files from an nginx image.",
      distractors: [
        "Runs the app's Node.js server behind an nginx reverse proxy in one container.",
        "Produces two separate images: a development image with Node and a production image with nginx.",
        "Installs nginx inside the Node image so a single process can serve the app.",
      ],
    },
    how: {
      prompt: "How does the final image get the app's files?",
      answer:
        "`COPY --from=build` copies just the build output out of the first stage, which is then thrown away.",
      distractors: [
        "Both stages are stacked into one image, with nginx installed on top of Node.",
        "nginx fetches the built files from the Node stage over the internal Docker network each time it starts.",
        "The `build` stage writes its output to a named volume that the nginx stage mounts when the container starts.",
      ],
    },
    why: {
      prompt: "Why copy `package.json` and `yarn.lock` and install *before* `COPY . .`?",
      answer:
        "Docker caches each step, so dependencies are reinstalled only when those two files change.",
      distractors: [
        "Yarn refuses to install packages when the project's source files are already present in the directory.",
        "It keeps `node_modules` out of the final image, because files copied before `COPY . .` are excluded from it.",
        "So the `NODE_ENV=production` setting applies during the install step.",
      ],
    },
  },
  explanation: {
    what: "This is a multi-stage build. Stage one (`node:18`, named `build`) installs dependencies and compiles the front end into static files. Stage two starts fresh from a small `nginx` image and copies in only those files. The `HEALTHCHECK` lets Docker mark the container unhealthy if nginx stops answering.",
    how: "Each `FROM` starts a new stage with its own filesystem. `COPY --from=build /opt/node_app/build …` reaches into the earlier stage and takes one directory. Nothing else from stage one (Node itself, `node_modules`, the source, yarn's cache) ends up in the shipped image, which is just nginx plus static files. The first stage only exists during the build.",
    why: "Every instruction produces a cached layer, and a layer is reused only if the instruction and its inputs haven't changed since the last build. A `COPY` invalidates the cache when any copied file changes, and so does every step after it. Copying only the manifest and lockfile first means the slow `yarn` install is skipped on rebuilds where only source code changed. `COPY . .` comes after, so editing a component only reruns the build step. Note also that `ARG NODE_ENV=production` is declared *after* the install: the install doesn't see it, so dev dependencies needed for building get installed, and changing the arg doesn't bust the install cache. Separately, the multi-stage split is what keeps `node_modules` out of the final image.",
    takeaway:
      "Order Dockerfile steps from least to most frequently changing so expensive steps stay cached, and use multi-stage builds to ship only what runs in production.",
  },
  concepts: ["build caching", "multi-stage builds", "containers", "build reproducibility"],
} satisfies Problem;
