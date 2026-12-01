import { state, save, uid, money, customerName, resetDemo, type Invoice, type InvoiceStatus } from "./store";
import { navigate, render } from "./router";

const ESC: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ESC[c]);
const badge = (s: InvoiceStatus) => `<span class="badge badge-${s}">${s[0].toUpperCase() + s.slice(1)}</span>`;
const today = () => new Date().toISOString().slice(0, 10);

function flash(main: HTMLElement, msg: string, kind: "ok" | "danger" = "ok"): void {
  const el = main.querySelector<HTMLElement>("[data-status]");
  if (!el) return;
  el.className = `notice notice-${kind}`;
  el.textContent = msg;
}
const statusBox = `<p data-status role="status" aria-live="polite" class="notice-empty"></p>`;

function invoiceRows(list: Invoice[]): string {
  if (!list.length) return `<tr><td colspan="5" class="muted">No invoices found.</td></tr>`;
  return list
    .map(
      (i) => `<tr>
    <td><a href="/invoices/${i.id}" data-link>${i.number}</a></td>
    <td>${esc(customerName(i.customerId))}</td>
    <td class="num">${money(i.amount)}</td>
    <td>${i.dueDate}</td>
    <td>${badge(i.status)}</td></tr>`,
    )
    .join("");
}
const invoiceTable = (list: Invoice[], label: string) => `
  <table aria-label="${label}"><thead><tr><th scope="col">Invoice</th><th scope="col">Customer</th><th scope="col" class="num">Amount</th><th scope="col">Due date</th><th scope="col">Status</th></tr></thead>
  <tbody>${invoiceRows(list)}</tbody></table>`;

export function dashboard(main: HTMLElement): void {
  const inv = state.invoices;
  const sum = (f: (i: Invoice) => boolean) => inv.filter(f).reduce((a, i) => a + i.amount, 0);
  const recent = [...inv].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 5);
  main.innerHTML = `
    <div class="page-head"><h1>Dashboard</h1><a class="btn btn-primary" href="/invoices?new=1" data-link>New invoice</a></div>
    <section aria-labelledby="kpi-h"><h2 id="kpi-h" class="sr-only">Key figures</h2>
      <div class="kpis">
        <div class="kpi"><p class="kpi-label">Outstanding</p><p class="kpi-value">${money(sum((i) => i.status === "sent" || i.status === "overdue"))}</p></div>
        <div class="kpi"><p class="kpi-label">Overdue</p><p class="kpi-value">${money(sum((i) => i.status === "overdue"))}</p></div>
        <div class="kpi"><p class="kpi-label">Paid</p><p class="kpi-value">${money(sum((i) => i.status === "paid"))}</p></div>
        <div class="kpi"><p class="kpi-label">Customers</p><p class="kpi-value">${state.customers.length}</p></div>
      </div>
    </section>
    <section aria-labelledby="recent-h" class="card">
      <div class="card-head"><h2 id="recent-h">Recent invoices</h2><a href="/invoices" data-link>View all invoices</a></div>
      ${invoiceTable(recent, "Recent invoices")}
    </section>`;
}

