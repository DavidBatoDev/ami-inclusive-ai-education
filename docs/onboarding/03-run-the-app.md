# Module 3 — Run Ami locally

> **Goal:** run the Ami dashboard and Ledgerly on your computer, build a working agent, and watch Ami help inside Ledgerly.  **Time:** ~45–60 min.  **Before this:** Module 2 done ([Your own Supabase + Vercel, connected to Claude Code](02-supabase-vercel-mcp.md)).

Ami is a helper inside your website. In this module you start the code you downloaded in Module 1, connected to the Supabase project you built in Module 2. You will run two apps at once. The first is the **Ami dashboard**, where a business sets up its helper. The second is **Ledgerly**, a small pretend invoicing app with Ami's widget inside it. By the end you will ask Ami a question inside Ledgerly and watch it point you to the right button. That is what a real business's visitors see, so everything you build later starts from here.

**In this module**
1. [Step 3.1 — Install the project's dependencies](#step-31--install-the-projects-dependencies)
2. [Step 3.2 — Start everything with `npm run dev`](#step-32--start-everything-with-npm-run-dev)
3. [Step 3.3 — Create your Ami account and workspace](#step-33--create-your-ami-account-and-workspace)
4. [Step 3.4 — Connect a model provider](#step-34--connect-a-model-provider)
5. [Step 3.5 — Create your first agent](#step-35--create-your-first-agent)
6. [Step 3.6 — Optional: give your agent knowledge](#step-36--optional-give-your-agent-knowledge)
7. [Step 3.7 — See Ami inside Ledgerly](#step-37--see-ami-inside-ledgerly)
8. [Step 3.8 — Everyday commands](#step-38--everyday-commands)

> [!IMPORTANT]
> **Check before you start.** This module only works if Modules 1 and 2 are complete:
> - Node.js **22.12 or newer** is installed ([Module 1, Step 1.3](01-getting-started.md#step-13--install-the-tools)). Step 3.1 shows how to check.
> - Your root `.env` file has your own `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` ([Module 2, Step 2.3](02-supabase-vercel-mcp.md#step-23--copy-your-project-url-and-key-into-env)).
> - `demo-saas/.env` has your own project ref in the `VITE_AMI_API` line (also Module 2, Step 2.3).
> - **Confirm email** is off and the Site URL is `http://localhost:3917` ([Module 2, Step 2.4](02-supabase-vercel-mcp.md#step-24--set-up-login-for-local-development)).
> - The database tables exist ([Module 2, Step 2.5](02-supabase-vercel-mcp.md#step-25--create-the-database-tables)) and the four Edge Functions are deployed ([Module 2, Step 2.6](02-supabase-vercel-mcp.md#step-26--deploy-the-edge-functions)).
>
> You also need a payment card for an OpenAI or Anthropic account. Step 3.4 explains why, and how to cap the cost.

> [!TIP]
> **Use two terminals in this module.** The first runs the apps and stays busy the whole time. Open a second one for everything else: in Windows Terminal press **Ctrl+Shift+T** for a new tab (in the plain blue Windows PowerShell window, open a second window from the Start menu instead); in macOS Terminal press **Cmd+T**; in VS Code click the **+** in the terminal panel. In the second terminal, run the same `cd` command as in Step 3.1 so you are in the project folder, then run `claude` there. Paste the **Ask Claude** prompts into that second terminal. Claude Code should be in Manual mode while you learn ([Module 1, Step 1.9](01-getting-started.md#step-19--start-in-manual-mode-while-you-learn)), so it asks before it runs anything.

## Step 3.1 — Install the project's dependencies

The repository holds the project's own code, but not the libraries that code is built on (React, Vite, the Supabase client and so on). **npm** (Node Package Manager, which came with Node.js in Module 1) downloads them into a folder called `node_modules`. This project has two apps, and each has its own shopping list (`package.json`), so you install twice: once for the dashboard, once for Ledgerly.

1. Open a terminal ([Module 1, Step 1.2](01-getting-started.md#step-12--open-a-terminal)).
2. Go to the project folder.

**Windows (PowerShell)**
```powershell
cd $HOME\code\ami-inclusive-ai-education
```

**macOS (Terminal)**
```bash
cd ~/code/ami-inclusive-ai-education
```

You should see the prompt change so that it ends with the folder name: `PS C:\Users\...\code\ami-inclusive-ai-education>` on Windows, or `... ami-inclusive-ai-education %` on macOS.

If you see `Cannot find path ... because it does not exist` (Windows) or `cd: no such file or directory` (macOS), the folder isn't where this guide expects it. Check the folder name and where you cloned it in [Module 1, Step 1.6](01-getting-started.md#step-16--get-the-code).

3. Check your Node.js version. The project's tools refuse to run on anything older than 22.12.

**Windows (PowerShell) and macOS (Terminal)**
```bash
node -v
```

You should see `v22.x.x` or a higher number, for example `v24.x.x`. If it's `v22`, the middle number must be 12 or more (`v22.12.0` works, `v22.11.0` doesn't). If it's `v20` or lower, or you get "not recognized" / "command not found", install the current LTS ([Module 1, Step 1.3](01-getting-started.md#step-13--install-the-tools)), close the terminal completely, open a new one, and come back here.

4. Check you are in the right folder by listing what is in it.

**Windows (PowerShell) and macOS (Terminal)**
```bash
ls
```

You should see, among other names, `package.json`, `demo-saas`, `src`, `supabase` and `widget`. On Windows they appear in the **Name** column of a table; on macOS they are listed side by side. If you see your home folder's contents instead, the `cd` didn't work: repeat sub-step 2.

5. Install the dashboard's libraries. This takes 1 to 3 minutes the first time. Leave the window alone until the prompt comes back.

**Windows (PowerShell) and macOS (Terminal)**
```bash
npm install
```

You should see a summary like this at the end (your numbers will differ):
```text
added <number> packages, and audited <number> packages in <n>s

<number> packages are looking for funding
  run `npm fund` for details

found 0 vulnerabilities
```

<!-- screenshot: img/3-01-npm-install-done.png | tool: terminal | shows: terminal after "npm install" finished in the project folder | highlight: the "added ... packages" line and "found 0 vulnerabilities"; the prompt back at the end -->

6. Install Ledgerly's libraries. `--prefix demo-saas` means "do this inside the `demo-saas` folder", so you don't have to `cd` in and out.

**Windows (PowerShell) and macOS (Terminal)**
```bash
npm --prefix demo-saas install
```

You should see a similar `added <number> packages ... found 0 vulnerabilities` summary. It is usually faster than the first install.

7. Check that both `node_modules` folders now exist.

**Windows (PowerShell)**
```powershell
Test-Path node_modules, demo-saas\node_modules
```

You should see:
```text
True
True
```

**macOS (Terminal)**
```bash
ls -d node_modules demo-saas/node_modules
```

You should see:
```text
demo-saas/node_modules	node_modules
```

If either check shows `False` or `No such file or directory`, run the matching install command again and read its last lines.

**Warnings versus errors.** Lines that start with `npm warn` (for example `npm warn deprecated ...`) are information only; the install still worked. The one warning to act on is `npm warn EBADENGINE Unsupported engine`: it means your Node.js is too old (see sub-step 3). Lines that start with `npm error` mean the install failed: read the last few lines, then check [Troubleshooting](#troubleshooting). If the summary says `<number> vulnerabilities`, leave it. Do **not** run `npm audit fix --force`: it upgrades libraries to versions this project hasn't been tested with.

> [!WARNING]
> **Windows only:** if you see `npm : File C:\Program Files\nodejs\npm.ps1 cannot be loaded because running scripts is disabled on this system`, PowerShell is blocking npm. Run this once (it only changes the setting for your own user, so it doesn't need an administrator window), then run the install command again:
> ```powershell
> Set-ExecutionPolicy -Scope CurrentUser -ExecutionPolicy RemoteSigned
> ```
> If it asks `Do you want to change the execution policy?`, type `Y` and press Enter.

**When to run both install commands again:** after you pull changes that touch `package.json` or `package-lock.json` ([Module 5, Step 5.2](05-contributing.md#step-52--start-every-work-session-up-to-date) shows how to tell), and whenever you see errors like `Cannot find module` or `'vite' is not recognized`. Re-running is always safe; it only adds or updates what is needed.

## Step 3.2 — Start everything with `npm run dev`

`npm run dev` starts both apps in **development mode**: they reload by themselves when you save a code file. It uses a small tool called `concurrently` to run two programs in one terminal, and it labels every line `[ami]` (the dashboard) or `[saas]` (Ledgerly) so you can tell which app printed it.

1. Open the root `.env` in VS Code (in the Explorer, click `.env` at the top level of the project, not the one inside `demo-saas`). Check both lines have **your** values from Module 2: the URL starts with `https://`, contains your own project ref and ends with `.supabase.co`; the key starts with `sb_publishable_` (or `eyJ` followed by a long string if you used the legacy `anon` key). If you still see the example placeholders `https://your-project.supabase.co` or the literal text `eyJ...`, go back to [Module 2, Step 2.3](02-supabase-vercel-mcp.md#step-23--copy-your-project-url-and-key-into-env). Close the file without changing anything.
2. In the project folder, start the apps.

**Windows (PowerShell) and macOS (Terminal)**
```bash
npm run dev
```

You should see something like this after a few seconds (the lines can arrive in a slightly different order, and the prefixes are coloured):
```text
> fde-academy@1.0.0 dev
> concurrently -n ami,saas -c magenta,cyan "vite" "npm --prefix demo-saas run dev"

[saas]
[saas] > ledgerly-demo@0.1.0 dev
[saas] > vite
[saas]
[ami]
[ami]   VITE v8.x.x  ready in <n> ms
[ami]
[ami]   ➜  Local:   http://localhost:3917/
[ami]   ➜  Network: use --host to expose
[saas]
[saas]   VITE v7.x.x  ready in <n> ms
[saas]
[saas]   ➜  Local:   http://localhost:5500/
[saas]   ➜  Network: use --host to expose
```
<!-- verify: any extra lines Vite 8 / Vite 7 print on a fresh clone. The "press h + enter to show help" line is not printed under concurrently (Vite only binds shortcuts when stdin is a TTY; checked in the Vite source) -->

The two `Local:` lines are the important part: one for `[ami]` on port **3917**, one for `[saas]` on port **5500**. A **port** is a numbered door on your computer; each app listens on its own. If the `[saas]` banner says `VITE v8.x.x` instead of `v7`, Ledgerly's own install is probably missing: stop the apps and run `npm --prefix demo-saas install` (Step 3.1).

<!-- screenshot: img/3-02-npm-run-dev-running.png | tool: terminal | shows: "npm run dev" running with both apps started | highlight: the "[ami] ➜ Local: http://localhost:3917/" and "[saas] ➜ Local: http://localhost:5500/" lines -->

3. **Leave this terminal open.** It is now busy running the apps, so anything you type there won't run as a command. If you close the window, both apps stop.
4. Open **http://localhost:3917** in your browser (Chrome, Edge, Safari or Firefox). You should see Ami's sign-in page with the heading **Welcome back** and, under the form, the links **Create an account** and **Forgot password?**. Many terminals also open a link if you Ctrl+click it (Cmd+click on macOS). If the page says **Supabase isn't set up** instead, see [Troubleshooting](#troubleshooting).

<img src="img/3-03-ami-sign-in.png" width="760" alt="Screenshot: Ami dashboard sign-in page at http://localhost:3917">

5. Open **http://localhost:5500** in a new browser tab. You should see **Ledgerly**: a top bar with the Ledgerly name and a **Demo** label, and a sidebar with **Dashboard**, **Customers**, **Invoices**, **Team**, **Settings** and **Help**. There is no **Ask Ami** button yet; that's expected until Step 3.7.

<img src="img/3-04-ledgerly-first-look.png" width="760" alt="Screenshot: Ledgerly at http://localhost:5500 before the widget is configured">

6. Practise stopping the apps: click inside the terminal and press **Ctrl+C** (on macOS too: Control, not Command). You should see one line per app, then your normal prompt comes back:

   ```text
   [ami] vite exited with code <code>
   [saas] npm --prefix demo-saas run dev exited with code <code>
   ```

   The code number doesn't matter here. If Windows asks `Terminate batch job (Y/N)?`, type `Y` and press Enter. If the prompt doesn't come back after a few seconds, press **Ctrl+C** once more. Reload the browser tabs: they now say the site can't be reached. That's correct.
<!-- verify: exact concurrently shutdown lines and exit codes after Ctrl+C on Windows PowerShell 5.1 and macOS zsh, and whether "Terminate batch job (Y/N)?" appears -->
7. Start again with `npm run dev`. Shortcut: press the **Up arrow** key to bring back the last command, then Enter. Wait for both `Local:` lines again before you continue.

> [!IMPORTANT]
> **Restart after every `.env` edit.** The apps read `.env` and `demo-saas/.env` only when they start. After you change either file, press **Ctrl+C** in the app terminal, then run `npm run dev` again. Forgetting this is the most common reason a fix "doesn't work".

**Running just one app.** `npm run dev:ami` starts only the dashboard and `npm run dev:saas` starts only Ledgerly. For this module, use `npm run dev`: the widget inside Ledgerly is loaded from the dashboard (`http://localhost:3917/widget/ami.js`), so Ledgerly can't show Ami unless the dashboard is running too.

**If one app fails to start,** the other keeps running. For example, these lines mean something else already uses port 5500, and only Ledgerly stopped:

```text
[saas] error when starting dev server:
[saas] Error: Port 5500 is already in use
```

See [Troubleshooting](#troubleshooting) for how to free the port.

> [!TIP]
> **Ask Claude:** "Explain what `npm run dev` starts in this repo. Use package.json, vite.config.ts and demo-saas/vite.config.ts. Which port does each app use, and what happens if that port is already taken? Only read files; don't change anything or run commands."
>
> Habit to notice: you said exactly which files to read and that you only want information. Claude can answer by reading, so it shouldn't need to ask for any permission. If it does ask to run a command, choose **No** and remind it you only wanted an explanation.

## Step 3.3 — Create your Ami account and workspace

The dashboard needs a signed-in user and a **workspace**: the container that holds a business's agents, knowledge and websites. Your account lives in **your own** Supabase project (you can see it later under **Authentication → Users** in the Supabase dashboard), so it is completely separate from the team's.

1. Go to **http://localhost:3917**. On the **Welcome back** page, click **Create an account** below the form.
2. On **Create your account**, type your email in **Email address** and click **Continue**. Any address you will recognise works; no email is sent, because you turned off **Confirm email** in Module 2.
3. On **Finish creating your account**, fill in:
   - **Your name**: your first name is enough. Ami greets you with it.
   - **Password**: at least 12 characters (the form says "Use at least 12 characters."). Save it in your password manager; this is your local Ami login.
   - **Confirm password**: the same password again.

   Then click **Create account**. A small pointer with hints follows the field you're typing in; press **Esc** if you want to hide it.

<img src="img/3-05-ami-sign-up.png" width="760" alt="Screenshot: Ami sign-up, step 2 'Finish creating your account' with a test account">

4. The welcome tour opens with **Welcome to Ami,** followed by your first name. It has six short slides about what Ami does. Click **Show me how**, then **Next** three times, then **Create my workspace** on the slide **Four steps to go live.** (In a hurry? **Skip tour** at the top right jumps to the last slide. The arrow keys also move between slides.)
5. On **Name your workspace.**, fill in:
   - **Business name**: for example `Ledgerly Demo`.
   - **Workspace address**: fills itself in as you type the name (for example `ledgerly-demo`). Only lowercase letters, numbers and hyphens are allowed. Leave the suggestion.

   Click **Create workspace**.

<img src="img/3-06-ami-name-workspace.png" width="760" alt="Screenshot: last tour slide 'Name your workspace.' with the live workspace preview card">

6. You'll see **Workspace ready** and **Opening your dashboard…**, then the dashboard opens.

You should see the **Overview** page with your workspace name as the title and a card called **Bring your assistant to life**. It lists four rows: **Connect a model** (with a **Next** badge), **Give your agent a purpose**, **Add business knowledge (optional)** and **Prepare your website assistant**, plus a counter reading **0 of 3 done** (the optional row doesn't count). Each row has a **Set up** button. The left sidebar has **Overview**; **Agents**, **Knowledge** and **Model providers** under *Build*; **Website deployments** under *Launch*; **Executions** and **Usage** under *Monitor*; and **Workspace settings**. Your name and email are at the bottom left; click them for the theme switch and **Sign out**.

<img src="img/3-07-ami-overview-checklist.png" width="760" alt="Screenshot: Overview page with the setup checklist">

*This screenshot comes from a workspace that is already set up, so it reads **3 of 3 done** with green checks. Yours starts at **0 of 3 done**, with the **Next** badge on **Connect a model**.*

**Check it worked:** reload the page (**F5**, or **Cmd+R** on macOS). You should stay signed in and land on the same Overview.

<details>
<summary>You landed on "Check your email" instead of the tour</summary>

That page means **Confirm email** is still on in your Supabase project, so Supabase is waiting for you to click a link that may never arrive.

1. Turn **Confirm email** off and save ([Module 2, Step 2.4](02-supabase-vercel-mcp.md#step-24--set-up-login-for-local-development)).
2. In the Supabase dashboard, open **Authentication → Users**, find your email, and delete that half-finished user (open the row's menu and choose **Delete user**). <!-- verify: exact Supabase dashboard path/labels for deleting a user (row menu → "Delete user") -->
3. Back at http://localhost:3917/sign-up, sign up again with the same email.

If you can't find the delete option, sign up with a different email address instead; no email is sent, so any address you'll recognise works. You know it worked when the welcome tour opens instead of **Check your email**.

</details>

If the page shows **Workspaces could not be loaded.** right after you sign up, the database isn't ready: see [Troubleshooting](#troubleshooting).

## Step 3.4 — Connect a model provider

Ami doesn't ship with its own AI model. Each workspace uses a model from an **AI provider**, either **OpenAI** or **Anthropic**, through an **API key**: a long secret code that lets a program use your provider account and bill it. Every question a visitor asks costs a small amount, charged to **you** by the provider. So you put a little credit on the account, switch off automatic top-ups, and only then create the key.

> [!NOTE]
> Your Claude subscription (the one Claude Code uses) does **not** include API credit. Anthropic's API is billed separately in the Claude Console. OpenAI is the dashboard's default: it recommends **GPT-6 Luna** when your OpenAI key offers it. Pick one provider; you only need one.

### Part A — Get an API key with a spending cap

**Option 1: OpenAI**

1. Go to **https://platform.openai.com** and sign in, or create an account.
2. Open the billing page: click **Settings** (the gear icon), then **Billing**. OpenAI's help pages also link straight to https://platform.openai.com/account/billing.
3. Click **Add payment details**, add your card, and choose a first credit purchase. The minimum is $5 (the form suggests $10; $5 is plenty for this guide).
4. **Before you confirm,** find the automatic top-up switch (**auto recharge**, called **auto-reload** in some places). It is **on** by default during setup. Turn it **off**, then confirm the purchase. With it off, your credit balance is roughly the most you can spend; OpenAI warns that usage can continue briefly after the balance runs out, so it isn't an instant cutoff.
<!-- verify: exact label and default state of OpenAI's automatic top-up switch at capture time ("auto recharge" vs "auto-reload") -->
5. Optional, stronger cap: open **Settings → Organization → Limits**. Under **Spend**, click **Edit spend limit**, enter a **Monthly spend limit** (for example `5`), turn on **Enforce a hard limit**, and save. Once the limit is reached, requests fail until the next month or until you raise it.
6. Open **https://platform.openai.com/api-keys** and click **Create new secret key**. Name it `Ami (local)`, keep the other options as they are, and create it.
7. Copy the key now. It starts with `sk-` and is shown only once. Keep the tab open until Part B is done.

**Option 2: Anthropic**

1. Go to **https://platform.claude.com** (the Claude Console; the older console.anthropic.com address leads to the same place) and sign in, or create an account.
2. Open the **Billing** page (https://platform.claude.com/settings/billing) and click **Buy credits**. Buy a small amount. In the **Credit balance** section, do **not** click **Set up auto-reload**; with auto-reload off, your credit balance is your cap. (If it says **Manage auto-reload**, it's already on: click it, then **Turn off**.)
3. Open **Settings → API keys**, click **Create key**, name it `Ami (local)`, and create it.
4. Copy the key now. It starts with `sk-ant-` and is shown only once.

> [!WARNING]
> Treat the API key like a password. Paste it **only** into Ami's form in Part B. Never put it in `.env`, in code, in Claude Code, in chat or in a pull request. If it ever leaks, delete it on the provider's API keys page and create a new one.

### Part B — Add the key to Ami

1. In the Ami dashboard, click **Model providers** in the sidebar. The page shows **Choose your first provider**. Click **Connect provider**. (Shortcut: the **Set up** button next to **Connect a model** on the Overview page opens the same dialog directly.)
2. A dialog called **Connect a model provider** opens.
   - Click the **OpenAI** or **Anthropic** card to match your key.
   - Under **Pay with**, **Your API key** ("Your provider bills you directly.") is already selected. Keep it. Do **not** choose **Ami credits**: that option uses the Ami platform's own key and your workspace has no credits, so calls would never start.
   - Click **Next: add key**.
3. The dialog now says **Add your OpenAI key** (or **Add your Anthropic key**).
   - **Connection name** is filled in for you (`OpenAI` or `Anthropic`). Keep it.
   - Click in **API key** and paste your key (**Ctrl+V**, or **Cmd+V** on macOS). The dots hide it. A line under the field should say **Looks like an OpenAI key** (or **Looks like an Anthropic key**). If it says **This looks like an Anthropic key.** (or the other way round), click the **Switch to ...** link next to it. If it says **That key looks too short. Copy the whole key.**, copy it again from the provider's page.
   - The **Get your key** panel on the right links to the provider's API keys page, in case you skipped Part A.
4. Click **Save and test**. The dialog shows **Testing your connection…** and **Contacting OpenAI…** (or **Contacting Anthropic…**) for a few seconds.

<img src="img/3-08-ami-add-provider-key.png" width="760" alt="Screenshot: 'Add your OpenAI key' step with a fake key (sk-test-xxxxxxxx) typed in, captured before saving">

5. You should see **You're connected**, with a message such as "OpenAI is saved and answering. Connected. <n> models can plan for an agent."
6. Click **Next: create your agent** to go straight to Step 3.5, or **Done** to stay here.

<!-- screenshot: img/3-09-ami-provider-connected.png | tool: web | shows: the "You're connected" step of the provider dialog | highlight: the "is saved and answering. Connected." message and the "Next: create your agent" button -->

**Where your key went.** The dashboard sent it to your `providers` Edge Function, which stored it encrypted in your Supabase project's **Vault** (Supabase's built-in safe for secrets). Ami never shows it again. The dialog footer reminds you: "Encrypted at rest · never shown again".

**Check it worked:** the **Model providers** page lists your connection with an **Active** chip and a line like `OpenAI · Your key · …a1b2`, where the last four characters are the end of your key (the only part Ami ever shows). Click **Test**: a message starting with **Connected.** appears under it. Click **View models** to see which models your key can use; the recommended one has a **Recommended** tag. On **Overview**, **Connect a model** now has a check mark.

If you see **Saved, but the test didn't pass** and **The provider didn't accept this connection.**, the key was saved but the provider refused it. Usually the key was only partly copied, the account has no credit yet, or it's the other provider's key. Click **Fix the key**, paste the key again, and click **Save and test**. If saving fails with **The connection wasn't saved.**, see [Troubleshooting](#troubleshooting).

## Step 3.5 — Create your first agent

An **agent** is the helper your visitors talk to. It has a name, instructions (its job and rules), permissions (what it may do on the page) and the models that power it. The setting that matters most here is the **planning model**: the model that reads a visitor's question and decides what to answer or point at. Without one, the widget replies "This assistant has no planning model yet."

1. Click **Agents** in the sidebar. (If you clicked **Next: create your agent** in Step 3.4, the studio is already open; skip to sub-step 3.) The page **Your agents** says **Tell Ami what your visitors need.**
2. Click **Design an agent with Ami**. The agent studio opens full screen and asks **How do you want to start?**
3. Pick **one** way to start:
   - **Describe it (recommended).** In the box under **Describe your business, Ami drafts it**, paste this description of Ledgerly:

     ```text
     Ledgerly, a small invoicing app. Help users create and send invoices, add customers, invite teammates and change settings. Point them to the right page and button, one step at a time.
     ```

     Next to the **Draft with Ami** button there is a small model picker, for example `GPT-6 Luna · Recommended · OpenAI · Your key`. Leave it as it is and click **Draft with Ami**. You'll see **Ami is drafting the brief, tone and permissions…** for a few seconds. This is one model call on your key, as the note under the box says ("Each request is a metered model call on your connection.").
   - **Start from a template.** Under **Or start from a template**, click **Onboarding guide** ("Walks new users through their first steps in your app.") or **Customer support**. The fields fill in from the template, with no model call.

<img src="img/3-10-ami-agent-start.png" width="760" alt="Screenshot: agent studio 'How do you want to start?' with the Ledgerly description pasted">

4. The editor opens. Along the top is a row of steps: **Brief**, **On your website**, **Models**, **Limits**, **Knowledge**, **Review**. On the right, **Live preview** shows what visitors will see. Under it, **Ask Ami for a change** lets you request edits in plain words, like "Make the tone friendlier". The **Next: ...** button at the bottom right moves you forward; **Back** at the bottom left moves you back.
5. **Brief** ("Who is your agent?"): check **Name** (visitors see it in the widget header), **Description**, **Instructions** and **Communication style**. Change anything you like. Click **Next: On your website**.
6. **On your website** ("What may it do on your site?"):
   - **Always on** shows what every agent can do: read the page and point at the right control.
   - Under **What it may do**: to try Ami's **Do it for me** mode in Step 3.7, turn on **Fill ordinary fields**, **Click page controls** and **Move between pages of your app**. Leave them off if you only want answers and pointing. (A draft or template may already have turned some on; check each one.)
   - Under **When visitors approve**, choose **Every action** ("Visitors approve each click, field and page change."). The other option, **Only changes**, lets routine steps run on their own. Templates such as **Onboarding guide** preselect **Only changes**, so look before you move on. **Every action** is easier to follow the first time.

   Notice the line "Ami never presses delete, send, pay, invite or cancel. The visitor does." Click **Next: Models**.
7. **Models** ("Which model powers it?"): this is the step not to skip.
   - If a highlighted line says **Recommended: GPT-6 Luna · supports tool calling** (or names another model), click **Use it**.
   - Under **Planning**, check both dropdowns are filled. **Connection** shows your connection, for example `OpenAI · OpenAI · Your key`. **Model** shows a model name.
   - The small line under them lists the model's abilities. It must include **tool calling**.
   - If the **Model** dropdown is empty, click **Reload catalogs** at the right of **Planning**, then choose again.
   - Leave **Additional model assignments** closed.

   Click **Next: Limits**.

<img src="img/3-11-ami-agent-planning-model.png" width="760" alt="Screenshot: agent studio Models step with the Planning connection and model chosen">

8. **Limits** ("How far can a session go?"): keep the **Standard** preset (40 model calls and 500,000 input tokens per visitor session). These limits protect your bill if a visitor's session runs long. Click **Next: Knowledge**.
9. **Knowledge**: skip it for now (Step 3.6 covers it). Click **Next: Review**.
10. **Review** ("Ready to go?"): each row should have a check mark. The **Planning model** row must show a model name, not "Choose one so the agent can answer". To fix a row, click its **Edit** button. When everything is ticked, click **Create agent**.
11. A dialog titled with your agent's name and **is ready** appears (for example **Ledgerly Helper is ready**). Click **Stay here** (or **Next: add knowledge** to do Step 3.6 now).

**Check it worked:** on **Your agents**, your agent's card shows a **Model connected** chip, and the model's name appears at the bottom of the card. On **Overview**, **Give your agent a purpose** now has a check mark and the counter reads **2 of 3 done**.

<img src="img/3-12-ami-agent-card.png" width="760" alt="Screenshot: 'Your agents' page with the new agent's card">

If a card shows **Planning model needed** instead (for example, an agent you made before connecting a provider), click the agent's name to reopen the studio. Click **Models** in the top row of steps, choose the connection and model, then click **Save agent** at the top right.

> [!TIP]
> **Ask Claude:** "Find the place in this repo where the website widget refuses to answer because an agent has no planning model. Show me the file and line, and explain the check in plain words. Don't change anything."
>
> Habit to notice: asking Claude to *find and explain* code is a fast way to learn a new codebase. Ask it to show the file and line so you can open it yourself and check.

## Step 3.6 — Optional: give your agent knowledge

Without knowledge, Ami answers from the agent's instructions and from the page the visitor is on. With **knowledge** (documents, help pages or text you write), it answers from your sources and shows where the answer came from. Answers come from what you publish. Ledgerly is small, so this step is optional, but do it once to see the whole flow. Two rules: a source stays **private** until you **publish** it, and an agent only uses the knowledge bases attached to it.

1. Click **Knowledge** in the sidebar. The page **Business knowledge** says **A place for what your business knows.** Click **Create knowledge base**.
2. The **New knowledge base** dialog shows templates. Click **Help center & how-tos**. On the **Details** step:
   - **Name**: `Ledgerly help`
   - **Description**: `How to use Ledgerly: invoices, customers, team and settings.`

   Click **Create and add sources**.
3. The **Add content** dialog asks for a type: **Upload documents** (PDF, DOCX, PPTX, Markdown or text, up to 25 MB each), **Read a website** (up to 30 pages of a help site) or **Write text**. Click **Write text**.
4. The **Knowledge text** box may already hold template text from the knowledge base template. Click inside it, select everything (**Ctrl+A**, or **Cmd+A** on macOS), and replace it with this (taken from Ledgerly's own Help page):

   ```text
   How do I create an invoice? Go to Invoices and click "New invoice". In the window that opens, pick a customer, enter the amount and due date, add optional notes, then click "Save draft".

   How do I send an invoice? In the new invoice form click "Send invoice to customer", or open a draft invoice and click "Send invoice to customer". Its status changes to Sent.

   How do I add a customer? Go to Customers, click "New customer", fill in name, email and company, then click "Save customer".

   How do I invite a teammate? Go to Team, click "Invite member", enter their email, choose Admin or Member, and click "Send invite".

   How do I change the tax rate? Go to Settings, update "Tax rate (%)" and click "Save changes". Invoice totals use the new rate.
   ```

5. In **Source title**, type `Ledgerly how-tos`. Leave **Category** and **Page context** as they are. Click **Add private source**.
6. The dialog changes to **Ami is on it** and **Reading 1 source…**. This usually takes under a minute, and you can close the dialog while it reads. When it says **Ready to test**, click **Review & publish**.
7. A side panel opens for the source. Under **Versions**, **Version 1** shows the chips **Ready**, **Active for business** and **Private**. Click **Publish v1**. A confirmation asks **Publish for all website visitors?** Click **Publish visitor-safe version**. You should see **Published for website visitors**.

<!-- screenshot: img/3-13-ami-knowledge-publish.png | tool: web | shows: source side panel with Version 1 ready and private | highlight: "Publish v1" button and the "Private" chip -->

8. Close the side panel. Below **Sources**, find the panel **Agent access** with the title **Choose who can use it**. Pick your agent in the dropdown at the panel's top right, tick **Ledgerly help**, and click **Save knowledge access**. You should see a message with your agent's name followed by **can use this knowledge**.
9. Optional: click **Test retrieval** and ask `How do I add a customer?`. The matching passage from your text should appear.

**Check it worked:** the **Sources** header reads `1 source · 1 ready · 1 published`. Your agent's card on **Agents** shows `1 knowledge base`.

Shortcut for later: the agent studio's **Knowledge** step has an **Add files** area. Files you drop there go into a knowledge base named after the agent (for example "Ledgerly Helper knowledge") that is attached to the agent automatically. You still publish each source on the **Knowledge** page.

If a source shows **Failed**, click it to read the reason, then click **Retry**. If adding a source fails with "Edge Function returned a non-2xx status code", see [Troubleshooting](#troubleshooting).

## Step 3.7 — See Ami inside Ledgerly

A **website deployment** connects one agent to one website. It has a **public id**: a 36-character code (digits and the letters a to f) that is safe to share, because it sits in every page that loads Ami. It also has a list of **allowed origins**: the exact website addresses (`http` or `https`, the host name, and the port) where the widget may run. The `widget` Edge Function refuses requests from any other address. Ledgerly runs at `http://localhost:5500`, so that is the origin you allow.

### Part A — Create the deployment

1. Click **Website deployments** in the sidebar. The page says **Give your users a specialist in every screen**. Click **New deployment**.
2. **Choose an agent**: click your agent's card. It should show **Model set**. "No published knowledge" is fine if you skipped Step 3.6. Click **Continue**.
3. **Where will Ami live?**: in **Website address**, type exactly:

   ```text
   http://localhost:5500
   ```

   A green chip with a check mark and `http://localhost:5500` appears under the field.

> [!WARNING]
> The origin must match **exactly**, or the widget is refused with "This website is not allowed to use this assistant". Use `http`, not `https`. Use `localhost`, not `127.0.0.1`. Use port `5500`, with no path after it. Ignore the **http://localhost:3000 · testing** suggestion button: that is a different port.

4. **Deployment name** fills itself in as `localhost:5500`. Change it to `Ledgerly (local)` if you like. Click **Create deployment**.

<img src="img/3-14-ami-deployment-origin.png" width="760" alt="Screenshot: New deployment 'Where will Ami live?' with http://localhost:5500 entered and the green check chip">

5. **Install on your website** shows a code snippet, with **Plain HTML** selected. You won't paste it into a website: Ledgerly loads Ami from settings in `demo-saas/.env` instead. You only need three values from it.
   - Click **Copy** at the top right of the code block. It briefly says **Copied**.
   - In VS Code, open a new empty tab with **File → New Text File** (**Ctrl+N**, or **Cmd+N** on macOS) and paste.

   You should see this, with your own values:

   ```html
   <script
     src="http://localhost:3917/widget/ami.js"
     data-agent="<public-id>"
     data-ami-api="https://<your-ref>.supabase.co/functions/v1/widget"
     defer
   ></script>
   ```

<img src="img/3-15-ami-install-snippet.png" width="760" alt="Screenshot: 'Install on your website' step with the Plain HTML snippet">

6. Back in Ami, click **I've added the snippet**, then **Done** on **You're all set**. The deployment card shows an **Active** chip and a tag reading `http://localhost:5500`. To see the snippet again later, click **Install** on the card.

**Check it worked:** the tag on the card reads exactly `http://localhost:5500`. If it doesn't, click **Revoke** on that card and create a new deployment. Allowed origins can't be edited after creation.

### Part B — Point Ledgerly at your deployment

The snippet's three values map to three lines in `demo-saas/.env`:

| In the snippet | Line in `demo-saas/.env` | Value |
|---|---|---|
| `data-agent="..."` | `VITE_AMI_AGENT` | `<public-id>` (the 36-character code) |
| `src="..."` | `VITE_AMI_SCRIPT_URL` | `http://localhost:3917/widget/ami.js` |
| `data-ami-api="..."` | `VITE_AMI_API` | `https://<your-ref>.supabase.co/functions/v1/widget` |

1. Open Ledgerly's settings file in VS Code. Run this in the **second** terminal (not the one running the apps), from the project folder:

**Windows (PowerShell)**
```powershell
code demo-saas\.env
```

**macOS (Terminal)**
```bash
code demo-saas/.env
```

If VS Code shows an empty new file instead of one with `VITE_AMI_...` lines, the file was never created. Close the empty tab without saving, create the file from the example ([Module 1, Step 1.7](01-getting-started.md#step-17--create-your-env-files)), then open it again with the command above:

**Windows (PowerShell)**
```powershell
Copy-Item demo-saas\.env.example demo-saas\.env
```

**macOS (Terminal)**
```bash
cp demo-saas/.env.example demo-saas/.env
```

2. Make the three `VITE_AMI_` lines match your snippet. In Module 1 you left `VITE_AMI_AGENT` empty, and in Module 2 (Step 2.3) you put your project ref into `VITE_AMI_API`. Now paste your public id after `VITE_AMI_AGENT=`, and check that `VITE_AMI_API` holds your real project ref, with no angle brackets left. Leave the lines that start with `#` as they are. Don't add quotes, and don't put spaces around `=`. When you're done, the three lines should read like this, with your own values:

```dotenv
VITE_AMI_AGENT=<public-id>
VITE_AMI_SCRIPT_URL=http://localhost:3917/widget/ami.js
VITE_AMI_API=https://<your-ref>.supabase.co/functions/v1/widget
```

<!-- screenshot: img/3-16-vscode-demo-saas-env.png | tool: desktop | shows: VS Code with demo-saas/.env open and the three VITE_AMI_ lines filled in | highlight: the three lines; the public id and project ref blurred -->

> [!WARNING]
> A fresh copy of the example file comes with the **team's production** values in the last two lines: an `ami-blue-phi.vercel.app` address and a `supabase.co` address that isn't yours. Ledgerly also falls back to production when those lines are empty. All three lines must hold **your** values, or your Ledgerly will talk to the team's live system instead of your project. The quickest check: the `VITE_AMI_API` line must match the `data-ami-api` value in your snippet character for character.

3. Save the file (**Ctrl+S**, or **Cmd+S** on macOS). Close the untitled tab with the snippet and choose **Don't Save**.
4. Restart the apps so Ledgerly reads the new values: in the app terminal press **Ctrl+C**, then run `npm run dev`. Wait for both `Local:` lines.
5. Check the widget script is reachable: open **http://localhost:3917/widget/ami.js**. The browser should show a page of dense JavaScript code. That's the widget. If you get an error page instead, the dashboard isn't running.

> [!TIP]
> **Ask Claude:** "Use the supabase MCP server to list the rows in my deployments table. Show only name, allowed_origins and revoked_at. This is read-only: don't change anything."
>
> Habit to notice: this uses the read-only Supabase connection you added in [Module 2, Step 2.7](02-supabase-vercel-mcp.md#step-27--connect-the-supabase-mcp-to-claude-code), so Claude can look inside your own project without you opening the dashboard. If Claude says the `supabase` server isn't connected, or it shows data you don't recognise, stop and redo Step 2.7: it must point at **your** project, never the team lead's. Check the `allowed_origins` value reads exactly `http://localhost:5500`. Claude will show a permission prompt for the database query; read it, and if it asks to run anything other than a read query, choose **No**.

### Part C — Ask Ami

1. Open **http://localhost:5500** (reload the tab if it's already open). After a moment, a rounded **Ask Ami** button with Ami's mascot appears in the bottom-right corner of Ledgerly.
2. Click **Ask Ami**. A card says **Hi, I'm Ami** and explains what Ami can see ("I answer from this business's published knowledge and a redacted view of this page..."). Under **How should I help?** there are two options:
   - **Guide me**: "I point at each step and you do it."
   - **Do it for me**: "I do the steps; you approve changes."

   Keep **Guide me**.
3. Tick the box that starts "I agree to share the pages I visit in this app with this business's configured AI provider". The **Start** button only works after you tick it. Click **Start**.

<img src="img/3-17-ledgerly-ami-start.png" width="760" alt="Screenshot: Ledgerly with the Ami panel open on the 'Hi, I'm Ami' card">

4. In the box that says **Ask Ami or tell it what to do…**, type the following and press Enter:

   ```text
   How do I create an invoice?
   ```

5. The status reads **Thinking…** for a few seconds. Then Ami answers and starts guiding. A card labelled **Step 1 of** followed by the number of steps tells you what to do, and a pointer highlights the control on the page. It typically starts with **Invoices** in the sidebar, then **New invoice**, then the form fields, and ends with **Save draft**. Do each step yourself. Ami moves on when it sees you've done it ("I'll move on when you've done it"), or you can click **I've done this**.
<!-- verify: the exact guide steps Ami plans for "How do I create an invoice?" (model-dependent) -->

<img src="img/3-18-ledgerly-ami-guiding.png" width="760" alt="Screenshot: Ledgerly invoices page with Ami's 'Step 1 of n' card and the pointer on a control">

6. **Check it worked** in the dashboard: click **Executions** in the sidebar. **Execution history** lists your question with a status such as **Guiding the visitor** or **Completed**. Click it to see each step.

<img src="img/3-19-ami-executions.png" width="760" alt="Screenshot: Ami dashboard 'Execution history' with the 'How do I create an invoice?' request">

This is what the project is for: a visitor asked in their own words, and Ami showed them the exact button.

**What approvals look like (optional).** This works only if you turned on the actions under **What it may do** in Step 3.5.

1. In the Ami panel, click the **More options** button (three dots) next to the text box, then **Switch to Do it for me**. The **Hi, I'm Ami** card comes back with **Do it for me** selected. Tick the consent box again and click **Start**.
2. Ask: `Create a draft invoice for Maria Santos for 120, due next Friday.` (Maria Santos is one of Ledgerly's sample customers.)
3. When Ami wants to do something on the page, a card titled **Needs your OK** shows the exact change, for example Fill "Amount" with a **New value** of `120`, and the note "Review this one change before Ami continues." Click **Approve** to let Ami do it, or **Not now** to refuse. With **Every action** (Step 3.5) you approve each click, field and page change; with **Only changes**, routine steps such as opening a page run on their own.
4. Ami never presses buttons that send, pay or delete. For those you'll see **Your turn** and a card such as "This one is yours — press "Send invoice to customer" when ready." Press it yourself if you want to, then click **Done** (or **Skip**).
<!-- verify: approval flow wording in Do it for me mode for this prompt (which steps ask for approval, and whether "Save draft" is an approval or a "Your turn" handoff) -->

<!-- screenshot: img/3-20-ledgerly-ami-approval.png | tool: web | shows: Ami's "Needs your OK" card during a Do it for me task | highlight: the change description, "Approve" and "Not now" buttons -->

Every approval you give or refuse is recorded on the **Executions** page.

> [!TIP]
> **Ask Claude:** "Walk me through, file by file, what happens when a visitor types a question into Ami inside Ledgerly. Start at demo-saas/src/ami.ts, then the widget in widget/src, then supabase/functions/widget/index.ts. Stick to the main steps, name the file for each one, and only read files."
>
> Habit to notice: you gave Claude a starting point and a route through the code. That keeps the answer focused, and you can open each file it names to follow along.

## Step 3.8 — Everyday commands

You don't need to memorise these. This table is what you'll come back to. Run every command from the project's root folder (`ami-inclusive-ai-education`).

| Command | What it does | When to use it |
|---|---|---|
| `npm run dev` | Starts the dashboard (http://localhost:3917) and Ledgerly (http://localhost:5500) together. Stop with **Ctrl+C**. | At the start of every work session. Restart it after any `.env` change. |
| `npm run dev:ami` | Starts only the dashboard. | When you only work on dashboard screens. Ledgerly isn't running, so you can't test the widget. |
| `npm run dev:saas` | Starts only Ledgerly. | Rarely. The widget script comes from the dashboard, so Ami won't appear unless the dashboard also runs. |
| `npm run build` | Checks all TypeScript types (`tsc`), then builds the production version of the dashboard into `dist/` (Git ignores that folder). | Before you open a pull request. It catches type errors that `npm run dev` lets through, and it is the same build Vercel runs. |
| `npm test` | Runs the automated tests with Vitest. | Before you open a pull request. If there are no test files yet, it says so and still succeeds. |
| `npm run build:widget` | Rebuilds the widget from `widget/src/` and copies the result to `public/widget/ami.js`. | **Only** after you edit files in `widget/src/`. Then commit the updated `public/widget/ami.js`, because the production build doesn't rebuild the widget. |
| `npm install` then `npm --prefix demo-saas install` | Installs or updates the libraries for both apps. | After pulling changes that touch `package.json` or `package-lock.json`, or when you see "Cannot find module". |

**A good `npm run build`** ends with a green line like `✓ built in <n>s` and gives you your prompt back. A type error stops it before that line and looks like this: the file, the line and column, then the problem.

```text
src/web/screens/agents.tsx:12:5 - error TS2322: Type 'string' is not assignable to type 'number'.

Found 1 error in src/web/screens/agents.tsx:12
```

That's a good moment to ask Claude Code to explain it (paste only the error lines).

**Your daily start, in four lines:** open a terminal, `cd` into the project folder, run `npm run dev`, and open http://localhost:3917 and http://localhost:5500. ([Module 5, Step 5.2](05-contributing.md#step-52--start-every-work-session-up-to-date) adds "get the latest code" to the start of this routine.)

> [!NOTE]
> Free Supabase projects pause after about 7 days without activity. If Ami suddenly can't sign you in after a break, open your project in the Supabase dashboard and click **Resume project**, then wait a few minutes.

## Done when

- [ ] `node -v` shows v22.12 or newer, and both `node_modules` folders exist.
- [ ] `npm run dev` shows a `Local:` line for `[ami]` on port 3917 and one for `[saas]` on port 5500.
- [ ] You are signed in at http://localhost:3917, and **Overview** shows your workspace.
- [ ] **Model providers** lists an **Active** connection, and **Test** says **Connected.**
- [ ] **Agents** shows your agent with a **Model connected** chip.
- [ ] (Optional) **Knowledge** shows `1 published` source, attached to your agent.
- [ ] **Website deployments** shows an **Active** deployment with the tag `http://localhost:5500`.
- [ ] `demo-saas/.env` holds your own three values, with no team production addresses left.
- [ ] At http://localhost:5500, the **Ask Ami** button appears, Ami answers "How do I create an invoice?" and points at the controls, and the request appears in **Executions**.

## Troubleshooting

> [!TIP]
> **Ask Claude:** "I ran `npm run dev` in the repo root and got this error: <paste only the error lines from the terminal>. Explain the most likely cause, then show me your plan before you change any file or run any command."
>
> Before you paste, read the text and make sure it holds no keys or passwords (nothing starting with `sk-`, `sb_secret_`, `eyJ`). If Claude then asks to run a command, read the command in the permission prompt before you choose **Yes**.

| Symptom | What to do |
|---|---|
| `npm.ps1 cannot be loaded because running scripts is disabled on this system` (Windows) | Run `Set-ExecutionPolicy -Scope CurrentUser -ExecutionPolicy RemoteSigned`, answer `Y`, then repeat your command. |
| `'concurrently' is not recognized` or `'vite' is not recognized` (Windows), `sh: concurrently: command not found` or `sh: vite: command not found` (macOS), or `Cannot find module` | The libraries aren't installed, or you're in the wrong folder. `cd` into the project root, then run `npm install` and `npm --prefix demo-saas install` ([Step 3.1](#step-31--install-the-projects-dependencies)). |
| `npm warn EBADENGINE`, or an error mentioning the Node.js version (for example "Vite requires Node.js version 20.19+ or 22.12+") | Run `node -v`. You need v22.12 or newer. Install the current LTS ([Module 1, Step 1.3](01-getting-started.md#step-13--install-the-tools)), close the terminal completely, open a new one, and run both installs again. |
| `npm error` with `EPERM`, `EBUSY` or "operation not permitted" during install (Windows) | Something is locking files. The usual cause is a project inside `Documents` or another OneDrive-synced folder. Make sure the project lives in `$HOME\code` ([Module 1, Step 1.6](01-getting-started.md#step-16--get-the-code)), close other editors and terminals, and run the install again. |
| `Error: Port 3917 is already in use` or `Error: Port 5500 is already in use` | Something else holds that port, and only that app stops. Most often it's an older `npm run dev` in another terminal window: find it and press Ctrl+C there. For port 5500, VS Code's **Live Server** extension uses the same port: click **Port : 5500** in VS Code's status bar to stop it. To see what holds the port, run `Get-Process -Id (Get-NetTCPConnection -LocalPort 5500 -State Listen).OwningProcess` on Windows, or `lsof -nP -iTCP:5500 -sTCP:LISTEN` on macOS (use `3917` for the dashboard). Close that program, then restart `npm run dev`. |
| The dashboard shows **Supabase isn't set up** | The root `.env` is missing `VITE_SUPABASE_URL` or `VITE_SUPABASE_ANON_KEY`, or you didn't restart. Fill both from [Module 2, Step 2.3](02-supabase-vercel-mcp.md#step-23--copy-your-project-url-and-key-into-env), save, then press Ctrl+C and run `npm run dev`. |
| A blank white page at http://localhost:3917 | Check the app terminal for red errors. Then open the browser console (**F12** on Windows; **Cmd+Option+J** in Chrome on macOS) and read the first red line. Ask Claude about it, pasting only the error text. |
| Sign-up says "Choose a password with at least 12 characters." or "Passwords do not match." | Use 12 or more characters, and type exactly the same password in **Confirm password**. |
| Sign-in or sign-up says **That didn't go through.** with "Invalid API key" | `VITE_SUPABASE_ANON_KEY` is wrong. Copy the **publishable** key again ([Module 2, Step 2.3](02-supabase-vercel-mcp.md#step-23--copy-your-project-url-and-key-into-env)). If sign-in still misbehaves, use the legacy `anon` key from the **Legacy API keys** tab instead. Restart `npm run dev`. |
| Sign-in says **That didn't go through.** with "Failed to fetch" | The app can't reach Supabase. Check `VITE_SUPABASE_URL` is `https://<your-ref>.supabase.co`, and check the Supabase dashboard: if the project is paused, click **Resume project**. |
| After **Create account** you land on **Check your email** | **Confirm email** is still on. See the "Check your email" box in [Step 3.3](#step-33--create-your-ami-account-and-workspace). |
| **Workspaces could not be loaded.** with "permission denied for table ..." | Your project doesn't expose tables to the API. This is the **Automatically expose new tables** setting from [Module 2, Step 2.2](02-supabase-vercel-mcp.md#step-22--create-your-supabase-project). Follow the fix described there, then click **Retry** in Ami. |
| **Workspaces could not be loaded.** with "relation ... does not exist" or "Could not find the table ..." | The database tables were never created. Do [Module 2, Step 2.5](02-supabase-vercel-mcp.md#step-25--create-the-database-tables), then click **Retry** in Ami. |
| Saving a provider, drafting an agent or adding knowledge fails with "Edge Function returned a non-2xx status code" | The Edge Functions aren't deployed to your project, or not all four are. Do [Module 2, Step 2.6](02-supabase-vercel-mcp.md#step-26--deploy-the-edge-functions). In the Supabase dashboard, **Edge Functions** should list `providers`, `agents-assist`, `knowledge` and `widget`. |
| **The connection wasn't saved.** with "Could not store the key securely" | Your project's Vault isn't working. Tell the team lead in the team chat (no keys in the message). |
| **The provider didn't accept this connection.** | The key is wrong or the provider account can't be used yet. Copy the whole key again and check the account has credit and is the right provider. Then **Fix the key** and **Save and test** ([Step 3.4](#step-34--connect-a-model-provider)). |
| **Draft with Ami** is greyed out, or the model picker next to it says "No model with tool calling" | Type at least a few words in the box first. If it's still greyed out, your connection has no model that can plan: open **Model providers**, click **Test** and **View models**, or start from a template instead. |
| The agent studio's **Model** dropdown is empty | Click **Reload catalogs**. If it stays empty, open **Model providers**, click **Test** on your connection, and read the message. |
| No **Ask Ami** button in Ledgerly | Check that `VITE_AMI_AGENT` is set in **`demo-saas/.env`** (not the root `.env`), that you restarted `npm run dev`, and that the dashboard is running (http://localhost:3917/widget/ami.js must load). The browser console says "[Ledgerly] Ami widget not loaded: set VITE_AMI_AGENT ..." when the value is empty. |
| The widget says **This website is not allowed to use this assistant** | The deployment's allowed origin doesn't match the address in your browser bar. Open Ledgerly at exactly `http://localhost:5500` (not `127.0.0.1`). If the deployment's tag isn't exactly `http://localhost:5500`, revoke it and create a new one ([Step 3.7](#step-37--see-ami-inside-ledgerly)). Then update `VITE_AMI_AGENT` and restart. |
| The widget says **This assistant is not available** | Ledgerly is using a public id that doesn't exist where it's asking. Either `VITE_AMI_AGENT` is wrong or belongs to a revoked deployment, or `VITE_AMI_API` still points at the team's address instead of `https://<your-ref>.supabase.co/functions/v1/widget`. Fix `demo-saas/.env` and restart. |
| The widget says **Request failed (401).** | The `widget` function was deployed with JWT verification on. Redeploy with `npx supabase@3 functions deploy --use-api --no-verify-jwt` ([Module 2, Step 2.6](02-supabase-vercel-mcp.md#step-26--deploy-the-edge-functions)). |
| The widget says **Request failed (404).** or **Not found** | The `widget` function isn't deployed, or `VITE_AMI_API` has a typo (it must end in `/functions/v1/widget`). Check both, then restart. |
| Ami replies **This assistant has no planning model yet.** | Open the agent, go to its **Models** step, choose a connection and model under **Planning**, and click **Save agent** ([Step 3.5](#step-35--create-your-first-agent)). |
| **Switch to Do it for me** does nothing useful, or Ami only points | The agent has no website actions. In the studio, turn on the options under **What it may do** ([Step 3.5](#step-35--create-your-first-agent)) and save. |
| Everything worked yesterday, today nothing loads | Your free Supabase project may be paused. Open it in the Supabase dashboard and click **Resume project**. |

---
[← Module 2](02-supabase-vercel-mcp.md) · [Overview](README.md) · [Module 4 (optional) →](04-hermes-agent-optional.md) · [Skip to Module 5 →](05-contributing.md)
