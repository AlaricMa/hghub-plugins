export const baseURL = "https://huangguoai.com";

export const EPISODE_PLAYBACK = "/api/videos/:videoId/episodes/:episodeId/playback";
export const RECOMMENDED_RANK = "/api/ranks/recommend";
export const HOT_RANK = "/api/ranks/hot";
export const POTENTIAL_RANK = "/api/ranks/potential";
export const TAG_GROUP = "/api/tags";
export const VIDEOS_BY_TAG = "/api/videos/tag/:tag";
export const VIDEO_DETAIL = "/api/videos/:videoId";
export const VIDEO_LIST = "/api/videos";
export const SEARCH = "/api/search";

export const proxyRules = [{ type: "DOMAIN-SUFFIX", value: new URL(baseURL).hostname }] as const;
