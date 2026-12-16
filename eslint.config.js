import { defineConfig, globalIgnores } from "eslint/config";
import globals from "globals";
import javascriptLint from "@eslint/js";
import typescriptLint from "typescript-eslint";
import prettierPlugin from "eslint-plugin-prettier/recommended";

export default defineConfig([
    globalIgnores(["dist/**", "coverage/**", "node_modules/**"]),
    {
        files: ["**/*.js"],
        extends: [javascriptLint.configs.recommended],
        languageOptions: {
            globals: globals.node,
        },
    },
    {
        files: ["src/**/*.ts"],
        extends: [
            javascriptLint.configs.recommended,
            typescriptLint.configs.stylisticTypeChecked,
            typescriptLint.configs.strictTypeChecked,
        ],
        languageOptions: {
            parserOptions: {
                projectService: true,
                tsconfigRootDir: import.meta.dirname,
            },
        },
    },
    prettierPlugin,
]);
