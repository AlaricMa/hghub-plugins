import { cpSync } from "node:fs";
import { build } from "esbuild";

await build({
    entryPoints: ["src/plugins/*.plugin.ts"],
    outdir: "dist/plugins",
    bundle: true,
    minify: true,
    format: "esm",
    platform: "browser",
    target: "es2020",
    logLevel: "info",
});

cpSync("src/classifys", "dist", { recursive: true });
