import { globSync, writeFileSync } from "node:fs";
import { posix } from "node:path";
import { pathToFileURL } from "node:url";

export async function writeManifest(metafile) {
    const plugins = [];
    const outputsByEntry = new Map(Object.entries(metafile.outputs).map(([output, info]) => [info.entryPoint, output]));
    for (const file of globSync("src/plugins/**/*.meta.ts").sort()) {
        const entry = file.replaceAll("\\", "/").replace(/\.meta\.ts$/, ".plugin.ts");
        const output = outputsByEntry.get(entry);
        if (!output) throw new Error(`${file}: missing plugin entry ${entry}`);
        const url = `./${posix.relative("dist", output).split("/").map(encodeURIComponent).join("/")}`;
        const { manifestInfo } = await import(pathToFileURL(file).href);
        const { id, name, version, description } = manifestInfo;
        plugins.push({ id, name, version, description, url });
    }
    const manifest = {
        name: "hghub-plugins",
        description: "hghub 1.0 单文件源合集，相对路径以本列表 URL 为基准",
        plugins,
    };
    writeFileSync("dist/all.manifest.json", JSON.stringify(manifest, null, 4) + "\n");
}
