import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    rules: {
      // Standard Next.js patterns: setMounted hydration guards and
      // calling async fetch functions inside effects are valid.
      "react-hooks/set-state-in-effect": "off",
    },
  },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    // Generated Wrangler build artifacts
    "worker/.wrangler/**",
    // Separate worker projects (not part of Next.js app)
    "worker/src/**",
    "promptpay-gateway/**",
    // Node.js scripts (use CommonJS require, not ES modules)
    "lib/monitoring/**",
  ]),
]);

export default eslintConfig;
