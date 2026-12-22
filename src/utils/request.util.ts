import type { HostApi, HttpRequest } from "../types/protocol.d.ts";

type RequestOptions = Omit<HttpRequest, "url">;
type ClientOptions = RequestOptions & { baseURL?: string };

export default function createRequest(hg: HostApi, { baseURL, ...defaults }: ClientOptions = {}) {
    function createMethod(method: NonNullable<HttpRequest["method"]>) {
        return async <T = string>(path: string, options: RequestOptions = {}) => {
            const url =
                baseURL && !/^https?:\/\//i.test(path)
                    ? baseURL.replace(/\/+$/, "") + "/" + path.replace(/^\/+/, "")
                    : path;
            const response = await hg.http.fetch<T>({ ...defaults, ...options, url, method });
            if (!response.ok) {
                throw new hg.PluginError("UPSTREAM_ERROR", `请求失败，HTTP ${response.status.toString()}`);
            }
            return response;
        };
    }

    return {
        post: createMethod("POST"),
        delete: createMethod("DELETE"),
        put: createMethod("PUT"),
        patch: createMethod("PATCH"),
        get: createMethod("GET"),
        head: createMethod("HEAD"),
    };
}

export type RequestClient = ReturnType<typeof createRequest>;
