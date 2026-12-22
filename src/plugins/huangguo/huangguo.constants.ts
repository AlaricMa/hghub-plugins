export const baseURL = "https://huangguoai.com";

export const categories = [
    { id: "plate:original", label: "黄果原创", path: "original" },
    { id: "plate:recommend", label: "精选推荐", path: "recommend" },
    { id: "plate:newest", label: "最近上新", path: "newest" },
    { id: "classify:duanju/hot", label: "短剧热播", path: "ai-duanju/hot" },
    { id: "classify:duanju/random", label: "短剧推荐", path: "ai-duanju/random" },
    { id: "classify:manju/hot", label: "漫剧热播", path: "ai-manju/hot" },
    { id: "classify:manju/random", label: "漫剧推荐", path: "ai-manju/random" },
] as const;

export type Plate = (typeof categories)[number]["path"];
