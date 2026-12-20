import type { ImageRef } from "../types/protocol.d.ts";

export function coverRef(url: unknown): ImageRef | undefined {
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
