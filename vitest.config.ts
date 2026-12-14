import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

const alias = {
  "@": fileURLToPath(new URL("./src", import.meta.url)),
  // This package throws outside a Next.js server, which would stop server code
  // being tested. It ships this empty file for tools like ours.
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
