import type { PluginMeta } from "../../types/protocol.d.ts";

export const pluginMeta = {
    id: "huanggua.plugin",
    name: "黄瓜短剧",
    version: "1.0.0",
    description: "黄瓜短剧内容源，支持按题材分组筛选标签、分页浏览作品、关键词搜索、查看作品详情和分集，以及 HLS 播放",
    protocol: 1,
} satisfies PluginMeta;

export const releaseEnabled = false;

const hostname = "hgaihub.com";
export const baseURL = `https://${hostname}`;

export const endpoints = {
    hotRank: "/ranks/hot",
    recommendRank: "/ranks/recommend",
    potentialRank: "/ranks/potential",
    videoPlay: (videoId: string) => `/api/videos/${videoId}/play`,
    videoInfo: (videoId: string) => `/api/videos/${videoId}`,
} as const;

export const proxyRules = [{ type: "DOMAIN-SUFFIX", value: hostname }] as const;
