import type { HostApi } from "../../types/protocol.d.ts";
import createRequest from "../../utils/request.util.ts";
import { baseURL } from "./qishe.constants.ts";

export function createQisheRequest(hg: HostApi) {
    if (!baseURL) {
        throw new hg.PluginError("UNSUPPORTED", "妻社论坛尚未配置站点地址");
    }
    return createRequest(hg, { baseURL });
}
