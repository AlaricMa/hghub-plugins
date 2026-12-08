import type {
    CallContext,
    Episode,
    HostApi,
    ImageRef,
    MediaDetail,
    MediaItem,
    Page,
    Plugin,
    PluginMeta,
    Stream,
} from "../../types/protocol";
import { apiURL, baseURL } from "./huangguo.proxy";

interface ApiResponse<T> {
    status?: number;
    msg?: string;
    data?: T;
}

interface TagGroup {
    id: string | number;
    name: string;
    tags?: { name: string }[];
}

interface VideoRow {
    id?: string | number;
    video_id?: string | number;
    title?: string;
    cover?: string;
    episode_count?: number | string;
    created_at?: number | string;
}

type VideoList =
    | VideoRow[]
    | {
          items?: VideoRow[];
          videos?: VideoRow[];
          list?: VideoRow[];
          pagination?: { pages?: number | string; total?: number | string; size?: number | string };
      };

interface VideoDetail {
    title: string;
    cover?: string;
    description?: string;
    synopsis?: string;
    episodes?: { ep_num?: number | string; title?: string; status?: number }[];
}

type StreamKey = "main" | "hevc" | "preview";
interface Playback {
    streams: Partial<Record<StreamKey, string>>;
    cdn?: { authKey?: string; authValue?: string };
}

export const meta = {
    id: "huangguo.plugin",
    name: "黄果短剧",
    description: "黄果短剧内容源，支持按题材分组筛选标签、分页浏览作品、关键词搜索、查看作品详情和分集，以及 HLS 播放",
    version: "1.0.0",
    protocol: 1,
    mature: true,
} satisfies PluginMeta;

// 获取站点的原始标签分组
async function fetchTagGroups(hg: HostApi, ctx: CallContext) {
    const res = await hg.http.fetch<ApiResponse<{ categories?: TagGroup[] }>>({
        url: apiURL.tags,
        headers: { Accept: "application/json" },
        responseType: "json",
        signal: ctx.signal,
    });
    if (!res.ok) {
        throw new hg.PluginError("UPSTREAM_ERROR", "读取标签失败，HTTP " + res.status);
    }

    const body = res.data;
    if (body && body.status === 0) {
        throw new hg.PluginError("UPSTREAM_ERROR", body.msg || "站点未返回标签");
    }
    const groups = body && body.data && body.data.categories;
    if (!Array.isArray(groups)) {
        throw new hg.PluginError("UPSTREAM_CHANGED", "响应缺少 data.categories 数组");
    }
    return groups;
}

// 获取热播榜原始数据，供首页预览和「查看更多」共用
async function fetchHotRank(hg: HostApi, ctx: CallContext) {
    const res = await hg.http.fetch<ApiResponse<VideoList>>({
        url: apiURL.hotRank,
        headers: { Accept: "application/json" },
        responseType: "json",
        signal: ctx.signal,
    });

    if (!res.ok) {
        throw new hg.PluginError("UPSTREAM_ERROR", "读取热播榜失败，HTTP " + res.status);
    }

    const body = res.data;
    if (body?.status === 0) {
        throw new hg.PluginError("UPSTREAM_ERROR", body.msg || "读取热播榜失败");
    }
    return body?.data;
}

// 获取推荐榜原始数据，供首页预览和「查看更多」共用
async function fetchRecommendRank(hg: HostApi, ctx: CallContext) {
    const res = await hg.http.fetch<ApiResponse<VideoList>>({
        url: apiURL.recommend,
        headers: { Accept: "application/json" },
        responseType: "json",
        signal: ctx.signal,
    });

    if (!res.ok) {
        throw new hg.PluginError("UPSTREAM_ERROR", "读取推荐榜失败，HTTP " + res.status);
    }

    const body = res.data;
    if (body?.status === 0) {
        throw new hg.PluginError("UPSTREAM_ERROR", body.msg || "读取推荐榜失败");
    }
    return body?.data;
}

// 获取飙升榜原始数据，供首页预览和「查看更多」共用
async function fetchPotentialRank(hg: HostApi, ctx: CallContext) {
    const res = await hg.http.fetch<ApiResponse<VideoList>>({
        url: apiURL.potential,
        headers: { Accept: "application/json" },
        responseType: "json",
        signal: ctx.signal,
    });

    if (!res.ok) {
        throw new hg.PluginError("UPSTREAM_ERROR", "读取飙升榜失败，HTTP " + res.status);
    }

    const body = res.data;
    if (body?.status === 0) {
        throw new hg.PluginError("UPSTREAM_ERROR", body.msg || "读取飙升榜失败");
    }
    return body?.data;
}

