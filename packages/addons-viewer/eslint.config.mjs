import nextTs from "eslint-config-next/typescript";
import prettier from "eslint-config-prettier/flat";
import hooks from "eslint-plugin-react-hooks";

const config = [
  { ignores: ["**/dist/**"] },
  ...nextTs,
  hooks.configs.flat.recommended,
  prettier,
  {
    // A name that opens with _ is one taken out on purpose.
    rules: {
      "@typescript-eslint/no-unused-vars": [
        "warn",
        { argsIgnorePattern: "^_", varsIgnorePattern: "^_" },
      ],
    },
  },
  {
    // The viewer is public and works in any page, so it can't use one
    // framework's own components, or anything of Node's.
    files: ["src/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: ["next", "next/*", "node:*"],
              message: "The viewer runs in any page.",
            },
          ],
        },
      ],
    },
  },
  {
    files: ["src/*.ts"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: ["next", "next/*", "node:*"],
              message: "The viewer runs in any page.",
            },
            {
              group: ["react", "react-dom", "react/*", "@splatlabsgames/ui"],
              message: "The drawing part runs without React.",
            },
          ],
        },
      ],
    },
  },
];

export default config;
