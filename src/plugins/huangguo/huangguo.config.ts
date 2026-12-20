import type { PluginMeta } from "../../types/protocol.d.ts";

export const pluginMeta = {
    id: "huangguo.plugin",
    name: "黄果短剧",
    version: "1.0.0",
    description: "黄果短剧内容源，支持按题材分组筛选标签、分页浏览作品、关键词搜索、查看作品详情和分集，以及 HLS 播放",
    protocol: 1,
} satisfies PluginMeta;

export const releaseEnabled = true;

const hostname = "huangguoai.com";
export const baseURL = `https://${hostname}`;

export const endpoints = {
    episodePlayback: (videoId: string, episodeId: string) => `/api/videos/${videoId}/episodes/${episodeId}/playback`,
    recommendedRank: "/api/ranks/recommend",
    hotRank: "/api/ranks/hot",
    potentialRank: "/api/ranks/potential",
    tagGroup: "/api/tags",
    videosByTag: (tag: string) => `/api/videos/tag/${tag}`,
    videoDetail: (videoId: string) => `/api/videos/${videoId}`,
    videoList: "/api/videos",
    search: "/api/search",
} as const;

export const proxyRules = [{ type: "DOMAIN-SUFFIX", value: hostname }] as const;
