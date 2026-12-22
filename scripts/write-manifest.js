import { writeFileSync } from "node:fs";
import { posix } from "node:path";
import { pathToFileURL } from "node:url";

export async function writeManifest(metafile, bases, outdir) {
    const plugins = [];
    const outputsByEntry = new Map(Object.entries(metafile.outputs).map(([output, info]) => [info.entryPoint, output]));
    for (const base of bases) {
        const file = base + ".config.ts";
        const entry = base + ".plugin.ts";
        const output = outputsByEntry.get(entry);
        if (!output) throw new Error(`${file}: missing plugin entry ${entry}`);
        const url = `./${posix.relative(outdir, output).split("/").map(encodeURIComponent).join("/")}`;
        const { pluginMeta } = await import(pathToFileURL(file).href);
        const { id, name, version, description, mature } = pluginMeta;
        plugins.push({ id, name, version, description, mature, url });
    }
    const manifest = {
        name: "hghub-plugins",
        description: "hghub 1.0 单文件源合集，相对路径以本列表 URL 为基准",
        plugins,
    };
    writeFileSync(`${outdir}/all.manifest.json`, JSON.stringify(manifest, null, 4) + "\n");
}