export function customers(main: HTMLElement): void {
  main.innerHTML = `
    <div class="page-head"><h1>Customers</h1><button type="button" class="btn btn-primary" id="toggle-new">New customer</button></div>
    ${statusBox}
    <form id="new-customer" class="card form" hidden aria-labelledby="nc-h">
      <h2 id="nc-h">New customer</h2>
      <div class="field"><label for="cust-name">Name</label><input id="cust-name" name="name" required autocomplete="off" /></div>
      <div class="field"><label for="cust-email">Email</label><input id="cust-email" name="email" type="email" required autocomplete="off" /></div>
      <div class="field"><label for="cust-company">Company</label><input id="cust-company" name="company" autocomplete="off" /></div>
      <div class="actions"><button type="submit" class="btn btn-primary">Save customer</button><button type="button" class="btn" id="cancel-new">Cancel</button></div>
    </form>
    <section class="card" aria-labelledby="cl-h">
      <h2 id="cl-h" class="sr-only">Customer list</h2>
      <div class="field inline"><label for="cust-search">Search customers</label><input id="cust-search" name="search" type="search" placeholder="Name, email or company" /></div>
      <table aria-label="Customers"><thead><tr><th scope="col">Name</th><th scope="col">Company</th><th scope="col">Email</th><th scope="col" class="num">Invoices</th></tr></thead><tbody id="cust-rows"></tbody></table>
    </section>`;
  const form = main.querySelector<HTMLFormElement>("#new-customer")!;
  const search = main.querySelector<HTMLInputElement>("#cust-search")!;
  const rows = () => {
    const q = search.value.trim().toLowerCase();
    const list = state.customers.filter((c) => !q || `${c.name} ${c.email} ${c.company}`.toLowerCase().includes(q));
    main.querySelector("#cust-rows")!.innerHTML = list.length
      ? list
          .map(
            (c) => `<tr>
      <td><a href="/customers/${c.id}" data-link>${esc(c.name)}</a></td><td>${esc(c.company)}</td><td>${esc(c.email)}</td>
      <td class="num">${state.invoices.filter((i) => i.customerId === c.id).length}</td></tr>`,
          )
          .join("")
      : `<tr><td colspan="4" class="muted">No customers match "${esc(q)}".</td></tr>`;
  };
  rows();
  search.addEventListener("input", rows);
  main.querySelector("#toggle-new")!.addEventListener("click", () => {
    form.hidden = false;
    form.querySelector("input")!.focus();
  });
  main.querySelector("#cancel-new")!.addEventListener("click", () => {
    form.hidden = true;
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
    form.hidden = true;
    rows();
    flash(main, `Customer added: ${c.name}`);
  });
}

export function customerDetail(main: HTMLElement, p: Record<string, string>): void {
  const c = state.customers.find((x) => x.id === p.id);
  if (!c) {
    main.innerHTML = `<h1>Customer not found</h1><p><a href="/customers" data-link>Back to customers</a></p>`;
    return;
  }
  const inv = state.invoices.filter((i) => i.customerId === c.id);
  main.innerHTML = `
    <p><a href="/customers" data-link>Back to customers</a></p>
    <div class="page-head"><h1>${esc(c.name)}</h1><a class="btn btn-primary" href="/invoices?new=1&customer=${c.id}" data-link>New invoice for this customer</a></div>
    <section class="card"><h2>Details</h2>
      <dl class="dl"><dt>Company</dt><dd>${esc(c.company) || "-"}</dd><dt>Email</dt><dd>${esc(c.email)}</dd><dt>Customer since</dt><dd>${c.createdAt}</dd>
      <dt>Total billed</dt><dd>${money(inv.reduce((a, i) => a + i.amount, 0))}</dd></dl></section>
    <section class="card" aria-labelledby="ci-h"><h2 id="ci-h">Invoices</h2>${invoiceTable(inv, `Invoices for ${esc(c.name)}`)}</section>`;
}

