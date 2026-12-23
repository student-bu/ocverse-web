import { defineConfig } from "vite";
import { localImports } from "./tools/imports.js";
export default defineConfig({
  plugins: [
    {
      name: "ocverse-local-imports",
      configureServer: localImports,
      configurePreviewServer: localImports,
    },
  ],
});
