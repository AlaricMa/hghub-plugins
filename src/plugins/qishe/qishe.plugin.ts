import type { HostApi, Plugin, PluginMeta } from "../../types/protocol";
import { pluginMeta } from "./qishe.meta.ts";

const { id, name, version, description, protocol } = pluginMeta;
export const meta = { id, name, version, description, protocol } satisfies PluginMeta;

export default function (hg: HostApi): Plugin {
    return {};
}
