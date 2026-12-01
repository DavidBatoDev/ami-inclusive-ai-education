import { state, save, uid, money, customerName, resetDemo, type Invoice, type InvoiceStatus } from "./store";
import { navigate, render } from "./router";
import { icon, avatar } from "./icons";
import { toast, openModal, closeModal, confirmDialog, modalHead, reduceMotion } from "./ui";

const ESC: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ESC[c]);
const STATUS_ICON: Record<InvoiceStatus, string> = { draft: "clock", sent: "send", paid: "check", overdue: "alert" };
const badge = (s: InvoiceStatus) =>
  `<span class="badge badge-${s}">${icon(STATUS_ICON[s], 12)}${s[0].toUpperCase() + s.slice(1)}</span>`;
const today = () => new Date().toISOString().slice(0, 10);
const fmtDate = (d: string) => {
  const t = new Date(d + "T00:00:00");
  return isNaN(+t) ? d : t.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
};

function flash(_main: HTMLElement, msg: string, kind: "ok" | "danger" = "ok"): void {
  toast(msg, kind);
}
const statusBox = "";

const head = (title: string, sub: string, actions = "") =>
  `<div class="page-head"><div><h1>${title}</h1><p class="page-sub">${sub}</p></div>${actions}</div>`;
const back = (href: string, label: string) =>
  `<p class="crumb"><a href="${href}" data-link>${icon("back", 15)}<span>${label}</span></a></p>`;

