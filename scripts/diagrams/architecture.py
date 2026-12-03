"""Generates docs/architecture/ami-architecture.drawio (3 pages).

Run:  python scripts/diagrams/architecture.py
Then export each page to an editable SVG with draw.io desktop (see docs/architecture/README.md).
The .drawio file is the source of truth; edit it in draw.io directly, or change this script and
re-run it. Re-running overwrites manual edits.
"""
from html import escape
from pathlib import Path

OUT = Path(__file__).resolve().parents[2] / "docs" / "architecture" / "ami-architecture.drawio"

# Palette: one blue accent, neutral grays (Ami's no-vibecoded-UI rule).
INK, BODY, MUTED = "#0F172A", "#1E293B", "#64748B"
LINE, LINE_SOFT, PANEL, WHITE = "#94A3B8", "#CBD5E1", "#F8FAFC", "#FFFFFF"
BLUE, BLUE_TINT = "#2563EB", "#EFF6FF"

FONT = "fontFamily=Helvetica;"
CONTAINER = (f"rounded=1;arcSize=1;whiteSpace=wrap;html=1;fillColor={PANEL};strokeColor={LINE_SOFT};"
             f"verticalAlign=top;align=left;spacingLeft=14;spacingTop=8;fontSize=15;fontColor={INK};{FONT}")
GROUP = (f"rounded=1;arcSize=2;whiteSpace=wrap;html=1;fillColor={WHITE};strokeColor={LINE_SOFT};dashed=0;"
         f"verticalAlign=top;align=left;spacingLeft=10;spacingTop=6;fontSize=13;fontColor={INK};{FONT}")
NODE = (f"rounded=1;arcSize=5;whiteSpace=wrap;html=1;fillColor={WHITE};strokeColor={LINE};"
        f"verticalAlign=top;align=left;spacingLeft=8;spacingRight=6;spacingTop=4;fontSize=11;fontColor={BODY};{FONT}")
ACCENT = NODE.replace(f"fillColor={WHITE};strokeColor={LINE}", f"fillColor={BLUE_TINT};strokeColor={BLUE}")
TEXT = f"text;html=1;align=left;verticalAlign=top;whiteSpace=wrap;fontSize=11;fontColor={BODY};{FONT}"
ACTOR = (f"shape=umlActor;verticalLabelPosition=bottom;verticalAlign=top;html=1;outlineConnect=0;"
         f"fillColor={WHITE};strokeColor={INK};fontSize=12;fontColor={INK};fontStyle=1;{FONT}")
EDGE = (f"edgeStyle=orthogonalEdgeStyle;rounded=1;html=1;strokeColor={MUTED};strokeWidth=1.3;fontSize=10;"
        f"fontColor={BODY};labelBackgroundColor={WHITE};endArrow=block;endFill=1;endSize=6;{FONT}")
EDGE_BLUE = EDGE.replace(f"strokeColor={MUTED};strokeWidth=1.3", f"strokeColor={BLUE};strokeWidth=1.8")
EDGE_SECRET = EDGE + "dashed=1;dashPattern=6 4;"


def label(title: str, body: str = "", sub: str = "") -> str:
    out = f"<b>{title}</b>"
    if sub:
        out += f"<br><font color='{MUTED}' style='font-size:10px'>{sub}</font>"
    if body:
        out += "<br>" + body
    return out


class Page:
    def __init__(self, name: str, w: int, h: int):
        self.name, self.w, self.h, self.cells, self.n = name, w, h, [], 0

    def _id(self, hint: str) -> str:
        self.n += 1
        return f"{hint}-{self.n}"

    def box(self, html: str, x, y, w, h, style=NODE, hint="n") -> str:
        cid = self._id(hint)
        self.cells.append(
            f'<mxCell id="{cid}" value="{escape(html)}" style="{style}" vertex="1" parent="1">'
            f'<mxGeometry x="{x}" y="{y}" width="{w}" height="{h}" as="geometry"/></mxCell>')
        return cid

    def edge(self, src, tgt, text="", style=EDGE, extra="", points=(), pos=0.0) -> str:
        cid = self._id("e")
        pts = "".join(f'<mxPoint x="{px}" y="{py}"/>' for px, py in points)
        pts = f'<Array as="points">{pts}</Array>' if pts else ""
        self.cells.append(
            f'<mxCell id="{cid}" value="{escape(text)}" style="{style}{extra}" edge="1" parent="1" '
            f'source="{src}" target="{tgt}"><mxGeometry x="{pos}" relative="1" as="geometry">{pts}</mxGeometry></mxCell>')
        return cid

    def line(self, x1, y1, x2, y2, text="", style=EDGE) -> str:
        cid = self._id("l")
        self.cells.append(
            f'<mxCell id="{cid}" value="{escape(text)}" style="{style}" edge="1" parent="1">'
            f'<mxGeometry relative="1" as="geometry"><mxPoint x="{x1}" y="{y1}" as="sourcePoint"/>'
            f'<mxPoint x="{x2}" y="{y2}" as="targetPoint"/></mxGeometry></mxCell>')
        return cid

    def xml(self, idx: int) -> str:
        body = "".join(self.cells)
        return (f'<diagram id="page-{idx}" name="{escape(self.name)}"><mxGraphModel dx="1400" dy="900" grid="1" '
                f'gridSize="10" guides="1" tooltips="1" connect="1" arrows="1" fold="1" page="1" pageScale="1" '
                f'pageWidth="{self.w}" pageHeight="{self.h}" background="{WHITE}" math="0" shadow="0"><root>'
                f'<mxCell id="0"/><mxCell id="1" parent="0"/>{body}</root></mxGraphModel></diagram>')