// 获取标签下的视频列表
async function fetchVideoPage(
    hg: HostApi,
    tagName: string | undefined,
    page: number,
    size: number,
    ctx: CallContext,
    categoryId?: string,
) {
    const res = await hg.http.fetch<ApiResponse<VideoList>>({
        url: apiURL.videoPage(tagName),
        query: categoryId == null ? { page, size } : { page, size, cate_id: categoryId },
        headers: { Accept: "application/json" },
        responseType: "json",
        signal: ctx.signal,
    });
    if (!res.ok) {
        throw new hg.PluginError("UPSTREAM_ERROR", "读取作品失败，HTTP " + res.status);
    }

    const body = res.data;
    if (body && body.status === 0) {
        throw new hg.PluginError("UPSTREAM_ERROR", body.msg || "读取作品失败");
    }
    return body?.data;
}

// 根据作品 ID 获取详情和分集
async function fetchVideoDetail(hg: HostApi, id: string, ctx: CallContext) {
    const res = await hg.http.fetch<ApiResponse<VideoDetail>>({
        url: apiURL.videoDetail(id),
        headers: { Accept: "application/json" },
        responseType: "json",
        signal: ctx.signal,
    });

    if (res.status === 404) {
        throw new hg.PluginError("NOT_FOUND", "作品不存在");
    }
    if (!res.ok) {
        throw new hg.PluginError("UPSTREAM_ERROR", "读取详情失败，HTTP " + res.status);
    }

    const body = res.data;
    if (body?.status === 0) {
        throw new hg.PluginError("UPSTREAM_ERROR", body.msg || "读取详情失败");
    }
    if (!body?.data?.title) {
        throw new hg.PluginError("UPSTREAM_CHANGED", "详情响应缺少作品标题");
    }
    return body.data;
}

// 根据作品 ID 和集号获取播放线路
async function fetchPlayback(hg: HostApi, mediaId: string, episodeId: string, ctx: CallContext) {
    const res = await hg.http.fetch<ApiResponse<Playback>>({
        url: apiURL.playback(mediaId, episodeId),
        method: "POST",
        headers: { Accept: "application/json", Referer: baseURL },
        body: { json: {} },
        responseType: "json",
        signal: ctx.signal,
    });
    if (!res.ok) {
        throw new hg.PluginError("UPSTREAM_ERROR", "获取播放线路失败，HTTP " + res.status);
    }

    const body = res.data;
    if (body?.status === 0) {
        throw new hg.PluginError("UPSTREAM_ERROR", body.msg || "获取播放线路失败");
    }

    const data = body?.data;
    if (!data?.streams || typeof data.streams !== "object") {
        throw new hg.PluginError("UPSTREAM_CHANGED", "播放响应缺少 data.streams");
    }
    return data;
}

// 根据关键词搜索作品
async function fetchSearchPage(hg: HostApi, keyword: string, page: number, size: number, ctx: CallContext) {
    const res = await hg.http.fetch<ApiResponse<VideoList>>({
        url: apiURL.search,
        query: { q: keyword, page, size },
        headers: { Accept: "application/json" },
        responseType: "json",
        signal: ctx.signal,
    });

    if (!res.ok) {
        throw new hg.PluginError("UPSTREAM_ERROR", "搜索失败，HTTP " + res.status);
    }

    const body = res.data;
    if (body?.status === 0) {
        throw new hg.PluginError("UPSTREAM_ERROR", body.msg || "搜索失败");
    }
    return body?.data;
}

// 将作品封面地址转换为 Hghub 可读取的图片引用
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

