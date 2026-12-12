import baseURL, { HOT_RANK, RECOMMEND_RANK, POTENTIAL_RANK, VIDEO_INFO } from "./huanggua.endpoints.ts";
import type { HostApi, PluginMeta, Plugin, MediaItem } from "../../types/protocol.d.ts";
import createRequest from "../../utils/request.ts";
import { pluginMeta } from "./huanggua.meta.ts";

const { id, name, description, version, protocol } = pluginMeta;
export const meta = { id, name, description, version, protocol } satisfies PluginMeta;

export default function (hg: HostApi): Plugin {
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
                    { id: HOT_RANK, label: "热播榜" },
                    { id: RECOMMEND_RANK, label: "推荐榜" },
                    { id: POTENTIAL_RANK, label: "趋势榜" },
                    { id: "classify:shortDrama", label: "短剧" },
                    { id: "classify:comicDrama", label: "漫剧" },
                ];
            },
            async list(params, ctx) {
                hg.log.info("catalog-list-params：", params);
                hg.log.info("catalog-list-ctx：", ctx);
                if ([HOT_RANK, RECOMMEND_RANK, POTENTIAL_RANK].includes(params.categoryId)) {
                    const response = await request.get<string>(params.categoryId);
                    if (!response.ok) {
                        throw new hg.PluginError("UPSTREAM_ERROR", `读取页面失败，HTTP ${response.status}`);
                    }
                    const doc = hg.html.parse(response.data);
                    const videoGroup = doc.select(".hg-rank-item").map<MediaItem>((node) => {
                        const { "data-track-id": id, "data-track-title": title } = node.attrs();
                        const src = node.first(".hg-rank-item__cover img")?.attr("data-src")?.trim();
                        return { id, title, cover: coverRef(src), type: "short" };
                    });
                    return { items: videoGroup };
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
