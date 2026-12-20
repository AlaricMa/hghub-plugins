import type { HostApi, Plugin, PluginMeta } from "../../types/protocol.d.ts";
import { pluginMeta } from "./huangguo.config.ts";
import { HttpClient } from "./huangguo.request.ts";

const { id, name, description, version, protocol } = pluginMeta;
export const meta = { id, name, description, version, protocol } satisfies PluginMeta;

export default function (hg: HostApi): Plugin {
    const httpClient = new HttpClient(hg);

    return {
        catalog: {
            getCategories() {
                return [
                    { id: "plate:original", label: "黄果原创" },
                    { id: "plate:recommend", label: "精选推荐" },
                    { id: "plate:newest", label: "最近上新" },
                    { id: "rank:hot", label: "热播榜" },
                    { id: "rank:recommend", label: "推荐榜" },
                    { id: "rank:potential", label: "飙升榜" },
                    { id: "classify:duanju", label: "短剧" },
                    { id: "classify:manju", label: "漫剧" },
                ];
            },
            async list(params, ctx) {
                console.log(params, ctx);
                switch (params.categoryId) {
                    case "plate:original":
                        return httpClient.plateList("original", params);
                    case "plate:recommend":
                        return httpClient.plateList("recommend", params);
                    case "plate:newest":
                        return httpClient.plateList("newest", params);
                    default:
                        return { items: [], next: null };
                }
            },
        },
        media: {
            getDetail() {
                throw new hg.PluginError("UNSUPPORTED", "当前测试版本仅展示分类列表");
            },
            resolvePlayback() {
                throw new hg.PluginError("UNSUPPORTED", "当前测试版本暂未接入播放");
            },
        },
    };
}
