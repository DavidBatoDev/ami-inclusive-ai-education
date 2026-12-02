# Module 2 — Your own Supabase + Vercel, connected to Claude Code

> **Goal:** have your own Supabase backend and your own Vercel copy of the Ami dashboard, both connected to Claude Code.  **Time:** ~60–75 min.  **Before this:** Module 1 done ([Getting started](01-getting-started.md)).

Ami is a helper inside your website, and it needs a backend and a home on the internet. In this module you build your own private copy of both. You get your own database and your own hosted website, so the team's real data is never at risk and you can break things freely while you learn. Then you connect both services to Claude Code, so Claude can look inside them for you. You do this module once.

The three services you'll meet:

- **Supabase** is Ami's backend: a database, user sign-in, file storage and small server programs (called Edge Functions), all in one hosted project.
- **Vercel** hosts websites. You'll put your own copy of the Ami dashboard online with it.
- **MCP** (Model Context Protocol) is how Claude Code connects to outside services. With it, Claude can list your database tables or check your latest deployment instead of you clicking through dashboards.

**In this module**
1. [Step 2.1 — Create a Supabase account and organization](#step-21--create-a-supabase-account-and-organization)
2. [Step 2.2 — Create your Supabase project](#step-22--create-your-supabase-project)
3. [Step 2.3 — Copy your project URL and key into .env](#step-23--copy-your-project-url-and-key-into-env)
4. [Step 2.4 — Set up login for local development](#step-24--set-up-login-for-local-development)
5. [Step 2.5 — Create the database tables](#step-25--create-the-database-tables)
6. [Step 2.6 — Deploy the Edge Functions](#step-26--deploy-the-edge-functions)
7. [Step 2.7 — Connect the Supabase MCP to Claude Code](#step-27--connect-the-supabase-mcp-to-claude-code)
8. [Step 2.8 — Create a Vercel account](#step-28--create-a-vercel-account)
9. [Step 2.9 — Deploy your own copy of the dashboard to Vercel](#step-29--deploy-your-own-copy-of-the-dashboard-to-vercel)
10. [Step 2.10 — Connect the Vercel MCP to Claude Code](#step-210--connect-the-vercel-mcp-to-claude-code)

> [!IMPORTANT]
> Everything in this module happens in **your own** accounts and **your own** Supabase project. Never type the team lead's project ref into any command, and never link, push or deploy to the team lead's project. If a command or a Claude prompt shows a project ref you don't recognise, stop and ask.

**Before you start**

- **Placeholders.** Commands in this module contain placeholders in angle brackets, such as `<your-ref>` or `<your-github-username>`. Replace the whole placeholder, **including the `<` and `>`**, with your own value. In PowerShell, a leftover `<` causes an error such as `The '<' operator is reserved for future use.`
- **Manual mode.** Keep Claude Code in **Manual** mode for this whole module ([Module 1, Step 1.9](01-getting-started.md#step-19--start-in-manual-mode-while-you-learn)). Several steps here change live services, and Manual mode makes Claude ask before each one.
- **Two browser tabs.** You'll switch between the Supabase dashboard, the Vercel dashboard and your terminal a lot. Keep them open side by side.
- **Where to run commands.** Run every terminal command in this module from the root of the repository folder you cloned in Module 1. Open a terminal and go there first:

**Windows (PowerShell)**
```powershell
cd $HOME\code\ami-inclusive-ai-education
```

**macOS (Terminal)**
```bash
cd ~/code/ami-inclusive-ai-education
```

Check you're in the right place:

**Windows (PowerShell) and macOS (Terminal)**
```bash
pwd
```

You should see a path that ends in `code\ami-inclusive-ai-education` (Windows) or `code/ami-inclusive-ai-education` (macOS). If you see `cannot find path` or `no such file or directory` instead, the repo is somewhere else: go back to [Module 1, Step 1.6](01-getting-started.md#step-16--get-the-code).

## Step 2.1 — Create a Supabase account and organization

You need a Supabase account, and inside it an **organization**: a folder that holds your projects and decides which plan (free or paid) they're on.

1. Open **https://supabase.com/dashboard** in your browser. If you're not signed in, Supabase shows its sign-in page.
2. Click **Continue with GitHub**. Use the same GitHub account you use for the team repository. <!-- verify: button label on the Supabase sign-in page -->
3. GitHub asks whether Supabase may use your account. Click **Authorize supabase**. <!-- verify: exact label of the GitHub authorize button for Supabase -->
4. On your first visit, Supabase asks you to create an organization. Fill in the form:
   - **Name:** `<your-name>-dev`
   - **Type:** **Personal**
   - **Plan:** **Free - $0/month**
5. Click **Create organization**. <!-- verify: field labels and button on the new-organization form -->

If Supabase doesn't show the organization form (for example because you already had a Supabase account with an organization), you can use that organization if it's on the free plan, or create a new one from the organization switcher at the top left: **New organization**.

<!-- screenshot: img/2-01-supabase-new-organization.png | tool: web | shows: Create a new organization form | highlight: Name field, Type "Personal", Plan "Free - $0/month", "Create organization" button -->

You should see your new organization's page. It's empty apart from a **New project** button.

How to check it worked: the organization switcher at the top left of the dashboard shows `<your-name>-dev`.

> [!NOTE]
> The free plan allows **2 active projects** per account. If you already have two, pause or delete one before Step 2.2. Free projects also **pause after about 7 days** without activity (Supabase emails you a warning first). If that happens, open the project in the dashboard and click **Resume project**. It takes a few minutes, and nothing is lost.

## Step 2.2 — Create your Supabase project

A **project** is one complete backend: one database, one set of users, one set of Edge Functions. You'll create one called `ami-dev` and use it for everything in this guide.

1. On your organization page, click **New project**.
2. **Organization:** keep `<your-name>-dev`.
3. **Project name:** type `ami-dev`.
4. **Database Password:** click **Generate a password**. Click the copy icon next to the password and save it in a password manager. You won't need it in this guide, but Supabase never shows it again. You can only reset it.
5. **Region:** choose the region closest to where you live. It makes the app faster.
6. Find the checkbox **Automatically expose new tables** and make sure it is **ticked**. It may sit in a section you have to expand first, such as **Security** or **Advanced configuration**. <!-- verify: which section holds the "Automatically expose new tables" checkbox on the new-project form, and its default state --> If you also see **Enable Data API**, leave it ticked.
7. Click **Create new project**.
8. Wait. Supabase shows "Setting up project" for 1 to 3 minutes, then the project's home page. Don't close the tab while it works.

<!-- screenshot: img/2-02-supabase-new-project.png | tool: web | shows: New project form filled in | highlight: Project name "ami-dev", "Generate a password" and the copy icon, Region, "Automatically expose new tables" checkbox ticked, "Create new project" button -->

> [!WARNING]
> Don't skip the **Automatically expose new tables** box. Since 30 May 2026, new Supabase projects hide new tables from the app unless this is switched on. The repo's database scripts expect it. Without it, the scripts still run, but later every page of the dashboard fails with **permission denied for table ...**.

**Find your project ref.** Every Supabase project has a **project ref**: an ID of 20 lowercase letters. This guide writes it as `<your-ref>`. You'll type it in many commands, so keep it in a note. You can find it in two places:

- In your browser's address bar: `https://supabase.com/dashboard/project/<your-ref>`
- In the dashboard: **Project Settings** (the gear icon at the bottom of the left sidebar) > **General** > **Project ID**

<img src="img/2-03-supabase-project-id.png" width="760" alt="Screenshot: Project Settings > General page">

Your project's address (the **Project URL**) is built from the ref: `https://<your-ref>.supabase.co`.

How to check you copied the right thing: the ref is exactly 20 characters, all lowercase letters, with no `https://`, no dots and no slashes.

**Check the expose setting.** Do this now, before you create any tables in Step 2.5:

1. In the left sidebar, click **Integrations**, then **Data API**, then the **Settings** tab. You can also open `https://supabase.com/dashboard/project/<your-ref>/integrations/data_api/settings` directly.
2. Check that **Automatically expose new tables** is **on**.
3. If it's off, switch it on and click **Save**. <!-- verify: name of the save button on the Data API settings page -->

<img src="img/2-04-supabase-data-api-settings.png" width="760" alt="Screenshot: Integrations > Data API > Settings">

<details>
<summary>Already created the tables (Step 2.5) with this setting off?</summary>

Switching the setting on only affects tables created **after** the switch. Tables that already exist stay hidden. Don't try to fix it with a bulk `grant ... on all tables` command: the repo's scripts deliberately take away some permissions, and a bulk grant would give them back.

The simplest fix for a fresh practice project:

1. Delete the project: **Project Settings** > **General** > **Delete project**, and confirm.
2. Create it again following this step, with the box ticked.
3. Redo Steps 2.3 to 2.6. Your project ref changes, so update both `.env` files and every command with the new ref. Run `npx supabase@3 link --project-ref <your-ref>` again with the new ref before `db push`.

If you'd rather keep the project, ask the team lead.

</details>

## Step 2.3 — Copy your project URL and key into .env

The Ami dashboard on your computer reads two values from the `.env` file you created in [Module 1, Step 1.7](01-getting-started.md#step-17--create-your-env-files). They tell it which Supabase project to talk to.

Supabase gives each project two kinds of **API keys** (passwords that apps use to talk to the project):

- The **publishable key** starts with `sb_publishable_`. It's public by design: it ships to every visitor's browser, and the database's row-level security rules decide what each user may see. This is the one you copy.
- **Secret keys** start with `sb_secret_` (the older name is `service_role`). They skip every security rule. They never go into `.env`, a `VITE_` variable, a chat or a prompt.

1. In the Supabase dashboard, click **Project Settings** (gear icon) > **API Keys**.
2. In the **Publishable key** section, click the copy button next to the key that starts with `sb_publishable_`. Don't click **Reveal** on any secret key.
3. Open your `.env` in VS Code:

**Windows (PowerShell) and macOS (Terminal)**
```bash
code .env
```

4. Replace the two placeholder values (`https://your-project.supabase.co` and `eyJ...`) so the file looks like this. Paste your publishable key after `VITE_SUPABASE_ANON_KEY=`, and type your own ref in the URL:

```text
# Supabase project (Settings -> API). Both are public; row-level security protects the data.
VITE_SUPABASE_URL=https://<your-ref>.supabase.co
VITE_SUPABASE_ANON_KEY=<your-publishable-key>
```

5. Save with **Ctrl+S** (Windows) or **Cmd+S** (macOS). The dot on the file's tab in VS Code disappears when it's saved.

Rules that trip people up:

- Keep the variable name `VITE_SUPABASE_ANON_KEY`, even though you paste the *publishable* key into it. The code reads that exact name. Supabase's own guides call it `VITE_SUPABASE_PUBLISHABLE_KEY`; don't rename it.
- No quotes, no spaces around `=`, and no `/` at the end of the URL.
- The URL starts with `https://` and ends with `.supabase.co`.
- Leave the first line (starting with `#`) as it is. It's a comment.

<img src="img/2-05-supabase-api-keys.png" width="760" alt="Screenshot: Project Settings > API Keys">

> [!TIP]
> Not sure where the URL is? Click **Connect** at the top of any project page. The dialog shows your Project URL and the publishable key, often as `.env` lines for a chosen framework. Copy only the **values** into your file, keeping this repo's variable names. <!-- verify: contents of the Connect dialog for a React/Vite app -->

6. Now fix the last line of `demo-saas/.env`. In Module 1 you left `<your-ref>` in it as a placeholder. Open the file:

**Windows (PowerShell)**
```powershell
code demo-saas\.env
```

**macOS (Terminal)**
```bash
code demo-saas/.env
```

Replace `<your-ref>` with your real ref in the `VITE_AMI_API` line, then save. Leave `VITE_AMI_AGENT=` empty; you fill it in Module 3. `VITE_AMI_SCRIPT_URL` stays `http://localhost:3917/widget/ami.js`.

```text
VITE_AMI_API=https://<your-ref>.supabase.co/functions/v1/widget
```

> [!WARNING]
> If `demo-saas/.env` still shows an address that isn't yours in `VITE_AMI_SCRIPT_URL` or `VITE_AMI_API` (for example a `vercel.app` address you didn't create), you skipped part of Module 1, Step 1.7. Fix both lines now. Otherwise your local Ledgerly would talk to the team's live system.

**Check it worked** without printing any values. These commands show only the variable names in your root `.env`:

**Windows (PowerShell)**
```powershell
Get-Content .env | ForEach-Object { ($_ -split '=', 2)[0] }
```

**macOS (Terminal)**
```bash
cut -d= -f1 .env
```

You should see:
```text
# Supabase project (Settings -> API). Both are public; row-level security protects the data.
VITE_SUPABASE_URL
VITE_SUPABASE_ANON_KEY
```

If a name is misspelled or missing, fix it in VS Code and save. Then look at the file once more: the URL contains your own ref and the key starts with `sb_publishable_`. You'll see the real proof in Module 3, when the dashboard starts and lets you sign up.

> [!NOTE]
> **Legacy key fallback.** If sign-up or sign-in misbehaves later with the publishable key, use the older `anon` key instead. On the same **API Keys** page, click **View legacy API keys** in the banner at the top and copy the **anon** key (a long value starting with `eyJ`) into `VITE_SUPABASE_ANON_KEY`. <!-- verify: whether projects created in Dec 2026 still have a legacy anon key --> Never copy the **service_role** key from there. The banner also says legacy keys will be retired in early 2027, so treat this only as a short-term fallback.

> [!WARNING]
> Things that never go into `.env`, a chat, a pull request or a prompt to Claude: secret keys (`sb_secret_...`), the legacy `service_role` key, and your database password.

## Step 2.4 — Set up login for local development

Supabase handles sign-up and sign-in for Ami. Two of its default settings get in the way on your computer. First, **Confirm email** is on, and Supabase's built-in email service only delivers to members of your Supabase organization, at most 2 emails per hour. Second, the **Site URL** points at `http://localhost:3000`, but Ami's dashboard runs on port 3917.

**Part A — Turn off Confirm email**

1. In the left sidebar, click **Authentication**.
2. Under **Configuration**, click **Sign In / Providers**.
3. Find the **Confirm email** switch. It's the last row of the **User Signups** section at the top of the page, under **Allow new users to sign up**.
4. Switch **Confirm email** off.
5. Click **Save changes**. <!-- verify: save button label on Sign In / Providers -->

<img src="img/2-06-supabase-confirm-email-off.png" width="760" alt="Screenshot: Authentication > Sign In / Providers">

How to check it worked: reload the page (**F5** on Windows, **Cmd+R** on macOS). **Confirm email** is still off. If it's back on, you didn't save: switch it off again and click the save button.

**Part B — Point login links at your computer**

1. Still in **Authentication**, click **URL Configuration**.
2. In **Site URL**, replace `http://localhost:3000` with:
   ```text
   http://localhost:3917
   ```
3. Click **Save changes** under the Site URL field.
4. Under **Redirect URLs**, click **Add URL**, type the address below, and click **Save URLs**. <!-- verify: "Add URL" and "Save URLs" button labels -->
   ```text
   http://localhost:3917/**
   ```

The `**` means "any page on this address". Ami sends people to pages like `/welcome` and `/reset-password` after they click a link in an email, and Supabase only allows addresses on this list.

<img src="img/2-07-supabase-url-configuration.png" width="760" alt="Screenshot: Authentication > URL Configuration">

How to check it worked: reload the page. It shows **Site URL** `http://localhost:3917`, and `http://localhost:3917/**` appears in the **Redirect URLs** list. Check for typos: `http`, not `https`, and port `3917`.

> [!NOTE]
> These settings are for a practice project. A real production project keeps **Confirm email** on and uses its own email service.

## Step 2.5 — Create the database tables

Your database is empty. The repo's `supabase/migrations/` folder holds **migrations**: numbered SQL files that each change the database structure (create a table, add a column, add a security rule). Run in number order, they build the full database Ami needs. You'll run them with the **Supabase CLI**, a command-line tool that also remembers which files it has already applied.

You won't install the CLI. Instead, `npx supabase@3 ...` downloads it the first time and runs it. The `@3` pins version 3, so the commands here keep working. Version 3 acts on a database on **your computer** by default, so every database command below includes `--remote` to act on your hosted project instead.

> [!IMPORTANT]
> **Windows only:** if PowerShell says `npx.ps1 cannot be loaded because running scripts is disabled on this system`, run this once, answer `Y` if asked, and try again:
> ```powershell
> Set-ExecutionPolicy -Scope CurrentUser -ExecutionPolicy RemoteSigned
> ```

**1. Log the CLI in to your Supabase account**

**Windows (PowerShell) and macOS (Terminal)**
```bash
npx supabase@3 login
```

The first time, npm asks before it downloads the CLI. Type `y` and press **Enter**:

```text
Need to install the following packages:
supabase@3.x.x
Ok to proceed? (y)
```

Then the CLI asks you to press **Enter** to open your browser. In the browser, sign in to Supabase if asked and approve the login. Supabase shows a **verification code**. Copy it, go back to the terminal, paste it at the `Enter your verification code:` prompt (**Ctrl+V** or a right-click on Windows; **Cmd+V** on macOS), and press **Enter**.

You should see:
```text
Hello from Supabase! Press Enter to open browser and login automatically.

Here is your login link in case browser did not open https://supabase.com/dashboard/cli/login?session_id=...

Enter your verification code: (you paste the code here)
Token cli_... created successfully.

You are now logged in. Happy coding!
```

If the browser didn't open, copy the long login link from the terminal into your browser yourself. If the code is rejected, the CLI says so and lets you try twice more.

<!-- screenshot: img/2-08-terminal-supabase-login.png | tool: terminal | shows: npx supabase@3 login waiting at "Enter your verification code:" | highlight: the "Press Enter to open browser" line, the login link, the verification code prompt -->

**2. Link this folder to your project**

Linking tells the CLI which project this folder belongs to. Type **your own** ref:

**Windows (PowerShell) and macOS (Terminal)**
```bash
npx supabase@3 link --project-ref <your-ref>
```

You should see:
```text
Finished supabase link.
```

If it says **project is paused**, resume the project in the dashboard (see the note in Step 2.1) and run the command again.

> [!WARNING]
> Only ever link to your own project. Check the ref against your browser's address bar before you press **Enter**. Never link this folder to the team lead's project: the next command would try to re-run every migration there, and some of them delete tables.

Linking creates new files in the `supabase/` folder. Check with `git status`:

**Windows (PowerShell) and macOS (Terminal)**
```bash
git status
```

You should see:
```text
On branch main
Your branch is up to date with 'origin/main'.

Untracked files:
  (use "git add <file>..." to include in what will be committed)
        supabase/.gitignore

nothing added to commit but untracked files present (use "git add" to track)
```

`supabase/.gitignore` is new and hides `supabase/.link.json`, which stores your link. Don't commit either file, or anything in `supabase/.temp/`. They belong to your computer only. [Module 5](05-contributing.md) shows how to commit just the files you mean to.

> [!TIP]
> **Ask Claude:** "I'm about to apply this repo's database migrations to my own Supabase project. Read the files in @supabase/migrations and give me one line per file, in number order, saying what it creates or changes. Tell me which files are old history that later files replace. Don't run anything and don't change any files."
>
> Habit to notice: you ask Claude to **explain before anything changes**, and you say clearly that you only want information. Claude can read files in the project without asking, so you'll get the answer without any permission prompts. You should hear that 0003 and 0004 are old history that 0005 replaces.

**3. Preview what will run (dry run)**

A dry run lists the migrations without applying them:

**Windows (PowerShell) and macOS (Terminal)**
```bash
npx supabase@3 db push --remote --dry-run
```

You should see:
```text
Target: project ami-dev (<your-ref>) · production
Initialising login role...
DRY RUN: migrations will *not* be pushed to the database.
Would push these migrations:
 • 0003_agents_and_knowledge.sql
 • 0004_user_settings_onboarded_at.sql
 • 0005_foundation_and_knowledge.sql
 • 0006_website_assistant.sql
 • 0007_vault_rpcs.sql
 • 0008_index_foreign_keys.sql
 • 0009_ami_credits.sql
 • 0010_knowledge_uploads.sql
 • 0011_guide_plans.sql
Finished supabase db push.
```
<!-- verify: exact "Target:" line format for a freshly linked project (it may show only the ref, without the project name) -->

Read the **Target** line. It must show **your** ref. All nine files are listed because this is a fresh database. 0003 and 0004 are old history; they run first and 0005 replaces what they made, which is harmless on an empty database.

If the Target line says `local stack` instead of `project ...`, you left out `--remote`. Run the command again exactly as shown.

**4. Apply the migrations**

**Windows (PowerShell) and macOS (Terminal)**
```bash
npx supabase@3 db push --remote
```

The CLI lists the same nine files and asks for confirmation. The default answer is No, so pressing **Enter** alone cancels. Check the ref once more, then type `y` and press **Enter**:

```text
Target: project ami-dev (<your-ref>) · production
Initialising login role...
Apply these migrations:
 • 0003_agents_and_knowledge.sql
 ...
 • 0011_guide_plans.sql
? Apply 9 migrations on project ami-dev (<your-ref>) · production? (y/N) y
```
<!-- verify: exact wording and layout of the db push confirmation prompt in CLI v3 -->

<!-- screenshot: img/2-09-terminal-db-push-confirm.png | tool: terminal | shows: npx supabase@3 db push --remote at its confirmation question | highlight: the "Target:" line with the teammate's own ref, the list of nine migrations, the "(y/N)" question -->

You should see:
```text
Applying migration 0003_agents_and_knowledge.sql...
Applying migration 0004_user_settings_onboarded_at.sql...
Applying migration 0005_foundation_and_knowledge.sql...
...
Applying migration 0011_guide_plans.sql...
Finished supabase db push.
```

You may also see lines starting with `NOTICE`, such as `... does not exist, skipping`. Those are fine: the scripts tidy up things that don't exist on a new database. An `ERROR` line is not fine; see [Troubleshooting](#troubleshooting).

If you run the command a second time, it says `Remote database is up to date.` That's correct: the CLI remembers what it already applied.

**Check it worked**

1. In the Supabase dashboard, click **Table Editor** in the left sidebar. With the **public** schema selected, you see tables including `organizations`, `organization_members`, `agents`, `knowledge_bases`, `deployments`, `executions` and `credit_grants`.

<!-- screenshot: img/2-10-supabase-table-editor.png | tool: web | shows: Table Editor with the public schema's table list | highlight: organizations, agents, deployments, credit_grants -->

2. Click **SQL Editor** in the left sidebar, then **New query**. Paste this read-only query and click **Run** (or press **Ctrl+Enter** on Windows, **Cmd+Enter** on macOS):

```sql
select
  (select count(*) from pg_tables where schemaname = 'public') as tables,
  has_table_privilege('authenticated', 'public.organization_members', 'select') as exposed;
```

You should see a results table with one row:
```text
tables | exposed
-------+--------
    23 | true
```

`23` means every table exists. `true` means the app can reach them, so the expose setting from Step 2.2 worked. If you see `false`, go back to the box at the end of Step 2.2.

<!-- screenshot: img/2-11-supabase-sql-check.png | tool: web | shows: SQL Editor with the check query and its one-row result | highlight: the "Run" button, the result row "23 | true" -->

<details>
<summary>The CLI doesn't work for you? Use the SQL Editor instead</summary>

You can paste the migration files into the dashboard by hand. Use this only if the CLI route failed, and pick one route per project: the SQL Editor keeps no record of what it ran, so never run `db push` on that project afterwards. It would try to run everything again, and 0005 deletes tables.

1. Check **Automatically expose new tables** is on (Step 2.2).
2. In VS Code, open `supabase/migrations/0005_foundation_and_knowledge.sql` and copy its whole contents (**Ctrl+A**, **Ctrl+C**; on macOS **Cmd+A**, **Cmd+C**).
3. In the dashboard, click **SQL Editor** > **New query**, paste, and click **Run**.
4. Supabase may warn that the query contains destructive operations (the file removes old tables first). On a new project that's expected. Confirm to run it. <!-- verify: wording of the SQL Editor's destructive-query confirmation -->
5. Wait for **Success. No rows returned**.
6. Repeat steps 2 to 5 for each file, strictly in this order: `0006`, `0007`, `0008`, `0009`, `0010`, `0011`. Open a **New query** for each file, so you never run two files at once by accident.
7. **Skip `0003` and `0004`.** They're old history, and `0004` fails on its own with `relation "public.user_settings" does not exist`.
8. Run the check query above. You should see `23` and `true`.

</details>

## Step 2.6 — Deploy the Edge Functions

**Edge Functions** are small server programs that Supabase runs for you. The dashboard and the website widget call them for anything a browser shouldn't do by itself, such as using a stored API key. The repo has four, each in its own folder under `supabase/functions/`:

| Function | What it does |
|---|---|
| `providers` | Saves and tests your OpenAI or Anthropic keys (stored in Supabase Vault) and lists models |
| `agents-assist` | Drafts an agent from a plain-language description |
| `knowledge` | Turns uploaded documents and pages into searchable knowledge |
| `widget` | The public API the website widget calls for every visitor |

`supabase/functions/_shared/` is helper code the four functions share. It isn't a function, and the CLI skips it.

1. Deploy all four with one command:

**Windows (PowerShell) and macOS (Terminal)**
```bash
npx supabase@3 functions deploy --use-api --no-verify-jwt
```

What the two flags do:

- `--use-api` bundles the code on Supabase's servers, so you don't need Docker on your computer.
- `--no-verify-jwt` switches off Supabase's built-in sign-in check in front of the functions. The `widget` function needs this because website visitors are anonymous: they have no Supabase sign-in at all. On new projects, the built-in check also rejects normal signed-in users, because it only understands an older key format. That's safe here, because all four functions check who is calling in their own code.

2. The CLI lists the four functions and asks before it deploys. As with `db push`, the default is No. Check the ref, type `y` and press **Enter**:

```text
Functions to deploy:
 • agents-assist
 • knowledge
 • providers
 • widget
? Deploy 4 Functions on project ami-dev (<your-ref>) · production? (y/N) y
```
<!-- verify: exact layout of the functions deploy confirmation in CLI v3, including whether a "Target:" line prints first -->

You should see (the exact file list is longer):
```text
Deploying Function: agents-assist
Uploading asset (agents-assist): supabase/functions/agents-assist/index.ts
Uploading asset (agents-assist): supabase/functions/_shared/http.ts
...
Deploying Function: knowledge
...
Deploying Function: providers
...
Deploying Function: widget
...
Deployed Functions on project <your-ref>: agents-assist, knowledge, providers, widget
You can inspect your deployment in the Dashboard: https://supabase.com/dashboard/project/<your-ref>/functions
```

The last two lines matter: all four names, and **your** ref. If you run the command again without changing any code, you may see `No change found in Function: ...` lines instead. That's fine.

<!-- screenshot: img/2-12-terminal-functions-deploy.png | tool: terminal | shows: the end of npx supabase@3 functions deploy --use-api --no-verify-jwt | highlight: the "Deployed Functions on project <your-ref>: agents-assist, knowledge, providers, widget" line -->

3. Check in the dashboard: click **Edge Functions** in the left sidebar. You see `agents-assist`, `knowledge`, `providers` and `widget`. Click `widget`, open its **Details** tab, and check that the JWT verification setting is **off**. <!-- verify: tab name and label of the JWT verification switch on a function's page (for example "Verify JWT with legacy secret") -->

<!-- screenshot: img/2-13-supabase-edge-functions.png | tool: web | shows: Edge Functions list with the four functions | highlight: agents-assist, knowledge, providers, widget -->

4. Check the built-in secrets the functions need. Click **Edge Functions** > **Secrets**. The list of default secrets must include `SUPABASE_ANON_KEY` and `SUPABASE_SERVICE_ROLE_KEY`. Supabase adds these itself; don't try to add or change them (names starting with `SUPABASE_` are reserved). <!-- verify: that projects created in Dec 2026 still list SUPABASE_ANON_KEY and SUPABASE_SERVICE_ROLE_KEY as default Edge Function secrets --> If either is missing, stop and tell the team lead: the functions can't work without them.

<!-- screenshot: img/2-14-supabase-function-secrets.png | tool: web | shows: Edge Functions > Secrets with the default secrets list | highlight: SUPABASE_ANON_KEY and SUPABASE_SERVICE_ROLE_KEY rows (values hidden) -->

5. Check the `widget` function answers by itself. This sends it a request for an assistant that doesn't exist, so the right answer is a polite "not available". On Windows, type `curl.exe`, not `curl`: in Windows PowerShell, plain `curl` runs a different command.

**Windows (PowerShell)**
```powershell
curl.exe -s -X POST "https://<your-ref>.supabase.co/functions/v1/widget/api/public/v1/deployments/test/sessions"
```

**macOS (Terminal)**
```bash
curl -s -X POST "https://<your-ref>.supabase.co/functions/v1/widget/api/public/v1/deployments/test/sessions"
```

You should see:
```text
{"detail":"This assistant is not available"}
```

That message comes from the repo's own code, so the function is running and reachable. If the reply mentions an authorization header or `Invalid JWT`, the function was deployed without `--no-verify-jwt`; run the deploy command again. If it says `Something went wrong`, see [Troubleshooting](#troubleshooting). If you get no output at all, check the ref in the address for typos.

> [!TIP]
> **Ask Claude:** "Read @supabase/functions/_shared/http.ts and @supabase/functions/widget/index.ts. Explain in plain words how each of our four Edge Functions checks who is calling it, and why it's safe to deploy them with --no-verify-jwt. Quote the lines that do the checking. Don't change any files."
>
> Habit to notice: `@` attaches a file so Claude reads exactly what you mean. Asking for the exact lines lets you check Claude's answer against the code instead of taking it on trust.

**Optional secrets.** You don't need any of these to start. They're listed so you recognise them later:

| Secret | What it does | Without it |
|---|---|---|
| `MODEL_CATALOG` | A JSON list of model prices and capabilities | Costs show as **Not priced** on the Usage page |
| `WIDGET_PEPPER` | A long random string used to hash visitor IDs | Falls back to the service role key |
| `MODEL_REASONING_EFFORT` | How hard reasoning models think per step | Uses `low` |
| `AMI_OPENAI_API_KEY` | Ami's own OpenAI key, for "Ami credits" connections | Those connections say "Ami credits aren't available yet for this provider." |
| `AMI_ANTHROPIC_API_KEY` | Ami's own Anthropic key, for "Ami credits" connections | Same as above |

To add one later: **Edge Functions** > **Secrets**, type the **Key** and **Value**, click **Save**. No redeploy needed. These are real secrets: never put them in `.env` or paste them anywhere.

## Step 2.7 — Connect the Supabase MCP to Claude Code

The Supabase MCP server lets Claude Code look inside **your** project: list tables, read rows, read logs and check security warnings. You'll connect it in **read-only** mode, so Claude can look but can't change anything.

1. If Claude Code is running, leave it with `/exit`. The next command runs in your normal terminal, from the repo root (check with `pwd`, as at the top of this page). Running it from another folder ties the server to that folder instead.
2. Add the server. Type your own ref, and keep the double quotes: the `&` signs break the command without them.

**Windows (PowerShell) and macOS (Terminal)**
```bash
claude mcp add --scope local --transport http supabase "https://mcp.supabase.com/mcp?project_ref=<your-ref>&read_only=true&features=database,docs,debugging,development,functions"
```

You should see a confirmation line, followed by a `File modified:` line that names your personal `.claude.json` file (on Windows, a full `C:\Users\...` path):
```text
Added HTTP MCP server supabase with URL: https://mcp.supabase.com/mcp?project_ref=<your-ref>&read_only=true&features=database,docs,debugging,development,functions to local config
File modified: .../.claude.json [project: .../code/ami-inclusive-ai-education]
```
<!-- verify: exact "File modified:" line of claude mcp add on Windows and macOS (the "[project: ...]" part) -->

The words `to local config` are what matter: the server is yours, for this folder only.

What the parts of that command mean:

| Part | Meaning |
|---|---|
| `--scope local` | Only you, only in this folder. It's saved in your personal Claude Code settings, and nothing is written into the repo |
| `supabase` | The server's name. It matches the name in the repo's `.mcp.json`, so yours wins over the team lead's entry on your computer |
| `project_ref=<your-ref>` | Claude can only see this one project, nothing else in your account |
| `read_only=true` | Every query runs as a read-only database user, and tools that change things are hidden |
| `features=...` | Only these tool groups: database, Supabase docs, debugging (logs, advisors), development (URL, keys, types), Edge Functions |

3. Check what Claude Code now knows about the server:

**Windows (PowerShell) and macOS (Terminal)**
```bash
claude mcp get supabase
```

You should see something like:
```text
supabase:
  Scope: Local config (private to you in this project)
  Status: ! Needs authentication
  Type: http
  URL: https://mcp.supabase.com/mcp?project_ref=<your-ref>&read_only=true&features=database,docs,debugging,development,functions
```
<!-- verify: exact field names in claude mcp get output -->

Check three things: the scope says **Local**, the URL has **your** ref, and it contains `read_only=true`. **Needs authentication** is expected; you do that next.

> [!NOTE]
> While the repo's `.mcp.json` still lists the team lead's `supabase` server, `claude mcp list` and `/mcp` may warn that `supabase` is defined in more than one scope with different endpoints. That's expected: Claude Code uses your **local** entry, because local wins. If the warning suggests removing one of them, don't remove the project one: `--scope project` would edit the repo's `.mcp.json`. <!-- verify: exact wording of the same-name-in-more-than-one-scope warning -->

4. Start Claude Code from the repo root:

**Windows (PowerShell) and macOS (Terminal)**
```bash
claude
```

If Claude Code asks again about a new MCP server in `.mcp.json`, choose the option that does **not** enable it (worded like **Continue without using this MCP server**), as in [Module 1, Step 1.10](01-getting-started.md#step-110--your-first-claude-code-session). That entry is the team lead's. Your own server works either way.

5. Type `/mcp` and press **Enter**. Use the arrow keys to highlight **supabase** and press **Enter**. Its status says it needs authentication (the symbol in front can differ between versions):

```text
Manage MCP servers

❯ supabase · △ needs authentication
```
<!-- verify: how /mcp displays a server that needs authentication -->

<!-- screenshot: img/2-15-terminal-mcp-authenticate.png | tool: terminal | shows: the /mcp panel with the supabase server selected | highlight: "needs authentication" status, the "Authenticate" option -->

6. Choose **Authenticate** and press **Enter**. Your browser opens a Supabase page. Do this from a terminal running `claude` (VS Code's built-in terminal is fine), not from the Claude Code chat panel in VS Code: Supabase says the sign-in may not work from the panel.
7. In the browser, sign in if asked, choose the organization `<your-name>-dev` from Step 2.1, and click **Authorize**. <!-- verify: labels on the Supabase MCP OAuth consent page (organization picker, Authorize/Approve button) -->

<!-- screenshot: img/2-16-supabase-mcp-consent.png | tool: web | shows: Supabase OAuth consent page opened by /mcp | highlight: organization picker set to the teammate's own org, "Authorize" button -->

8. The browser says you can close the tab. Back in the terminal, Claude Code reports that authentication worked, and the server shows as connected. Press **Esc** to close the menu. <!-- verify: exact success message after MCP OAuth -->

If the browser didn't open, the terminal shows a link: copy it into your browser. If the browser ends on an error page after you authorized, copy the whole address from the browser's address bar and paste it where Claude Code asks for it.

<details>
<summary>Prefer to sign in from your normal terminal instead of /mcp?</summary>

Leave Claude Code with `/exit` and run:

**Windows (PowerShell) and macOS (Terminal)**
```bash
claude mcp login supabase
```

It opens the same browser page. Finish it as in step 7, then start `claude` again. If you ever need to sign out, run `claude mcp logout supabase`.

</details>

> [!TIP]
> **Ask Claude:** "Use the supabase MCP server to list the tables in the public schema of my Supabase project. Tell me how many there are, and whether organizations, agents, deployments and credit_grants are among them. This is read-only: don't run any SQL that changes anything."
>
> Claude asks permission before using the tool. Read the prompt: it names the tool (something like `supabase - list_tables (MCP)`). `list_tables` only reads, so choose **Yes**, not "don't ask again". Claude should report 23 tables. If Claude ever asks to run `apply_migration`, or `execute_sql` with `DROP`, `DELETE` or `UPDATE`, choose **No** unless you asked for exactly that.

<!-- screenshot: img/2-17-terminal-mcp-permission-prompt.png | tool: terminal | shows: Claude Code permission prompt for the supabase list_tables tool | highlight: the tool name "list_tables (MCP)", the options "Yes", "Yes, and don't ask again", "No" -->

How to check it worked: Claude answered from your project, and the table names match what you saw in the Table Editor in Step 2.5. You can also leave Claude Code (`/exit`) and run this in your normal terminal:

**Windows (PowerShell) and macOS (Terminal)**
```bash
claude mcp list
```

You should see `supabase` with your own ref and a connected status, similar to:
```text
supabase: https://mcp.supabase.com/mcp?project_ref=<your-ref>&read_only=true&features=... (HTTP) - ✔ Connected
```
<!-- verify: claude mcp list line format for a connected HTTP server -->

On the older Windows 10 console, `✔` may show as `√`. If it says `! Needs authentication`, repeat steps 4 to 8. If `supabase` doesn't appear at all, you ran `claude mcp add` from a different folder: go back to the repo root and add it again.

<!-- screenshot: img/2-18-terminal-claude-mcp-list.png | tool: terminal | shows: claude mcp list output after authenticating | highlight: the supabase line with the teammate's own ref and the connected status -->

**Later: switching to read-write.** Once you're comfortable, you may want Claude to apply new migrations through MCP. Remove the server and add it again without `read_only=true`, then run `/mcp` > **supabase** > **Authenticate** again:

**Windows (PowerShell) and macOS (Terminal)**
```bash
claude mcp remove supabase --scope local
claude mcp add --scope local --transport http supabase "https://mcp.supabase.com/mcp?project_ref=<your-ref>&features=database,docs,debugging,development,functions"
```

The first command answers `Removed MCP server "supabase" from local config`. In read-write mode, read every permission prompt and every confirmation Supabase shows before you approve. Never approve a change whose prompt shows a ref that isn't yours.

## Step 2.8 — Create a Vercel account

Vercel hosts websites. The team lead's Vercel projects build the team's live site from `main`. You'll get your own free account, so you can put your own copy online without touching the team's.

1. Open **https://vercel.com/signup**.
2. Click **Continue with GitHub**. Sign in as **yourself**, with the GitHub account you use for the repo.
3. GitHub asks whether Vercel may use your account. Click **Authorize Vercel**. <!-- verify: exact label of the GitHub authorize button for Vercel -->
4. If Vercel asks what you're working on, choose the personal option. That gives you the free **Hobby** plan. <!-- verify: wording of the plan / "what are you working on" step after GitHub sign-up --> Enter your name if asked and click **Continue**.

<img src="img/2-19-vercel-signup.png" width="760" alt="Screenshot: vercel.com/signup">

You should see the Vercel dashboard (the **Overview** page), with no projects yet. Vercel may suggest importing a Git repository; skip that. You'll use the command line in Step 2.9.

> [!NOTE]
> Hobby is free and for personal, non-commercial projects. That fits a practice copy. Hobby accounts can't share projects with teammates, so each person deploys their own copy.

## Step 2.9 — Deploy your own copy of the dashboard to Vercel

Vercel normally builds a site straight from a GitHub repository. That route doesn't work for you: Vercel only lets the **owner** of a repository on a personal GitHub account import it, and you're a collaborator. So you'll use the **Vercel CLI** to upload your local copy of the code instead. It builds on Vercel's servers and gets its own address.

**1. Install the Vercel CLI**

**Windows (PowerShell) and macOS (Terminal)**
```bash
npm i -g vercel
```

You should see a line like `added 1xx packages in 30s` at the end. Lines starting with `npm warn` are fine; lines starting with `npm error` are not (see [Troubleshooting](#troubleshooting)).

Close the terminal window, open a new one, go back to the repo folder (see the top of this page), and check. If you use the terminal inside VS Code, close VS Code completely and open it again, so it picks up the new command.

**Windows (PowerShell) and macOS (Terminal)**
```bash
vercel --version
```

You should see a version number such as `68.x.x` (it may also print a `Vercel CLI 68.x.x` line). Any version from 64.6 up works. If you see `vercel: command not found`, `is not recognized` or `running scripts is disabled`, see [Troubleshooting](#troubleshooting).

**2. Log in**

**Windows (PowerShell) and macOS (Terminal)**
```bash
vercel login
```

Your browser opens a Vercel page that shows the same code as your terminal. Check the codes match, then confirm in the browser.

You should see:
```text
  Visit vercel.com/device and enter ABCD-EFGH

  Waiting for authentication...

  Congratulations! You are now signed in.
```

Your code is different from `ABCD-EFGH`. If the browser doesn't open, open the address the terminal shows yourself and type the code.

Check which account you're using:

**Windows (PowerShell) and macOS (Terminal)**
```bash
vercel whoami
```

It prints your Vercel username (usually the same as `<your-github-username>`). If it shows someone else's account, run `vercel logout` and log in again.

**3. Link this folder to a new Vercel project**

**Windows (PowerShell) and macOS (Terminal)**
```bash
vercel link
```

Answer the questions like this (use the arrow keys and **Enter** to choose; type `y` or `N` for yes/no questions):

| Question | Your answer |
|---|---|
| **Set up "~/code/ami-inclusive-ai-education"?** (only some versions ask) | `y` |
| **Which team?** | Your own Hobby team, usually named after you |
| **Which project?** | **Create a new project** (not an existing project, even one with a similar name) |
| **Name?** | `ami-<your-github-username>` (lowercase, no spaces). If it suggests `ami-inclusive-ai-education`, replace it |
| **In which directory is your code located?** (only some versions ask) | `./` (just press **Enter**) |
| **Connect this Git repository to automatically deploy changes on every push?** | `N`. You're not the repository's owner, and the team's live site already deploys from it |
| **Customize settings?** | `N`. The repo's `vercel.json` already sets everything |

You should see something like this (the exact lines vary between CLI versions):
```text
  Directory  ~/code/ami-inclusive-ai-education

? Which team? <your-name>'s projects
? Which project? Create a new project
? Name? ami-<your-github-username>
? Connect this Git repository to automatically deploy changes on every push? (y/N) N
  Local settings detected in vercel.json:
  Build Command: npm run build
  Framework: vite
  Output Directory: dist
  Merging default Project Settings for Vite. Previously listed overrides are prioritized.

  Detected Vite
? Customize settings? (y/N) N

  ✓ Created  <your-github-username>s-projects/ami-<your-github-username>
```
<!-- verify: exact vercel link transcript with CLI 68.x for a new project in this repo (team label, order of the Git question, final "Linked"/"Created" line; older versions end with "Linked to ... (created .vercel and added it to .gitignore)") -->

<!-- screenshot: img/2-20-terminal-vercel-link.png | tool: terminal | shows: vercel link prompts in the repo folder | highlight: "Which team?", "Create a new project", the project name, "N" to the Connect Git question, the final Created/Linked line -->

> [!WARNING]
> Don't add `--yes` to `vercel link` here. With `--yes`, the CLI answers every question for you: it connects the Git repository and, if it detects both apps, sets up all of them in one project.

If the CLI says **Multiple services were detected. How would you like to set up this project?**, see [Troubleshooting](#troubleshooting).

Linking creates a `.vercel` folder (ignored by Git) and adds a `.vercel` line to the repo's `.gitignore`. So `git status` now shows `.gitignore` as **modified**. Leave that change uncommitted. <!-- verify: whether the team lead adds .vercel to the committed .gitignore so this no longer happens -->

How to check it worked:

**Windows (PowerShell) and macOS (Terminal)**
```bash
git status
```

You should see `modified:   .gitignore` and `supabase/.gitignore` under **Untracked files**. Nothing else should be listed.

**4. Add the two environment variables**

Your Vercel copy needs the same two values as your `.env` from Step 2.3. Vite bakes them into the site when Vercel builds it. Run both commands, with your own ref and your publishable key. Keep the double quotes around the list of environments: without them, Windows PowerShell breaks the list apart.

**Windows (PowerShell) and macOS (Terminal)**
```bash
vercel env add VITE_SUPABASE_URL --environment "production,preview,development" --type config --value "https://<your-ref>.supabase.co" --yes
vercel env add VITE_SUPABASE_ANON_KEY --environment "production,preview,development" --type config --value "<your-publishable-key>" --yes
```

- `--environment "production,preview,development"` adds the value for all three of Vercel's environments.
- `--type config` stores it as a readable setting. These values are public anyway, so they don't need Vercel's write-only "Secret" type (the default for Production and Preview).
- `--value` and `--yes` answer the questions the command would otherwise ask.

You should see a confirmation for each, including a `Type` line that says `Config`, similar to:
```text
Added Environment Variable VITE_SUPABASE_URL to Project ami-<your-github-username>
Type: Config
Added Environment Variable VITE_SUPABASE_ANON_KEY to Project ami-<your-github-username>
Type: Config
```
<!-- verify: exact success lines of vercel env add in CLI 68.x -->

Check both are there:

**Windows (PowerShell) and macOS (Terminal)**
```bash
vercel env list
```

You should see `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`, each for **Production, Preview, Development**. If a variable is missing or lists fewer environments, add it again (add `--force` to overwrite an existing one).

<details>
<summary>Prefer clicking? Add them in the Vercel dashboard instead</summary>

1. On vercel.com, open the project `ami-<your-github-username>`.
2. Click **Settings** > **Environment Variables**.
3. Type `VITE_SUPABASE_URL` in **Key** and `https://<your-ref>.supabase.co` in **Value**.
4. Tick **Production**, **Preview** and **Development**. Choose **Config** (not Secret) if asked.
5. Click **Save**.
6. Repeat for `VITE_SUPABASE_ANON_KEY` with your publishable key.

<!-- screenshot: img/2-21-vercel-environment-variables.png | tool: web | shows: Project > Settings > Environment Variables add form | highlight: Key, Value, the three environment checkboxes, Config type, Save button -->

</details>

**5. Deploy to production**

**Windows (PowerShell) and macOS (Terminal)**
```bash
vercel deploy --prod
```

The CLI uploads your folder, then Vercel installs the packages and runs `npm run build`. This takes 1 to 3 minutes. Keep the terminal open until it finishes.

You should see something like:
```text
Vercel CLI 68.x.x
Inspect: https://vercel.com/<your-github-username>s-projects/ami-<your-github-username>/... [2s]
Production: https://ami-<your-github-username>-xxxxxxxxx-<your-github-username>s-projects.vercel.app [2s]
...
Aliased: https://ami-<your-github-username>.vercel.app [1m]
```
<!-- verify: exact vercel deploy --prod output format in CLI 68.x (icons, labels, order) -->

<!-- screenshot: img/2-22-terminal-vercel-deploy.png | tool: terminal | shows: the end of vercel deploy --prod | highlight: the "Production:" long address and the "Aliased:" short address -->

The **Aliased** line is your short production address. If someone else already took that name, Vercel adds a few extra characters; use whatever the **Aliased** line shows.

> [!NOTE]
> The CLI uploads the files in your folder, including your `.env` (it skips `node_modules` and `.git`). That's acceptable here only because your `.env` holds public values. One more reason never to put a secret in `.env`. <!-- verify: whether the team lead commits a .vercelignore that excludes .env files -->

**6. Open your site**

Open `https://ami-<your-github-username>.vercel.app` (the **Aliased** address) in your browser.

You should see Ami's sign-in page, titled **Welcome back**.

<img src="img/2-23-ami-on-vercel.png" width="760" alt="Screenshot: the teammate's own Ami dashboard on its .vercel.app address">

- If Vercel asks **you** to log in instead, you opened the long address from the **Production** line. Long addresses are protected by Vercel login. Use the short one.
- If the page says **Supabase isn't set up**, the two variables are missing or misspelled. Fix them (`vercel env list`), then deploy again with `vercel deploy --prod`.

**7. Allow your Vercel address in Supabase**

Add the new address to Supabase's allow list, so links in password-reset emails can send people back to it:

1. In the Supabase dashboard, go to **Authentication** > **URL Configuration**.
2. Under **Redirect URLs**, click **Add URL**, enter the address below with your own name, and click **Save URLs**:
   ```text
   https://ami-<your-github-username>.vercel.app/**
   ```
   If your **Aliased** address had extra characters, use that exact address instead, followed by `/**`.
3. Leave **Site URL** as `http://localhost:3917`.

How to check it worked: the **Redirect URLs** list now has two entries, the localhost one and your Vercel one.

<img src="img/2-24-supabase-redirect-urls-vercel.png" width="760" alt="Screenshot: Authentication > URL Configuration after adding the Vercel address">

Your local dashboard and your Vercel copy use the same Supabase project, so the Ami account you create in [Module 3](03-run-the-app.md) works on both.

**8. Redeploy whenever you change a variable**

Vercel only uses new variable values in a **new** deployment, because Vite bakes them into the site at build time. After any `vercel env add` or change in the dashboard, run `vercel deploy --prod` again.

> [!TIP]
> **Ask Claude:** "I changed an environment variable on my Vercel project ami-<your-github-username>. Redeploy it to production with the Vercel CLI from the repo root. Show me the exact command before you run it, then tell me the short production URL from the output."
>
> Habit to notice: in Manual mode Claude shows a permission prompt with the command. Read it: it should be `vercel deploy --prod` and nothing else. Choose **Yes**, not "don't ask again", because deploying changes a live site.

<details>
<summary>Optional: deploy Ledgerly as a second Vercel project</summary>

Do this only after [Module 3](03-run-the-app.md), when you have a working agent. Ledgerly lives in `demo-saas/`, so it becomes a second project with **Root Directory** set to `demo-saas`. Run everything from the **repo root**, never from inside `demo-saas`: Ledgerly's build needs files from the parent folder.

1. Create the project and point it at the `demo-saas` folder:

**Windows (PowerShell) and macOS (Terminal)**
```bash
vercel project create ledgerly-<your-github-username>
vercel project update ledgerly-<your-github-username> --root-directory demo-saas --framework vite --yes
```

2. Add the widget's script address (from your own Vercel dashboard copy) and your own widget API:

**Windows (PowerShell) and macOS (Terminal)**
```bash
vercel env add VITE_AMI_SCRIPT_URL --environment "production,preview,development" --type config --value "https://ami-<your-github-username>.vercel.app/widget/ami.js" --yes --project ledgerly-<your-github-username>
vercel env add VITE_AMI_API --environment "production,preview,development" --type config --value "https://<your-ref>.supabase.co/functions/v1/widget" --yes --project ledgerly-<your-github-username>
```

Both values must be yours. If you leave them out, Ledgerly's code falls back to the team's live addresses, where your agent doesn't exist.

3. Deploy once to learn Ledgerly's address (no widget yet):

**Windows (PowerShell) and macOS (Terminal)**
```bash
vercel deploy --prod --project ledgerly-<your-github-username>
```

4. In your Ami dashboard, create a website deployment for your agent whose allowed origin is **exactly** the **Aliased** address from step 3, for example `https://ledgerly-<your-github-username>.vercel.app` (no `/` at the end). Copy its public id. [Module 3, Step 3.7](03-run-the-app.md#step-37--see-ami-inside-ledgerly) shows this screen.
5. Add the public id and deploy again:

**Windows (PowerShell) and macOS (Terminal)**
```bash
vercel env add VITE_AMI_AGENT --environment "production,preview,development" --type config --value "<public-id>" --yes --project ledgerly-<your-github-username>
vercel deploy --prod --project ledgerly-<your-github-username>
```

6. Open the Ledgerly address. Ami's helper appears in the corner.

To check the Root Directory in the dashboard: open the Ledgerly project > **Settings** > **Build and Deployment** > **Root Directory** shows `demo-saas`. Leave **Include files outside the root directory in the Build Step** on.

<!-- screenshot: img/2-25-vercel-root-directory.png | tool: web | shows: Ledgerly project > Settings > Build and Deployment | highlight: Root Directory "demo-saas", "Include files outside the root directory in the Build Step" switched on -->

</details>

## Step 2.10 — Connect the Vercel MCP to Claude Code

The Vercel MCP server lets Claude Code check your projects, deployments and build logs for you. Unlike the Supabase server, it has no read-only switch: Vercel says it gets the same access as your Vercel account, so it can also deploy, delete projects and change environment variables. That's why you keep Claude Code in Manual mode and read every prompt.

1. If Claude Code is running, leave it with `/exit`.
2. Add the server. `--scope user` makes it available in every folder on your computer, and keeps it out of the repo's `.mcp.json`:

**Windows (PowerShell) and macOS (Terminal)**
```bash
claude mcp add --scope user --transport http vercel https://mcp.vercel.com
```

You should see a confirmation that ends in `to user config`, followed by a `File modified:` line naming your personal `.claude.json` file:
```text
Added HTTP MCP server vercel with URL: https://mcp.vercel.com to user config
File modified: .../.claude.json
```
<!-- verify: exact "File modified:" line of claude mcp add with --scope user -->

3. Start `claude` in the repo folder, type `/mcp`, highlight **vercel**, press **Enter**, and choose **Authenticate**.
4. Your browser opens Vercel. Sign in if asked, read what Claude Code is asking to access, and approve it. <!-- verify: labels on the Vercel MCP authorization page (team picker, approve button) -->
5. Back in the terminal, **vercel** shows as connected. Press **Esc** to close the menu.

<!-- screenshot: img/2-26-vercel-mcp-consent.png | tool: web | shows: Vercel authorization page opened by /mcp | highlight: the account/team being granted access and the approve button -->

How to check it worked: leave Claude Code (`/exit`) and run `claude mcp list` in your normal terminal, from the repo root. You see both `supabase` and `vercel`, each with a connected status.

<!-- screenshot: img/2-27-terminal-mcp-list-both.png | tool: terminal | shows: claude mcp list with both servers | highlight: "supabase" and "vercel" lines, both connected -->

> [!TIP]
> **Ask Claude:** "Use the vercel MCP server to show me the status, URL and creation time of the latest production deployment of my project ami-<your-github-username>. Only read: don't change anything."
>
> Claude asks before each tool call, for example to list your projects and then your deployments. These only read, so choose **Yes**. The answer should say the deployment is **Ready** and show your short `.vercel.app` address. Never choose "don't ask again" for Vercel tools that deploy, delete, or change environment variables.

> [!NOTE]
> Vercel also offers a Claude Code **plugin** that includes this same server plus extra commands. Use the plugin **or** `claude mcp add`, not both, or you get two copies of every Vercel tool. If you installed the plugin already, skip this step.

## Done when
- [ ] Your Supabase project `ami-dev` exists in your own organization, and **Automatically expose new tables** is on.
- [ ] Your root `.env` has your own `VITE_SUPABASE_URL` and your publishable key, and `demo-saas/.env` has your ref in `VITE_AMI_API`.
- [ ] **Confirm email** is off, **Site URL** is `http://localhost:3917`, and **Redirect URLs** has `http://localhost:3917/**`.
- [ ] The check query in Step 2.5 returns `23` and `true`.
- [ ] **Edge Functions** lists `agents-assist`, `knowledge`, `providers` and `widget`, and the `curl` check returns `This assistant is not available`.
- [ ] `claude mcp get supabase` shows scope Local, your ref and `read_only=true`, and Claude listed your tables.
- [ ] `https://ami-<your-github-username>.vercel.app` shows **Welcome back**, and that address is in Supabase's **Redirect URLs**.
- [ ] `claude mcp list` shows `supabase` and `vercel` connected, and Claude reported your latest deployment as Ready.
- [ ] You haven't committed anything. `git status` may show `supabase/.gitignore` (untracked) and `.gitignore` (modified); leave both alone.

## Troubleshooting
| Symptom | What to do |
|---|---|
| `npx.ps1` or `vercel.ps1` "cannot be loaded because running scripts is disabled on this system" (Windows) | Run `Set-ExecutionPolicy -Scope CurrentUser -ExecutionPolicy RemoteSigned` once, answer `Y`, and try again. |
| PowerShell says `The '<' operator is reserved for future use.` | You left a placeholder such as `<your-ref>` in the command. Replace the whole placeholder, including `<` and `>`, with your own value. |
| npm asks **Ok to proceed? (y)** | That's npm offering to download the Supabase CLI. Type `y` and press **Enter**. It only asks the first time. |
| `db push` talks about a "local database", "local stack" or Docker, or says nothing is running | You left out `--remote`. Run `npx supabase@3 db push --remote`. Version 3 of the CLI works on your computer's database unless you add it. |
| `db push` or `functions deploy` ends without changing anything after its `(y/N)` question | The default answer is No, so pressing **Enter** alone cancels. Run the command again and type `y`. |
| The CLI says **Confirmation required ... This run can't ask** | The command ran somewhere it can't ask you a question, for example through Claude. Run it yourself in a normal terminal and answer the question. |
| `db push` says `Remote database is up to date.` | Nothing to do: the migrations were already applied. Check the tables as in Step 2.5. |
| `link` or `db push` says **project is paused** | Supabase paused your free project after a week without activity. Open it in the dashboard, click **Resume project**, wait a few minutes, and run the command again. |
| Supabase won't let you create another free project | You already have 2 active free projects. Pause or delete one you don't need, then create `ami-dev`. |
| `db push` stops with an `ERROR` mentioning `gen_random_bytes` or `vault` | A database extension is missing. In the dashboard, open **Database** > **Extensions**, enable `pgcrypto` and `supabase_vault`, and run `npx supabase@3 db push --remote` again. It continues from the file that failed. <!-- verify: whether new projects ever lack pgcrypto or supabase_vault --> |
| The app or Claude shows **permission denied for table ...**, or the Step 2.5 check shows `false` | The tables were created while **Automatically expose new tables** was off. See the box at the end of [Step 2.2](#step-22--create-your-supabase-project). |
| Edge Function replies mention an **authorization header** or **Invalid JWT** (401) | The functions were deployed with the built-in check on. Run `npx supabase@3 functions deploy --use-api --no-verify-jwt` again. |
| The `curl` check in Step 2.6 says **Something went wrong** | The function hit an error, most often because a built-in key is missing. Check **Edge Functions** > **Secrets** lists `SUPABASE_ANON_KEY` and `SUPABASE_SERVICE_ROLE_KEY`. If they're missing, tell the team lead. To see the actual error, open the `widget` function's **Logs** tab. |
| `/mcp` shows **No MCP servers**, or `claude mcp list` doesn't list `supabase` | You ran `claude mcp add` from a different folder. Go to the repo root (`pwd` to check) and add the server again. |
| `/mcp` shows **needs authentication** for supabase or vercel | Choose the server, then **Authenticate**, and finish in the browser. Do it from a terminal running `claude`, not from the Claude Code panel in VS Code. Or run `claude mcp login supabase` (or `vercel`) in your normal terminal. |
| `claude mcp list` or `/mcp` warns that `supabase` is defined in more than one scope | Expected while the repo's `.mcp.json` lists the team lead's server. Your local entry is used. Don't remove the project entry. |
| `claude mcp add` says a server named `supabase` already exists | You already added one. Run `claude mcp get supabase` to see it. If it isn't right, remove it with `claude mcp remove supabase --scope local` and add it again. |
| `/mcp` shows supabase as **disabled**, or `claude mcp get supabase` shows the team lead's ref | Check you ran `claude mcp add` from the repo root, so it's tied to this folder. Then, in `/mcp`, select **supabase** and choose **Enable**. Your local entry is the one used. <!-- verify: whether declining the .mcp.json "supabase" server also disables a local server with the same name --> |
| `vercel: command not found` or "not recognized" | Close the terminal (or all of VS Code) and open a new one. Still missing? Run `npm i -g vercel` again and read its output for errors. |
| macOS: `npm i -g vercel` fails with **EACCES** | Don't use `sudo`. Your Node.js wasn't installed with Homebrew. Install it with `brew install node` (Module 1), open a new terminal, and try again. |
| `vercel env add` complains about the environment, or adds a variable for only one environment (Windows) | PowerShell split the list. Put double quotes around it: `--environment "production,preview,development"`. Check with `vercel env list`. |
| `vercel link` says **Multiple services were detected. How would you like to set up this project?** | Choose the option that sets up only the Ami dashboard at the repo root (not "all detected services", and not `demo-saas`). <!-- verify: whether vercel link shows the services prompt in this repo, and the names it gives the two apps --> |
| `vercel link` linked to an existing project by mistake | Delete the `.vercel` folder in the repo root and run `vercel link` again, choosing **Create a new project**. |
| Your Vercel address asks you to **log in to Vercel** | You opened the long deployment address. Use the short one from the **Aliased** line: `https://ami-<your-github-username>.vercel.app`. |
| Your Vercel site shows **Supabase isn't set up** | The variables are missing, misspelled, or were added after the last deploy. Check with `vercel env list`, then run `vercel deploy --prod`. |
| `vercel deploy` fails during the build | Run `vercel deploy --prod --logs` to see the build log. Paste the error text (never keys) to Claude and ask what it means before changing anything. |

---
[← Module 1](01-getting-started.md) · [Overview](README.md) · [Module 3 →](03-run-the-app.md)
