// ESLint flat config for the whole monorepo.
// Enforces the security bans from design/17_security.md and the import
// boundaries from design/16_project_structure.md.
import js from "@eslint/js";
import reactHooks from "eslint-plugin-react-hooks";
import globals from "globals";
import tseslint from "typescript-eslint";

const bannedSyntax = [
  {
    selector: "JSXAttribute[name.name='dangerouslySetInnerHTML']",
    message: "dangerouslySetInnerHTML is banned (design/17_security.md).",
  },
  {
    selector: "MemberExpression[property.name='innerHTML']",
    message: "innerHTML is banned (design/17_security.md).",
  },
  {
    selector: "MemberExpression[object.name='document'][property.name='write']",
    message: "document.write is banned (design/17_security.md).",
  },
];

export default tseslint.config(
  {
    ignores: ["**/dist/**", "**/node_modules/**", "**/coverage/**", "data/**"],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    files: ["**/*.{ts,tsx,mjs}"],
    languageOptions: {
      globals: { ...globals.node, ...globals.browser },
    },
    rules: {
      "no-eval": "error",
      "no-implied-eval": "error",
      "no-new-func": "error",
      "no-restricted-syntax": ["error", ...bannedSyntax],
    },
  },
  {
    files: ["**/*.tsx"],
    plugins: { "react-hooks": reactHooks },
    rules: {
      ...reactHooks.configs.recommended.rules,
    },
  },
  // Import boundaries (design/16_project_structure.md, "Dependency rules").
  {
    files: ["backend/**/*.ts"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: ["@quiz/ui", "@quiz/ui/*", "**/frontend-*/**"],
              message: "backend may not import ui or frontend code.",
            },
          ],
        },
      ],
    },
  },
  {
    files: ["frontend-*/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: ["@quiz/backend", "@quiz/backend/*", "**/backend/**"],
              message: "frontends may not import backend code.",
            },
          ],
        },
      ],
    },
  },
  // Ant Design is allowed only in the editor's molecules and organisms
  // (design/07_frontend_structure.md, plan 006).
  {
    files: ["frontend-content-editor/src/**/*.{ts,tsx}"],
    ignores: [
      "frontend-content-editor/src/components/molecules/**",
      "frontend-content-editor/src/components/organisms/**",
    ],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: ["@quiz/backend", "@quiz/backend/*", "**/backend/**"],
              message: "frontends may not import backend code.",
            },
            {
              group: ["antd", "antd/*", "@ant-design/*"],
              message:
                "antd is used only in components/molecules and components/organisms (design/07_frontend_structure.md).",
            },
          ],
        },
      ],
    },
  },
  {
    files: ["ui/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: [
                "@quiz/shared",
                "@quiz/shared/*",
                "@quiz/backend",
                "**/backend/**",
                "**/frontend-*/**",
              ],
              message: "ui may only depend on data and its own files.",
            },
          ],
        },
      ],
    },
  },
  {
    files: ["shared/**/*.ts"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: [
                "@quiz/ui",
                "@quiz/ui/*",
                "@quiz/backend",
                "**/backend/**",
                "**/frontend-*/**",
              ],
              message: "shared must not depend on other packages or apps.",
            },
          ],
        },
      ],
    },
  },
);
