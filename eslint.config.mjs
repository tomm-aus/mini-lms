import nextVitals from "eslint-config-next/core-web-vitals";
import nextTypescript from "eslint-config-next/typescript";
import prettier from "eslint-config-prettier/flat";
import { defineConfig, globalIgnores } from "eslint/config";

export default defineConfig([
  ...nextVitals,
  ...nextTypescript,
  prettier,
  globalIgnores([
    ".next/**",
    "next-env.d.ts",
    "src/lib/supabase/database.types.ts",
  ]),
  {
    rules: {
      "max-depth": ["error", 2],
      "no-else-return": ["error", { allowElseIf: false }],
      "no-nested-ternary": "error",
    },
  },
  {
    files: ["src/**/*.tsx"],
    // shadcn/ui generates several related components per file.
    ignores: ["src/components/ui/**"],
    rules: { "react/no-multi-comp": "error" },
  },
]);