function countUp(main: HTMLElement): void {
  main.querySelectorAll<HTMLElement>("[data-count]").forEach((el) => {
    const target = Number(el.dataset.count);
    const fmt = el.dataset.money ? money : (n: number) => String(Math.round(n));
    if (reduceMotion()) { el.textContent = fmt(target); return; }
    const start = performance.now();
    const dur = 900;
    const tick = (t: number) => {
      const p = Math.min(1, (t - start) / dur);
      const e = 1 - Math.pow(1 - p, 3);
      el.textContent = fmt(target * e);
      if (p < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
}

function toggleForm(form: HTMLElement, show: boolean): void {
  const dlg = form.closest("dialog") as HTMLDialogElement | null;
  if (!dlg) return;
  if (show) openModal(dlg);
  else closeModal(dlg);
}

function invoiceRows(list: Invoice[]): string {
  if (!list.length)
    return `<tr><td colspan="5"><div class="table-empty">${icon("inbox", 28)}<span class="muted">No invoices found.</span></div></td></tr>`;
  return list
    .map(
      (i, n) => `<tr style="--i:${n}">
    <td><a class="row-link" href="/invoices/${i.id}" data-link><span class="doc-ic">${icon("invoice", 15)}</span>${i.number}</a></td>
    <td><span class="who">${avatar(customerName(i.customerId), 26)}${esc(customerName(i.customerId))}</span></td>
    <td class="num strong">${money(i.amount)}</td>
    <td class="muted">${fmtDate(i.dueDate)}</td>
    <td>${badge(i.status)}</td></tr>`,
    )
    .join("");
}
const invoiceTable = (list: Invoice[], label: string) => `
  <div class="table-wrap"><table aria-label="${label}"><thead><tr><th scope="col">Invoice</th><th scope="col">Customer</th><th scope="col" class="num">Amount</th><th scope="col">Due date</th><th scope="col">Status</th></tr></thead>
  <tbody>${invoiceRows(list)}</tbody></table></div>`;

export function dashboard(main: HTMLElement): void {
  const inv = state.invoices;
  const sum = (f: (i: Invoice) => boolean) => inv.filter(f).reduce((a, i) => a + i.amount, 0);
  const recent = [...inv].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 5);
  const outstanding = sum((i) => i.status === "sent" || i.status === "overdue");
  const overdue = sum((i) => i.status === "overdue");
  const paid = sum((i) => i.status === "paid");
  const total = sum(() => true) || 1;
  const statuses: InvoiceStatus[] = ["paid", "sent", "overdue", "draft"];
  const hour = new Date().getHours();
  const greet = hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";
  const kpi = (label: string, value: number, ic: string, tone: string, isMoney = true, note = "") => `
    <div class="kpi tone-${tone}">
      <div class="kpi-top"><p class="kpi-label">${label}</p><span class="kpi-icon">${icon(ic, 18)}</span></div>
      <p class="kpi-value" data-count="${value}"${isMoney ? ' data-money="1"' : ""}>${isMoney ? money(value) : value}</p>
      <p class="kpi-note">${note}</p>
    </div>`;
  main.innerHTML = `
    ${head("Dashboard", `${greet}, Alex. Here is how ${esc(state.settings.businessName)} is doing.`, `<a class="btn btn-primary" href="/invoices?new=1" data-link>${icon("plus", 16)}<span>New invoice</span></a>`)}
    <section aria-labelledby="kpi-h"><h2 id="kpi-h" class="sr-only">Key figures</h2>
      <div class="kpis stagger">
        ${kpi("Outstanding", outstanding, "wallet", "blue", true, "Sent and overdue")}
        ${kpi("Overdue", overdue, "alert", "red", true, `${inv.filter((i) => i.status === "overdue").length} invoice(s) need follow-up`)}
        ${kpi("Paid", paid, "trend", "green", true, "Collected to date")}
        ${kpi("Customers", state.customers.length, "users", "violet", false, "Active accounts")}
      </div>
    </section>
    <div class="dash-grid stagger">
      <section aria-labelledby="recent-h" class="card">
        <div class="card-head"><h2 id="recent-h">${icon("receipt", 18)}<span>Recent invoices</span></h2><a class="link-arrow" href="/invoices" data-link><span>View all invoices</span>${icon("arrow", 15)}</a></div>
        ${invoiceTable(recent, "Recent invoices")}
      </section>
      <section aria-labelledby="mix-h" class="card">
        <div class="card-head"><h2 id="mix-h">${icon("percent", 18)}<span>Billing mix</span></h2></div>
        <div class="stackbar" aria-hidden="true">${statuses.map((s) => `<span class="seg seg-${s}" style="--w:${(sum((i) => i.status === s) / total) * 100}%"></span>`).join("")}</div>
        <ul class="mix-list">
          ${statuses
            .map((s) => {
              const v = sum((i) => i.status === s);
              return `<li><span class="dot dot-${s}"></span><span>${s[0].toUpperCase() + s.slice(1)}</span><span class="mix-val">${money(v)}</span><span class="mix-pct">${Math.round((v / total) * 100)}%</span></li>`;
            })
            .join("")}
        </ul>
        
      </section>
    </div>`;
  countUp(main);
}

export function customers(main: HTMLElement): void {
  main.innerHTML = `
    ${head("Customers", "Everyone you bill, in one place.", `<button type="button" class="btn btn-primary" id="toggle-new">${icon("userPlus", 16)}<span>New customer</span></button>`)}
    ${statusBox}
    <dialog class="modal" aria-labelledby="nc-h"><form id="new-customer" class="form">
      ${modalHead("nc-h", "userPlus", "New customer", "Add someone you bill.")}
      <div class="field"><label for="cust-name">Name</label><div class="input-ic">${icon("users", 16)}<input id="cust-name" name="name" required autocomplete="off" placeholder="Jane Doe" /></div></div>
      <div class="field"><label for="cust-email">Email</label><div class="input-ic">${icon("mail", 16)}<input id="cust-email" name="email" type="email" required autocomplete="off" placeholder="jane@company.com" /></div></div>
      <div class="field"><label for="cust-company">Company</label><div class="input-ic">${icon("building", 16)}<input id="cust-company" name="company" autocomplete="off" placeholder="Company Inc." /></div></div>
      <div class="actions modal-actions"><button type="submit" class="btn btn-primary">${icon("save", 16)}<span>Save customer</span></button><button type="button" class="btn" id="cancel-new">Cancel</button></div>
    </form></dialog>
    <section class="card" aria-labelledby="cl-h">
      <h2 id="cl-h" class="sr-only">Customer list</h2>
      <div class="toolbar"><div class="field inline"><label for="cust-search" class="sr-only">Search customers</label><div class="input-ic search">${icon("search", 16)}<input id="cust-search" name="search" type="search" placeholder="Search customers by name, email or company" aria-label="Search customers" /></div></div><span class="count-pill" id="cust-count"></span></div>
      <div class="table-wrap"><table aria-label="Customers"><thead><tr><th scope="col">Name</th><th scope="col">Company</th><th scope="col">Email</th><th scope="col" class="num">Invoices</th></tr></thead><tbody id="cust-rows"></tbody></table></div>
    </section>`;
  const form = main.querySelector<HTMLFormElement>("#new-customer")!;
  const search = main.querySelector<HTMLInputElement>("#cust-search")!;
  const rows = () => {
    const q = search.value.trim().toLowerCase();
    const list = state.customers.filter((c) => !q || `${c.name} ${c.email} ${c.company}`.toLowerCase().includes(q));
    main.querySelector("#cust-count")!.textContent = `${list.length} of ${state.customers.length}`;
    main.querySelector("#cust-rows")!.innerHTML = list.length
      ? list
          .map(
            (c, n) => `<tr style="--i:${n}">
      <td><a class="row-link who" href="/customers/${c.id}" data-link>${avatar(c.name, 30)}<span>${esc(c.name)}</span></a></td><td>${esc(c.company)}</td><td class="muted">${esc(c.email)}</td>
      <td class="num"><span class="count-chip">${state.invoices.filter((i) => i.customerId === c.id).length}</span></td></tr>`,
          )
          .join("")
      : `<tr><td colspan="4"><div class="table-empty">${icon("search", 26)}<span class="muted">No customers match "${esc(q)}".</span></div></td></tr>`;
  };
  rows();
  search.addEventListener("input", rows);
  main.querySelector("#toggle-new")!.addEventListener("click", () => {
    toggleForm(form, true);
    form.querySelector("input")!.focus();
  });
  main.querySelector("#cancel-new")!.addEventListener("click", () => {
    toggleForm(form, false);
    form.reset();
  });
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const d = new FormData(form);
    const c = {
      id: uid("c"),
      name: String(d.get("name")).trim(),
      email: String(d.get("email")).trim(),
      company: String(d.get("company")).trim(),
      createdAt: today(),
    };
    state.customers.unshift(c);
    save();
    form.reset();
    toggleForm(form, false);
    rows();
    main.querySelector("#cust-rows tr")?.classList.add("row-new");
    flash(main, `Customer added: ${c.name}`);
  });
}

export function customerDetail(main: HTMLElement, p: Record<string, string>): void {
  const c = state.customers.find((x) => x.id === p.id);
  if (!c) {
    main.innerHTML = `<div class="empty-state"><div class="empty-art">${icon("users", 34)}</div><h1>Customer not found</h1><p><a class="btn" href="/customers" data-link>Back to customers</a></p></div>`;
    return;
  }
  const inv = state.invoices.filter((i) => i.customerId === c.id);
  const billed = inv.reduce((a, i) => a + i.amount, 0);
  main.innerHTML = `
    ${back("/customers", "Back to customers")}
    <div class="page-head"><div class="profile">${avatar(c.name, 56)}<div><h1>${esc(c.name)}</h1><p class="page-sub">${esc(c.company) || "Independent"} · Customer since ${fmtDate(c.createdAt)}</p></div></div><a class="btn btn-primary" href="/invoices?new=1&customer=${c.id}" data-link>${icon("plus", 16)}<span>New invoice for this customer</span></a></div>
    <div class="detail-grid stagger">
      <section class="card"><h2>${icon("building", 18)}<span>Details</span></h2>
        <dl class="dl"><dt>${icon("building", 15)}Company</dt><dd>${esc(c.company) || "-"}</dd><dt>${icon("mail", 15)}Email</dt><dd>${esc(c.email)}</dd><dt>${icon("calendar", 15)}Customer since</dt><dd>${c.createdAt}</dd>
        <dt>${icon("wallet", 15)}Total billed</dt><dd class="strong">${money(billed)}</dd></dl></section>
      <section class="card stat-card"><p class="kpi-label">Lifetime billed</p><p class="kpi-value" data-count="${billed}" data-money="1">${money(billed)}</p><p class="kpi-note">${inv.length} invoice(s)</p></section>
    </div>
    <section class="card" aria-labelledby="ci-h"><h2 id="ci-h">${icon("receipt", 18)}<span>Invoices</span></h2>${invoiceTable(inv, `Invoices for ${esc(c.name)}`)}</section>`;
  countUp(main);
}

export function invoices(main: HTMLElement): void {
  const qs = new URLSearchParams(location.search);
  const opts = state.customers
    .map((c) => `<option value="${c.id}"${qs.get("customer") === c.id ? " selected" : ""}>${esc(c.name)} (${esc(c.company)})</option>`)
    .join("");
  main.innerHTML = `
    ${head("Invoices", "Create, send and track every invoice.", `<button type="button" class="btn btn-primary" id="toggle-new">${icon("plus", 16)}<span>New invoice</span></button>`)}
    ${statusBox}
    <dialog class="modal" aria-labelledby="ni-h"><form id="new-invoice" class="form">
      ${modalHead("ni-h", "invoice", "New invoice", "Bill a customer. Save it as a draft or send it now.")}
      <div class="field"><label for="inv-customer">Customer</label><div class="input-ic">${icon("users", 16)}<select id="inv-customer" name="customer" required><option value="">Select a customer</option>${opts}</select></div></div>
      <div class="field-row">
        <div class="field"><label for="inv-amount">Amount (${state.settings.currency})</label><div class="input-ic">${icon("wallet", 16)}<input id="inv-amount" name="amount" type="number" min="0.01" step="0.01" required placeholder="0.00" /></div></div>
        <div class="field"><label for="inv-due">Due date</label><div class="input-ic">${icon("calendar", 16)}<input id="inv-due" name="dueDate" type="date" required /></div></div>
      </div>
      <div class="field"><label for="inv-notes">Notes</label><textarea id="inv-notes" name="notes" rows="3" placeholder="What is this invoice for?"></textarea></div>
      <div class="actions modal-actions">
        <button type="submit" class="btn" name="intent" value="draft">${icon("save", 16)}<span>Save draft</span></button>
        <button type="submit" class="btn btn-primary" name="intent" value="send">${icon("send", 16)}<span>Send invoice to customer</span></button>
        <button type="button" class="btn btn-ghost" id="cancel-new">Cancel</button>
      </div>
    </form></dialog>
    <section class="card" aria-labelledby="il-h">
      <h2 id="il-h" class="sr-only">Invoice list</h2>
      <div class="toolbar">
        <div class="seg-tabs" role="group" aria-label="Quick status filter">
          ${["all", "draft", "sent", "paid", "overdue"].map((s) => `<button type="button" class="seg-tab" data-f="${s}">${s === "all" ? "All" : s[0].toUpperCase() + s.slice(1)}<span class="seg-n">${s === "all" ? state.invoices.length : state.invoices.filter((i) => i.status === s).length}</span></button>`).join("")}
        </div>
        <div class="field inline"><label for="inv-filter">${icon("filter", 15)}<span>Status</span></label>
          <select id="inv-filter" name="status"><option value="all">All</option><option value="draft">Draft</option><option value="sent">Sent</option><option value="paid">Paid</option><option value="overdue">Overdue</option></select></div>
      </div>
      <div id="inv-table"></div>
    </section>`;
  const form = main.querySelector<HTMLFormElement>("#new-invoice")!;
  const filter = main.querySelector<HTMLSelectElement>("#inv-filter")!;
  const tabs = main.querySelectorAll<HTMLButtonElement>(".seg-tab");
  const draw = () => {
    const list = [...state.invoices]
      .filter((i) => filter.value === "all" || i.status === filter.value)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    main.querySelector("#inv-table")!.innerHTML = invoiceTable(list, "Invoices");
    tabs.forEach((t) => t.setAttribute("aria-pressed", String(t.dataset.f === filter.value)));
  };
  draw();
  filter.addEventListener("change", draw);
  tabs.forEach((t) => t.addEventListener("click", () => { filter.value = t.dataset.f!; draw(); }));
  const open = () => {
    toggleForm(form, true);
    form.querySelector("select")!.focus();
  };
  if (qs.get("new")) open();
  main.querySelector("#toggle-new")!.addEventListener("click", open);
  main.querySelector("#cancel-new")!.addEventListener("click", () => {
    toggleForm(form, false);
    form.reset();
  });
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const intent = ((e as SubmitEvent).submitter as HTMLButtonElement | null)?.value === "send" ? "send" : "draft";
    const d = new FormData(form);
    const inv: Invoice = {
      id: uid("i"),
      number: `INV-${state.nextInvoice++}`,
      customerId: String(d.get("customer")),
      amount: Number(d.get("amount")),
      dueDate: String(d.get("dueDate")),
      notes: String(d.get("notes") ?? "").trim(),
      status: intent === "send" ? "sent" : "draft",
      createdAt: today(),
    };
    state.invoices.push(inv);
    save();
    form.reset();
    toggleForm(form, false);
    filter.value = "all";
    draw();
    main.querySelectorAll(".seg-tab .seg-n").forEach((n, idx) => {
      const s = ["all", "draft", "sent", "paid", "overdue"][idx];
      n.textContent = String(s === "all" ? state.invoices.length : state.invoices.filter((i) => i.status === s).length);
    });
    main.querySelector("#inv-table tbody tr")?.classList.add("row-new");
    flash(
      main,
      intent === "send"
        ? `Invoice ${inv.number} sent to ${customerName(inv.customerId)}`
        : `Invoice saved as draft: ${inv.number}`,
    );
  });
}