export function invoices(main: HTMLElement): void {
  const qs = new URLSearchParams(location.search);
  const opts = state.customers
    .map((c) => `<option value="${c.id}"${qs.get("customer") === c.id ? " selected" : ""}>${esc(c.name)} (${esc(c.company)})</option>`)
    .join("");
  main.innerHTML = `
    <div class="page-head"><h1>Invoices</h1><button type="button" class="btn btn-primary" id="toggle-new">New invoice</button></div>
    ${statusBox}
    <form id="new-invoice" class="card form" hidden aria-labelledby="ni-h">
      <h2 id="ni-h">New invoice</h2>
      <div class="field"><label for="inv-customer">Customer</label><select id="inv-customer" name="customer" required><option value="">Select a customer</option>${opts}</select></div>
      <div class="field"><label for="inv-amount">Amount (${state.settings.currency})</label><input id="inv-amount" name="amount" type="number" min="0.01" step="0.01" required /></div>
      <div class="field"><label for="inv-due">Due date</label><input id="inv-due" name="dueDate" type="date" required /></div>
      <div class="field"><label for="inv-notes">Notes</label><textarea id="inv-notes" name="notes" rows="3"></textarea></div>
      <div class="actions">
        <button type="submit" class="btn" name="intent" value="draft">Save draft</button>
        <button type="submit" class="btn btn-primary" name="intent" value="send">Send invoice to customer</button>
        <button type="button" class="btn btn-ghost" id="cancel-new">Cancel</button>
      </div>
    </form>
    <section class="card" aria-labelledby="il-h">
      <h2 id="il-h" class="sr-only">Invoice list</h2>
      <div class="field inline"><label for="inv-filter">Status</label>
        <select id="inv-filter" name="status"><option value="all">All</option><option value="draft">Draft</option><option value="sent">Sent</option><option value="paid">Paid</option><option value="overdue">Overdue</option></select></div>
      <div id="inv-table"></div>
    </section>`;
  const form = main.querySelector<HTMLFormElement>("#new-invoice")!;
  const filter = main.querySelector<HTMLSelectElement>("#inv-filter")!;
  const draw = () => {
    const list = [...state.invoices]
      .filter((i) => filter.value === "all" || i.status === filter.value)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    main.querySelector("#inv-table")!.innerHTML = invoiceTable(list, "Invoices");
  };
  draw();
  filter.addEventListener("change", draw);
  const open = () => {
    form.hidden = false;
    form.querySelector("select")!.focus();
  };
  if (qs.get("new")) open();
  main.querySelector("#toggle-new")!.addEventListener("click", open);
  main.querySelector("#cancel-new")!.addEventListener("click", () => {
    form.hidden = true;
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
    form.hidden = true;
    filter.value = "all";
    draw();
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
    main.innerHTML = `<h1>Invoice not found</h1><p><a href="/invoices" data-link>Back to invoices</a></p>`;
    return;
  }
  const tax = (inv.amount * state.settings.taxRate) / 100;
  main.innerHTML = `
    <p><a href="/invoices" data-link>Back to invoices</a></p>
    <div class="page-head"><h1>Invoice ${inv.number}</h1>${badge(inv.status)}</div>
    ${statusBox}
    <section class="card"><h2>Summary</h2>
      <dl class="dl"><dt>Customer</dt><dd><a href="/customers/${inv.customerId}" data-link>${esc(customerName(inv.customerId))}</a></dd>
      <dt>Amount</dt><dd>${money(inv.amount)}</dd><dt>Tax (${state.settings.taxRate}%)</dt><dd>${money(tax)}</dd><dt>Total</dt><dd><strong>${money(inv.amount + tax)}</strong></dd>
      <dt>Due date</dt><dd>${inv.dueDate}</dd><dt>Notes</dt><dd>${esc(inv.notes) || "-"}</dd></dl>
      <div class="actions">
        ${inv.status === "draft" ? `<button type="button" class="btn btn-primary" id="send">Send invoice to customer</button>` : ""}
        ${inv.status !== "paid" ? `<button type="button" class="btn btn-primary" id="paid">Mark as paid</button>` : ""}
        <button type="button" class="btn btn-danger" id="delete">Delete invoice</button>
      </div>
    </section>`;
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
  main.querySelector("#delete")!.addEventListener("click", () => {
    if (!confirm(`Delete invoice ${inv.number}? This cannot be undone.`)) return;
    state.invoices = state.invoices.filter((x) => x.id !== inv.id);
    save();
    navigate("/invoices");
    flash(document.getElementById("main")!, `Invoice ${inv.number} deleted`, "danger");
  });
}

export function team(main: HTMLElement): void {
  main.innerHTML = `
    <div class="page-head"><h1>Team</h1></div>
    ${statusBox}
    <section class="card" aria-labelledby="tm-h"><h2 id="tm-h">Members</h2>
      <table aria-label="Team members"><thead><tr><th scope="col">Name</th><th scope="col">Email</th><th scope="col">Role</th><th scope="col">Status</th></tr></thead><tbody id="tm-rows"></tbody></table></section>
    <form id="invite" class="card form" aria-labelledby="invite-h">
      <h2 id="invite-h">Invite member</h2>
      <div class="field"><label for="invite-email">Email</label><input id="invite-email" name="email" type="email" required autocomplete="off" /></div>
      <div class="field"><label for="invite-role">Role</label><select id="invite-role" name="role"><option value="Member">Member</option><option value="Admin">Admin</option></select></div>
      <div class="actions"><button type="submit" class="btn btn-primary">Send invite</button></div>
    </form>`;
  const rows = () => {
    main.querySelector("#tm-rows")!.innerHTML = state.members
      .map((m) => `<tr><td>${esc(m.name || "-")}</td><td>${esc(m.email)}</td><td>${m.role}</td><td>${m.status}</td></tr>`)
      .join("");
  };
  rows();
  const form = main.querySelector<HTMLFormElement>("#invite")!;
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const d = new FormData(form);
    const email = String(d.get("email")).trim();
    state.members.push({ id: uid("m"), email, name: "", role: d.get("role") === "Admin" ? "Admin" : "Member", status: "Invited" });
    save();
    form.reset();
    rows();
    flash(main, `Invite sent to ${email}`);
  });
}

