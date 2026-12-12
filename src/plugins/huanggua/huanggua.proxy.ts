import baseURL from "./huanggua.endpoints.ts";

export const proxyRules = [{ type: "DOMAIN-SUFFIX", value: new URL(baseURL).hostname }] as const;