export function invoiceDetail(main: HTMLElement, p: Record<string, string>): void {
  const inv = state.invoices.find((x) => x.id === p.id || x.number === p.id);
  if (!inv) {
    main.innerHTML = `<div class="empty-state"><div class="empty-art">${icon("invoice", 34)}</div><h1>Invoice not found</h1><p><a class="btn" href="/invoices" data-link>Back to invoices</a></p></div>`;
    return;
  }
  const tax = (inv.amount * state.settings.taxRate) / 100;
  const steps: [string, boolean][] = [
    ["Created", true],
    ["Sent", inv.status !== "draft"],
    ["Paid", inv.status === "paid"],
  ];
  main.innerHTML = `
    ${back("/invoices", "Back to invoices")}
    <div class="page-head"><div class="title-row"><span class="title-ic">${icon("invoice", 22)}</span><h1>Invoice ${inv.number}</h1>${badge(inv.status)}</div></div>
    ${statusBox}
    <ol class="timeline" aria-label="Invoice progress">${steps.map(([l, on], n) => `<li class="${on ? "done" : ""}" style="--i:${n}"><span class="tl-dot">${on ? icon("check", 13) : ""}</span>${l}</li>`).join("")}</ol>
    <div class="detail-grid stagger">
      <section class="card"><h2>${icon("receipt", 18)}<span>Summary</span></h2>
        <dl class="dl"><dt>Customer</dt><dd><a class="who" href="/customers/${inv.customerId}" data-link>${avatar(customerName(inv.customerId), 24)}${esc(customerName(inv.customerId))}</a></dd>
        <dt>Amount</dt><dd>${money(inv.amount)}</dd><dt>Tax (${state.settings.taxRate}%)</dt><dd>${money(tax)}</dd><dt>Total</dt><dd><strong>${money(inv.amount + tax)}</strong></dd>
        <dt>Due date</dt><dd>${inv.dueDate}</dd><dt>Notes</dt><dd>${esc(inv.notes) || "-"}</dd></dl>
        <div class="actions">
          ${inv.status === "draft" ? `<button type="button" class="btn btn-primary" id="send">${icon("send", 16)}<span>Send invoice to customer</span></button>` : ""}
          ${inv.status !== "paid" ? `<button type="button" class="btn" id="paid">${icon("check", 16)}<span>Mark as paid</span></button>` : ""}
          <button type="button" class="btn btn-danger" id="delete">${icon("trash", 16)}<span>Delete invoice</span></button>
        </div>
      </section>
      <section class="card total-card"><p class="kpi-label">Amount due</p><p class="kpi-value big" data-count="${inv.amount + tax}" data-money="1">${money(inv.amount + tax)}</p><p class="kpi-note">${icon("calendar", 14)} Due ${fmtDate(inv.dueDate)}</p></section>
    </div>`;
  countUp(main);
  main.querySelector("#send")?.addEventListener("click", () => {
    inv.status = "sent";
    save();
    render();
    flash(document.getElementById("main")!, `Invoice ${inv.number} sent to ${customerName(inv.customerId)}`);
  });
  main.querySelector("#paid")?.addEventListener("click", () => {
    inv.status = "paid";
    save();
    render();
    flash(document.getElementById("main")!, `Invoice ${inv.number} marked as paid`);
  });
  main.querySelector("#delete")!.addEventListener("click", async () => {
    if (!(await confirmDialog(`Delete invoice ${inv.number}?`, "This cannot be undone.", "Delete invoice"))) return;
    state.invoices = state.invoices.filter((x) => x.id !== inv.id);
    save();
    navigate("/invoices");
    flash(document.getElementById("main")!, `Invoice ${inv.number} deleted`, "danger");
  });
}

