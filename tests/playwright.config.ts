import { defineConfig } from "@playwright/test";

export default defineConfig({
  use: {
    baseURL: process.env.BASE_URL,
    proxy: process.env.ZAP_PROXY
      ? { server: process.env.ZAP_PROXY }
      : undefined,
    ignoreHTTPSErrors: true,
  },
});
