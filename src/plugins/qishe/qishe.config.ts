import type { PluginMeta } from "../../types/protocol.d.ts";
import { baseURL } from "./qishe.constants.ts";

export const pluginMeta = {
    id: "qishe.plugin",
    name: "妻社论坛",
    version: "1.0.0",
    description: "妻社论坛内容源（开发中）",
    protocol: 1,
} satisfies PluginMeta;

export const proxyRules = baseURL ? [{ type: "DOMAIN-SUFFIX", value: new URL(baseURL).hostname } as const] : [];

export const releaseEnabled = false;
