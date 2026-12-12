import { build } from "esbuild";

export async function buildPlugins() {
    return build({
        metafile: true,
        entryPoints: ["src/plugins/**/*.plugin.ts"],
        outdir: "dist/plugins",
        entryNames: "[name]",
        bundle: true,
        minify: true,
        format: "esm",
        platform: "browser",
        target: "es2020",
        logLevel: "info",
    });
}
