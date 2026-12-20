import type { HostApi, Plugin, PluginMeta } from "../../types/protocol.d.ts";
import { pluginMeta } from "./huangguo.config.ts";

const { id, name, description, version, protocol } = pluginMeta;
export const meta = { id, name, description, version, protocol } satisfies PluginMeta;

export default function (hg: HostApi): Plugin {
    return {
        catalog: {
            getCategories() {
                return [
                    { id: "rank:hot", label: "热播榜" },
                    { id: "rank:recommended", label: "推荐榜" },
                    { id: "rank:trend", label: "趋势榜" },
                    { id: "classify:shortDrama", label: "短剧" },
                    { id: "classify:comicDrama", label: "漫剧" },
                ];
            },
            list(params, ctx) {
                console.log(params, ctx);
                return { items: [] };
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