export function team(main: HTMLElement): void {
  main.innerHTML = `
    ${head("Team", "Who can access this workspace.", `<button type="button" class="btn btn-primary" id="toggle-invite">${icon("userPlus", 16)}<span>Invite member</span></button>`)}
    ${statusBox}
    <div class="stagger">
      <section class="card" aria-labelledby="tm-h"><h2 id="tm-h">${icon("users", 18)}<span>Members</span></h2>
        <div class="table-wrap"><table aria-label="Team members"><thead><tr><th scope="col">Name</th><th scope="col">Email</th><th scope="col">Role</th><th scope="col">Status</th></tr></thead><tbody id="tm-rows"></tbody></table></div></section>
      <dialog class="modal" aria-labelledby="invite-h"><form id="invite" class="form">
        ${modalHead("invite-h", "userPlus", "Invite member", "They will get an email to join this workspace.")}
        <div class="field"><label for="invite-email">Email</label><div class="input-ic">${icon("mail", 16)}<input id="invite-email" name="email" type="email" required autocomplete="off" placeholder="teammate@company.com" /></div></div>
        <div class="field"><label for="invite-role">Role</label><div class="input-ic">${icon("shield", 16)}<select id="invite-role" name="role"><option value="Member">Member</option><option value="Admin">Admin</option></select></div></div>
        <div class="actions modal-actions"><button type="button" class="btn" data-close>Cancel</button><button type="submit" class="btn btn-primary">${icon("send", 16)}<span>Send invite</span></button></div>
      </form></dialog>
    </div>`;
  const rows = () => {
    main.querySelector("#tm-rows")!.innerHTML = state.members
      .map(
        (m, n) =>
          `<tr style="--i:${n}"><td><span class="who">${avatar(m.name || m.email, 30)}${esc(m.name || "-")}</span></td><td class="muted">${esc(m.email)}</td><td><span class="role role-${m.role.toLowerCase()}">${m.role}</span></td><td><span class="state state-${m.status.toLowerCase()}"><span class="dot"></span>${m.status}</span></td></tr>`,
      )
      .join("");
  };
  rows();
  const form = main.querySelector<HTMLFormElement>("#invite")!;
  main.querySelector("#toggle-invite")!.addEventListener("click", () => {
    toggleForm(form, true);
    form.querySelector("input")!.focus();
  });
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const d = new FormData(form);
    const email = String(d.get("email")).trim();
    state.members.push({ id: uid("m"), email, name: "", role: d.get("role") === "Admin" ? "Admin" : "Member", status: "Invited" });
    save();
    closeModal(form.closest("dialog")!);
    rows();
    main.querySelector("#tm-rows tr:last-child")?.classList.add("row-new");
    flash(main, `Invite sent to ${email}`);
  });
}

