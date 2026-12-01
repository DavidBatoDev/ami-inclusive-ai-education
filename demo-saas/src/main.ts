import "./styles.css";
import { loadAmi } from "./ami";
import { render, navigate } from "./router";

const app = document.getElementById("app")!;
app.innerHTML = `
  <a class="skip" href="#main">Skip to content</a>
  <header class="topbar">
    <a class="brand" href="/dashboard" data-link>Ledgerly</a>
    <span class="workspace" id="workspace-name"></span>
  </header>
  <div class="shell">
    <nav class="sidenav" aria-label="Main navigation">
      <ul>
        <li><a href="/dashboard" data-link>Dashboard</a></li>
        <li><a href="/customers" data-link>Customers</a></li>
        <li><a href="/invoices" data-link>Invoices</a></li>
        <li><a href="/team" data-link>Team</a></li>
        <li><a href="/settings" data-link>Settings</a></li>
        <li><a href="/help" data-link>Help</a></li>
      </ul>
    </nav>
    <main id="main" tabindex="-1"></main>
  </div>`;

document.addEventListener("click", (e) => {
  const a = (e.target as HTMLElement).closest("a[data-link]") as HTMLAnchorElement | null;
  if (!a || e.metaKey || e.ctrlKey || e.shiftKey || a.target === "_blank") return;
  e.preventDefault();
  navigate(a.getAttribute("href")!);
});
window.addEventListener("popstate", render);

if (location.pathname === "/" || location.pathname === "") history.replaceState(null, "", "/dashboard");
render();
loadAmi();
