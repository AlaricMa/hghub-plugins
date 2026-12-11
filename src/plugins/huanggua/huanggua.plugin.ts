import type { HostApi, PluginMeta, Plugin, MediaItem } from "../../types/protocol";
import pluginJson from "../../classifys/all.classify.json" with { type: "json" };
import createRequest from "../../utils/request";
import * as proxy from "./huanggua.proxy";
import { VIDEO_INFO } from "./huanggua.proxy";

const pluginId = "huanggua.plugin";
const entry = pluginJson.plugins.find((plugin) => plugin.id === pluginId);
if (!entry) {
    throw new Error(`all.classify.json 中找不到插件配置：${pluginId}`);
}

const { id, name, description, version } = entry;
export const meta = { id, name, description, version, protocol: 1 } satisfies PluginMeta;

export default function (hg: HostApi): Plugin {
    const { baseURL, HOT_RANK, RECOMMEND_RANK, POTENTIAL_RANK, VIDEO_INFO } = proxy;
    const request = createRequest(hg, { baseURL, responseType: "text" });

    function coverRef(src: string | null | undefined): MediaItem["cover"] {
        if (!src?.trim()) return undefined;
        let url: URL;
        try {
            url = new URL(src.trim(), baseURL);
        } catch {
            return undefined;
        }
        const encrypted = url.hostname.startsWith("pic.") || url.pathname === "/api/media/r2-image";
        if (!encrypted) return url.href;
        return {
            url: url.href,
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
                    { id: "rank:potential", label: "趋势榜" },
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
                        path = RECOMMEND_RANK;
                    } else if (params.categoryId === "rank:potential") {
                        path = POTENTIAL_RANK;
                    }
                    const response = await request.get<string>(path);
                    if (!response.ok) {
                        throw new hg.PluginError("UPSTREAM_ERROR", `读取页面失败，HTTP ${response.status}`);
                    }
                    const doc = hg.html.parse(response.data);
                    const videoGroup = doc.select(".hg-rank-item").map<MediaItem>((node) => {
                        const { "data-track-id": id, "data-track-title": title } = node.attrs();
                        const src = node.first(".hg-rank-item__cover img")?.attr("data-src")?.trim();
                        return { id, title, cover: coverRef(src), type: "short" };
                    });
                    return {
                        items: videoGroup,
                    };
                }
                return {
                    items: [{ id: "1212", title: "1212", type: "short" }],
                };
            },
        },
        media: {
            async getDetail({ id }) {
                const response = await request.get<string>(VIDEO_INFO.replace(":id", id));
                if (!response.ok) {
                    throw new hg.PluginError("UPSTREAM_ERROR", `读取页面失败，HTTP ${response.status}`);
                }
                const doc = hg.html.parse(response.data);
                const h1 = doc.first("h1");
                const byClass = doc.first(".hg-web-play__title");

                hg.log.info("标题节点对比", {
                    h1Html: h1?.outerHtml(),
                    className: h1?.attr("class"),
                    matchedByClass: Boolean(byClass),
                });
                const title = doc.first(".hg-web-play__title")?.text() || "";
                const description = doc.first(".hg-web-play__synopsis-text p")?.text();

                return {
                    id,
                    title,
                    type: "short",
                    description,
                    playlists: [
                        {
                            id: "main",
                            label: "正片",
                            kind: "main",
                            episodes: [
                                { id: "1", index: 1, episodeNumber: 1, label: "第 1 集" },
                                { id: "2", index: 2, episodeNumber: 2, label: "第 2 集" },
                            ],
                        },
                    ],
                };
            },
            async resolvePlayback() {
                throw new hg.PluginError("UNSUPPORTED", "当前测试版本暂未接入播放");
            },
        },
    };
}
