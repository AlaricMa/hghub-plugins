import { categories } from "./huangguo.constants.ts";
import type { HostApi, Plugin } from "../../types/protocol.d.ts";
import { HttpClient } from "./huangguo.request.ts";

export { pluginMeta as meta } from "./huangguo.config.ts";

export default function (hg: HostApi): Plugin {
    const httpClient = new HttpClient(hg);

    return {
        catalog: {
            getCategories() {
                return categories.map(({ id, label }) => ({ id, label }));
            },
            list(params) {
                const category = categories.find(({ id }) => id === params.categoryId);
                return category ? httpClient.plateList(category.path, params) : { items: [], next: null };
            },
        },
        media: {
            getDetail(params) {
                return httpClient.videoDetail(params.id);
            },
            resolvePlayback(params) {
                return httpClient.videoPlay(params);
            },
        },
    };
}
