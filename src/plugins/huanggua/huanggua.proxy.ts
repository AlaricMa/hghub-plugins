export const baseURL = "https://hgaihub.com";

export const HOT_RANK = "/ranks/hot";
export const RECOMMEND_RANK = "/ranks/recommend";
export const POTENTIAL_RANK = "/ranks/potential";
export const VIDEO_INFO = "/video/:id";

export const proxyRules = [{ type: "DOMAIN-SUFFIX", value: new URL(baseURL).hostname }] as const;
