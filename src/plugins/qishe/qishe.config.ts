import type { PluginMeta } from "../../types/protocol.d.ts";

export const pluginMeta = {
    id: "qishe.plugin",
    name: "妻社论坛",
    version: "1.0.0",
    description: "妻社论坛内容源，支持按题材分组筛选标签、分页浏览作品、关键词搜索、查看作品详情和分集，以及 HLS 播放",
    protocol: 1,
} satisfies PluginMeta;

export const releaseEnabled = false;
