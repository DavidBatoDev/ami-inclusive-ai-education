import "./styles.css";
import { loadAmi } from "./ami";
import { render, navigate } from "./router";
import { icon, logo, avatar } from "./icons";
import { initTheme } from "./ui";

const nav: [string, string, string][] = [
  ["/dashboard", "Dashboard", "dashboard"],
  ["/customers", "Customers", "users"],
  ["/invoices", "Invoices", "invoice"],
  ["/team", "Team", "team"],
  ["/settings", "Settings", "settings"],
  ["/help", "Help", "help"],
];

const app = document.getElementById("app")!;
app.innerHTML = `
  <a class="skip" href="#main">Skip to content</a>
  <header class="topbar">
    <a class="brand" href="/dashboard" data-link>${logo}<span>Ledgerly</span></a>
    <span class="workspace">${icon("building", 14)}<span id="workspace-name"></span></span>
    <div class="topbar-right">
      <span class="env-pill">Demo</span>
      <button type="button" class="icon-btn theme-btn" id="theme-toggle" aria-label="Switch theme">${icon("sun", 18, "i-sun")}${icon("moon", 18, "i-moon")}</button>
      <span class="icon-btn" aria-hidden="true">${icon("bell", 18)}<span class="ping"></span></span>
      <span class="me">${avatar("Alex Kim", 32)}<span class="me-text"><strong>Alex Kim</strong><small>Admin</small></span></span>
    </div>
  </header>
  <div class="shell">
    <nav class="sidenav" aria-label="Main navigation">
      <p class="nav-label">Workspace</p>
      <ul>
        ${nav.map(([href, label, ic]) => `<li><a href="${href}" data-link>${icon(ic, 18)}<span>${label}</span></a></li>`).join("")}
      </ul>
    </nav>
    <main id="main" tabindex="-1"></main>
  </div>
  <div class="toasts" role="status" aria-live="polite"></div>`;

document.addEventListener("click", (e) => {
  const a = (e.target as HTMLElement).closest("a[data-link]") as HTMLAnchorElement | null;
  if (!a || e.metaKey || e.ctrlKey || e.shiftKey || a.target === "_blank") return;
  e.preventDefault();
  navigate(a.getAttribute("href")!);
});
window.addEventListener("popstate", render);

if (location.pathname === "/" || location.pathname === "") history.replaceState(null, "", "/dashboard");
initTheme();
render();
loadAmi();
