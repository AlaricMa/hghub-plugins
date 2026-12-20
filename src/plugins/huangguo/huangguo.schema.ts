import { z } from "zod";

export const videoItemSchema = z.object({
    id: z.union([z.string(), z.number()]).pipe(z.coerce.string()),
    title: z.string(),
});

export type VideoItemSchema = z.infer<typeof videoItemSchema>;

export const apiResponseSchema = z.object({
    status: z.number(),
    msg: z.string(),
    data: z.unknown(),
});

export const videoPlayDataSchema = z.array(videoItemSchema);