// 将站点返回的一页作品转换为 Hghub 的分页结果
function toVideoPage(hg: HostApi, data: VideoList | undefined, page: number, size: number): Page<MediaItem> {
    const rows = Array.isArray(data) ? data : [data?.items, data?.videos, data?.list].find(Array.isArray);
    if (!rows) {
        throw new hg.PluginError("UPSTREAM_CHANGED", "响应中找不到作品列表");
    }

    const items = [];
    for (const row of rows) {
        const id = row?.id ?? row?.video_id;
        if (id == null || !row.title) continue;

        const item: MediaItem = {
            id: String(id),
            title: String(row.title),
            type: "short",
        };
        const cover = coverRef(row.cover);
        if (cover) item.cover = cover;

        if (row.episode_count != null && row.episode_count !== "") {
            const count = Number(row.episode_count);
            if (Number.isInteger(count) && count >= 0) {
                item.episodeCount = count;
            }
        }

        if (row.created_at != null && row.created_at !== "") {
            const value = String(row.created_at).trim();
            let timestamp;

            if (/^\d{10}$/.test(value)) {
                timestamp = Number(value) * 1000;
            } else if (/^\d{13}$/.test(value)) {
                timestamp = Number(value);
            } else {
                timestamp = Date.parse(value.replace(" ", "T"));
            }

            if (Number.isFinite(timestamp)) {
                item.publishedAt = timestamp;
                item.year = new Date(timestamp).getFullYear();
            }
        }

        items.push(item);
    }

    const pagination = Array.isArray(data) ? undefined : data?.pagination;
    let hasMore = rows.length >= size;
    if (pagination?.pages != null) {
        hasMore = page < Number(pagination.pages);
    } else if (pagination?.total != null) {
        const pageSize = Number(pagination.size) || size;
        hasMore = page * pageSize < Number(pagination.total);
    }

    return {
        items,
        next: rows.length > 0 && hasMore ? String(page + 1) : null,
    };
}

