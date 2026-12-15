import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

const alias = {
  "@": fileURLToPath(new URL("./src", import.meta.url)),
  // This package throws an error outside a Next.js server. Thus tests cannot
  // import server code. The package has this empty file for test tools.
  "server-only": fileURLToPath(
    new URL("./node_modules/server-only/empty.js", import.meta.url),
  ),
};

function project(name: string) {
  return {
    resolve: { alias },
    test: {
      name,
      include: [`tests/${name}/**/*.test.ts`],
      testTimeout: 15_000,
    },
  };
}

export default defineConfig({
  test: { projects: [project("unit"), project("db"), project("api")] },
});
