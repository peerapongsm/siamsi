import { defineConfig } from "vite";

export default defineConfig({
  base: "/", // custom domain siamsi.peerapongsm.dev — no basePath
  test: { environment: "jsdom" },
});