export function settings(main: HTMLElement): void {
  const s = state.settings;
  const cur = ["USD", "EUR", "GBP", "PHP", "CAD", "AUD"]
    .map((c) => `<option${c === s.currency ? " selected" : ""}>${c}</option>`)
    .join("");
  main.innerHTML = `
    ${head("Settings", "Business details used on every invoice.")}
    ${statusBox}
    <form id="settings" class="card form" aria-labelledby="bs-h">
      <h2 id="bs-h">${icon("building", 18)}<span>Business</span></h2>
      <div class="field"><label for="set-name">Business name</label><div class="input-ic">${icon("building", 16)}<input id="set-name" name="businessName" value="${esc(s.businessName)}" required /></div></div>
      <div class="field-row">
        <div class="field"><label for="set-currency">Currency</label><div class="input-ic">${icon("wallet", 16)}<select id="set-currency" name="currency">${cur}</select></div></div>
        <div class="field"><label for="set-tax">Tax rate (%)</label><div class="input-ic">${icon("percent", 16)}<input id="set-tax" name="taxRate" type="number" min="0" max="100" step="0.1" value="${s.taxRate}" required /></div></div>
      </div>
      <div class="actions"><button type="submit" class="btn btn-primary">${icon("save", 16)}<span>Save changes</span></button></div>
    </form>
    <section class="card danger-zone" aria-labelledby="dz-h">
      <h2 id="dz-h">${icon("alert", 18)}<span>Danger zone</span></h2>
      <p class="muted">Deleting the workspace removes all customers, invoices and team members. In this demo it restores the sample data.</p>
      <button type="button" class="btn btn-danger" id="delete-ws">${icon("trash", 16)}<span>Delete workspace</span></button>
    </section>`;
  const form = main.querySelector<HTMLFormElement>("#settings")!;
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const d = new FormData(form);
    state.settings = {
      businessName: String(d.get("businessName")).trim(),
      currency: String(d.get("currency")),
      taxRate: Number(d.get("taxRate")),
    };
    save();
    document.getElementById("workspace-name")!.textContent = state.settings.businessName;
    flash(main, "Settings saved");
  });
  main.querySelector("#delete-ws")!.addEventListener("click", async () => {
    if (!(await confirmDialog("Delete this workspace?", "All data will be removed.", "Delete workspace"))) return;
    resetDemo();
    render();
    flash(document.getElementById("main")!, "Workspace deleted. Sample data restored.", "danger");
  });
}

