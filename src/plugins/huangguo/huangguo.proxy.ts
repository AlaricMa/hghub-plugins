const siteDomain = "huangguoai.com";

export const proxyRules = [{ type: "DOMAIN-SUFFIX", value: siteDomain }] as const;

export const baseURL = `https://${siteDomain}`;

export const apiURL = {
    tags: `${baseURL}/api/tags`,
    hotRank: `${baseURL}/api/ranks/hot`,
    videoPage: (tagName?: string) =>
        tagName ? `${baseURL}/api/videos/tag/${encodeURIComponent(tagName)}` : `${baseURL}/api/videos`,
    videoDetail: (id: string) => `${baseURL}/api/videos/${encodeURIComponent(id)}`,
    playback: (mediaId: string, episodeId: string) =>
        `${baseURL}/api/videos/${encodeURIComponent(mediaId)}/episodes/${encodeURIComponent(episodeId)}/playback`,
    search: `${baseURL}/api/search`,
    recommend: `${baseURL}/api/ranks/recommend`,
    potential: `${baseURL}/api/ranks/potential`,
};
