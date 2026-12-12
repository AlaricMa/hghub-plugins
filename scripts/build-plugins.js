import { build } from "esbuild";

export async function buildPlugins(bases, outdir) {
    return build({
        metafile: true,
        entryPoints: bases.map((base) => base + ".plugin.ts"),
        outdir: `${outdir}/plugins`,
        entryNames: "[name]",
        bundle: true,
        minify: true,
        format: "esm",
        platform: "browser",
        target: "es2020",
        logLevel: "info",
    });
}
