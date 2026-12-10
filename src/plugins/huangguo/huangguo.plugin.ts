import type { HostApi, Plugin, PluginMeta } from "../../types/protocol";
import pluginJson from "../../classifys/all.classify.json" with { type: "json" };
import createRequest from "../../utils/request";
import * as proxy from "./huangguo.proxy";

const pluginId = "huangguo.plugin";
const entry = pluginJson.plugins.find((plugin) => plugin.id === pluginId);
if (!entry) {
    throw new Error(`all.classify.json 中找不到插件配置：${pluginId}`);
}

const { id, name, description, version } = entry;
export const meta = { id, name, description, version, protocol: 1 } satisfies PluginMeta;

export default function (hg: HostApi): Plugin {
    const { baseURL, TAG_GROUP } = proxy;
    const request = createRequest(hg, { baseURL });

    console.log(request, TAG_GROUP);

    return {
        catalog: {
            async getCategories() {
                return [
                    { id: "rank:hot", label: "热播榜" },
                    { id: "rank:recommended", label: "推荐榜" },
                    { id: "rank:trend", label: "趋势榜" },
                ];
            },
            async list(params, ctx) {
                hg.log.info("catalog-list-params：", params);
                hg.log.info("catalog-list-ctx：", ctx);
                return [{ id: "1212", title: "1212" }];
            },
        },
    };
}
