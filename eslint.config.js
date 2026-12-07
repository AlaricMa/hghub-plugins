import { defineConfig } from "eslint/config";
import javascriptLint from "@eslint/js";
import typescriptLint from "typescript-eslint";
import prettierPlugin from "eslint-plugin-prettier/recommended";

export default defineConfig([
    { ignores: ["dist/**"] },
    {
        files: ["**/*.js"],
        extends: [javascriptLint.configs.recommended],
    },
    {
        files: ["src/**/*.ts"],
        extends: [javascriptLint.configs.recommended, typescriptLint.configs.recommended],
    },
    prettierPlugin,
]);