def title(p: Page, t: str, sub: str):
    p.box(f"<b style='font-size:22px'>{t}</b><br><font color='{MUTED}' style='font-size:12px'>{sub}</font>",
          40, 16, p.w - 80, 56, TEXT)


# ------------------------------------------------------------------------------------------------
# Page 1 — System architecture
# ------------------------------------------------------------------------------------------------
def system() -> Page:
    p = Page("1 · System architecture", 1960, 1200)
    title(p, "Ami — system architecture",
          "Multi-tenant AI helper for a business's own website. Dashboard on Vercel, everything else on Supabase. "
          "Blue = public widget plane · gray = signed-in dashboard plane · dashed = secrets.")

    admin = p.box("Business<br>team", 70, 300, 40, 70, ACTOR, "actor")
    visitor = p.box("Website<br>visitor", 70, 900, 40, 70, ACTOR, "actor")

    # --- Column A: dashboard (x 150–520) --------------------------------------------------------
    A = 150
    dash = p.box(label("Web dashboard — src/web/",
                       sub="Hosted on Vercel (static Vite build, deployed on git push) · React 19 · Vite 8 · "
                           "Tailwind 4 · brand kit in src/brand, src/components/ui"),
                 A, 90, 370, 570, CONTAINER, "dash")
    screens = [
        ("Auth + welcome tour", "auth.tsx · welcome.tsx (6 slides)"),
        ("Workspace + settings", "workspace.tsx · settings.tsx"),
        ("Overview", "overview.tsx"),
        ("Agents + Agent studio", "agents.tsx · agent-studio.tsx"),
        ("Model providers", "providers.tsx · BYOK / credits"),
        ("Knowledge", "knowledge*.tsx · uploads.tsx"),
        ("Website deployments", "deployments.tsx · snippet"),
        ("Executions", "steps, approvals, citations"),
        ("Usage", "usage.tsx · cost per model call"),
        ("Templates", "screens/templates"),
    ]
    for i, (t, s) in enumerate(screens):
        p.box(label(t, sub=s), A + 15 + (i % 2) * 172, 165 + (i // 2) * 56, 166, 48, NODE, "scr")
    api = p.box(label("api.ts — data access",
                      "supabase-js client with the public anon key + the user's JWT.<br>"
                      "Direct table reads/writes · functions.invoke() · Storage uploads"),
                A + 15, 455, 340, 70, ACCENT, "api")
    static = p.box(label("Static asset /widget/ami.js",
                         "Built by npm run build:widget (widget/ → public/widget/), served by Vercel.<br>"
                         "vercel.json: CORS *, cache 5 min; SPA rewrite for other paths"),
                   A + 15, 545, 340, 80, NODE, "static")

    # --- Column A: host site + widget -----------------------------------------------------------
    p.box(label("Business website / web app",
                sub="Any origin on the deployment's allowlist. Demo: demo-saas/ Codebit "
                    "(Blockly + Monaco + micro:bit simulator)"),
          A, 710, 370, 460, CONTAINER, "host")
    snippet = p.box(label("Install snippet before &lt;/body&gt;",
                          "&lt;script src=\"…/widget/ami.js\" data-agent=\"&lt;public id&gt;\"<br>"
                          "data-ami-api=\"…/functions/v1/widget\" defer&gt;"),
                    A + 15, 775, 340, 56, NODE, "snip")
    widget = p.box(label("Ami widget — widget/src → ami.js",
                         sub="Shadow DOM: host CSS can't reach in; never reads host styles"),
                   A + 15, 845, 340, 310, GROUP, "widget")
    mods = [
        ("pilot-widget.ts", "launcher, chat, step card, Back/Next"),
        ("pilot-state.ts", "session + task state (zod)"),
        ("page-surface.ts", "observe the page, run commands"),
        ("accessible.ts", "a11y tree, sensitive-field redaction"),
        ("pointer.ts · visibility.ts", "on-page pointer, true visibility"),
        ("page-activity.ts", "wait until fetch + DOM settle"),
        ("drag-watch.ts", "verify drag-and-drop steps"),
        ("label-match · dock · markdown", "label match, docking, safe text"),
    ]
    for i, (t, s) in enumerate(mods):
        p.box(label(t, sub=s), A + 25 + (i % 2) * 162, 892 + (i // 2) * 64, 156, 56, NODE, "mod")

    # --- Column B: Supabase (x 620–1520) --------------------------------------------------------
    S = 620
    p.box(label("Supabase project", sub="Postgres · Auth · Edge Functions (Deno) · Vault · Storage · AI embeddings"),
          S, 90, 900, 1080, CONTAINER, "supa")
    auth = p.box(label("Supabase Auth", "Email + password · issues JWTs for dashboard users"),
                 S + 20, 148, 300, 48, NODE, "auth")
    p.box(label("Trust planes",
                "<b>Dashboard</b>: user JWT → RLS, or a function checks the role, then uses the service role.<br>"
                "<b>Widget</b>: no Supabase session; the widget function enforces origin + session token itself."),
          S + 340, 146, 540, 50, TEXT, "planes")

    fns = p.box(label("Edge Functions — supabase/functions/"), S + 20, 225, 840, 330, GROUP, "fns")
    fx = [S + 35, S + 240, S + 445, S + 650]
    p.box(label("providers", "create (validates key by listing models) · update · revoke · test · "
                             "models<br><br>Owner/admin only. Keys go straight to Vault; responses never "
                             "include a key or its Vault id."),
          fx[0], 260, 195, 160, NODE, "fn")
    p.box(label("agents-assist", "Drafts or revises an agent with one <i>propose_agent</i> tool call: "
                                 "name, description, instructions, style, allowed website actions, "
                                 "approval mode."),
          fx[1], 260, 195, 160, NODE, "fn")
    f_know = p.box(label("knowledge", "create_source · new_version · ingest · cancel · delete_source · "
                                      "search (retrieval test)<br><br>Embedding pump: one leased chain per "
                                      "workspace (30 s lease, heartbeat, resumable)."),
                   fx[2], 260, 195, 160, NODE, "fn")
    f_widget = p.box(label("widget", "Public protocol + planner<br>/api/public/v1/deployments/:public_id/…<br>"
                                     "sessions · tasks · poll · observe · guide · cancel · approvals · "
                                     "commands claim/result · handoff<br>Planner → validator → verifier"),
                     fx[3], 260, 195, 160, ACCENT, "fn")
    p.box(label("_shared/http.ts", "CORS, JWT auth, role checks (owner / admin / member), service-role "
                                   "client, hashing"),
          fx[0], 435, 195, 105, NODE, "sh")
    s_vault = p.box(label("_shared/vault.ts", "storeSecret · readSecret · updateSecret · deleteSecret via "
                                              "service-role-only vault_* RPCs"),
                    fx[1], 435, 195, 105, NODE, "sh")
    s_know = p.box(label("_shared/knowledge.ts", "Extract PDF/DOCX/PPTX/MD/text · crawl (same origin, depth ≤3, "
                                                 "≤30 pages, robots.txt, no private IPs) · chunks ≤1,400 chars · "
                                                 "embed"),
                   fx[2], 435, 195, 105, NODE, "sh")
    s_llm = p.box(label("_shared/llm.ts — model gateway", "OpenAI Responses / Anthropic Messages, one tool call; "
                                                         "writes usage_records; Ami credits reserve → settle"),
                  fx[3], 435, 195, 105, ACCENT, "sh")

    db = p.box(label("Postgres + pgvector",
                     sub="supabase/migrations/0005–0013 · row-level security on every table"),
               S + 20, 580, 540, 570, GROUP, "db")
    lx, rx, cw = S + 35, S + 295, 250
    doms = [
        (lx, 625, 92, "Workspaces", "organizations · organization_members (owner / admin / member) · audit_records"
                                    "<br>RPC create_organization (caller becomes owner)"),
        (rx, 625, 92, "Model providers", "provider_connections: provider, funding_source (byok | platform), "
                                         "key_hint, models; credential_secret_id hidden from browsers by "
                                         "column grants"),
        (lx, 727, 120, "Agents", "agents: instructions, style, permission_policy, execution_limits, model_routes "
                                 "(trigger rejects revoked or foreign connections)<br>agent_knowledge_bindings "
                                 "(≤5 bases)"),
        (rx, 727, 120, "Knowledge", "knowledge_bases · knowledge_sources (active + published version) · "
                                    "knowledge_versions (immutable) · knowledge_chunks vector(384) + tsvector"
                                    "<br>RPCs set_source_publication, match_knowledge"),
        (lx, 857, 135, "Website runtime", "deployments (public id, allowed origins) · deployment_secrets · "
                                          "visitor_sessions · visitor_daily_usage · executions (+ guide_plan) · "
                                          "execution_steps · execution_approvals · execution_events · "
                                          "app_screens · app_controls (learned app map)"),
        (rx, 857, 135, "Usage + Ami credits", "usage_records (tokens, cost per call) · usage_budgets "
                                              "(CHECK spent + reserved ≤ granted) · credit_grants<br>"
                                              "RPCs grant_ami_credits (service role), reserve_credits, "
                                              "settle_credits"),
        (lx, 1002, 135, "Isolation", "RLS helpers private.is_member / is_admin / is_owner. Composite "
                                     "(org_id, id) foreign keys block cross-workspace references. Prefixed "
                                     "ids: org_…, agt_…, kv_…"),
        (rx, 1002, 135, "private schema + service-role RPCs", "knowledge_pumps (per-workspace lease) · "
                                                              "knowledge_pump_lease / release · vault_store / "
                                                              "read / update / delete_secret (execute granted "
                                                              "to service_role only)"),
    ]
    for x, y, h, t, b in doms:
        p.box(label(t, b), x, y, cw, h, NODE, "dom")

    R = S + 600  # right column inside Supabase (x 1220–1480)
    vault = p.box(label("Supabase Vault", "BYOK provider keys + site secrets, encrypted at rest. Only "
                                          "service-role RPCs can read them."),
                  R, 580, 260, 85, NODE, "vault")
    store = p.box(label("Storage — bucket knowledge (private)", "&lt;org&gt;/&lt;source&gt;/&lt;version&gt;/"
                                                                "&lt;file&gt; · ≤25 MB · PDF, DOCX, PPTX, "
                                                                "Markdown, text"),
                  R, 690, 260, 85, NODE, "store")
    emb = p.box(label("Built-in embeddings", "gte-small, 384 dimensions, runs inside Supabase; no key needed"),
                R, 800, 260, 70, NODE, "emb")
    secrets = p.box(label("Function secrets", "Built-in SUPABASE_URL / ANON_KEY / SERVICE_ROLE_KEY<br>"
                                              "MODEL_CATALOG — capabilities + prices<br>WIDGET_PEPPER — "
                                              "visitor key derivation<br>AMI_OPENAI_API_KEY / "
                                              "AMI_ANTHROPIC_API_KEY — Ami credits<br>(llm.ts reads the Ami keys + catalog)"),
                    R, 895, 260, 140, NODE, "sec")

    # --- Column C: external + notes (x 1580–1910) -----------------------------------------------
    C = 1580
    p.box(label("External services"), C, 90, 330, 320, CONTAINER, "ext")
    openai = p.box(label("OpenAI — Responses API", "Business's key (BYOK) or Ami's key (Ami credits)"),
                   C + 20, 140, 290, 62, NODE, "llm")
    anthropic = p.box(label("Anthropic — Messages API", "Business's key (BYOK) or Ami's key (Ami credits)"),
                      C + 20, 222, 290, 62, NODE, "llm")
    crawl = p.box(label("Business help sites", "Crawled into knowledge on request (same origin + path prefix)"),
                  C + 20, 304, 290, 62, NODE, "crawl")

    p.box(label("Widget safety rules",
                "• Origin allowlist; session token stored as a SHA-256 hash<br>"
                "• Rate limits: 10 sessions / 10 min, 20 tasks / session, 10 live tasks / workspace, "
                "daily runs per visitor<br>"
                "• Page, task, app map and passages are data, never instructions<br>"
                "• Sensitive fields refused; risk = max(deterministic rules, model intent)<br>"
                "• Approvals bound to an action digest, expire in 5 min<br>"
                "• Claim re-checks approval, consent and the agent's policy digest<br>"
                "• Results verified against a fresh observation; misses never repeated<br>"
                "• Send / pay / delete / invite / cancel always handed back to the visitor<br>"
                "• Citations only from published knowledge used this turn"),
          C, 440, 330, 330, GROUP, "rules")
    p.box(label("Legend",
                f"<font color='{BLUE}'><b>━━ blue</b></font> public widget plane (no Supabase session)<br>"
                f"<font color='{MUTED}'><b>━━ gray</b></font> signed-in dashboard plane / server calls<br>"
                f"<font color='{MUTED}'><b>╍╍ dashed</b></font> secret or credential access<br>"
                f"<span style='background:{BLUE_TINT}'>&nbsp;tinted&nbsp;</span> boxes are the main entry points"),
          C, 795, 330, 115, GROUP, "legend")

    # --- Edges ----------------------------------------------------------------------------------
    p.edge(admin, dash, "manages", extra="exitX=1;exitY=0.5;entryX=0;entryY=0.38;")
    p.edge(api, auth, "sign in<br>→ JWT", extra="exitX=1;exitY=0.2;entryX=0;entryY=0.5;",
           points=[(560, 469), (560, 172)])
    p.edge(api, fns, "functions.invoke<br>+ JWT", extra="exitX=1;exitY=0.5;entryX=0;entryY=0.5;",
           points=[(575, 490), (575, 390)])
    p.edge(api, db, "reads + writes<br>as the user (RLS)", extra="exitX=1;exitY=0.85;entryX=0;entryY=0.1;",
           points=[(590, 514), (590, 637)])
    p.edge(api, store, "upload knowledge files", extra="exitX=0.5;exitY=1;entryX=0;entryY=0.85;",
           points=[(335, 535), (535, 535), (535, 1160), (1210, 1160), (1210, 762)], pos=-0.1)
    p.edge(visitor, widget, "asks ·<br>approves", EDGE_BLUE, "exitX=1;exitY=0.5;entryX=0;entryY=0.25;")
    p.edge(snippet, static, "loads<br>script", EDGE_BLUE, "exitX=1;exitY=0.5;entryX=1;entryY=0.5;",
           points=[(545, 803), (545, 585)])
    p.edge(widget, f_widget, "public widget protocol over HTTPS (origin allowlist + session token)", EDGE_BLUE,
           "exitX=1;exitY=0.12;entryX=0.5;entryY=0;", points=[(605, 882), (605, 205), (1367, 205)], pos=0.45)
    p.edge(fns, db, "service role (after explicit checks)", extra="exitX=0.2;exitY=1;entryX=0.3;entryY=0;")
    p.edge(s_vault, vault, "vault_* RPCs", EDGE_SECRET, "exitX=0.7;exitY=1;entryX=0.5;entryY=0;",
           points=[(996, 567), (1350, 567)])
    p.edge(s_know, store, "read files", extra="exitX=0.85;exitY=1;entryX=0;entryY=0.5;",
           points=[(1230 - 30, 560), (1200, 732)], pos=0.3)
    p.edge(s_know, emb, "embed", extra="exitX=0.85;exitY=1;entryX=0;entryY=0.5;",
           points=[(1200, 560), (1200, 835)], pos=0.5)
    p.edge(f_know, crawl, "crawl help sites", extra="exitX=0.8;exitY=0;entryX=0;entryY=0.5;",
           points=[(1221, 240), (1545, 240), (1545, 335)], pos=-0.2)
    p.edge(s_llm, openai, "one tool call", extra="exitX=1;exitY=0.25;entryX=0;entryY=0.5;",
           points=[(1545, 461), (1545, 171)], pos=0.6)
    p.edge(s_llm, anthropic, "", extra="exitX=1;exitY=0.25;entryX=0;entryY=0.5;",
           points=[(1545, 461), (1545, 253)])
    p.edge(s_llm, secrets, "", EDGE_SECRET, "exitX=1;exitY=0.75;entryX=1;entryY=0.3;",
           points=[(1500, 514), (1500, 932)])
    return p


# ------------------------------------------------------------------------------------------------
# Page 2 — Visitor task flow (sequence)
# ------------------------------------------------------------------------------------------------
def sequence() -> Page:
    p = Page("2 · Visitor task flow", 1700, 1620)
    title(p, "Ami — what happens when a visitor asks",
          "One task = one execution. Every model call, step, approval and event is stored. "
          "Blue arrows are the public widget protocol (POST /api/public/v1/deployments/:public_id/…).")
    lanes = [("Visitor", "", 130), ("Host page (DOM)", "business website", 380),
             ("Ami widget", "ami.js in shadow DOM", 640), ("widget Edge Function", "planner · validator · verifier", 940),
             ("Postgres", "RLS bypassed only here, by service role", 1230), ("Model provider", "via _shared/llm.ts", 1500)]
    X = {}
    bottom = 1590
    for i, (name, sub, cx) in enumerate(lanes):
        X[i] = cx
        st = ACCENT if i in (2, 3) else NODE
        p.box(label(name, sub=sub), cx - 105, 90, 210, 48, st.replace("align=left", "align=center"), "lane")
        p.line(cx, 138, cx, bottom, "", f"endArrow=none;dashed=1;strokeColor={LINE_SOFT};strokeWidth=1.2;html=1;")

    def band(y, h, text):
        p.box(f"<b>{text}</b>", 20, y, 1660, h,
              f"rounded=0;html=1;fillColor={PANEL};strokeColor=none;verticalAlign=top;align=left;spacingLeft=8;"
              f"spacingTop=4;fontSize=12;fontColor={MUTED};{FONT}", "band")

    def msg(a, b, y, text, blue=False, ret=False):
        st = (EDGE_BLUE if blue else EDGE) + "edgeStyle=none;" + ("dashed=1;" if ret else "")
        st += "verticalAlign=bottom;labelBackgroundColor=none;"
        p.line(X[a], y, X[b], y, text, st)

    def note(lane, y, w, h, text, x_off=0):
        p.box(text, X[lane] - w // 2 + x_off, y, w, h,
              NODE.replace(f"fillColor={WHITE}", "fillColor=#FFFBEB").replace(f"strokeColor={LINE}", "strokeColor=#D6D3D1"),
              "note")

    # Bands first (drawn underneath)
    band(150, 205, "1 · Start a visitor session")
    band(365, 230, "2 · Ask and observe the page")
    band(605, 290, "3 · Plan one step")
    band(905, 330, "4 · Approve and act")
    band(1245, 205, "5 · Verify, answer, hand back")
    band(1460, 125, "Guide mode")

    msg(1, 2, 190, "page loads ami.js (data-agent, data-ami-api)")
    msg(2, 3, 228, "POST …/sessions  (Origin header, optional signed identity)", True)
    note(3, 238, 270, 56, "Check origin allowlist, signed-users setting, rate limit (10 sessions / 10 min per "
                          "visitor); derive visitor key with WIDGET_PEPPER", 0)
    msg(3, 4, 318, "insert visitor_sessions (token_hash = SHA-256, expires_at)")
    msg(3, 2, 342, "session token (kept only by the widget)", True, True)

    msg(0, 2, 400, "asks in their own words")
    msg(2, 3, 432, "POST …/sessions/:sid/tasks  (idempotency key)", True)
    msg(3, 4, 462, "insert executions (queued) · limits: 20 tasks / session, 10 live / workspace, daily runs")
    msg(2, 1, 500, "read accessibility tree; redact sensitive fields (accessible.ts)")
    msg(2, 3, 536, "POST …/executions/:eid/observe  (url, title, semantic targets)", True)
    msg(3, 4, 575, "learn app map: app_screens / app_controls (personal values redacted)")

    msg(3, 4, 640, "match_knowledge: published versions only · vector top 64 + full-text top 64, fused 1/(60+rank)")
    msg(3, 5, 690, "planner prompt + app map + passages + observation; tools limited to the agent's allowed set "
                   "(read_page, point_at, form_input, left_click, navigate, confirm_outcome, finish)")
    note(5, 702, 220, 44, "Ami credits: reserve_credits(worst case) before the call", 0)
    msg(5, 3, 770, "exactly one tool proposal", ret=True)
    msg(3, 4, 795, "usage_records · settle_credits (actual cost)")
    note(3, 808, 330, 80, "<b>Validate</b>: target must be on the observed page · sensitive fields refused · "
                          "risk = max(deterministic rules, model intent) · critical → handoff · then "
                          "insert execution_steps + execution_approvals (action digest, 5-min expiry)", 0)

    msg(2, 3, 935, "POST …/poll", True)
    msg(3, 2, 962, "answer so far, step card, approval request", True, True)
    msg(2, 1, 990, "point at the control (pointer.ts)")
    msg(2, 0, 1015, "shows the step: what Ami will do and why")
    msg(0, 2, 1042, "approves (\"only changes\" mode auto-approves safe steps)")
    msg(2, 3, 1070, "POST …/approvals/:aid", True)
    msg(2, 3, 1100, "POST …/commands/:cid/claim", True)
    note(3, 1110, 280, 40, "Re-check approval, consent and the agent's policy digest", 0)
    msg(2, 1, 1180, "perform form_input / left_click / navigate; wait for page-activity to settle")
    msg(2, 3, 1220, "POST …/commands/:cid/result + fresh observation", True)

    note(3, 1252, 330, 56, "<b>Verify</b> against the fresh observation: safe miss → note; consequential "
                           "miss → uncertain, never repeated. Next planning turn or finish.", 0)
    msg(3, 4, 1330, "execution_events · execution status (succeeded / waiting_user / needs_assistance …)")
    msg(3, 2, 1360, "finish: answer + citations (only this turn's passages; page quotes must appear in pages seen)",
        True, True)
    msg(2, 0, 1390, "answer with citations")
    note(1, 1400, 560, 44, "<b>Critical actions</b> (send, pay, delete, invite, cancel): POST …/handoff/:cid — "
                           "Ami points at the button, the visitor presses it themselves.", 130)

    note(3, 1490, 1100, 80, "<b>Guide mode</b> (migration 0011): one model call returns the answer plus the whole "
                            "ordered list of pointing steps, stored in executions.guide_plan with knowledge_hits. The "
                            "widget walks them locally (Back / Next, drag-watch checks drops, \"I've done this\" "
                            "re-observes the screen) and reports progress with POST …/guide — no model call per "
                            "step; it re-plans only when the page no longer matches.", -150)
    return p


# ------------------------------------------------------------------------------------------------
# Page 3 — Data model
# ------------------------------------------------------------------------------------------------
def data_model() -> Page:
    p = Page("3 · Data model", 1760, 1180)
    title(p, "Ami — data model (Postgres, public schema)",
          "Every table carries org_id and RLS. Child tables reference parents by composite (org_id, id) keys, "
          "so a row can never point into another workspace. Arrows point from child to parent.")
    TABLE = NODE.replace("fontSize=11", "fontSize=10")

    def t(name, cols, x, y, w=230, h=None, accent=False):
        h = h or 36 + 15 * len(cols)
        body = "<br>".join(cols)
        html = (f"<b style='font-size:12px'>{name}</b><hr style='border:none;border-top:1px solid {LINE_SOFT};"
                f"margin:3px 0'>{body}")
        return p.box(html, x, y, w, h, ACCENT.replace("fontSize=11", "fontSize=10") if accent else TABLE, "t")

    def area(text, x, y, w, h):
        p.box(f"<b>{text}</b>", x, y, w, h, GROUP.replace(f"fillColor={WHITE}", f"fillColor={PANEL}"), "area")

    area("Workspaces + access", 40, 90, 560, 230)
    area("Providers + usage", 640, 90, 1080, 230)
    area("Agents + knowledge", 40, 350, 560, 800)
    area("Website runtime", 640, 350, 1080, 800)

    org = t("organizations", ["id (org_…)", "name, slug", "created_by → auth.users"], 330, 130, accent=True)
    mem = t("organization_members", ["org_id, user_id (PK)", "role: owner | admin | member"], 60, 130)
    aud = t("audit_records", ["actor_id, action, resource_id"], 60, 230)

    prov = t("provider_connections", ["provider: openai | anthropic", "funding_source: byok | platform",
                                      "label, key_hint, discovered_models", "credential_secret_id → Vault (hidden)",
                                      "revoked_at"], 660, 130)
    bud = t("usage_budgets", ["org_id (PK)", "granted / spent / reserved micro-USD",
                              "CHECK spent + reserved ≤ granted"], 910, 130)
    rec = t("usage_records", ["request_id (unique), agent_id, execution_id", "connection_id, provider, model, "
                              "operation", "input / output / cache tokens", "cost_micro_usd, cost_is_estimate"],
            1160, 130, 270)
    grant = t("credit_grants", ["amount_micro_usd, reason"], 1460, 130, 230)

    agent = t("agents", ["name, description, instructions", "communication_style", "permission_policy (jsonb)",
                         "execution_limits (jsonb)", "model_routes (jsonb) → provider_connections"], 330, 390,
              accent=True)
    bind = t("agent_knowledge_bindings", ["agent_id, base_id (PK)", "≤ 5 bases per agent"], 60, 390)
    kb = t("knowledge_bases", ["name, description"], 60, 530)
    src = t("knowledge_sources", ["base_id, title, kind", "category, application, page_url",
                                  "active_version_id", "published_version_id"], 60, 640)
    ver = t("knowledge_versions", ["source_id, number (immutable)", "status, attempts, error, heartbeat_at",
                                   "storage_path, filename, media_type", "source_url, max_pages, chunk_count"],
            60, 810, 260)
    chunk = t("knowledge_chunks", ["version_id, ordinal", "title, url, location, content",
                                   "embedding vector(384)", "fts tsvector (generated)"], 340, 810, 240)
    p.box(label("RPCs", "set_source_publication · match_knowledge (hybrid vector + full-text, published-only "
                        "for visitors) · knowledge_pump_lease / release"), 60, 1000, 520, 60, TEXT, "rpc")

    dep = t("deployments", ["public_id (in the snippet)", "agent_id, name", "allowed_origins",
                            "require_signed_users", "daily_user_run_limit, learn_app_map", "revoked_at"],
            900, 390, 240, accent=True)
    dsec = t("deployment_secrets", ["deployment_id", "secret_id → Vault", "rotated_at"], 660, 390)
    sess = t("visitor_sessions", ["deployment_id, token_hash", "origin, mode, consent", "identity, visitor_key, "
                                  "ip_hash", "expires_at, revoked_at"], 900, 590, 240)
    daily = t("visitor_daily_usage", ["deployment_id, visitor_key, day", "runs"], 660, 590)
    screen = t("app_screens", ["deployment_id", "route_pattern (redacted), title", "visit_count, first/last seen"],
               1200, 390, 240)
    ctrl = t("app_controls", ["screen_id, role, label", "selector_hint, risk_class", "leads_to_screen_id",
                              "seen_count"], 1470, 390, 230)
    exe = t("executions", ["deployment_id, session_id", "idempotency_key, message", "status (queued … handed_back)",
                           "observation, citations, summary", "model_calls, input_tokens, policy_digest",
                           "guide_plan, guide_index, knowledge_hits"], 900, 780, 260, accent=True)
    step = t("execution_steps", ["execution_id, name, kind, input", "risk_class, model_intent", "action_digest, "
                                 "status", "before_observation, verified", "result_key, result_digest"],
             660, 970, 230)
    appr = t("execution_approvals", ["execution_id, step_id", "action_digest, description", "status, decided_by",
                                     "expires_at (5 min)"], 1200, 970, 240)
    evt = t("execution_events", ["execution_id, type, message"], 1200, 800, 240)

    p.edge(mem, org, "", extra="exitX=1;exitY=0.5;entryX=0;entryY=0.3;")
    p.edge(aud, org, "", extra="exitX=1;exitY=0.5;entryX=0;entryY=0.8;")
    p.edge(prov, org, "", extra="exitX=0;exitY=0.15;entryX=1;entryY=0.2;")
    p.edge(bud, org, "", extra="exitX=0.5;exitY=0;entryX=0.5;entryY=0;", points=[(1025, 110), (445, 110)])
    p.edge(grant, bud, "raises granted", extra="exitX=0.5;exitY=1;entryX=0.5;entryY=1;",
           points=[(1575, 300), (1025, 300)])
    p.edge(rec, prov, "connection_id", extra="exitX=0.3;exitY=1;entryX=0.5;entryY=1;",
           points=[(1241, 310), (775, 310)])
    p.edge(agent, org, "", extra="exitX=0.5;exitY=0;entryX=0.5;entryY=1;")
    p.edge(agent, prov, "model_routes (trigger-checked)", extra="exitX=0.9;exitY=0;entryX=0.3;entryY=1;",
           points=[(537, 335), (729, 335)])
    p.edge(bind, agent, "", extra="exitX=1;exitY=0.5;entryX=0;entryY=0.3;")
    p.edge(bind, kb, "", extra="exitX=0.5;exitY=1;entryX=0.5;entryY=0;")
    p.edge(src, kb, "", extra="exitX=0.5;exitY=0;entryX=0.5;entryY=1;")
    p.edge(ver, src, "source_id", extra="exitX=0.5;exitY=0;entryX=0.5;entryY=1;")
    p.edge(src, ver, "active / published", extra="exitX=1;exitY=0.7;entryX=0.85;entryY=0;",
           points=[(321, 728)])
    p.edge(chunk, ver, "", extra="exitX=0;exitY=0.5;entryX=1;entryY=0.5;")
    p.edge(dep, agent, "agent_id", extra="exitX=0;exitY=0.92;entryX=1;entryY=0.5;",
           points=[(620, 506), (620, 445)])
    p.edge(dsec, dep, "", extra="exitX=1;exitY=0.5;entryX=0;entryY=0.2;")
    p.edge(sess, dep, "", extra="exitX=0.5;exitY=0;entryX=0.5;entryY=1;")
    p.edge(daily, dep, "", extra="exitX=1;exitY=0.3;entryX=0;entryY=0.8;")
    p.edge(screen, dep, "", extra="exitX=0;exitY=0.5;entryX=1;entryY=0.3;")
    p.edge(ctrl, screen, "screen_id", extra="exitX=0;exitY=0.5;entryX=1;entryY=0.5;")
    p.edge(exe, sess, "session_id", extra="exitX=0.5;exitY=0;entryX=0.5;entryY=1;")
    p.edge(exe, dep, "deployment_id", extra="exitX=1;exitY=0.2;entryX=1;entryY=0.8;",
           points=[(1175, 818), (1175, 529)])
    p.edge(step, exe, "", extra="exitX=1;exitY=0.3;entryX=0;entryY=0.7;")
    p.edge(appr, step, "step_id", extra="exitX=0.5;exitY=1;entryX=0.5;entryY=1;",
           points=[(1320, 1130), (775, 1130)])
    p.edge(appr, exe, "", extra="exitX=0;exitY=0.3;entryX=1;entryY=0.85;")
    p.edge(evt, exe, "", extra="exitX=0;exitY=0.5;entryX=1;entryY=0.3;")
    return p


def main():
    pages = [system(), sequence(), data_model()]
    xml = ('<mxfile host="Electron" agent="scripts/diagrams/architecture.py" version="24.0.0">'
           + "".join(pg.xml(i) for i, pg in enumerate(pages)) + "</mxfile>")
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(xml, encoding="utf-8")
    print(f"wrote {OUT}")


if __name__ == "__main__":
    main()
