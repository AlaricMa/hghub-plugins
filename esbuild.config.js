import { buildPlugins } from "./scripts/build-plugins.js";
import { writeManifest } from "./scripts/write-manifest.js";
import { writeProxyRules } from "./scripts/write-proxy-rules.js";

const { metafile } = await buildPlugins();
await writeManifest(metafile);
await writeProxyRules();
