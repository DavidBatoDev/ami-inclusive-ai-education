/**
 * Knows when the host app has finished reacting to an action. Single-page apps save with fetch
 * and then re-render, so a fixed pause reports a result before the new state is on screen. This
 * tracks the app's in-flight requests and DOM changes; the widget's own requests are ignored.
 */
export class PageActivity {
  private pending = 0;
  private lastChange = Date.now();

  constructor(
    private readonly win: Window & typeof globalThis,
    /** True for requests the widget makes itself (its polling never lets the page go idle). */
    private readonly ignoreUrl: (url: string) => boolean,
    /** True for the widget's own nodes, whose updates are not page activity. */
    private readonly isOwn: (node: Node) => boolean,
  ) {}

  install(): this {
    const marker = "__amiActivity";
    const scope = this.win as unknown as Record<string, unknown>;
    if (scope[marker]) return this;
    scope[marker] = true;
    const start = (url: string) => {
      if (this.ignoreUrl(url)) return false;
      this.pending += 1;
      this.lastChange = Date.now();
      return true;
    };
    const end = () => {
      this.pending = Math.max(0, this.pending - 1);
      this.lastChange = Date.now();
    };
    const originalFetch = this.win.fetch;
    if (typeof originalFetch === "function") {
      this.win.fetch = ((input: RequestInfo | URL, init?: RequestInit) => {
        const url =
          typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
        const counted = start(url);
        const request = originalFetch.call(this.win, input, init);
        return counted ? request.finally(end) : request;
      }) as typeof fetch;
    }
    const xhr = this.win.XMLHttpRequest?.prototype;
    if (xhr) {
      const open = xhr.open;
      const send = xhr.send;
      const urls = new WeakMap<XMLHttpRequest, string>();
      xhr.open = function (this: XMLHttpRequest, ...args: unknown[]) {
        urls.set(this, String(args[1]));
        return (open as (...values: unknown[]) => void).apply(this, args);
      } as typeof xhr.open;
      xhr.send = function (this: XMLHttpRequest, body?: Document | XMLHttpRequestBodyInit | null) {
        if (start(urls.get(this) ?? "")) this.addEventListener("loadend", end, { once: true });
        return send.call(this, body);
      };
    }
    new this.win.MutationObserver((records) => {
      if (records.some((record) => !this.isOwn(record.target))) this.lastChange = Date.now();
    }).observe(this.win.document.documentElement, {
      subtree: true,
      childList: true,
      attributes: true,
      characterData: true,
    });
    return this;
  }

  /** Resolves once no app request is in flight and the page has been quiet, or at the cap. */
  async idle(quietMs = 300, maxMs = 5000): Promise<void> {
    const deadline = Date.now() + maxMs;
    while (Date.now() < deadline) {
      if (this.pending === 0 && Date.now() - this.lastChange >= quietMs) return;
      await new Promise((resolve) => this.win.setTimeout(resolve, 50));
    }
  }
}
