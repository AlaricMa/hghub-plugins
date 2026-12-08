import { cpSync, mkdirSync, writeFileSync } from "node:fs";
import { isIP } from "node:net";
import { pathToFileURL } from "node:url";
import { build } from "esbuild";

const result = await build({
    entryPoints: ["src/plugins/*.plugin.ts"],
    outdir: "dist/plugins",
    bundle: true,
    minify: true,
    format: "esm",
    platform: "browser",
    target: "es2020",
    logLevel: "info",
    metafile: true,
});

cpSync("src/classifys", "dist", { recursive: true });

const quantumultTypes = {
    DOMAIN: "HOST",
    "DOMAIN-SUFFIX": "HOST-SUFFIX",
    "IP-CIDR": "IP-CIDR",
    "IP-CIDR6": "IP6-CIDR",
};
const rulesByType = new Map(Object.keys(quantumultTypes).map((type) => [type, new Set()]));
for (const [file, output] of Object.entries(result.metafile.outputs)) {
    if (!output.entryPoint) continue;
    const { proxyRules = [] } = await import(pathToFileURL(file).href);
    if (!Array.isArray(proxyRules)) throw new Error(`${file}: proxyRules must be an array`);
    for (const { type, value } of proxyRules) {
        const values = rulesByType.get(type);
        if (!values || typeof value !== "string") throw new Error(`${file}: invalid proxy rule`);
        if (type.startsWith("IP-")) {
            const match = /^([^/]+)\/(\d+)$/.exec(value);
            const ipv6 = type === "IP-CIDR6";
            if (!match || isIP(match[1]) !== (ipv6 ? 6 : 4) || Number(match[2]) > (ipv6 ? 128 : 32)) {
                throw new Error(`${file}: invalid ${type} value ${value}`);
            }
        } else if (!/^[a-z0-9-]+(?:\.[a-z0-9-]+)*$/i.test(value)) {
            throw new Error(`${file}: invalid domain ${value}`);
        }
        values.add(value.toLowerCase());
    }
}

const counts = [];
const quantumultCounts = [];
const payload = [];
const quantumultRules = [];
for (const [type, values] of rulesByType) {
    if (values.size > 0) {
        counts.push(`# ${type}: ${values.size}`);
        quantumultCounts.push(`# ${quantumultTypes[type]}: ${values.size}`);
    }
    for (const value of [...values].sort()) {
        payload.push(`  - ${type},${value}`);
        quantumultRules.push(`${quantumultTypes[type]},${value}`);
    }
}
const body = [...counts, `# TOTAL: ${payload.length}`, payload.length ? "payload:" : "payload: []", ...payload].join(
    "\n",
);
const destination = "dist/rules/hghub-plugins.yaml";
const updated = new Date().toLocaleString("sv-SE", { timeZone: "Asia/Shanghai" });
mkdirSync("dist/rules", { recursive: true });
const header = [
    "# NAME: hghubPlugins",
    "# AUTHOR: AlaricMa",
    "# REPO: https://github.com/AlaricMa/hghub-plugins",
    `# UPDATED: ${updated}`,
];
writeFileSync(
    "dist/rules/hghub-plugins.list",
    [...header, ...quantumultCounts, `# TOTAL: ${quantumultRules.length}`, ...quantumultRules, ""].join("\n"),
);
writeFileSync(destination, [...header, body, ""].join("\n"));
