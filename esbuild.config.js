import { globSync, mkdirSync, unlinkSync } from "node:fs";
import process from "node:process";
import { pathToFileURL } from "node:url";
import { buildPlugins } from "./scripts/build-plugins.js";
import { writeManifest } from "./scripts/write-manifest.js";
import { writeProxyRules } from "./scripts/write-proxy-rules.js";

const args = process.argv.slice(2);
if (args.length && (args.length !== 1 || !/^--plugins=[\w-]+(?:,[\w-]+)*$/.test(args[0]))) {
    throw new Error("Usage: pnpm build [--plugins=name1,name2]");
}
const requested = args.length ? new Set(args[0].slice("--plugins=".length).split(",")) : null;
const bases = [];
for (const file of globSync("src/plugins/*/*.config.ts").sort()) {
    const base = file.replaceAll("\\", "/").slice(0, -".config.ts".length);
    const name = base.split("/").pop();
    const { releaseEnabled } = await import(pathToFileURL(file).href);
    if (requested ? requested.has(name) : releaseEnabled === true) bases.push(base);
}
if (requested && bases.length !== requested.size) throw new Error(`Unknown plugin in ${args[0]}`);
const outdir = "dist";
mkdirSync(outdir, { recursive: true });
const { metafile } = await buildPlugins(bases, outdir);
await writeManifest(metafile, bases, outdir);
await writeProxyRules(bases, outdir);
const outputs = new Set(Object.keys(metafile.outputs));
for (const file of globSync(`${outdir}/plugins/*.plugin.js`)) {
    if (!outputs.has(file.replaceAll("\\", "/"))) unlinkSync(file);
}
