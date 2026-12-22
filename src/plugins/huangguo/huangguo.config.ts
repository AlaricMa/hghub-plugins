import type { PluginMeta } from "../../types/protocol.d.ts";
import { baseURL } from "./huangguo.constants.ts";

export const pluginMeta = {
    id: "huangguo.plugin",
    name: "黄果短剧",
    version: "1.0.0",
    description: "黄果短剧内容源，支持分类浏览、分页、查看作品详情和分集，以及 HLS 播放",
    protocol: 1,
    mature: true,
} satisfies PluginMeta;

export const proxyRules = [{ type: "DOMAIN-SUFFIX", value: new URL(baseURL).hostname }] as const;

export const releaseEnabled = true;
