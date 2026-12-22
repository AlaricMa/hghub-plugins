import type {
    HostApi,
    MediaItem,
    Page,
    PageParams,
    PlaybackInfo,
    PlaybackParams,
    Stream,
} from "../../types/protocol.d.ts";
import createRequest, { type RequestClient } from "../../utils/request.util.ts";
import { apiEnvelopeSchema, videoPlaySchema, videoDetailSchema } from "./huangguo.schema.ts";
import { coverRef } from "../../utils/image.util.ts";

import { baseURL, type Plate } from "./huangguo.constants.ts";
import type { ZodType } from "zod";

export class HttpClient {
    private request: RequestClient;
    private hg: HostApi;
    constructor(hg: HostApi) {
        this.request = createRequest(hg, { baseURL });
        this.hg = hg;
    }

    private parseData<T>(schema: ZodType<T>, input: unknown, message: string): T {
        const result = schema.safeParse(input);
        if (!result.success) {
            this.hg.log.warn(
                message,
                result.error.issues.map(({ path, code }) => ({ path, code })),
            );
            throw new this.hg.PluginError("UPSTREAM_CHANGED", message);
        }
        return result.data;
    }

    private parseApiResponse<T>(response: unknown, schema: ZodType<T>, name: string): T {
        const { status, msg, data } = this.parseData(apiEnvelopeSchema, response, name + "接口响应格式异常");
        if (status !== 1) {
            throw new this.hg.PluginError("UPSTREAM_ERROR", msg || "获取" + name + "失败");
        }
        return this.parseData(schema, data, name + "数据格式异常");
    }

    async videoPlay({ mediaId, episodeId, codecs }: PlaybackParams): Promise<PlaybackInfo> {
        const response = await this.request.post<unknown>(
            `/api/videos/${encodeURIComponent(mediaId)}/episodes/${encodeURIComponent(episodeId)}/playback`,
            { body: { json: {} }, responseType: "json" },
        );
        const { streams, cdn } = this.parseApiResponse(response.data, videoPlaySchema, "播放");
        const headers =
            cdn.m3u8Enabled && cdn.authKey && cdn.authValue && cdn.app
                ? { [cdn.authKey]: cdn.authValue, "x-cdn-app": cdn.app }
                : undefined;
        const sources: Stream[] = [{ url: streams.main, format: "hls", headers }];
        if (codecs.includes("hevc") && streams.hevc && streams.hevc !== streams.main) {
            sources.unshift({ url: streams.hevc, format: "hls", codec: "hevc", headers });
        }

        return { streams: sources };
    }

    async videoDetail(videoId: string) {
        const response = await this.request.get<unknown>(`/api/videos/${encodeURIComponent(videoId)}`, {
            responseType: "json",
        });

        return this.parseApiResponse(response.data, videoDetailSchema, "视频详情");
    }

    async plateList(plate: Plate, { cursor = "1" }: PageParams): Promise<Page<MediaItem>> {
        const response = await this.request.get(`/${plate}/${cursor}`, {
            responseType: "text",
        });

        const doc = this.hg.html.parse(response.data);
        const items = doc.select(".hg-drama-card").flatMap<MediaItem>((video) => {
            const id = video.attr("data-track-item-id");
            const title = video.attr("data-track-item-name");
            const cover = coverRef(video.first("img[data-src]")?.attr("data-src"), baseURL);
            const tags = video.select(".hg-tag").map((tag) => tag.text());
            const score = parseFloat(video.first(".hg-drama-card__score")?.text() ?? "") || 0;
            const episodeCount = Number(
                video
                    .first(".hg-drama-card__episode")
                    ?.text()
                    .match(/(\d+)\s*集/)?.[1] ?? 0,
            );
            const badge = video
                .select(".hg-drama-card__badge")
                .map((badge) => badge.text())
                .join(" - ");
            return id && title ? [{ id, title, cover, type: "short", tags, score, episodeCount, badge }] : [];
        });
        const href = doc.first('.hg-pager__arrow[rel="next"]')?.attr("href");
        const nextPage = href?.match(/\/(\d+)\/?(?:[?#].*)?$/)?.[1];
        const totalPages = Number(
            doc.first(".hg-pager__jump")?.attr("data-pages") ?? doc.select(".hg-pager__page").at(-1)?.text(),
        );
        const page = Number(cursor);
        const next = nextPage && Number(nextPage) > page ? nextPage : page < totalPages ? String(page + 1) : null;
        return { items, next };
    }
}
