import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { buildOpenApiDocument } from "../../scripts/openapi/build-document";

const document = buildOpenApiDocument();
const ROUTES_FOLDER = "src/app/api/v1";

/** Gives each route file as an OpenAPI path, for example /consultations/{id}. */
function routePaths(): string[] {
  return readdirSync(ROUTES_FOLDER, { recursive: true, encoding: "utf8" })
    .filter((file) => file.endsWith("route.ts"))
    .map((file) => `/${file.replace(/\/?route\.ts$/, "")}`)
    .map((path) => path.replace(/\[(\w+)\]/g, "{$1}"))
    .sort();
}

describe("OpenAPI document", () => {
  it("is up to date. Run npm run docs:api if this fails", () => {
    const saved = JSON.parse(readFileSync("docs/openapi.json", "utf8"));
    expect(saved).toEqual(JSON.parse(JSON.stringify(document)));
  });

  it("has each API route", () => {
    expect(Object.keys(document.paths).sort()).toEqual(routePaths());
  });

  it("has each HTTP method that each route exports", () => {
    for (const path of routePaths()) {
      const file = readFileSync(
        `${ROUTES_FOLDER}${path.replace(/\{(\w+)\}/g, "[$1]")}/route.ts`,
        "utf8",
      );
      const methods = [...file.matchAll(/export const (GET|POST|PATCH)\b/g)];
      const documented = Object.keys(
        document.paths[path as keyof typeof document.paths],
      );
      methods.forEach(([, method]) =>
        expect(documented).toContain(method.toLowerCase()),
      );
    }
  });
});
