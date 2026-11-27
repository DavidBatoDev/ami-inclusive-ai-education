import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";

const here = (path: string) => fileURLToPath(new URL(path, import.meta.url));

// One classic script a customer can paste into any page, with nothing else to host.
// Run from the repo root: `npm run build:widget` -> widget/dist/ami.js
export default defineConfig({
  root: here("."),
  publicDir: false,
  // The root app's plugins (React, Tailwind) and env must not touch the embed.
  envDir: here("."),
  build: {
    outDir: here("dist"),
    emptyOutDir: true,
    target: "es2019",
    minify: true,
    sourcemap: false,
    copyPublicDir: false,
    lib: {
      entry: here("src/index.ts"),
      formats: ["iife"],
      name: "AmiEmbed",
      fileName: () => "ami.js",
    },
  },
});
