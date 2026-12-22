import { baseURL } from "./huangguo.constants.ts";
import { z } from "zod";
import type { MediaDetail } from "../../types/protocol.d.ts";
import { coverRef } from "../../utils/image.util.ts";

const episodeItemSchema = z.object({
    ep_num: z.number(),
    title: z.string().optional(),
});

export const videoDetailSchema = z
    .object({
        id: z.union([z.string().trim().min(1), z.number().int()]).transform(String),
        title: z.string(),
        cover: z
            .string()
            .optional()
            .transform((src) => coverRef(src, baseURL)),
        description: z.string().optional(),
        tags: z.array(z.string()).optional(),
        score: z.number().optional(),
        episode_count: z.number().optional(),
        duration: z.union([z.number(), z.string().regex(/^\d+$/).pipe(z.coerce.number())]).optional(),
        episodes: z.array(episodeItemSchema),
    })
    .transform(({ episode_count, duration, episodes, ...rest }): MediaDetail => ({
        ...rest,
        episodeCount: episode_count,
        durationSec: duration,
        playlists: [
            {
                id: "main",
                episodes: episodes.map((episode, index) => ({
                    id: String(episode.ep_num),
                    index: index + 1,
                    episodeNumber: episode.ep_num,
                    title: episode.title,
                })),
            },
        ],
    }));

export const videoPlaySchema = z.object({
    manifest_method: z.literal("GET"),
    streams: z.object({
        main: z.httpUrl(),
        hevc: z.union([z.httpUrl(), z.literal("")]).nullish(),
    }),
    cdn: z.object({
        m3u8Enabled: z.boolean(),
        authKey: z.string(),
        authValue: z.string(),
        app: z.string(),
    }),
});

export const apiEnvelopeSchema = z.object({
    status: z.number(),
    msg: z.string(),
    data: z.unknown(),
});
