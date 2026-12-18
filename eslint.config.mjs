import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const noDeepRelative = {
  regex: "^\\.\\./\\.\\./",
  message: "Use the @/ alias instead of climbing folders.",
};

const noBackendOutsideDataLayer = {
  group: ["@/utils/db", "@/utils/db/*", "@/utils/tmdb/*", "@/utils/auth/neonServer"],
  message: "Only app/utils/ may talk to the database, TMDB or the auth server. Add a function in app/utils/data/ and call it.",
};

// Colours come from the theme in app/globals.css, so the whole site matches.
const offTheme = [
  { pattern: "(^|\\s)(bg|border)-white($|\\s)", message: "No pure white fills or borders: use bg-solid or border-solid (hover:bg-white is fine)." },
  { pattern: "-(blue|sky|indigo)-[0-9]", message: "Use the accent colour (text-accent, bg-accent) instead of a blue shade." },
].flatMap(({ pattern, message }) => [
  { selector: `Literal[value=/${pattern}/]`, message },
  { selector: `TemplateElement[value.raw=/${pattern}/]`, message },
]);

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    files: ["**/*.ts", "**/*.tsx"],
    languageOptions: {
      parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname },
    },
    rules: {
      // Untyped data must not spread.
      "@typescript-eslint/no-unsafe-argument": "error",
      "@typescript-eslint/no-unsafe-assignment": "error",
      "@typescript-eslint/no-unsafe-call": "error",
      "@typescript-eslint/no-unsafe-member-access": "error",
      "@typescript-eslint/no-unsafe-return": "error",
      "@typescript-eslint/no-unsafe-type-assertion": "error",
      "@typescript-eslint/no-non-null-assertion": "error",
      "@typescript-eslint/no-unnecessary-condition": "error",
      // Failures must be handled.
      "@typescript-eslint/no-floating-promises": "error",
      "@typescript-eslint/no-misused-promises": "error",
      "no-alert": "error",
      "no-restricted-syntax": ["error", ...offTheme],
      // Structure and accessibility.
      "no-restricted-imports": ["error", { patterns: [noDeepRelative, noBackendOutsideDataLayer] }],
      "max-lines": ["error", { max: 200, skipBlankLines: true, skipComments: true }],
      "jsx-a11y/control-has-associated-label": "error",
    },
  },
  {
    // Route handlers and the proxy may use the server modules directly.
    files: ["app/utils/**", "app/api/**", "proxy.ts"],
    rules: { "no-restricted-imports": ["error", { patterns: [noDeepRelative] }] },
  },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
  ]),
]);

export default eslintConfig;
