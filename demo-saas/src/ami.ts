const DEFAULT_SCRIPT = "https://ami-blue-phi.vercel.app/widget/ami.js";
const DEFAULT_API = "https://ohyjmfttqwqnmdzmrtvc.supabase.co/functions/v1/widget";

export function loadAmi(): void {
  const agent = (import.meta.env.VITE_AMI_AGENT as string | undefined)?.trim();
  if (!agent) {
    console.info("[Ledgerly] Ami widget not loaded: set VITE_AMI_AGENT in demo-saas/.env to a deployment public id.");
    return;
  }
  const src = (import.meta.env.VITE_AMI_SCRIPT_URL as string | undefined)?.trim() || DEFAULT_SCRIPT;
  const api = (import.meta.env.VITE_AMI_API as string | undefined)?.trim() || DEFAULT_API;
  const s = document.createElement("script");
  s.src = src;
  s.defer = true;
  s.dataset.agent = agent;
  s.dataset.amiApi = api;
  document.body.appendChild(s);
}
