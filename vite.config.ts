import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

// Ami web app. The embeddable website widget has its own config: widget/vite.config.ts.
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: { port: 3917, strictPort: true },
});