export function help(main: HTMLElement): void {
  const qa: [string, string, string][] = [
    ["invoice", "How do I create an invoice?", `Go to <a href="/invoices" data-link>Invoices</a> and click "New invoice". In the window that opens, pick a customer, enter the amount and due date, add optional notes, then click "Save draft".`],
    ["send", "How do I send an invoice?", `In the new invoice form click "Send invoice to customer", or open a draft invoice and click "Send invoice to customer". Its status changes to Sent.`],
    ["userPlus", "How do I add a customer?", `Go to <a href="/customers" data-link>Customers</a>, click "New customer", fill in name, email and company, then click "Save customer".`],
    ["team", "How do I invite a teammate?", `Go to <a href="/team" data-link>Team</a>, click "Invite member", enter their email, choose Admin or Member, and click "Send invite".`],
    ["percent", "How do I change the tax rate?", `Go to <a href="/settings" data-link>Settings</a>, update "Tax rate (%)" and click "Save changes". Invoice totals use the new rate.`],
    ["checkCircle", "How do I mark an invoice as paid?", `Open the invoice from <a href="/invoices" data-link>Invoices</a> and click "Mark as paid".`],
  ];
  main.innerHTML = `${head("Help", "Answers to the most common questions.")}
    <section class="card" aria-labelledby="faq-h"><h2 id="faq-h">${icon("help", 18)}<span>Frequently asked questions</span></h2>
    <div class="faqs stagger">${qa.map(([ic, q, a]) => `<details class="faq"><summary><span class="faq-ic">${icon(ic, 16)}</span><span class="faq-q">${q}</span>${icon("chevron", 18, "faq-chev")}</summary><div class="faq-a"><p>${a}</p></div></details>`).join("")}</div></section>`;
}
