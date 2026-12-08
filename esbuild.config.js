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
const validDomainLabel = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/i;
for (const [file, output] of Object.entries(result.metafile.outputs)) {
    if (!output.entryPoint) continue;
    const { proxyRules = [] } = await import(pathToFileURL(file).href);
    if (!Array.isArray(proxyRules)) throw new Error(`${output.entryPoint}: proxyRules must be an array`);
    for (const [index, rule] of proxyRules.entries()) {
        const location = `${output.entryPoint}: proxyRules[${index}]`;
        if (rule === null || typeof rule !== "object" || Array.isArray(rule)) {
            throw new Error(`${location} must be an object`);
        }
        const { type, value } = rule;
        const values = rulesByType.get(type);
        if (!values) throw new Error(`${location}: unsupported rule type`);
        if (typeof value !== "string") throw new Error(`${location}: value must be a string`);
        if (type.startsWith("IP-")) {
            const match = /^([^/]+)\/(\d+)$/.exec(value);
            const ipv6 = type === "IP-CIDR6";
            if (!match || isIP(match[1]) !== (ipv6 ? 6 : 4) || Number(match[2]) > (ipv6 ? 128 : 32)) {
                throw new Error(`${location}: invalid ${type} value ${value}`);
            }
        } else if (value.length > 253 || !value.split(".").every((label) => validDomainLabel.test(label))) {
            throw new Error(`${location}: invalid domain ${value}`);
        }
        values.add(value.toLowerCase());
    }
}

const clashCounts = [];
const quantumultCounts = [];
const clashPayload = [];
const quantumultRules = [];
for (const [type, values] of rulesByType) {
    if (values.size > 0) {
        clashCounts.push(`# ${type}: ${values.size}`);
        quantumultCounts.push(`# ${quantumultTypes[type]}: ${values.size}`);
    }
    for (const value of [...values].sort()) {
        clashPayload.push(`  - ${type},${value}`);
        quantumultRules.push(`${quantumultTypes[type]},${value}`);
    }
}
const clashBody = [
    ...clashCounts,
    `# TOTAL: ${clashPayload.length}`,
    clashPayload.length ? "payload:" : "payload: []",
    ...clashPayload,
];
const updated = new Date().toLocaleString("sv-SE", { timeZone: "Asia/Shanghai" });
mkdirSync("dist/rules", { recursive: true });
const header = [
    "# NAME: HgHub",
    "# AUTHOR: AlaricMa",
    "# REPO: https://github.com/AlaricMa/hghub-plugins",
    `# UPDATED: ${updated}`,
];
writeFileSync(
    "dist/rules/HgHub.list",
    [...header, ...quantumultCounts, `# TOTAL: ${quantumultRules.length}`, ...quantumultRules, ""].join("\n"),
);
writeFileSync("dist/rules/HgHub.yaml", [...header, ...clashBody, ""].join("\n"));
