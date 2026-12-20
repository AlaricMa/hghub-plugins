import type { HostApi, MediaItem, Page, PageParams } from "../../types/protocol.d.ts";
import createRequest, { type RequestClient } from "../../utils/request.util.ts";
import { apiResponseSchema, videoPlayDataSchema } from "./huangguo.schema.ts";

const baseURL = "https://huangguoai.com";

export class HttpClient {
    private request: RequestClient;
    private hg: HostApi;
    constructor(hg: HostApi) {
        this.request = createRequest(hg, { baseURL });
        this.hg = hg;
    }

    async videoPlay(videoId: string, episodeId: string) {
        const { data } = await this.request.get<unknown>(`/api/videos/${videoId}/episodes/${episodeId}/playback`, {
            responseType: "json",
        });
        const response = apiResponseSchema.safeParse(data);
        if (!response.success) {
            throw new this.hg.PluginError("UPSTREAM_CHANGED", "播放接口响应格式异常");
        }
        if (response.data.status !== 1) {
            throw new this.hg.PluginError("UPSTREAM_ERROR", response.data.msg || "获取播放信息失败");
        }

        const result = videoPlayDataSchema.safeParse(response.data.data);
        if (!result.success) {
            throw new this.hg.PluginError("UPSTREAM_CHANGED", "播放数据格式异常");
        }
        return result.data;
    }

    async plateList(
        plate: "original" | "recommend" | "newest",
        { cursor = "1" }: PageParams,
    ): Promise<Page<MediaItem>> {
        const response = await this.request.get(`/${plate}/${cursor}`, {
            responseType: "text",
        });

        if (!response.ok) {
            throw new this.hg.PluginError("UPSTREAM_ERROR", `读取页面失败，HTTP ${response.status.toString()}`);
        }

        const doc = this.hg.html.parse(response.data);

        const items = doc.select(".hg-drama-card").flatMap((video) => {
            const id = video.attr("data-track-item-id");
            const title = video.attr("data-track-item-name");
            return id && title ? [{ id, title }] : [];
        });
        const totalPages = Number(doc.select(".hg-pager__page").at(-1)?.text() ?? "1");
        const page = Number(cursor);
        const next = page < totalPages ? String(page + 1) : null;

        return { items, next };
    }
}

// export const EPISODE_PLAYBACK = "/api/videos/:videoId/episodes/:episodeId/playback";
// export const RECOMMENDED_RANK = "/api/ranks/recommend";
// export const HOT_RANK = "/api/ranks/hot";
// export const POTENTIAL_RANK = "/api/ranks/potential";
// export const TAG_GROUP = "/api/tags";
// export const VIDEOS_BY_TAG = "/api/videos/tag/:tag";
// export const VIDEO_DETAIL = "/api/videos/:videoId";
// export const VIDEO_LIST = "/api/videos";
// export const SEARCH = "/api/search";

export default baseURL;