export default function (hg: HostApi): Plugin {
    return {
        home: {
            async getSections(_, ctx) {
                const size = 6;
                const [hot, recommend, potential, manju, duanju] = await Promise.all([
                    fetchHotRank(hg, ctx),
                    fetchRecommendRank(hg, ctx),
                    fetchPotentialRank(hg, ctx),
                    fetchVideoPage(hg, undefined, 1, size, ctx, "25"),
                    fetchVideoPage(hg, undefined, 1, size, ctx, "24"),
                ]);

                const sections = [
                    { id: "rank:hot", title: "热播榜", layout: "grid", data: hot, more: true },
                    { id: "rank:recommend", title: "推荐榜", layout: "grid", data: recommend, more: true },
                    { id: "rank:potential", title: "飙升榜", layout: "grid", data: potential, more: true },
                    { id: "cate:24", title: "短剧", layout: "grid", data: duanju, more: true },
                    { id: "cate:25", title: "漫剧", layout: "grid", data: manju, more: true },
                ] as const;

                return {
                    items: sections.map(({ id, title, layout, data, more }) => ({
                        id,
                        title,
                        layout,
                        imageAspect: "portrait",
                        items: toVideoPage(hg, data, 1, size).items.slice(0, size),
                        more: more,
                    })),
                    next: null,
                };
            },
            async listSection(params, ctx) {
                const id = params.sectionId;
                const page = Math.max(1, parseInt(params.cursor ?? "", 10) || 1);
                const size = Math.min(50, Math.max(1, parseInt(String(params.limit), 10) || 9));

                if (id === "rank:hot") {
                    const data = await fetchHotRank(hg, ctx);
                    const { items } = toVideoPage(hg, data, 1, size);
                    return { items, next: null };
                }

                if (id === "rank:recommend") {
                    const data = await fetchRecommendRank(hg, ctx);
                    const { items } = toVideoPage(hg, data, 1, size);
                    return { items, next: null };
                }

                if (id === "rank:potential") {
                    const data = await fetchPotentialRank(hg, ctx);
                    const { items } = toVideoPage(hg, data, 1, size);
                    return { items, next: null };
                }

                if (id !== "cate:25" && id !== "cate:24") {
                    return { items: [], next: null };
                }

                const data = await fetchVideoPage(hg, undefined, page, size, ctx, id.slice(5));
                return toVideoPage(hg, data, page, size);
            },
        },
        catalog: {
            async getCategories(_, ctx) {
                const groups = await fetchTagGroups(hg, ctx);
                const categories = [];
                for (const group of groups) {
                    if (!group || group.id == null || !group.name) continue;
                    if (!Array.isArray(group.tags) || group.tags.length === 0) continue;
                    categories.push({
                        id: "group:" + group.id,
                        label: group.name,
                    });
                }
                return categories;
            },
            async getFilters(params, ctx) {
                const groups = await fetchTagGroups(hg, ctx);
                const group = groups.find((item) => item && "group:" + item.id === params.categoryId);
                if (!group || !Array.isArray(group.tags)) {
                    return { filters: [] };
                }

                const options = group.tags
                    .filter((tag) => tag && tag.name)
                    .map((tag) => ({
                        id: tag.name,
                        label: tag.name,
                    }));
                if (options.length === 0) return { filters: [] };
                return {
                    filters: [
                        {
                            id: "tag",
                            label: group.name,
                            multiple: false,
                            options,
                        },
                    ],
                };
            },
            async list(params, ctx) {
                const tagName = params.filters?.tag?.[0];
                const page = Math.max(1, parseInt(params.cursor ?? "", 10) || 1);
                const size = 9;

                if (tagName) {
                    const data = await fetchVideoPage(hg, tagName, page, size, ctx);
                    return toVideoPage(hg, data, page, size);
                }

                const groups = await fetchTagGroups(hg, ctx);
                const group = groups.find((item) => item && "group:" + item.id === params.categoryId);
                if (!group?.name) return { items: [], next: null };

                const data = await fetchSearchPage(hg, group.name, page, size, ctx);
                return toVideoPage(hg, data, page, size);
            },
        },
        search: {
            async search(params, ctx) {
                const keyword = String(params.query ?? "").trim();
                if (!keyword) return { items: [], next: null };

                const page = Math.max(1, parseInt(params.cursor ?? "", 10) || 1);
                const size = 9;
                const data = await fetchSearchPage(hg, keyword, page, size, ctx);
                return toVideoPage(hg, data, page, size);
            },
        },
        media: {
            async getDetail(params, ctx) {
                const id = String(params.id ?? "").trim();
                if (!id) throw new hg.PluginError("INVALID_ARGUMENT", "缺少作品 ID");

                const data = await fetchVideoDetail(hg, id, ctx);
                const rows = Array.isArray(data.episodes) ? data.episodes : [];
                const episodes = [];

                for (const row of rows) {
                    const number = Number(row?.ep_num);
                    if (!Number.isFinite(number) || number <= 0) continue;

                    const episode: Episode & { episodeNumber: number } = {
                        index: 0,
                        id: String(number),
                        episodeNumber: number,
                        label: "第 " + number + " 集",
                    };
                    if (row.title) episode.title = String(row.title);
                    if (row.status === 0) {
                        episode.locked = true;
                        episode.lockReason = "暂不可播";
                    }
                    episodes.push(episode);
                }

                episodes.sort((a, b) => a.episodeNumber - b.episodeNumber);
                episodes.forEach((episode, i) => {
                    episode.index = i + 1;
                });

                const detail: MediaDetail = {
                    id,
                    title: String(data.title),
                    type: "short",
                    playlists: [{ id: "main", label: "正片", kind: "main", episodes }],
                };

                const cover = coverRef(data.cover);
                if (cover) detail.cover = cover;

                const description = data.description || data.synopsis;
                if (description) detail.description = String(description);

                return detail;
            },
            async resolvePlayback(params, ctx) {
                const mediaId = String(params.mediaId ?? "").trim();
                const episodeId = String(params.episodeId ?? "").trim();
                if (!mediaId || !episodeId) {
                    throw new hg.PluginError("INVALID_ARGUMENT", "缺少作品 ID 或集号");
                }

                const data = await fetchPlayback(hg, mediaId, episodeId, ctx);
                const headers: Record<string, string> = { Referer: baseURL };
                if (data.cdn?.authKey && data.cdn?.authValue) {
                    headers[data.cdn.authKey] = data.cdn.authValue;
                }

                const labels = { main: "主线", hevc: "HEVC", preview: "预览" };
                const order: StreamKey[] =
                    params.codecs?.[0] === "hevc" ? ["hevc", "main", "preview"] : ["main", "hevc", "preview"];

                const streams = [];
                const seen = new Set<string>();
                for (const key of order) {
                    const url = data.streams[key];
                    if (typeof url !== "string" || !url || seen.has(url)) continue;
                    seen.add(url);

                    const stream: Stream = { url, kind: "media", format: "hls", label: labels[key], headers };
                    if (key === "hevc") stream.codec = "hevc";
                    streams.push(stream);
                }

                if (streams.length === 0) {
                    throw new hg.PluginError("CONTENT_LOCKED", "该分集暂无可用播放线路");
                }
                return { streams };
            },
        },
    };
}
