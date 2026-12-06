import { defineConfig } from "eslint/config";
import javascriptLint from "@eslint/js";
import prettierPlugin from "eslint-plugin-prettier/recommended";

export default defineConfig([
    {
        files: ["**/*.js"],
        plugins: {
            javascriptLint,
        },
        extends: ["javascriptLint/recommended"],
    },
    prettierPlugin,
]);
