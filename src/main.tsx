import React from "react";
import ReactDOM from "react-dom/client";
import "./brand/index.css";
import { initTheme } from "./brand/theme";
import { injectTextureStyles } from "./brand/textures";
import { WebApp } from "./web/app";

initTheme();
// .ami-tex-* recipe classes (textures.ts).
injectTextureStyles();

// Ami web platform on Supabase (src/web/*).
ReactDOM.createRoot(document.getElementById("root") as HTMLElement).render(
  <React.StrictMode>
    <WebApp />
  </React.StrictMode>,
);
