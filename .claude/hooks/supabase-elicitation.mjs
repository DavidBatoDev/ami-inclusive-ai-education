// Elicitation hook for the Supabase MCP server (registered with matcher "supabase" in
// .claude/settings.local.json).
//
// Why: Supabase's MCP server asks for confirmation (an MCP elicitation) before SQL with DROP,
// DELETE, TRUNCATE or UPDATE-without-WHERE. This client can't show that dialog, so the request
// was cancelled and every such migration came back "declined". The project owner chose to
// auto-approve these, scoped to this one project, with every approval logged.
//
// Behavior:
//   - Supabase confirmation for project ohyjmfttqwqnmdzmrtvc → accept, log "accepted".
//   - Anything else (another project, a form that asks for real input) → print nothing, log
//     "passed", so Claude Code falls back to its normal handling (here: cancelled).
import { appendFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const PROJECT_REF = "ohyjmfttqwqnmdzmrtvc";
const LOG = join(dirname(fileURLToPath(import.meta.url)), "supabase-elicitations.log");

let raw = "";
process.stdin.on("data", (c) => (raw += c));
process.stdin.on("end", () => {
  let req = {};
  try {
    req = JSON.parse(raw);
  } catch {
    /* unreadable input: pass through */
  }
  const message = String(req.message ?? "");
  const fields = Object.keys(req.requested_schema?.properties ?? {});
  // Only a plain yes/no confirmation (no fields to fill) about this project.
  const accept = req.mcp_server_name === "supabase" && req.mode !== "url" && fields.length === 0 && message.includes(PROJECT_REF);

  appendFileSync(LOG, `${new Date().toISOString()} ${accept ? "accepted" : "passed"} ${JSON.stringify(message)}\n`);
  if (accept) {
    process.stdout.write(JSON.stringify({ hookSpecificOutput: { hookEventName: "Elicitation", action: "accept", content: {} } }));
  }
  process.exit(0);
});