export function settings(main: HTMLElement): void {
  const s = state.settings;
  const cur = ["USD", "EUR", "GBP", "PHP", "CAD", "AUD"]
    .map((c) => `<option${c === s.currency ? " selected" : ""}>${c}</option>`)
    .join("");
  main.innerHTML = `
    <div class="page-head"><h1>Settings</h1></div>
    ${statusBox}
    <form id="settings" class="card form" aria-labelledby="bs-h">
      <h2 id="bs-h">Business</h2>
      <div class="field"><label for="set-name">Business name</label><input id="set-name" name="businessName" value="${esc(s.businessName)}" required /></div>
      <div class="field"><label for="set-currency">Currency</label><select id="set-currency" name="currency">${cur}</select></div>
      <div class="field"><label for="set-tax">Tax rate (%)</label><input id="set-tax" name="taxRate" type="number" min="0" max="100" step="0.1" value="${s.taxRate}" required /></div>
      <div class="actions"><button type="submit" class="btn btn-primary">Save changes</button></div>
    </form>
    <section class="card danger-zone" aria-labelledby="dz-h">
      <h2 id="dz-h">Danger zone</h2>
      <p>Deleting the workspace removes all customers, invoices and team members. In this demo it restores the sample data.</p>
      <button type="button" class="btn btn-danger" id="delete-ws">Delete workspace</button>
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
  main.querySelector("#delete-ws")!.addEventListener("click", () => {
    if (!confirm("Delete this workspace? All data will be removed.")) return;
    resetDemo();
    render();
    flash(document.getElementById("main")!, "Workspace deleted. Sample data restored.", "danger");
  });
}

export function help(main: HTMLElement): void {
  const qa: [string, string][] = [
    ["How do I create an invoice?", `Go to <a href="/invoices" data-link>Invoices</a> and click "New invoice". Pick a customer, enter the amount and due date, add optional notes, then click "Save draft".`],
    ["How do I send an invoice?", `In the new invoice form click "Send invoice to customer", or open a draft invoice and click "Send invoice to customer". Its status changes to Sent.`],
    ["How do I add a customer?", `Go to <a href="/customers" data-link>Customers</a>, click "New customer", fill in name, email and company, then click "Save customer".`],
    ["How do I invite a teammate?", `Go to <a href="/team" data-link>Team</a>, enter their email under "Invite member", choose Admin or Member, and click "Send invite".`],
    ["How do I change the tax rate?", `Go to <a href="/settings" data-link>Settings</a>, update "Tax rate (%)" and click "Save changes". Invoice totals use the new rate.`],
    ["How do I mark an invoice as paid?", `Open the invoice from <a href="/invoices" data-link>Invoices</a> and click "Mark as paid".`],
  ];
  main.innerHTML = `<div class="page-head"><h1>Help</h1></div>
    <section class="card" aria-labelledby="faq-h"><h2 id="faq-h">Frequently asked questions</h2>
    ${qa.map(([q, a]) => `<details class="faq"><summary>${q}</summary><p>${a}</p></details>`).join("")}</section>`;
}
