# Module 4 — Hermes Agent (optional)

> **Goal:** Install Hermes Agent, connect it to a model, and use it safely on this repo.  **Time:** ~20–30 min, plus download time.  **Before this:** [Module 3](03-run-the-app.md) done.
> **Optional** — you can skip to [Module 5](05-contributing.md).

Hermes Agent is a free, open-source AI agent made by Nous Research. Claude Code is something you start when you want to work on this repo; Hermes is built to keep running: it remembers things between sessions, writes itself reusable "skills", can run scheduled jobs, and can be reached from chat apps such as Telegram or Slack. You don't need Hermes to run Ami or to contribute. Do this module if you're curious and you're willing to pay for a second model account.

**In this module**
1. [Step 4.1 — Install Hermes](#step-41--install-hermes)
2. [Step 4.2 — Connect a model provider](#step-42--connect-a-model-provider)
3. [Step 4.3 — Use Hermes in this repo](#step-43--use-hermes-in-this-repo)
4. [Step 4.4 — Optional: let Hermes read your Supabase project](#step-44--optional-let-hermes-read-your-supabase-project)
5. [Step 4.5 — Optional: reach Hermes from a chat app](#step-45--optional-reach-hermes-from-a-chat-app)
6. [Step 4.6 — Keep Hermes updated, or remove it](#step-46--keep-hermes-updated-or-remove-it)

**Claude Code and Hermes side by side**

| | Claude Code | Hermes Agent |
|---|---|---|
| Made by | Anthropic | Nous Research (open source, MIT license) |
| Its job on this team | Your pair programmer inside this repo | A general agent you can keep running and message from chat apps |
| Who pays for the AI model | Your Claude plan (Module 1) | A separate provider account you choose (Step 4.2) |
| Asks before it edits a file | Yes, in Manual mode | **No.** It creates and edits ordinary files without asking |
| Asks before it runs a risky command | Yes, in Manual mode | Only for commands it flags as dangerous. By default a second model checks those first and may let ones it judges safe run without asking you |
| Uses this repo's `.mcp.json` and `.claude/` folder | Yes | No. It keeps its own settings in its own folder |
| Project instructions file it reads | `CLAUDE.md` | The first one it finds of `.hermes.md` / `HERMES.md`, `AGENTS.md`, `CLAUDE.md`, `.cursorrules` |

> [!IMPORTANT]
> **Hermes has its own bill.** It needs its own model provider, separate from your Claude plan. A **Claude Pro** subscription cannot power Hermes. A **Claude Max** plan works only with extra-usage credits you buy on top. Every option that costs money should have a **spending limit** set at the provider before you start.

> [!WARNING]
> **Safety rules for this module.** They protect your computer and the team's project.
> - Never start Hermes with `--yolo`, never type `/yolo` inside it, and never use one-shot mode (`hermes -z "..."`) in this repo. All three skip the approval prompts.
> - Never choose **Add to permanent allowlist** in an approval prompt in this repo (Step 4.3 shows what that looks like).
> - Never connect Hermes to the team lead's Supabase project. Only your own (Step 4.4).
> - Keys go into Hermes's own settings, never into the repo's `.env`, and never into a chat message.
> - Hermes edits files **without asking first**. Run `git status` after every session.
> - While you're learning, don't use Hermes's built-in `claude-code` skill (`hermes -s claude-code`, or "use Claude Code to ..."). Its instructions include a way to start Claude Code with its permission checks switched off.

## Step 4.1 — Install Hermes

Hermes installs into its own folder in your user account, with its own copy of Python and other tools. It doesn't touch this repo or the Node.js you installed in Module 1, and it doesn't need administrator rights.

> [!IMPORTANT]
> **Read Step 4.2, sub-steps 1 and 2, before you run the installer.** When the download finishes, the installer starts Hermes's setup wizard, and the wizard asks how you'll pay for the model. Have your new API key (or your Nous Portal account) ready first, so you can answer straight away.

1. Open a **new** terminal window. Don't run it as administrator.
   - **Windows:** press the **Windows** key, type `PowerShell`, and click **Windows PowerShell** (or open **Terminal**).
   - **macOS:** press **Cmd+Space**, type `Terminal`, and press **Enter**.
2. Check that Git works. On Windows, Hermes runs its shell commands through Git Bash, which came with Git in Module 1. On macOS, Git came with the Xcode Command Line Tools.

**Windows (PowerShell) and macOS (Terminal)**
```bash
git --version
```

You should see:
```text
git version 2.x.x
```

(On Windows the line ends with something like `.windows.1`. That's fine.) If you see "not recognized" or "command not found", go back to [Module 1, Step 1.3](01-getting-started.md#step-13--install-the-tools) and finish installing Git first.

> [!TIP]
> **Ask Claude:** "I'm about to install Hermes Agent with `iex (irm https://hermes-agent.nousresearch.com/install.ps1)` on Windows (or `curl -fsSL https://hermes-agent.nousresearch.com/install.sh | bash` on macOS). Don't run anything. Explain in plain words what this kind of command does, what it means to download and run a script from a website, and how I could read the script before running it."

3. Run the installer for your computer. Paste the line and press **Enter**.

**Windows (PowerShell)**
```powershell
iex (irm https://hermes-agent.nousresearch.com/install.ps1)
```

**macOS (Terminal)**
```bash
curl -fsSL https://hermes-agent.nousresearch.com/install.sh | bash
```

<!-- screenshot: img/4-01-terminal-hermes-installer.png | tool: terminal | shows: the Hermes installer running in PowerShell, part-way through its downloads | highlight: the first lines that show the installer started; crop or blur the user name in any C:\Users\... path -->

4. Wait. The installer downloads Hermes and the tools it uses: Python, Node.js, ripgrep (a fast file search tool), FFmpeg (audio and video), and a Chromium browser that Hermes can drive. Expect several minutes and a lot of scrolling text. That's normal. Don't close the window while it runs. <!-- verify: typical install time on a normal home connection (the official docs give no figure) -->
5. When the downloads are done, the installer starts the **setup wizard** in the same window. You'll recognize it by this box:

```text
│             ☤ Hermes Agent Setup Wizard                │
├─────────────────────────────────────────────────────────┤
│  Let's configure your Hermes Agent installation.       │
│  Press Ctrl+C at any time to exit.                     │
```

   Now go to [Step 4.2](#step-42--connect-a-model-provider), **sub-step 4**, and answer the wizard as described there (sub-steps 4 to 9). Then come back here for sub-steps 6 and 7.

   After the wizard, the installer may print `No messaging platform connected, so no gateway service was installed. Connect one with: hermes setup gateway`. That's expected: you don't need a chat app for this module. On macOS you then see `Hermes Agent install complete. Run: hermes`, possibly followed by `Reload your shell to use hermes: open a new terminal, or run: source ~/.zshrc` (sub-step 6 does exactly that).

<details>
<summary>Installer options: skip the large browser download, or set up later</summary>

The Chromium download alone is a few hundred megabytes, and you don't need it for this module. To skip it, run this line instead of the one in sub-step 3. Hermes remembers the choice, and you can add the browser later with `hermes pm install chromium`.

**Windows (PowerShell)**
```powershell
& ([scriptblock]::Create((irm https://hermes-agent.nousresearch.com/install.ps1))) -SkipBrowser
```

**macOS (Terminal)**
```bash
curl -fsSL https://hermes-agent.nousresearch.com/install.sh | bash -s -- --skip-browser
```

(`bash -s --` tells bash to read the script from the pipe and hand it everything after `--` as options.)

Not ready to choose a provider yet? Install without the wizard by using `-NonInteractive` (Windows) or `--non-interactive` (macOS) in the same place as the browser option. You can combine both, for example `... install.ps1))) -SkipBrowser -NonInteractive`. Then start the wizard yourself in Step 4.2, sub-step 3.

</details>

6. **Close the terminal window completely and open a new one.** The installer added Hermes to your PATH (the list of folders your terminal searches for commands). On Windows the installer also updates the window it ran in, but a new window is the reliable test. On macOS you can instead run `source ~/.zshrc`.
7. Check that the `hermes` command works.

**Windows (PowerShell)**
```powershell
(Get-Command hermes).Source
hermes --version
```

**macOS (Terminal)**
```bash
which hermes
hermes --version
```

You should see (Windows):
```text
C:\Users\<your-name>\AppData\Local\hermes\bin\hermes.exe
Hermes Agent v0.xx.x (YYYY.M.D) · stable · local <commit>
Install directory: C:\Users\<your-name>\AppData\Local\hermes\hermes-agent
Install method: git
Python: 3.x.x
OpenAI SDK: x.x.x
```

You should see (macOS):
```text
/Users/<your-name>/.local/bin/hermes
Hermes Agent v0.xx.x (YYYY.M.D) · stable · local <commit>
Install directory: /Users/<your-name>/.hermes/hermes-agent
Install method: git
Python: 3.x.x
OpenAI SDK: x.x.x
```
<!-- verify: macOS output of `hermes --version` on a fresh install (Windows output checked on the team lead's v0.23.5) -->

`<your-name>` here is your user folder name. The team lead runs v0.23.5. A newer version is fine. A line saying `Update available — run 'hermes update'` is also fine; Step 4.6 covers updates.

<!-- screenshot: img/4-02-terminal-hermes-version.png | tool: terminal | shows: a new PowerShell window after running (Get-Command hermes).Source and hermes --version | highlight: the "Hermes Agent v0.xx.x" line; blur the user name in the paths -->

<details>
<summary>Windows: "hermes" is still not recognized in a new window</summary>

First check that the file exists:

```powershell
Test-Path "$env:LOCALAPPDATA\hermes\bin\hermes.exe"
```

If it prints `True`, the program is installed but this window has an old PATH. Reload it from your saved settings:

```powershell
$env:Path = [Environment]::GetEnvironmentVariable('Path','User') + ';' + [Environment]::GetEnvironmentVariable('Path','Machine')
hermes --version
```

If it prints `False`, the install didn't finish. Scroll up in the installer window, look for the first red error line, and run the installer again.

</details>

> [!NOTE]
> Hermes also has a desktop app (Apple Silicon Macs on macOS 13 or later, and Windows 11 22H2 or later). This guide uses the terminal version so that the commands match on every computer.

## Step 4.2 — Connect a model provider

Hermes is only the agent. The thinking is done by an AI model from a provider you connect, and that provider bills you. In this step you choose a provider, give Hermes access to it, and check the setup.

1. Choose how you'll pay. These are the options you'll see in Hermes:

| Option in Hermes | What you need | Notes |
|---|---|---|
| **Free, start now** | Nothing | Offered only the first time Hermes is set up on a computer, when no other provider is set up, and only while Nous runs the trial. A small trial model, fine for a first look. <!-- verify: the free trial's usage limits --> |
| **Sign in to Nous Portal** | A Nous Portal account with a subscription | You log in in the browser. No key to copy. |
| **Anthropic**, or **OpenAI ▸** then **OpenAI API** | An API key (a secret password for a provider's service) with a spending limit | **Recommended** if you made a key in Module 3. Found under **Use my own API key or a subscription**. |
| **OpenRouter** | An OpenRouter key | One key that reaches many providers' models. |
| **OpenAI ▸** then **ChatGPT or Codex Subscription** | A paid ChatGPT account | You sign in with ChatGPT instead of using a key. |
| Your Claude Pro plan | — | Cannot power Hermes. |

2. If you're using an API key, create a **new** key just for Hermes. Follow the same steps as [Module 3, Step 3.4, Part A](03-run-the-app.md#part-a--get-an-api-key-with-a-spending-cap), but name the key `hermes`, and keep its spending capped the same way. Using a separate key means you can switch Hermes off later without breaking the key Ami uses. Copy the key when the provider shows it (it's shown only once), and leave the provider's page open so you can paste it in sub-step 7.
3. Start the setup wizard:
   - **If the installer already opened the wizard**, you're in it now. Go on to sub-step 4.
   - **If you already finished the wizard during the install**, skip to sub-step 10.
   - **Otherwise** (you used the `-NonInteractive` / `--non-interactive` option, or you left the wizard), run:

**Windows (PowerShell) and macOS (Terminal)**
```bash
hermes setup
```

   You should see the **☤ Hermes Agent Setup Wizard** box from Step 4.1. How to answer the wizard's menus: **Up/Down arrow** keys move, **Enter** chooses, **Left arrow** goes back one question, and **Esc** or **Ctrl+C** leaves the wizard without finishing.

   If the wizard instead says `You already have Hermes configured.` and `Running the full wizard`, your setup is already done. Press **Ctrl+C** and go to sub-step 10. (To change only the model later, use `hermes model`.)

4. If Hermes finds Claude Code on your computer, it first asks whether to bring your Claude Code setup over:

```text
Import your setup from Claude Code?
  Found on this computer: Claude Code (~/.claude).
  Hermes can bring over its settings, memories, skills and MCP servers.
  You'll see a preview and confirm before anything changes.

  Yes
  No
```

   **Yes** is highlighted when the question appears, so **don't just press Enter**. Press the **Down arrow** once to highlight **No**, then press **Enter**. (If you also use Cursor or Codex, the question names them too. The answer is still **No**.) An import would copy your Claude Code connections (for example the Vercel connection from Module 2, which acts as your whole Vercel account), your permission rules and your personal skills into Hermes. Keep the two tools separate while you learn.

   You should see:
```text
Skipped. Import later with: hermes plugins install agent-importers, then hermes import-agent
```
   <!-- verify: exact look of the Yes/No menu (highlight marker) on Windows and macOS -->

<!-- screenshot: img/4-03-terminal-setup-import-question.png | tool: terminal | shows: the "Import your setup from Claude Code?" menu in hermes setup | highlight: the "No" row (move the highlight to No before capturing) -->

5. Next comes the main question:

```text
How do you want to power Hermes?
  Free, start now — no account, no API key
  Sign in to Nous Portal — 300+ models + web, image, browser tools
  Use my own API key or a subscription (ChatGPT, OpenCode Go, …)
  Full setup — walk through every provider, tool & option yourself
  Blank Slate — everything off except the bare minimum; opt in to each capability
```

   The first line only appears when the free trial is available on your computer.
   - For an **API key** or a **ChatGPT** sign-in, choose **Use my own API key or a subscription** and go on to sub-step 6.
   - For **Nous Portal**, choose **Sign in to Nous Portal**. Your browser opens the Nous Portal page: sign in and approve. If the terminal shows a short code, check that the page shows the same code before you approve. <!-- verify: what the Nous Portal sign-in shows in the terminal and browser (it uses a device-code flow) --> Back in the terminal, pick a model with the arrow keys and **Enter**, then skip to sub-step 9.
   - For the **free trial**, choose **Free, start now** and skip to sub-step 9. If the trial is no longer available, Hermes says why and shows a shorter list (`Set up a model another way:`); choose one of the other two options.

   Don't pick **Full setup** now. It also asks about chat apps and tools you don't need yet.

<!-- screenshot: img/4-04-terminal-setup-power-menu.png | tool: terminal | shows: the "How do you want to power Hermes?" menu | highlight: "Use my own API key or a subscription (ChatGPT, OpenCode Go, …)" -->

<!-- screenshot: img/4-05-nous-portal-sign-in.png | tool: web | shows: the Nous Portal sign-in and approval page that opens in the browser after choosing "Sign in to Nous Portal" | highlight: the approve/authorize button; use a test account, no personal email visible -->

6. A long list of providers appears under `Select provider:`. Use the arrow keys to find yours:

```text
Select provider:
  Nous Portal (Everything your agent needs, 300+ models with bundled tool use)
  ...
  OpenRouter (Pay-per-use API aggregator)
  ...
  Anthropic (Claude models via API key or Claude Code)
  OpenAI ▸ (ChatGPT/Codex subscription or direct OpenAI API)
  ...
```

   - **Anthropic key:** choose **Anthropic**.
   - **OpenRouter key:** choose **OpenRouter**.
   - **OpenAI key:** choose **OpenAI ▸**. A second list opens (`Select OpenAI provider:`). Choose **OpenAI API**.
   - **ChatGPT account:** choose **OpenAI ▸**, then **ChatGPT or Codex Subscription**, and follow the sign-in instructions Hermes prints. <!-- verify: what the ChatGPT/Codex sign-in looks like (device code shown in the terminal vs. browser opening) -->

<!-- screenshot: img/4-06-terminal-setup-select-provider.png | tool: terminal | shows: the "Select provider:" list | highlight: the Anthropic, OpenRouter and "OpenAI ▸" rows -->

   **If you chose Anthropic** and Hermes shows this, don't take the existing credentials:

```text
  Claude Code credentials: ✓ (auto-detected)

Anthropic credentials:
  Use existing credentials
  Reauthenticate (new OAuth login)
  Cancel
```

   That's your Claude Code login, and a Pro plan can't be used this way. Choose **Reauthenticate (new OAuth login)**. Hermes then shows a numbered list:

```text
  Choose authentication method:

    1. Claude Pro/Max subscription (OAuth login)
    2. Anthropic API key (pay-per-token)
    3. Cancel

  Choice [1/2/3]:
```

   Type `2` and press **Enter**. (If Hermes didn't detect your Claude Code login, it goes straight to this numbered list. The answer is the same: `2`.)

> [!NOTE]
> **macOS only:** when you choose **Anthropic**, Hermes looks for your Claude Code login in the macOS Keychain, and macOS may show a box saying that `security` wants to use the `Claude Code-credentials` item in your keychain. Click **Deny**. Hermes doesn't need your Claude Code login, and denying it doesn't affect Claude Code. <!-- verify: exact wording and buttons of the macOS Keychain dialog -->

7. Hermes now asks for the key. The question depends on the provider:

| Provider | What Hermes prints |
|---|---|
| Anthropic | `Get an API key at: https://platform.claude.com/settings/keys`, then `API key (sk-ant-...):` |
| OpenAI API | `No OpenAI API API key configured.` (the doubled word is how Hermes prints it), then `OPENAI_API_KEY (or Enter to cancel):` |
| OpenRouter | `Get one at: https://openrouter.ai/keys`, then `No OpenRouter API key configured.` and `OPENROUTER_API_KEY (or Enter to cancel):` |

   Copy the key from the provider's page and paste it: **Ctrl+V** or a right-click on Windows, **Cmd+V** on macOS. Each character shows as a `*`, so you'll see a row of stars instead of the key. That's normal for secret input. Press **Enter**.

   You should see `API key saved.` (for Anthropic: `✓ API key saved.`). If you pressed **Enter** on an empty line by mistake, Hermes prints `Cancelled.`; run `hermes model` afterwards to enter the key again.

<!-- screenshot: img/4-07-terminal-setup-key-prompt.png | tool: terminal | shows: the Anthropic "Choose authentication method" list and the "API key (sk-ant-...):" prompt | highlight: option 2 and the key prompt; capture BEFORE pasting any key, or with a fake key -->

8. For **OpenAI API**, Hermes asks `Base URL [https://api.openai.com/v1]:`. Press **Enter** to keep the default. Then, for every provider, pick a model from the list with the arrow keys and **Enter**. Smaller models cost less. If a list of effort levels appears next (`low`, `medium`, `high` ... `Skip (keep current)`), choose **Skip (keep current)** or **low**: higher levels make each answer slower and more expensive. You can change the model any time with `hermes model`.
9. The wizard ends with a short summary, then one last question.

You should see:
```text
✓ Applied recommended defaults:
  Max iterations: 150
  Compression threshold: 0.50
  Run `hermes setup agent` later to customize.

✓ Hermes is ready. Model: <model-name>

  When you want more:
    hermes model             switch model or provider (your own key, a subscription, local models)
    hermes setup gateway     chat from Telegram, Discord, Slack, WhatsApp…
    hermes tools             turn tools on or off
    hermes desktop           open the desktop app
    hermes setup             the full wizard, any time

  Start chatting:  hermes
```

   On macOS the summary may also show a `macOS tip` about **Full Disk Access**. You don't need it for this guide; leave that setting alone.

   The last question is **Help improve Hermes?**, with **Share with Nous** and **No thanks**. It's about anonymous usage counts (Hermes says it never sends your prompts, files or paths). Either answer is fine. **No thanks** is highlighted, so pressing **Enter** keeps it off. You can change it later with `hermes setup telemetry`.

   If you see `No model is set up yet, so Hermes cannot chat. Pick one with: hermes model` instead of `Hermes is ready`, the provider step didn't finish. Run `hermes model` and repeat sub-steps 6 to 8.

<!-- screenshot: img/4-08-terminal-setup-finished.png | tool: terminal | shows: the end of hermes setup with "Hermes is ready. Model: ..." and the "When you want more" list | highlight: the "Hermes is ready" line -->

10. Check where Hermes saved your settings and your key. Both files are in Hermes's own folder, outside this repo. Only print the paths. Don't open the `.env` file, and never show it on a screen share.

**Windows (PowerShell) and macOS (Terminal)**
```bash
hermes config path
hermes config env-path
```

You should see (Windows):
```text
C:\Users\<your-name>\AppData\Local\hermes\config.yaml
C:\Users\<your-name>\AppData\Local\hermes\.env
```

You should see (macOS):
```text
/Users/<your-name>/.hermes/config.yaml
/Users/<your-name>/.hermes/.env
```

If you signed in with Nous Portal or ChatGPT instead of a key, the sign-in is kept in a file called `auth.json` in the same folder.

> [!NOTE]
> Hermes's online docs write paths as `~/.hermes/...`. On Windows that means `%LOCALAPPDATA%\hermes\...` (in PowerShell: `$env:LOCALAPPDATA\hermes\...`, the folder shown above). If a `.hermes` folder also exists in your Windows user folder, Hermes isn't using it.

> [!TIP]
> **Ask Claude:** "Don't change anything and don't open any `.env` file. Run `hermes config path` and `hermes config env-path`, then tell me which folder Hermes keeps its settings and keys in, and confirm that it's outside this repository." Read each permission prompt before you approve it. Claude should only ask to run those two commands.

11. Run the health check. It takes up to a minute, because it also tests the connection to your provider.

**Windows (PowerShell) and macOS (Terminal)**
```bash
hermes doctor
```

You should see a long report. If you used an **API key**, the part that matters is **Configuration Files**:
```text
◆ Configuration Files
  ✓ ~/AppData/Local/hermes/.env file exists
  ✓ API key or custom endpoint configured
  ✓ ~/AppData/Local/hermes/config.yaml exists
  ✓ Config version up to date (vNN)
  ✓ No deprecated config keys or env vars
```
(On macOS the paths start with `~/.hermes/`.)

If you signed in with **Nous Portal** or **ChatGPT**, the second line shows `⚠ No API key found in ...` instead. That's expected, because there's no key. Look further down, under **Auth Providers**, for `✓ Nous Portal auth (logged in)` or `✓ OpenAI Codex auth (logged in)`.

Lines with `⚠` for optional extras such as `discord`, `image_gen` or `x_search` are normal. They're tools you haven't set up. The list at the end, `Found N issue(s) to address`, often mentions missing optional keys or npm vulnerabilities inside Hermes's own files. You can ignore those too. Only `✗` lines under **Configuration Files**, or no working key or sign-in at all, need fixing (see [Troubleshooting](#troubleshooting)).

<!-- screenshot: img/4-09-terminal-hermes-doctor.png | tool: terminal | shows: the "Configuration Files" part of hermes doctor | highlight: "✓ API key or custom endpoint configured"; make sure no MCP server URL or user name is visible -->

## Step 4.3 — Use Hermes in this repo

This is where you try Hermes on real code. You'll ask it questions you can check yourself, see what an approval prompt looks like, and make sure it didn't change anything you didn't ask for.

1. Go to the repo and check that nothing has changed, so you can spot anything Hermes changes later.

**Windows (PowerShell)**
```powershell
cd $HOME\code\ami-inclusive-ai-education
git status
```

**macOS (Terminal)**
```bash
cd ~/code/ami-inclusive-ai-education
git status
```

You should see:
```text
On branch main
Your branch is up to date with 'origin/main'.

nothing to commit, working tree clean
```

(If you're on a branch from Module 5, the first line names that branch instead. That's fine.) If `git status` lists changed files, deal with them first ([Module 5](05-contributing.md) covers branches and commits), or note them down so you know they aren't Hermes's.

2. Start Hermes with checkpoints switched on. With checkpoints, Hermes saves a snapshot of the folder before it writes or edits a file, or runs a command that deletes things (at most one snapshot per message you send). You can then undo its changes with `/rollback`. Checkpoints are off unless you ask for them.

**Windows (PowerShell) and macOS (Terminal)**
```bash
hermes --checkpoints
```

   You'll see a welcome banner: the Hermes logo, the model name, the folder Hermes is working in, a session ID, and lists of **Available Tools** and **Available Skills**. Below it is a line where you can type. **Check the folder in the banner**: it must end in `ami-inclusive-ai-education`. Hermes works in the folder you started it from. If it's the wrong folder, type `/quit`, `cd` into the repo, and start again.

   If Hermes first shows **Help improve Hermes?** (it asks once if you skipped that question in setup), answer it as in Step 4.2, sub-step 9.

   Tip: to have checkpoints on in every session without the flag, run `hermes config set checkpoints.enabled true` once.

<!-- screenshot: img/4-10-terminal-hermes-first-screen.png | tool: terminal | shows: Hermes's first screen after hermes --checkpoints in the repo | highlight: the model name and the working-folder line ending in ami-inclusive-ai-education; blur the user name and session ID -->

3. Know what Hermes is reading. When a session starts, Hermes loads:
   - **One project instructions file**, the first it finds of `.hermes.md` / `HERMES.md`, `AGENTS.md`, `CLAUDE.md`, `.cursorrules`. At the time of writing this repo has none of them, so start each conversation by saying what the project is.
   - **Its own memory**: notes it saved in earlier sessions, kept in Hermes's folder. Never tell Hermes a secret, because it may remember it.
   - **Not** the repo's `.mcp.json`, **not** `.claude/skills/ami-brand`, and **not** your `.env` files. Hermes's file tool refuses to open files named `.env` anywhere on your computer, but its terminal tool could still print one. So never ask it to show them.

4. Ask your first question. Copy this in and press **Enter**:

```text
This repo is Ami, a helper inside your website: a React dashboard, a demo invoicing app called Ledgerly in demo-saas/, a website widget in widget/ and a Supabase backend in supabase/. Don't change any files. List the npm scripts in the root package.json and say in one line what each one does.
```

5. Check the answer against the real file. Open `package.json` in VS Code (in the Explorer on the left, click `package.json`, and look at the `"scripts"` section). A correct answer mentions all seven scripts:

```text
dev            starts the dashboard and Ledgerly together
dev:ami        starts only the dashboard (Vite)
dev:saas       starts only Ledgerly
build          type-checks and builds the dashboard
preview        serves the built dashboard on port 3917
test           runs the tests with Vitest
build:widget   builds the widget and copies ami.js into public/widget/
```

> [!TIP]
> **Ask Claude:** "Hermes Agent gave me this summary of the npm scripts in package.json: <paste Hermes's answer>. Check it against package.json and tell me anything it got wrong or left out. Don't change any files." Checking one agent's answer with another, or against the file itself, is a good habit with any AI tool.

6. Try two more read-only questions:

```text
Don't change any files. Which folders hold the dashboard screens, the Ledgerly app, the widget source and the Supabase Edge Functions?
```

```text
Don't change any files. Read docs/architecture.md and explain in five sentences what happens when a visitor asks the widget a question.
```

   You can check the first answer yourself: the dashboard screens are in `src/web/screens/`, Ledgerly in `demo-saas/`, the widget in `widget/`, and the Edge Functions in `supabase/functions/`.

7. Learn the approval prompt. When Hermes wants to run a command it flags as dangerous (deleting files, for example), a second model checks it first. If that check isn't sure, Hermes stops and shows a panel like this:

```text
⚠  Dangerous Command

  <the command Hermes wants to run>

❯ 1. Allow once
  2. Allow for this session
  3. Add to permanent allowlist
  4. Deny

  <why Hermes thinks it's dangerous>
```
<!-- verify: exact layout of the "Dangerous Command" panel (border, order of command and description); the title, the four labels and the starting highlight are taken from the Hermes v0.23.5 source -->

   The panel's hint reads `↑/↓ to select, Enter to confirm`. **The highlight starts on Allow once**, so pressing **Enter** straight away runs the command. Read the command first. Pressing a number key chooses that row immediately. For a long command, a **Show full command** row lets you see all of it. If you don't answer within 5 minutes, Hermes doesn't run the command.

| Choice | Key | Meaning | When to use it |
|---|---|---|---|
| **Allow once** | `1` | Run it this one time | You've read the command and you understand it |
| **Allow for this session** | `2` | Allow this kind of command until you quit | Rarely. Only for something harmless you'll repeat |
| **Add to permanent allowlist** | `3` | Allow it forever, in every folder | **Never in this repo** |
| **Deny** | `4` | Don't run it | Whenever you're unsure |

   In a few places (for example when Hermes runs without its full-screen view) the same question appears as plain text instead: `DANGEROUS COMMAND: ...`, then `[o]nce | [s]ession | [a]lways | [d]eny` and `Choice [o/s/a/D]:`. There, the capital `D` means pressing **Enter** alone denies. Never type `a`.

<!-- screenshot: img/4-11-terminal-hermes-approval-panel.png | tool: terminal | shows: the "Dangerous Command" approval panel for a harmless test command (for example deleting an empty test folder outside the repo) | highlight: the four choices and the "Allow once" highlight -->

> [!WARNING]
> Hermes does **not** ask before it creates or edits ordinary files. It's like Claude Code with file edits always allowed. That's why every prompt above starts with "Don't change any files", and why you run `git status` after each session.

8. Useful things to type inside a Hermes session:

| Type this | What it does |
|---|---|
| `/help` | Lists every command |
| `/usage` | Shows how many tokens (units of text the provider bills for) this session has used |
| `/new` | Starts a fresh conversation |
| `/model` | Switches the model for this session only |
| `/rollback` | Lists the checkpoints. `/rollback 1` (or another number from the list) restores one. Needs `--checkpoints` |
| `/quit` or `/exit` | Leaves Hermes |
| **Ctrl+C** | Stops Hermes in the middle of an answer. Pressed twice within 2 seconds, or when Hermes is idle with nothing typed, it closes Hermes |

9. Type `/quit` to leave. Then run `git status` again. It should still say `nothing to commit, working tree clean`. If it lists files, run `git diff` to see what changed. To throw away a change to one file, run `git restore` followed by the path that `git status` shows, for example `git restore package.json`. A file that Hermes created shows under `Untracked files:`; delete it in VS Code's Explorer (right-click → **Delete**) if you don't want it.

> [!TIP]
> **Ask Claude:** "I just used another AI agent in this repo. Run `git status` and `git diff`, and tell me in plain words whether any files changed and what the changes do. Don't revert or change anything yet." Approve only the `git status` and `git diff` commands.

10. Next time, `hermes -c` picks up your most recent conversation in the folder you're in, and `hermes sessions list` shows older ones.

> [!NOTE]
> For any Ami UI, copy or brand work, use Claude Code with the `/ami-brand` skill. Hermes doesn't load that skill, so its suggestions won't follow the Ami brand rules.

## Step 4.4 — Optional: let Hermes read your Supabase project

This does the same as Claude Code's Supabase connection from [Module 2, Step 2.7](02-supabase-vercel-mcp.md#step-27--connect-the-supabase-mcp-to-claude-code): it uses MCP (Model Context Protocol), which lets an agent look inside a service for you. Hermes keeps its own list of connections, so you add Supabase again here, read-only and limited to **your own** project. You need your project ref (`<your-ref>`, from [Module 2, Step 2.2](02-supabase-vercel-mcp.md#step-22--create-your-supabase-project)).

Before you start, three facts:
- Hermes ignores the repo's `.mcp.json`, so the team lead's project is never used by Hermes. Don't copy the project ref out of that file.
- A connection you add to Hermes is active in **every** folder, not only this repo.
- Don't use the shortcut `hermes mcp install supabase` from Hermes's catalog. It connects without a project ref or read-only mode, so it can reach every project your Supabase account can see, with write access.

1. If Hermes is running, leave it with `/quit`. In your normal terminal, run this command, replacing `<your-ref>` with your project ref. Keep the double quotes. They stop the `&` and `?` characters from being read as commands.

**Windows (PowerShell) and macOS (Terminal)**
```bash
hermes mcp add supabase --url "https://mcp.supabase.com/mcp?project_ref=<your-ref>&read_only=true&features=database,docs,debugging,development,functions" --auth oauth
```

   `project_ref=` limits Hermes to that one project. `read_only=true` means it can look but can't change anything. `features=` picks which groups of Supabase tools it gets (the same list as Claude Code's connection in Module 2).

2. Hermes starts the sign-in, and your browser opens a Supabase page. Sign in if asked, choose the organization that holds your `ami-dev` project (`<your-name>-dev` from [Module 2, Step 2.1](02-supabase-vercel-mcp.md#step-21--create-a-supabase-account-and-organization)), check that it's yours, and click **Authorize**. You have about 5 minutes to do this before Hermes stops waiting. <!-- verify: Supabase consent page labels when the client is Hermes (client name shown, organization picker, Authorize button) -->

<!-- screenshot: img/4-12-supabase-mcp-authorize.png | tool: web | shows: the Supabase authorization page opened by `hermes mcp add supabase ... --auth oauth` | highlight: the organization picker set to <your-name>-dev and the Authorize button -->

3. Back in the terminal, Hermes lists the tools it found and asks whether to switch them all on. Press **Enter** (yes). Read-only mode already blocks every change.

You should see:
```text
  Starting OAuth flow for 'supabase'...
  ✓ OAuth configured (tokens will be acquired on first connection)

  Connecting to 'supabase'...

  ✓ Connected! Found N tool(s) from 'supabase':

    list_tables        ...
    ...

  Enable all N tools? [Y/n/select]:

  ✓ Saved 'supabase' to ~/AppData/Local/hermes/config.yaml (N/N tools enabled)
  Start a new session to use these tools, or run /reload-mcp to load them into open sessions.
```
(On macOS the path is `~/.hermes/config.yaml`.)

<!-- screenshot: img/4-13-terminal-hermes-mcp-add.png | tool: terminal | shows: the output of hermes mcp add supabase after authorizing | highlight: "✓ Connected! Found N tool(s)" and "✓ Saved 'supabase'"; make sure the full URL with the project ref is not visible, or blur the ref -->

4. Check it:

**Windows (PowerShell) and macOS (Terminal)**
```bash
hermes mcp list
hermes mcp test supabase
```

You should see:
```text
  MCP Servers:

  Name             Transport                      Tools        Status
  ──────────────── ────────────────────────────── ──────────── ──────────
  supabase         https://mcp.supabase.com/...   all          ✓ enabled

  Testing 'supabase'...
  Transport: HTTP → https://mcp.supabase.com/mcp?project_ref=<your-ref>&read_only=true&features=...
  Auth: OAuth 2.0
  ✓ Connected (NNNms)
  ✓ Tools discovered: N

    list_tables                          ...
    ...
```

   Check that the `Transport:` line shows **your** ref and `read_only=true`.

5. Start a new session in the repo (`hermes --checkpoints`) and ask:

```text
Using the supabase tools, list the tables in my project. This is read-only: don't try to change anything.
```

   You should get the tables Module 2 created, such as `organizations`, `agents` and `deployments`. (In a session that was already open, `/reload-mcp` also loads the new tools, but it first warns that the next message costs more. Starting a new session is simpler.)

> [!TIP]
> **Ask Claude:** "Don't change anything and don't open any `.env` file. Run `hermes mcp test supabase` and `claude mcp list`. Tell me whether both Supabase connections point at the same project ref, whether both include `read_only=true`, and whether that ref is different from the one in this repo's `.mcp.json`. Don't print the ref from `.mcp.json`." This is a habit worth keeping: ask Claude to check your setup and report, without letting it fix things yet.

**If it doesn't work:** if the browser shows an error or the terminal says `✗ Failed to connect: ...`, Hermes asks `Save config anyway (you can test later)? [y/N]:`. Press **Enter** (no). Read the line under the error: `The server rejected the sign-in. Run: hermes mcp login supabase` means the browser step didn't complete. Then check that your project isn't paused (Module 2) and that the ref is right, and run the `hermes mcp add` command once more. You can also skip this step. Claude Code's Supabase connection from Module 2 does the same job.

To remove the connection later, run `hermes mcp remove supabase` and press **Enter** at `Remove server 'supabase'? [Y/n]:`. You should see `✓ Removed 'supabase' from config` and `✓ Cleaned up OAuth tokens`.

## Step 4.5 — Optional: reach Hermes from a chat app

The **gateway** is a small program that connects Hermes to chat apps such as Telegram, Discord, Slack or WhatsApp, so you can message your agent from your phone. It's also what runs Hermes's scheduled jobs. You don't need it for this project. Read the warning before you try it.

> [!WARNING]
> Anyone the bot accepts can make Hermes run commands **on your computer**. Allow only your own account. Never set `GATEWAY_ALLOW_ALL_USERS=true`. Treat the bot token like a password: never paste it into a chat, an issue or a pull request. If someone else messages your bot, Hermes shows them a pairing code. Never approve a code you didn't ask for yourself.

1. Read the official guide for your chat app first: [Hermes messaging docs](https://hermes-agent.nousresearch.com/docs/user-guide/messaging).
2. Create a bot in the chat app. For Telegram: message **@BotFather**, send `/newbot`, follow the questions, and copy the token it gives you. Then message **@userinfobot** to get your own numeric user ID (a number, not your @username).
3. Run the gateway wizard. Choose your chat app, paste the bot token, and enter **only your own** user ID as the allowed user. Hermes saves the token in its own `.env`, not in the repo.

**Windows (PowerShell) and macOS (Terminal)**
```bash
hermes gateway setup
```

<!-- screenshot: img/4-14-terminal-gateway-setup.png | tool: terminal | shows: hermes gateway setup at the Telegram step asking for the allowed user ID | highlight: the allowed-users prompt; capture with a fake token and fake ID, never a real one -->

4. Test it in the foreground. This runs only while the terminal window stays open.

**Windows (PowerShell) and macOS (Terminal)**
```bash
hermes gateway
```

   Send your bot a message from your phone. Hermes should answer. Press **Ctrl+C** in the terminal to stop the gateway.

5. Check who has access. Only your own ID should be listed as approved.

**Windows (PowerShell) and macOS (Terminal)**
```bash
hermes pairing list
```

6. Only if you want it running all the time: `hermes gateway install` starts it automatically when you sign in to your computer (a Scheduled Task on Windows, a launchd service on macOS). Check it with `hermes gateway status`, stop it with `hermes gateway stop`, and remove it with `hermes gateway uninstall`.

## Step 4.6 — Keep Hermes updated, or remove it

Hermes releases new versions often, and commands sometimes change between versions. When this page and the tool disagree, trust `hermes --help` and `hermes <command> --help`.

**To update:**

1. See whether a new version exists. This doesn't install anything.

**Windows (PowerShell) and macOS (Terminal)**
```bash
hermes update --check
```

You should see (when an update exists):
```text
→ Update channel: stable
→ Selected release available: stable v0.xx.x (<commit>)
  Run `hermes update` to install it.
```

   When you're already on the latest version, the second line says `✓ Up to date with the latest release (...)` instead.

<!-- screenshot: img/4-15-terminal-hermes-update-check.png | tool: terminal | shows: the output of hermes update --check | highlight: the "Selected release available" or "Up to date" line -->

2. Install it, then check your settings and health:

**Windows (PowerShell) and macOS (Terminal)**
```bash
hermes update
hermes config check
hermes doctor
```

   `hermes update` backs up your settings first. If `hermes config check` says your settings need migrating, run `hermes config migrate`.

> [!NOTE]
> **Windows:** if the update fails with a "file in use" error, close every other window running Hermes, run `hermes gateway stop` if you set up the gateway, and try again. Don't use `--force-venv`. It can leave Hermes half-updated. Don't end every Python process in Task Manager either.

**To remove Hermes:**

1. If you did Step 4.4, run `hermes mcp remove supabase`. That also deletes Hermes's saved Supabase sign-in.
2. Optional: save a backup of your Hermes settings and history with `hermes backup`. It creates a zip file named `hermes-backup-<date-and-time>.zip` in your user folder. **The zip contains your API key**, so treat it like a password: never put it in the repo, a chat or a shared drive, and delete it when you no longer need it.
3. Preview what will be removed, then remove it:

**Windows (PowerShell) and macOS (Terminal)**
```bash
hermes uninstall --dry-run
hermes uninstall
```

   `hermes uninstall` shows what's installed and asks `Select option [1/2/3]:`:
   - `1` **Keep data**: removes Hermes's code but keeps your settings and keys, so a reinstall picks up where you left off.
   - `2` **Full uninstall**: also deletes your settings, sessions and the `.env` file with your key.
   - `3` **Cancel**.

   Then type `yes` to confirm. To preview what the full option would delete, run `hermes uninstall --dry-run --full` first.

4. Delete the `hermes` API key on your provider's website, so nothing can use it any more. If you only chose **Keep data**, the key is still saved in Hermes's `.env`; deleting it at the provider makes it useless.

## Done when
- [ ] In a **new** terminal window, `hermes --version` prints a version.
- [ ] `hermes doctor` shows `✓ API key or custom endpoint configured` (API key), or `✓ Nous Portal auth (logged in)` / `✓ OpenAI Codex auth (logged in)` under **Auth Providers** (sign-in).
- [ ] Your model key is in Hermes's own `.env` (the path from `hermes config env-path`), not in the repo, and it has a spending limit at the provider.
- [ ] You answered **No** to importing your Claude Code setup.
- [ ] In the repo, Hermes listed all seven npm scripts in `package.json`, and you checked its answer.
- [ ] You know that **Allow once** is highlighted first in an approval prompt, and that you never choose **Add to permanent allowlist** here.
- [ ] After your Hermes session, `git status` says `nothing to commit, working tree clean`.
- [ ] (Optional) `hermes mcp test supabase` connects to **your own** project, read-only.
- [ ] (Optional) Your chat-app gateway allows only your own account.

## Troubleshooting

| Symptom | What to do |
|---|---|
| `hermes` is "not recognized" (Windows) or "command not found" (macOS) | Close the terminal window completely and open a new one. On macOS, also try `source ~/.zshrc`. On Windows, run `Test-Path "$env:LOCALAPPDATA\hermes\bin\hermes.exe"`: if it says `True`, follow the PATH reload in the box at the end of [Step 4.1](#step-41--install-hermes), or run Hermes by its full path: `& "$env:LOCALAPPDATA\hermes\bin\hermes.exe" --version`. |
| Windows installer stops with `Could not create SSL/TLS secure channel` | Older Windows PowerShell settings. In the same window, run `[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12`, then run the installer line again. |
| Windows says "running scripts is disabled on this system" | The one-line installer runs as text, which the execution policy doesn't check, so you shouldn't see this for the installer itself. If you do (for example you saved `install.ps1` and ran the file), run the execution-policy fix from [Module 1, Step 1.3](01-getting-started.md#step-13--install-the-tools) (`Set-ExecutionPolicy -Scope CurrentUser -ExecutionPolicy RemoteSigned`), open a new window and run the one-line installer again. |
| Install seems stuck on a big download | It's probably the browser download. Wait, or press **Ctrl+C** and use the "skip the browser" installer line in [Step 4.1](#step-41--install-hermes). |
| The installer ended with `hermes setup failed` after you left the wizard | Hermes itself is installed; only the setup step didn't finish. Open a new terminal, check `hermes --version`, then run `hermes setup` (Step 4.2, sub-step 3). <!-- verify: installer's exact message and exit behaviour when the wizard is cancelled --> |
| `hermes setup` says `You already have Hermes configured.` | Your setup already finished (often during the install). Press **Ctrl+C** and continue at [Step 4.2](#step-42--connect-a-model-provider), sub-step 10. To change only the model or key, run `hermes model`. |
| You pressed **Enter** on the import question and Hermes started importing from Claude Code | The import shows a preview and asks before it changes anything. Answer no there. If it already imported, run `hermes mcp list` and remove any server you didn't add yourself with `hermes mcp remove <name>`, then ask the team lead. |
| Hermes says `No model is set up yet, so Hermes cannot chat` or `Hermes is not connected to any AI provider yet` | Run `hermes model` and follow sub-steps 6–8 of [Step 4.2](#step-42--connect-a-model-provider). |
| The key prompt said `Cancelled.` | You pressed **Enter** on an empty line. Run `hermes model`, choose your provider again, and paste the key (**Ctrl+V** or right-click on Windows, **Cmd+V** on macOS). |
| Answers fail with "invalid API key", "401" or "authentication" errors | The key was mistyped, deleted, or has run out of credit. Check the key and your billing on the provider's site, then run `hermes model` and choose the same provider. For OpenAI API or OpenRouter, answer `R` (replace) at `[K]eep / [R]eplace / [C]lear` and paste the key again. For Anthropic, choose **Reauthenticate (new OAuth login)**, then `2`, and paste the key. |
| Choosing Anthropic shows `Claude Code credentials: ✓ (auto-detected)` | Don't use them. Choose **Reauthenticate (new OAuth login)**, then `2` for **Anthropic API key (pay-per-token)**. See [Step 4.2](#step-42--connect-a-model-provider), sub-step 6. |
| macOS asks whether `security` may use `Claude Code-credentials` in your keychain | Click **Deny**. Hermes doesn't need your Claude Code login. |
| `hermes doctor` shows many `⚠` lines and "Found N issue(s)" | Normal for optional extras you haven't set up. Only `✗` lines under **Configuration Files** need fixing. Try `hermes setup --quick`, which asks only for missing items. With a Nous Portal or ChatGPT sign-in, `⚠ No API key found` is also normal. |
| Hermes answers about the wrong folder | You started it somewhere else. Check the folder line in the banner. Type `/quit`, `cd` into the repo, and run `hermes --checkpoints` again. |
| You pressed **Enter** on an approval panel by accident | The command ran once. Run `git status` and `git diff` to see what changed. Use `/rollback` if you started with `--checkpoints`, or `git restore` plus the file path. If the command touched anything outside the repo and you're not sure what it did, ask the team lead. |
| Hermes changed files you didn't ask it to | Run `git status` and `git diff`. Use `/rollback` in the session if you started with `--checkpoints`, or `git restore` plus the file path to throw away a change. Next time start your prompt with "Don't change any files". |
| `hermes mcp add supabase` says `Failed to connect` | Press **Enter** (no) at `Save config anyway (you can test later)? [y/N]:`. Check the ref, check the project isn't paused (Supabase dashboard → **Resume project**), and try again. If your sign-in expires later, run `hermes mcp login supabase`. |
| The Supabase tools don't show up in a session | Start a new session (`/quit`, then `hermes --checkpoints`), or type `/reload-mcp` in the open one and choose **Approve Once**. |
| Windows update fails with "file in use" | Close other Hermes windows, run `hermes gateway stop`, and run `hermes update` again. Don't use `--force-venv`. |
| You're stuck after 15 minutes | Follow the [ground rules](README.md#ground-rules): ask Claude with the exact command and error (no keys), then post in the team chat. Or skip this module. Nothing later depends on it. |

---
[← Module 3](03-run-the-app.md) · [Overview](README.md) · [Module 5 →](05-contributing.md)
