import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react";

const PRODUCTION_WIDGET = "https://ami-blue-phi.vercel.app/widget/ami.js";

/**
 * In dev, load the widget from the local dashboard (npm run dev serves public/widget/ami.js on
 * :3917) instead of production, so widget changes show up after `npm run build:widget`.
 * Set AMI_WIDGET_URL to use another build. Production builds keep the customer snippet unchanged.
 */
function localWidget(): Plugin {
  const url = process.env.AMI_WIDGET_URL ?? "http://localhost:3917/widget/ami.js";
  return {
    name: "ami-local-widget",
    apply: "serve",
    transformIndexHtml: (html) => html.replace(PRODUCTION_WIDGET, url),
  };
}

export default defineConfig({
  plugins: [react(), localWidget()],
  server: { port: 5500, strictPort: true },
  preview: { port: 5500, strictPort: true },
  build: { chunkSizeWarningLimit: 6000 },
});
