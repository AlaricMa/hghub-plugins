import type { MediaItem } from "../types/protocol.d.ts";

export function coverRef(src: string | null | undefined, baseURL: string): MediaItem["cover"] {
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
