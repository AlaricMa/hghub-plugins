import type { HostApi, ImageRef, Plugin, PluginMeta } from "../../types/protocol";
import pluginJson from "../../classifys/all.classify.json" with { type: "json" };
import createRequest from "../../utils/request";
import * as proxy from "./huangguo.proxy";

interface ApiResponse<T> {
    status: number;
    msg: string;
    data: T;
}

interface VideoRow {
    video_id: number;
    cate_name: string;
    cover: string;
    title: string;
    tags: string[];
    episode_count: number;
    is_finished: boolean;
    score: number;
}

type VideoList = VideoRow[] | { items: VideoRow[] };

const pluginId = "huangguo.plugin";
const entry = pluginJson.plugins.find((plugin) => plugin.id === pluginId);
if (!entry) {
    throw new Error(`all.classify.json 中找不到插件配置：${pluginId}`);
}

const { id, name, description, version } = entry;
export const meta = { id, name, description, version, protocol: 1 } satisfies PluginMeta;

export default function (hg: HostApi): Plugin {
    const { baseURL, RECOMMENDED_RANK, HOT_RANK, POTENTIAL_RANK } = proxy;
    const request = createRequest(hg, { baseURL, responseType: "json" });

    function coverRef(url: unknown): ImageRef | undefined {
        if (typeof url !== "string" || !url.trim()) return undefined;
        if (!/^https?:\/\/pic\./i.test(url)) return url;
        return {
            url,
            transform: {
                type: "aes-cbc",
                key: "ZjVkOTY1ZGY3NTMzNjI3MA==",
                iv: "OTdiNjAzOTRhYmMyZmJlMQ==",
                padding: "none",
            },
        };
    }

    return {
        catalog: {
            async getCategories() {
                return [
                    { id: "rank:hot", label: "热播榜" },
                    { id: "rank:recommended", label: "推荐榜" },
                    { id: "rank:trend", label: "趋势榜" },
                    { id: "classify:shortDrama", label: "短剧" },
                    { id: "classify:comicDrama", label: "漫剧" },
                ];
            },
            async list(params, ctx) {
                hg.log.info("catalog-list-params：", params);
                hg.log.info("catalog-list-ctx：", ctx);
                if (params.categoryId.includes("rank:")) {
                    let path = "";
                    if (params.categoryId === "rank:hot") {
                        path = HOT_RANK;
                    } else if (params.categoryId === "rank:recommended") {
                        path = RECOMMENDED_RANK;
                    } else if (params.categoryId === "rank:trend") {
                        path = POTENTIAL_RANK;
                    }
                    const response = await request.get<ApiResponse<VideoList>>(path);
                    if (!response.ok) {
                        throw new hg.PluginError("UPSTREAM_ERROR", "读取热播榜失败，HTTP " + response.status);
                    }
                    if (response.data.status === 0) {
                        throw new hg.PluginError("UPSTREAM_ERROR", response.data.msg || "读取热播榜失败");
                    }
                    const list = response.data.data;
                    const rows = Array.isArray(list) ? list : list.items;

                    return {
                        items: rows.map((item) => ({
                            id: item.video_id.toString(),
                            cover: coverRef(item.cover),
                            title: item.title,
                            episodeCount: item.episode_count,
                            status: item.is_finished ? "finished" : "ongoing",
                            type: item.cate_name === "短剧" ? "short" : "anime",
                            score: item.score,
                        })),
                    };
                }
                return {
                    items: [{ id: "1212", title: "1212", type: "short" }],
                };
            },
        },
        media: {
            async getDetail() {
                throw new hg.PluginError("UNSUPPORTED", "当前测试版本仅展示分类列表");
            },
            async resolvePlayback() {
                throw new hg.PluginError("UNSUPPORTED", "当前测试版本暂未接入播放");
            },
        },
    };
}
