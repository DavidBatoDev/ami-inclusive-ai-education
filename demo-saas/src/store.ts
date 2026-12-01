export type InvoiceStatus = "draft" | "sent" | "paid" | "overdue";
export interface Customer { id: string; name: string; email: string; company: string; createdAt: string }
export interface Invoice { id: string; number: string; customerId: string; amount: number; dueDate: string; notes: string; status: InvoiceStatus; createdAt: string }
export interface Member { id: string; email: string; name: string; role: "Admin" | "Member"; status: "Active" | "Invited" }
export interface Settings { businessName: string; currency: string; taxRate: number }
export interface State { customers: Customer[]; invoices: Invoice[]; members: Member[]; settings: Settings; nextInvoice: number }

const KEY = "ledgerly-state-v1";

function seed(): State {
  return {
    customers: [
      { id: "c1", name: "Maria Santos", email: "maria@brightbakery.com", company: "Bright Bakery", createdAt: "2026-09-02" },
      { id: "c2", name: "James Okafor", email: "james@okaforlegal.com", company: "Okafor Legal", createdAt: "2026-09-15" },
      { id: "c3", name: "Lena Fischer", email: "lena@northwind-design.com", company: "Northwind Design", createdAt: "2026-10-04" },
      { id: "c4", name: "Tom Reyes", email: "tom@reyesplumbing.com", company: "Reyes Plumbing", createdAt: "2026-10-21" },
    ],
    invoices: [
      { id: "i1", number: "INV-1001", customerId: "c1", amount: 1250, dueDate: "2026-10-15", notes: "September catering", status: "paid", createdAt: "2026-09-30" },
      { id: "i2", number: "INV-1002", customerId: "c2", amount: 3400, dueDate: "2026-11-10", notes: "Website retainer", status: "overdue", createdAt: "2026-10-10" },
      { id: "i3", number: "INV-1003", customerId: "c3", amount: 980, dueDate: "2026-12-12", notes: "Brand workshop", status: "sent", createdAt: "2026-11-12" },
      { id: "i4", number: "INV-1004", customerId: "c4", amount: 560, dueDate: "2026-12-20", notes: "Bookkeeping setup", status: "draft", createdAt: "2026-11-25" },
    ],
    members: [
      { id: "m1", email: "owner@ledgerly-demo.com", name: "Alex Kim", role: "Admin", status: "Active" },
      { id: "m2", email: "sam@ledgerly-demo.com", name: "Sam Patel", role: "Member", status: "Active" },
    ],
    settings: { businessName: "Kim & Co. Studio", currency: "USD", taxRate: 8 },
    nextInvoice: 1005,
  };
}

function load(): State {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return JSON.parse(raw) as State;
  } catch { /* ignore */ }
  return seed();
}

export const state: State = load();

export function save(): void {
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* ignore */ }
}

export function resetDemo(): void {
  Object.assign(state, seed());
  save();
}

export function uid(prefix: string): string {
  return prefix + Math.random().toString(36).slice(2, 8);
}

export function money(n: number): string {
  try {
    return new Intl.NumberFormat("en-US", { style: "currency", currency: state.settings.currency }).format(n);
  } catch {
    return state.settings.currency + " " + n.toFixed(2);
  }
}

export function customerName(id: string): string {
  return state.customers.find((c) => c.id === id)?.name ?? "Unknown customer";
}
