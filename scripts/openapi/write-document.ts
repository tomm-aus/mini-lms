import { writeFileSync } from "node:fs";
import { buildOpenApiDocument } from "./build-document";

const DOCUMENT_PATH = "docs/openapi.json";

writeFileSync(
  DOCUMENT_PATH,
  `${JSON.stringify(buildOpenApiDocument(), null, 2)}\n`,
);
console.error(`Wrote ${DOCUMENT_PATH}`);
