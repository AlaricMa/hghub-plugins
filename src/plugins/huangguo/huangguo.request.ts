import type { HostApi } from "../../types/protocol.d.ts";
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
