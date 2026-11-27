import { PilotWidget } from "./pilot-widget";

declare global {
  interface Window {
    __amiLoaded?: boolean;
    /** For single-page apps that learn who the user is after load. */
    Ami?: {
      identify(identity: { userId: string; userHash: string }): void;
      reset(): void;
    };
  }
}

function mount(): void {
  const script =
    (document.currentScript as HTMLScriptElement | null) ??
    document.querySelector<HTMLScriptElement>("script[data-agent]");
  const publicId = script?.dataset.agent;
  if (!script || !publicId) {
    console.error("Ami: add data-agent to the script tag.");
    return;
  }
  if (window.__amiLoaded) return;
  window.__amiLoaded = true;
  const apiUrl =
    script.dataset.amiApi ?? new URL(script.src).origin;
  const signed =
    script.dataset.userId && script.dataset.userHash
      ? { userId: script.dataset.userId, userHash: script.dataset.userHash }
      : null;
  let host = document.createElement("div");
  host.id = "ami-embed";
  const pilot = (identity: { userId: string; userHash: string } | null) => {
    host.remove();
    host = document.createElement("div");
    host.id = "ami-embed";
    document.documentElement.append(host);
    new PilotWidget({ apiUrl, publicId, identity }, host);
  };
  const start = () => {
    pilot(signed);
    window.Ami = {
      identify: (identity) => {
        if (!/^[0-9a-f]{64}$/.test(identity.userHash) || !identity.userId) {
          console.error("Ami: identify() needs userId and a 64-character hex userHash.");
          return;
        }
        pilot(identity);
      },
      reset: () => pilot(null),
    };
  };
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start, { once: true });
  } else {
    start();
  }
}

mount();
