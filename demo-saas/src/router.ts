import { state } from "./store";
import * as P from "./pages";

type View = (main: HTMLElement, params: Record<string, string>) => void;
const routes: [RegExp, string[], View, string][] = [
  [/^\/dashboard$/, [], P.dashboard, "Dashboard"],
  [/^\/customers$/, [], P.customers, "Customers"],
  [/^\/customers\/([^/]+)$/, ["id"], P.customerDetail, "Customer"],
  [/^\/invoices$/, [], P.invoices, "Invoices"],
  [/^\/invoices\/([^/]+)$/, ["id"], P.invoiceDetail, "Invoice"],
  [/^\/team$/, [], P.team, "Team"],
  [/^\/settings$/, [], P.settings, "Settings"],
  [/^\/help$/, [], P.help, "Help"],
];

export function navigate(path: string): void {
  if (path !== location.pathname + location.search) history.pushState(null, "", path);
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const doc = document as Document & { startViewTransition?: (cb: () => void) => unknown };
  if (doc.startViewTransition && !reduce) doc.startViewTransition(() => render());
  else render();
}

export function render(): void {
  const main = document.getElementById("main")!;
  const path = location.pathname.replace(/\/+$/, "") || "/dashboard";
  document.getElementById("workspace-name")!.textContent = state.settings.businessName;
  document.querySelectorAll<HTMLAnchorElement>(".sidenav a").forEach((a) => {
    const href = a.getAttribute("href")!;
    if (path === href || path.startsWith(href + "/")) a.setAttribute("aria-current", "page");
    else a.removeAttribute("aria-current");
  });
  for (const [re, keys, view, title] of routes) {
    const m = path.match(re);
    if (m) {
      const params: Record<string, string> = {};
      keys.forEach((k, i) => (params[k] = decodeURIComponent(m[i + 1])));
      document.title = `${title} - Ledgerly`;
      main.innerHTML = "";
      main.classList.remove("page-enter");
      void main.offsetWidth;
      main.classList.add("page-enter");
      view(main, params);
      window.scrollTo(0, 0);
      return;
    }
  }
  document.title = "Not found - Ledgerly";
  main.innerHTML = `<div class="empty-state"><div class="empty-art">404</div><h1>Page not found</h1><p class="muted">The page you are looking for does not exist.</p><p><a class="btn btn-primary" href="/dashboard" data-link>Back to dashboard</a></p></div>`;
}
