# Module 1 — Getting started

> **Goal:** set up your computer with the tools, the code and Claude Code, and learn to work with Claude Code safely.  **Time:** ~90–120 min (most of it is waiting for installers).  **Before this:** nothing. This is the first module (see the [Overview](README.md)).

Ami is a helper inside your website. This repository holds everything behind it: the Ami dashboard, the widget that sits inside a business's website, the Supabase backend, and Ledgerly, a demo invoicing app where you can watch Ami work. In this module you install the tools every teammate uses, download the code, prepare the two settings files the app needs, and start using Claude Code, the AI coding assistant we use to read, explain and change this project. Nothing in this module touches the team's live website or data.

**In this module**
1. [Step 1.1 — What you need before you start](#step-11--what-you-need-before-you-start)
2. [Step 1.2 — Open a terminal](#step-12--open-a-terminal)
3. [Step 1.3 — Install the tools](#step-13--install-the-tools)
4. [Step 1.4 — Tell Git who you are](#step-14--tell-git-who-you-are)
5. [Step 1.5 — Log in to GitHub from the terminal](#step-15--log-in-to-github-from-the-terminal)
6. [Step 1.6 — Get the code](#step-16--get-the-code)
7. [Step 1.7 — Create your .env files](#step-17--create-your-env-files)
8. [Step 1.8 — Install Claude Code](#step-18--install-claude-code)
9. [Step 1.9 — Start in Manual mode while you learn](#step-19--start-in-manual-mode-while-you-learn)
10. [Step 1.10 — Your first Claude Code session](#step-110--your-first-claude-code-session)
11. [Step 1.11 — Claude Code inside VS Code](#step-111--claude-code-inside-vs-code)
12. [Step 1.12 — Claude Code basics: how to work with it](#step-112--claude-code-basics-how-to-work-with-it)
13. [Step 1.13 — Practice](#step-113--practice)
14. [Done when](#done-when) · [Troubleshooting](#troubleshooting)

## Step 1.1 — What you need before you start

Some of these take a while to arrive (an invitation, a plan upgrade), so sort them out first.

1. **A computer** running Windows 10 (version 1809 or newer) or Windows 11, or macOS 13 or newer, with at least 4 GB of memory, a few GB of free disk space, and permission to install software. On a Mac, your user account must be an **Administrator** (Apple menu > **System Settings** > **Users & Groups** shows "Admin" under your name), because Homebrew needs it.
2. **A GitHub account.** If you don't have one, sign up at https://github.com/signup. Send your GitHub username to the team lead.
3. **Accept the invitation to the repository.** The team lead adds you as a collaborator on `DavidBatoDev/ami-inclusive-ai-education`. GitHub emails you an invitation (check the inbox of the email address on your GitHub account, including spam), and it also shows up at https://github.com/notifications. Open it and click **Accept invitation**. You can also go straight to https://github.com/DavidBatoDev/ami-inclusive-ai-education/invitations while signed in. <!-- verify: invitation email button label, the "Accept invitation" button on the invite page, and that the /invitations URL shows the pending invite -->
4. **A paid Claude plan:** Pro, Max, Ultra, Team or Enterprise, or a Claude Console (API) account with credits. The free Claude plan does not include Claude Code. If the team gave you a seat on a Team plan, use the account the team lead invited.

You should see, after you accept: the repository page `DavidBatoDev/ami-inclusive-ai-education` opens, and the invitation is gone from your notifications. If you can't find the invitation at all, or it says it has expired, ask the team lead to send a new one.

<!-- screenshot: img/1-01-github-invitation.png | tool: web | shows: GitHub repository invitation page for DavidBatoDev/ami-inclusive-ai-education | highlight: "Accept invitation" button; cover the signed-in avatar and username -->

> [!IMPORTANT]
> Accept the invitation now. The repository is public, so you can download it without access, but you can't upload your work. Worse, when you later open a pull request without access, the GitHub CLI quietly creates a copy of the repository under your own account (a "fork") instead. You'll check your access at the end of Step 1.5.

Later modules need a few more accounts. You don't need them yet:

| Account | Used in | Cost |
|---|---|---|
| Supabase (database, login, file storage, server functions) | [Module 2](02-supabase-vercel-mcp.md) | Free plan is enough |
| Vercel (hosting) | [Module 2](02-supabase-vercel-mcp.md) | Free Hobby plan |
| An OpenAI or Anthropic API key, with a monthly spend limit you set | [Module 3](03-run-the-app.md) | Pay as you go, billed to you |

## Step 1.2 — Open a terminal

A **terminal** is a window where you type commands instead of clicking buttons. You type (or paste) one command, press **Enter**, and the terminal prints the result. Most of this guide happens in a terminal, so start here.

**Windows**
1. Click **Start** and type `Terminal`. On Windows 11, click **Terminal**. On Windows 10, if Terminal isn't listed, type `PowerShell` instead and click **Windows PowerShell** (not the one ending in "(x86)", and not "ISE").
2. A window opens with a line like `PS C:\Users\<you>>`. `PS` means you're in **PowerShell**, which is what this guide uses on Windows. `<you>` stands for your Windows user name. If the line has no `PS` in front (just `C:\Users\<you>>`), you're in Command Prompt instead: close it and open PowerShell as described above, or click the small down-arrow next to the tab in Terminal and choose **Windows PowerShell**.
3. Don't choose **Run as administrator**. Nothing in this guide needs it. Installers ask for permission on their own.

**macOS**
1. Press **Cmd+Space** to open Spotlight, type `Terminal`, and press **Enter**.
2. A window opens with a line like `<you>@<computer-name> ~ %`. The `~` is short for your home folder, and the `%` means the terminal is ready for a command. The program reading your commands is called **zsh**; it's the macOS default.

| To... | Windows | macOS |
|---|---|---|
| Paste a command | **Ctrl+V** or right-click | **Cmd+V** |
| Copy text out of the terminal | Select it, then **Ctrl+C** (or **Ctrl+Shift+C**) | Select it, then **Cmd+C** |
| Stop a command that's running | **Ctrl+C** (with nothing selected) | **Ctrl+C** |
| Repeat an earlier command | **Up arrow** | **Up arrow** |
| Finish a long folder or file name | **Tab** | **Tab** |

Run one command at a time: paste one line, press **Enter**, wait until the prompt (`PS ...>` or `%`) comes back, then do the next line. If Windows Terminal warns that the text you're pasting contains multiple lines, that's because you copied more than one line: click **Paste anyway** only if you meant to run them all, otherwise click **Cancel** and copy one line.

Now try your first command. It prints the folder the terminal is "in" (`pwd` means "print working directory").

**Windows (PowerShell) and macOS (Terminal)**
```bash
pwd
```

You should see (Windows, then macOS):
```text
Path
----
C:\Users\<you>
```
```text
/Users/<you>
```

<!-- screenshot: img/1-02-terminal-first-open.png | tool: terminal | shows: a new Windows Terminal (PowerShell) window and a new macOS Terminal window, each after running pwd | highlight: the "PS" at the start of the Windows prompt and the "%" at the end of the macOS prompt; blur the user name in the paths -->

Three more commands you'll use all the time, on both systems: `ls` lists what's in the current folder, `cd <folder>` moves into a folder, and `cd ..` moves up one level. Try `ls` now: you should see the folders in your home folder, such as `Desktop`, `Documents` and `Downloads`.

## Step 1.3 — Install the tools

These four tools are the same for every teammate. Install them in this order, because Git's installer can only offer VS Code as its editor if VS Code is already installed.

| Tool | What it is | Why this project needs it |
|---|---|---|
| **VS Code** | A code editor | To open and edit files, and to run Claude Code in a side panel |
| **Git** | Version control: it records every change and syncs it with GitHub | To download the code and save your work |
| **Node.js** (includes **npm**) | Runs JavaScript outside the browser. npm installs the libraries a project uses | To run the Ami dashboard and Ledgerly on your computer. Needs **22.12 or newer** |
| **GitHub CLI** (`gh`) | GitHub from the terminal | To log in, download the repo, and open pull requests |

> [!NOTE]
> If the root `README.md` still says "Node.js 20+", it's out of date: the project's tools (Vite 8, vitest 5, concurrently 10) refuse to run on anything older than Node 22.12. Install the current LTS ("long-term support") version.

### On Windows

Windows has a built-in installer called **winget**. Check that you have it:

**Windows (PowerShell)**
```powershell
winget --version
```

You should see a version like `v1.x.x`. If you see `winget is not recognized` (or `The term 'winget' is not recognized`), skip to the website installers in the box below.

1. Run these four commands **one at a time**, in this order. Wait for `Successfully installed` before the next one. Each takes one to five minutes.

**Windows (PowerShell)**
```powershell
winget install --id Microsoft.VisualStudioCode -e
```
```powershell
winget install --id Git.Git -e
```
```powershell
winget install --id OpenJS.NodeJS.LTS -e
```
```powershell
winget install --id GitHub.cli -e
```

2. The first time, winget may ask **Do you agree to all the source agreements terms?**: type `Y` and press **Enter**. If Windows asks **Do you want to allow this app to make changes to your device?**, click **Yes**. That window sometimes opens behind the terminal: if an install seems stuck at `Starting package install...`, look for a flashing shield icon in the taskbar and click it.

You should see, for each tool:
```text
Found Visual Studio Code [Microsoft.VisualStudioCode] Version x.x.x
This application is licensed to you by its owner.
Microsoft is not responsible for, nor does it grant any licenses to, third-party packages.
Downloading https://...
  ██████████████████████████████  xx.x MB / xx.x MB
Successfully verified installer hash
Starting package install...
Successfully installed
```

If a tool is already installed, winget says something like `Found an existing package already installed` and offers an upgrade or does nothing. That's fine: go on to the next one.

<!-- screenshot: img/1-03-winget-install.png | tool: terminal | shows: Windows PowerShell after "winget install --id OpenJS.NodeJS.LTS -e" finished | highlight: the "Successfully installed" line -->

> [!NOTE]
> winget installs Git with its default settings, which make Vim (a hard-to-use editor) Git's editor. Step 1.4 switches it to VS Code, so you don't need to do anything now.

<details>
<summary>No winget, or an install failed? Use the installers from the official websites instead</summary>

Install in the same order. Accept the license and keep the defaults unless a step says otherwise.

1. **VS Code:** go to https://code.visualstudio.com and click **Download for Windows**. Run the file. On the **Select Additional Tasks** page, keep **Add to PATH** ticked. Click **Install**.
2. **Git:** go to https://git-scm.com/install/windows and download the **x64 Setup** (or **ARM64** on an ARM laptop). Run it and click **Next** on every page, except one: on **Choosing the default editor used by Git**, open the dropdown and pick **Use Visual Studio Code as Git's default editor**. Keep every other default, then click **Install**.
3. **Node.js:** go to https://nodejs.org and download the **LTS** version's Windows Installer (`.msi`). Run it and click **Next** through every page. If it offers to install "Tools for Native Modules", leave that box unticked.
4. **GitHub CLI:** go to https://cli.github.com, click **Download for Windows**, and run the `.msi` file.

<!-- screenshot: img/1-04-git-installer-editor.png | tool: desktop | shows: Git for Windows setup, page "Choosing the default editor used by Git" | highlight: dropdown set to "Use Visual Studio Code as Git's default editor"; caption "change only this page" -->

</details>

3. **Allow npm to run in PowerShell.** By default, Windows blocks scripts, including the small launcher scripts that `npm` and `npx` use in PowerShell. Without this, `npm` fails with "running scripts is disabled on this system". This command allows scripts for your user account only:

**Windows (PowerShell)**
```powershell
Set-ExecutionPolicy -Scope CurrentUser -ExecutionPolicy RemoteSigned
```

If it asks **Do you want to change the execution policy?**, type `Y` and press **Enter**. Check it:

```powershell
Get-ExecutionPolicy -Scope CurrentUser
```

You should see:
```text
RemoteSigned
```

If you see an error about a policy "defined at a more specific scope" (common on work or school laptops), your organization controls this setting. You can still use npm: type `npm.cmd` instead of `npm` and `npx.cmd` instead of `npx` everywhere in this guide.

4. **Close the terminal window completely** (the X at the top right, all tabs) and open a new one. A terminal only learns about newly installed tools when it starts. A new tab in the same window is not enough.

### On macOS

1. **Install Apple's Command Line Tools** (they include Git):

**macOS (Terminal)**
```bash
xcode-select --install
```

A window asks whether to install the command line developer tools. Click **Install** (not **Get Xcode**), then **Agree**, and wait until it says the software was installed (10–30 minutes), then click **Done**. If the terminal instead prints a message saying the command line tools are already installed (it may even start with `error:`), that's fine: go on.

2. **Install Homebrew**, the standard installer for developer tools on macOS:

**macOS (Terminal)**
```bash
/bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"
```

- When it asks for `Password:`, type your Mac login password and press **Enter**. Nothing appears while you type. That's normal.
- When it says **Press RETURN/ENTER to continue or any other key to abort**, press **Enter**.
- Wait (5–15 minutes) until you see `==> Installation successful!` and, a little further down, a **Next steps** section.

If it stops with `Need sudo access on macOS` or says your user must be an Administrator, your account isn't an admin: see Step 1.1 and ask whoever manages the Mac.

3. **Run the lines Homebrew prints under "Next steps"**, one at a time, exactly as printed. They add `brew` to your PATH (the list of folders your terminal searches for commands). On a Mac with Apple silicon they look like this:

```text
==> Next steps:
- Run these commands in your terminal to add Homebrew to your PATH:
    echo >> /Users/<you>/.zprofile
    echo 'eval "$(/opt/homebrew/bin/brew shellenv zsh)"' >> /Users/<you>/.zprofile
    eval "$(/opt/homebrew/bin/brew shellenv zsh)"
```

Copy each line from **your** terminal, not from this page, because yours contains your real user name. On an Intel Mac the lines say `/usr/local/bin/brew` instead of `/opt/homebrew/bin/brew`; run them the same way. These lines print nothing when they work.

<!-- screenshot: img/1-05-homebrew-next-steps.png | tool: terminal | shows: macOS Terminal at the end of the Homebrew install | highlight: "==> Installation successful!" and the three lines under "==> Next steps:"; blur the user name in the paths -->

Check that Homebrew works:

```bash
brew --version
```

You should see `Homebrew x.x.x`. If you see `zsh: command not found: brew`, you skipped a "Next steps" line: see [Troubleshooting](#troubleshooting).

4. **Install Node.js and the GitHub CLI:**

**macOS (Terminal)**
```bash
brew install node gh
```

It downloads for a few minutes and ends with a `==> Summary` line for each tool. Warnings that start with `==> Caveats` are information, not errors.

5. **Install VS Code.** Go to https://code.visualstudio.com and click **Download for macOS**. Open the downloaded file in your **Downloads** folder. If it's a disk image (`.dmg`), a window opens: drag **Visual Studio Code** onto the **Applications** folder in that window. If it's a `.zip` (or your browser already unpacked it), drag **Visual Studio Code** from Downloads into **Applications** in Finder. Then open VS Code from Applications. If macOS warns that it was downloaded from the internet, click **Open**.
6. **Add the `code` command to your terminal.** In VS Code, press **Cmd+Shift+P**, type `shell command`, and choose the command that starts with **Shell Command: Install 'code'**. Current versions call it **Shell Command: Install 'code' and optionally 'copilot' commands in PATH**; older ones say **Shell Command: Install 'code' command in PATH**. Enter your Mac password if asked. You only need the `code` command; if it asks about the `copilot` command, you can skip it. <!-- verify: whether the current "Install 'code' and optionally 'copilot'" command asks a follow-up question, and its wording -->

<!-- screenshot: img/1-06-vscode-shell-command.png | tool: desktop | shows: VS Code Command Palette on macOS with "shell command" typed | highlight: the "Shell Command: Install 'code' ..." entry -->

7. **Quit Terminal completely** (**Cmd+Q**) and open it again, so it picks up the new tools.

### Check that every tool works

Open a **new** terminal window and run these one at a time.

**Windows (PowerShell) and macOS (Terminal)**
```bash
code --version
git --version
node -v
npm -v
gh --version
```

You should see something like this (your numbers will differ):
```text
1.x.x
<a long commit id>
x64
git version 2.x.x.windows.1
v2x.x.x
1x.x.x
gh version 2.x.x (20xx-xx-xx)
https://github.com/cli/cli/releases/tag/v2.x.x
```

On macOS, Git's line ends with `(Apple Git-xxx)` instead of `.windows.1`, and `code` shows `arm64` on Apple silicon.

**Check the Node.js version carefully.** The first number must be 22 or higher. If it's exactly 22, the middle number must be 12 or higher (for example, `v22.11.0` is too old, `v22.12.0` is fine, `v24.x.x` is fine). If it's too old, see the `node -v` row in [Troubleshooting](#troubleshooting).

If any command prints `is not recognized` (Windows) or `command not found` (macOS), close the window, open a new one and try again, then see [Troubleshooting](#troubleshooting). On Windows, if `npm -v` prints `npm.ps1 cannot be loaded because running scripts is disabled on this system`, you skipped the execution-policy step above: run it now.

## Step 1.4 — Tell Git who you are

Every change you save with Git (a **commit**) records a name and an email address. The repository is public, so anyone can read them. Use GitHub's private "noreply" address instead of your real email.

1. Go to https://github.com, click your profile picture (top right), then **Settings**.
2. In the left sidebar, click **Emails** (under **Access**).
3. Tick **Keep my email address private**. The text under it now shows your noreply address, which looks like `<id>+<your-github-username>@users.noreply.github.com` (`<id>` is a number). Copy it exactly as GitHub shows it. (Very old accounts may show it without the number; that's fine, use what GitHub shows.)
4. Optional but recommended: also tick **Block command line pushes that expose my email**.

<!-- screenshot: img/1-07-github-emails-noreply.png | tool: web | shows: GitHub Settings > Emails page | highlight: "Keep my email address private" checkbox and the noreply address in its description; all real email addresses covered with opaque boxes -->

5. Run these six commands one at a time. Replace the placeholders, including the `<` and `>`, but keep the quotes. For example, `"<your-name>"` becomes `"Sam Rivera"`.

**Windows (PowerShell) and macOS (Terminal)**
```bash
git config --global user.name "<your-name>"
git config --global user.email "<id>+<your-github-username>@users.noreply.github.com"
git config --global push.autoSetupRemote true
git config --global pull.rebase false
git config --global core.editor "code --wait"
git config --global init.defaultBranch main
```

These commands print nothing when they work. Here's what each one does:

| Setting | What it does |
|---|---|
| `user.name` | The name shown on your commits. Your real name or a nickname, not necessarily your GitHub username |
| `user.email` | Your private noreply address, so your real email never appears in the public history |
| `push.autoSetupRemote true` | The first `git push` on a new branch links it to GitHub automatically |
| `pull.rebase false` | `git pull` combines changes with a simple merge. The team never rebases (see [Module 5](05-contributing.md)) |
| `core.editor "code --wait"` | When Git needs you to write a message, it opens a VS Code tab instead of Vim. Close the tab to continue |
| `init.defaultBranch main` | New repositories start on a branch called `main`, like this one |

Check it:

```bash
git config --global --list
```

You should see these lines (Git writes some names in lowercase, and you may see a few extra lines, for example ones starting with `filter.lfs`):
```text
user.name=<your-name>
user.email=<id>+<your-github-username>@users.noreply.github.com
push.autosetupremote=true
pull.rebase=false
core.editor=code --wait
init.defaultbranch=main
```

If a line still shows a `<` or `>`, or a typo, run that `git config` command again with the right value. It replaces the old one.

## Step 1.5 — Log in to GitHub from the terminal

The GitHub CLI logs you in once in the browser, then lets both `gh` and Git use that login whenever you download or upload code.

1. Run:

**Windows (PowerShell) and macOS (Terminal)**
```bash
gh auth login
```

2. Answer the four questions. Move with the arrow keys and press **Enter** to choose:
   - **Where do you use GitHub?** → **GitHub.com**
   - **What is your preferred protocol for Git operations on this host?** → **HTTPS**
   - **Authenticate Git with your GitHub credentials?** → **Yes** (type `Y`, or just press **Enter**)
   - **How would you like to authenticate GitHub CLI?** → **Login with a web browser**
3. It prints a one-time code like `ABCD-1234`. Copy it (or write it down), then press **Enter**. Your browser opens https://github.com/login/device. If no browser opens, open that address yourself.
4. Sign in to GitHub if asked. On the **Device Activation** page, check that it shows your account and click **Continue**, then paste or type the code and click **Continue** again. On the **Authorize GitHub CLI** page, click **Authorize github**. <!-- verify: button labels on the GitHub device activation and authorization pages -->
5. Go back to the terminal. It finishes on its own within a few seconds.

The whole conversation looks like this:
```text
? Where do you use GitHub? GitHub.com
? What is your preferred protocol for Git operations on this host? HTTPS
? Authenticate Git with your GitHub credentials? Yes
? How would you like to authenticate GitHub CLI? Login with a web browser

! First copy your one-time code: XXXX-XXXX
Press Enter to open https://github.com/login/device in your browser...
✓ Authentication complete.
- gh config set -h github.com git_protocol https
✓ Configured git protocol
✓ Logged in as <your-github-username>
```

<!-- screenshot: img/1-08-gh-auth-login-prompts.png | tool: terminal | shows: the gh auth login questions answered, and the one-time code line | highlight: "Login with a web browser" and the "First copy your one-time code" line; replace the code with XXXX-XXXX -->

<!-- screenshot: img/1-09-github-device-activation.png | tool: web | shows: the github.com/login/device page with the code boxes, then the "Authorize GitHub CLI" page | highlight: "Continue" and "Authorize github" buttons; cover the avatar and username -->

Check that you're logged in:

```bash
gh auth status
```

You should see:
```text
github.com
  ✓ Logged in to github.com account <your-github-username> (keyring)
  - Active account: true
  - Git operations protocol: https
  - Token: gho_************************************
  - Token scopes: 'gist', 'read:org', 'repo', 'workflow'
```

The token is shown with stars on purpose. Never copy a real token anywhere.

Now check that you can push to the team's repository (this only reads information):

```bash
gh repo view DavidBatoDev/ami-inclusive-ai-education --json viewerPermission --jq ".viewerPermission"
```

You should see:
```text
WRITE
```

`MAINTAIN` or `ADMIN` are fine too. If you see `READ`, you haven't accepted the invitation yet. This command lists the invitations waiting for you (it only reads):

```bash
gh api user/repository_invitations --jq ".[].repository.full_name"
```

If it prints `DavidBatoDev/ami-inclusive-ai-education`, go back to [Step 1.1](#step-11--what-you-need-before-you-start), accept it, and run the `viewerPermission` check again. If it prints nothing, the team lead hasn't invited you yet (or the invitation expired): send them your GitHub username.

## Step 1.6 — Get the code

A **repository** (or "repo") is the project's folder plus its full history of changes, stored on GitHub. **Cloning** downloads your own working copy of it.

> [!IMPORTANT]
> Put your code in a `code` folder in your home folder, not in **Documents** or **Desktop**. On many Windows PCs, OneDrive syncs Documents and Desktop, and it fights with the thousands of small files in `node_modules` (the folder of downloaded libraries), which causes errors and locked files. iCloud can do the same on a Mac.

1. Create the folder, go into it, clone the repo, and go into the repo. Run one line at a time.

**Windows (PowerShell)**
```powershell
New-Item -ItemType Directory -Force -Path "$HOME\code"
cd $HOME\code
gh repo clone DavidBatoDev/ami-inclusive-ai-education
cd ami-inclusive-ai-education
```

**macOS (Terminal)**
```bash
mkdir -p ~/code
cd ~/code
gh repo clone DavidBatoDev/ami-inclusive-ai-education
cd ami-inclusive-ai-education
```

On Windows, the first line prints a small table ending in the name `code`. That's fine. The clone prints:
```text
Cloning into 'ami-inclusive-ai-education'...
remote: Enumerating objects: ...
remote: Counting objects: 100% ...
Receiving objects: 100% ...
Resolving deltas: 100% ...
```

Your copy lives in a folder called `ami-inclusive-ai-education`. If you see another name in someone else's screenshots, don't worry: the folder name doesn't matter. If the clone says `already exists and is not an empty directory`, you cloned before: just run the last line (`cd ami-inclusive-ai-education`) and continue.

2. Check that it worked. You should be inside the repo, on the `main` branch, with no changes:

**Windows (PowerShell) and macOS (Terminal)**
```bash
pwd
git status
```

You should see your path end in `code\ami-inclusive-ai-education` (Windows) or `code/ami-inclusive-ai-education` (macOS), then:
```text
On branch main
Your branch is up to date with 'origin/main'.

nothing to commit, working tree clean
```

If you see `fatal: not a git repository`, you're in the wrong folder: run the `cd` lines from step 1 again.

3. Open the folder in VS Code (the `.` means "this folder"):

```bash
code .
```

4. VS Code asks **Do you trust the authors of the files in this folder?** Click **Yes, I trust the authors**. This is the team's code. If you say no, VS Code opens in **Restricted Mode**, and extensions, including Claude Code, won't work. <!-- verify: VS Code trust dialog title and button label in the current release -->

<!-- screenshot: img/1-10-vscode-trust-authors.png | tool: desktop | shows: VS Code workspace trust dialog after "code ." | highlight: "Yes, I trust the authors" button -->

5. A notification at the bottom right offers to install the extensions recommended for this repository: **Deno** (for the Supabase server functions) and **Tailwind CSS IntelliSense** (for styling). Click **Install**. If you missed it, open the Extensions view (**Ctrl+Shift+X** / **Cmd+Shift+X**) and type `@recommended`, then click **Install** on each one listed under this workspace. <!-- verify: wording of the recommended-extensions notification -->

<!-- screenshot: img/1-11-vscode-recommended-extensions.png | tool: desktop | shows: VS Code notification offering the repository's recommended extensions | highlight: "Install" button -->

6. Get to know the window. The **Explorer** on the left lists the files. Open a terminal inside VS Code with the menu **Terminal** > **New Terminal**, or press **Ctrl+`** (Control and the backtick key, left of the 1 key) on both systems. It's the same kind of terminal as before (PowerShell on Windows, zsh on macOS), and it opens already inside the repo folder, so you can use it for the rest of this guide. One catch: it only learns about newly installed tools when VS Code itself restarts (see Step 1.8).

Here's what's in the repo:

| Folder | What's inside |
|---|---|
| `src/` | The Ami dashboard (React + Vite): where a business signs in, designs agents, connects a model provider and publishes knowledge |
| `demo-saas/` | **Ledgerly**, the demo invoicing app. Ami's widget runs inside it |
| `widget/` | The source of the widget script (`ami.js`) that sits inside a website |
| `public/widget/ami.js` | The built widget, which the dashboard serves |
| `supabase/migrations/` | Scripts that create the database tables (`0003`–`0011`) |
| `supabase/functions/` | The server functions `providers`, `agents-assist`, `knowledge` and `widget` (`_shared/` is helper code, not a function) |
| `docs/` | Brand rules, architecture notes, and this guide |
| `.claude/skills/ami-brand/` | A Claude Code skill with Ami's brand and writing rules (more in [Step 1.12](#step-112--claude-code-basics-how-to-work-with-it)) |

## Step 1.7 — Create your .env files

The app needs a few settings that are different for every teammate, such as the address of *your own* Supabase project. These are **environment variables**: named settings (`NAME=value`) that a program reads when it starts, kept out of the code itself. This project keeps them in two files called `.env`. You create both now from the example files in the repo and fill them in during Modules 2 and 3.

1. Make sure your terminal is in the repo folder (`pwd` ends in `ami-inclusive-ai-education`), then copy the two example files. These print nothing when they work.

**Windows (PowerShell)**
```powershell
Copy-Item .env.example .env
Copy-Item demo-saas\.env.example demo-saas\.env
```

**macOS (Terminal)**
```bash
cp .env.example .env
cp demo-saas/.env.example demo-saas/.env
```

Check that both files exist:

**Windows (PowerShell)**
```powershell
Test-Path .env, demo-saas\.env
```

You should see `True` twice. `False` means that file is missing: run its `Copy-Item` line again from the repo folder.

**macOS (Terminal)**
```bash
ls .env demo-saas/.env
```

You should see both names printed. `No such file or directory` means that file is missing: run its `cp` line again from the repo folder.

2. Open both files in VS Code. Use VS Code, not Notepad (it can save the file as `.env.txt`) or Finder (it hides files that start with a dot).

**Windows (PowerShell)**
```powershell
code .env
code demo-saas\.env
```

**macOS (Terminal)**
```bash
code .env
code demo-saas/.env
```

3. Leave the root `.env` as it is for now. It holds placeholders that you replace with your own values in Module 2:

```text
# Supabase project (Settings -> API). Both are public; row-level security protects the data.
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=eyJ...
```

4. **Change `demo-saas/.env` now.** The example file ships with the team's production addresses in the last two lines, and the Ledgerly code also falls back to production when those lines are empty. If you kept them, your local Ledgerly would talk to the team's live system. Select everything in the file (**Ctrl+A** / **Cmd+A**), replace it with exactly this, then save with **Ctrl+S** (Windows) or **Cmd+S** (macOS):

```text
# Public id of the Ami deployment to load. Leave empty to run without the widget.
VITE_AMI_AGENT=
# Widget script URL (optional).
VITE_AMI_SCRIPT_URL=http://localhost:3917/widget/ami.js
# Widget API base URL (optional).
VITE_AMI_API=https://<your-ref>.supabase.co/functions/v1/widget
```

Keep `<your-ref>` as it is for now. You'll replace it with your Supabase project ref in Module 2. The comments say "optional", but for us all three values are required. If the team lead has already updated the example file and it shows these lines, just check that they match. When it's saved, the dot on the file's tab disappears.

Here is every variable the code reads, and where each value comes from:

| File | Variable | What it holds | Where the value comes from |
|---|---|---|---|
| `.env` | `VITE_SUPABASE_URL` | Your Supabase project's address: `https://<your-ref>.supabase.co` | Your own Supabase project ([Module 2, Step 2.3](02-supabase-vercel-mcp.md#step-23--copy-your-project-url-and-key-into-env)) |
| `.env` | `VITE_SUPABASE_ANON_KEY` | Your project's **publishable** key, `<your-publishable-key>` (starts with `sb_publishable_`). The name still says ANON; that's expected | Your own Supabase project ([Module 2, Step 2.3](02-supabase-vercel-mcp.md#step-23--copy-your-project-url-and-key-into-env)) |
| `demo-saas/.env` | `VITE_AMI_AGENT` | The public id of your Ami website deployment: `<public-id>` | Your Ami dashboard ([Module 3, Step 3.7](03-run-the-app.md#step-37--see-ami-inside-ledgerly)) |
| `demo-saas/.env` | `VITE_AMI_SCRIPT_URL` | Where Ledgerly loads the widget script from | Always `http://localhost:3917/widget/ami.js` on your computer (done) |
| `demo-saas/.env` | `VITE_AMI_API` | Your widget server function: `https://<your-ref>.supabase.co/functions/v1/widget` | Your Supabase project ref ([Module 2, Step 2.2](02-supabase-vercel-mcp.md#step-22--create-your-supabase-project)) |

5. Check that Git ignores both files. They're listed in the repo's `.gitignore` file, so Git never uploads them.

**Windows (PowerShell) and macOS (Terminal)**
```bash
git status
git check-ignore -v .env demo-saas/.env
```

You should see:
```text
On branch main
Your branch is up to date with 'origin/main'.

nothing to commit, working tree clean
.gitignore:1:.env	.env
.gitignore:10:demo-saas/.env	demo-saas/.env
```

If `git status` lists a `.env` file, its name or location is wrong (for example `.env.txt`). See [Troubleshooting](#troubleshooting).

> [!WARNING]
> Never commit a `.env` file, and never paste its contents into a chat, an issue, a pull request or a prompt to Claude. Every variable that starts with `VITE_` is shipped to the browser, so it's public by design. That's also why you must **never** put a secret key (`sb_secret_...` or `service_role`) in any `VITE_` variable.

> [!NOTE]
> The app reads `.env` only when it starts. Whenever you change a `.env` file later, stop `npm run dev` and start it again (Module 3 shows how).

## Step 1.8 — Install Claude Code

**Claude Code** is an AI coding assistant that runs in your terminal and inside VS Code. It reads the project, explains it, runs commands and edits files. You stay in charge: you'll set it up so it asks before it changes anything.

1. Run the installer. On Windows, use PowerShell (the prompt starts with `PS`), not as administrator. You can use VS Code's terminal or a separate one.

**Windows (PowerShell)**
```powershell
irm https://claude.ai/install.ps1 | iex
```

**macOS (Terminal)**
```bash
curl -fsSL https://claude.ai/install.sh | bash
```

2. Wait. The installer shows no progress while it downloads, so it can look stuck for a minute or two. When it finishes, you should see:
```text
✔ Claude Code successfully installed!

  Version: 2.x.x

  Location: <your home folder>/.local/bin/claude
```
<!-- verify: lines printed after "Claude Code successfully installed!" in the current installer -->

If it ends with a **Setup notes** section that says `Native installation exists but ... .local\bin is not in your PATH` (or `~/.local/bin` on macOS), the installer worked but your terminal can't find `claude` yet. This is common on Windows. Use the fix in the box below.

<!-- screenshot: img/1-12-claude-install-success.png | tool: terminal | shows: the end of the Claude Code installer output in PowerShell | highlight: "Claude Code successfully installed!" and, if present, the "Setup notes" PATH line; blur the user name in the path -->

3. **Close the terminal and open a new one.** If you used VS Code's built-in terminal, closing that panel isn't enough: quit VS Code completely (**File** > **Exit** on Windows, **Cmd+Q** on macOS), open it again, and open a new terminal there. Then check the install:

**Windows (PowerShell) and macOS (Terminal)**
```bash
claude --version
```

You should see:
```text
2.x.x (Claude Code)
```

4. Run the built-in health check. It only reads; it doesn't change anything:

```bash
claude doctor
```

It prints a short report about your installation, your settings files, updates and the connection to Anthropic, then returns to the prompt. If it waits at the end, press **Enter**. <!-- verify: whether claude doctor waits for a key press in an interactive terminal -->

You should see something like:
```text
Claude Code doctor

...
Platform: win32-x64
...
Auto-updates: enabled
...
API connectivity
- API (api.anthropic.com): answered HTTP 200 in ... ms
...
No installation issues found.
```

On macOS, `Platform` says `darwin-arm64` (Apple silicon) or `darwin-x64` (Intel). Read the report for anything marked as an error or a warning. `No installation issues found.` near the end means you're good.

Because you installed Git in Step 1.3, Claude Code on Windows can run commands through Git Bash. Without Git it falls back to PowerShell, which also works.

<details>
<summary>"claude" is not recognized / command not found, even in a new window</summary>

The installer put `claude` in a folder your terminal doesn't search yet. Check that the file is there, then add that folder to your PATH.

**Windows (PowerShell)**: check the file first:
```powershell
Test-Path "$env:USERPROFILE\.local\bin\claude.exe"
```

`True` means it's installed. `False` means the install didn't finish: run the installer again. Then run both of these lines to add the folder to your PATH:
```powershell
$currentPath = [Environment]::GetEnvironmentVariable('PATH', 'User')
[Environment]::SetEnvironmentVariable('PATH', "$currentPath;$env:USERPROFILE\.local\bin", 'User')
```

**macOS (Terminal)**: check the file first:
```bash
ls -la ~/.local/bin/claude
```

If it prints `No such file or directory`, run the installer again. Otherwise run both of these lines:
```bash
echo 'export PATH="$HOME/.local/bin:$PATH"' >> ~/.zshrc
source ~/.zshrc
```

Close the terminal (and VS Code, if you use its terminal), open a new one, and run `claude --version` again. These lines print nothing when they work, and you only need to run them once.

</details>

## Step 1.9 — Start in Manual mode while you learn

New Claude Code sessions start in **auto** mode. In auto mode, Claude decides what's safe and runs many commands without asking you, including pushing your work to GitHub. While you're learning, you want **Manual** mode instead: Claude asks before every file change and almost every command, so you see and approve each step. You set this once in your personal Claude Code settings file, before your first session.

1. Create the settings folder (it's fine if it already exists) and open the settings file in VS Code:

**Windows (PowerShell)**
```powershell
New-Item -ItemType Directory -Force -Path "$HOME\.claude" | Out-Null
code "$HOME\.claude\settings.json"
```

**macOS (Terminal)**
```bash
mkdir -p ~/.claude
code ~/.claude/settings.json
```

VS Code opens a tab called `settings.json`. If the file didn't exist yet, the tab is empty; VS Code creates the file when you save.

2. **If the file is empty** (a new, blank tab), paste this:

```json
{
  "permissions": {
    "defaultMode": "default"
  }
}
```

3. **If the file already has content**, don't replace it. Merge the new setting in. For example, if it contains:

```json
{
  "theme": "dark"
}
```

change it to:

```json
{
  "theme": "dark",
  "permissions": {
    "defaultMode": "default"
  }
}
```

If there's already a `"permissions": { ... }` block, add `"defaultMode": "default"` inside it, with a comma between entries.

4. Save with **Ctrl+S** / **Cmd+S**. The file must be strict JSON: no comments, and no comma after the last entry. If VS Code underlines something in red, fix it and save again.
5. Check it. Print the file:

**Windows (PowerShell)**
```powershell
Get-Content "$HOME\.claude\settings.json"
```

**macOS (Terminal)**
```bash
cat ~/.claude/settings.json
```

You should see your JSON with `"defaultMode": "default"` inside `"permissions"`. Then run `claude doctor` again: it reports any problem with your settings files. You'll see the mode itself in Step 1.10.

`default` is the internal name of **Manual** mode. Once you're comfortable, you can switch modes in any session with **Shift+Tab** ([Step 1.12](#step-112--claude-code-basics-how-to-work-with-it) explains each mode).

> [!TIP]
> No settings file yet, or in a hurry? You can also start a single session in Manual mode with `claude --permission-mode default`.

## Step 1.10 — Your first Claude Code session

Now you'll start Claude Code inside the repo, log in, and answer its first-run questions. Some answers matter for safety, so read each screen.

1. Go to the repo folder (or use the VS Code terminal, which is already there) and start Claude Code:

**Windows (PowerShell)**
```powershell
cd $HOME\code\ami-inclusive-ai-education
claude
```

**macOS (Terminal)**
```bash
cd ~/code/ami-inclusive-ai-education
claude
```

2. Answer the first-run screens. Use the arrow keys and **Enter**. The order and wording can vary a little between versions. <!-- verify: order and wording of the first-run screens (theme, login method, security notes, terminal setup) -->
   - **Text style / theme:** pick the one that's easiest to read in your terminal (for example **Dark mode** or **Light mode**). You can change it later with `/theme`.
   - **Login method:** choose **Claude account with subscription** if you have Pro, Max, Ultra, Team or Enterprise. Choose **Anthropic Console account** only if you use API credits. Don't choose **3rd-party platform**.
   - **Browser login:** your browser opens a Claude page. Sign in (with the account the team lead invited, if you're on a Team plan) and click **Authorize**. If the browser doesn't open, press `c` in the terminal to copy the login link, then paste it into your browser. If the browser shows a code instead of sending you back, copy the whole code and paste it at **Paste code here if prompted**. When the terminal shows `Login successful`, press **Enter**.
   - **Security notes:** read them and press **Enter**.
   - **Terminal setup** (only in some terminals): accept the recommended setting. It lets **Shift+Enter** start a new line in your prompt.

<!-- screenshot: img/1-13-claude-theme-picker.png | tool: terminal | shows: Claude Code first run, the theme / text style picker | highlight: the selected theme and the arrow-key hint -->

<!-- screenshot: img/1-14-claude-login-method.png | tool: terminal | shows: Claude Code first run, the login method chooser | highlight: "Claude account with subscription"; take it with a fresh test account, and crop out any email address -->

3. **Trust this folder.** Claude Code asks whether you trust the files in this folder. This is the team's repository, so choose the **Yes** option (for example **Yes, I trust this folder**), not **No, exit**. <!-- verify: exact wording and option label of the CLI folder-trust dialog -->

<!-- screenshot: img/1-15-claude-trust-folder.png | tool: terminal | shows: the Claude Code folder-trust question in the ami-inclusive-ai-education folder | highlight: the "Yes" option; blur the user name in the folder path -->

4. **Decline the team lead's Supabase server.** Claude Code may say it found a new MCP server called `supabase` in `.mcp.json`. **MCP** (Model Context Protocol) lets Claude Code connect to outside services, and this entry points at the **team lead's** Supabase project, not yours. Choose the option that continues **without** using it. You'll connect your own Supabase project in [Module 2](02-supabase-vercel-mcp.md). If you don't get this question, the team lead has removed the entry, and there's nothing to do. The question looks roughly like this: <!-- verify: wording of the .mcp.json server approval prompt and its "continue without" option -->

```text
New MCP server found in .mcp.json: supabase

❯ 1. Use this and all future MCP servers in this project
  2. Use this MCP server
  3. Continue without using this MCP server
```

Use the arrow keys to select the **Continue without using this MCP server** line, then press **Enter**.

<!-- screenshot: img/1-16-claude-mcp-json-prompt.png | tool: terminal | shows: the .mcp.json server approval question for "supabase" | highlight: the "Continue without using this MCP server" option; annotate "choose this one" -->

> [!WARNING]
> If you enabled that `supabase` server by mistake, exit Claude Code (`/exit`), run `claude mcp reset-project-choices` in your terminal, start `claude` again, and choose the "without" option this time.

5. If Claude Code asks whether to change your setting to **auto mode**, decline and keep your current setting. You chose Manual on purpose in Step 1.9. <!-- verify: whether and how this one-time "switch your default to auto mode" question appears for a user whose settings.json sets defaultMode "default" -->

6. You're in. Claude Code shows a welcome box with its version and the folder it's working in, then a prompt box where you type. Under the prompt box, check the mode:

```text
⏸ manual mode on
```

If it says `⏵⏵ auto mode on` instead, your settings from Step 1.9 didn't load. Press **Shift+Tab** until you see `⏸ manual mode on` (on Windows, if Shift+Tab does nothing, press **Alt+M**), then see [Troubleshooting](#troubleshooting).

<!-- screenshot: img/1-17-claude-manual-mode.png | tool: terminal | shows: a new Claude Code session in the repo after first run | highlight: the welcome box and "⏸ manual mode on" under the prompt box; blur any email address and the user name in the path -->

7. Say hello. Type this and press **Enter**:

```text
hi! which folder are you working in, and what is this project called?
```

Claude reads a few files (reading doesn't need your approval) and answers. It should mention Ami and the `ami-inclusive-ai-education` folder.

> [!TIP]
> **Ask Claude:** "I'm new to this project and still learning Claude Code. Without changing any files or running anything, tell me in 5 short bullets what this repository is, and which folder I'd open to change the demo invoicing app."
>
> This teaches two habits: give context about who you are and what you need, and say clearly when you only want information.

8. Leave the session: type `/exit` and press **Enter**. Pressing **Ctrl+C** twice (or **Ctrl+D** twice) also works. Your conversation is saved, and [Step 1.12](#step-112--claude-code-basics-how-to-work-with-it) shows how to resume it.

## Step 1.11 — Claude Code inside VS Code

The same Claude Code also runs in a panel inside VS Code, next to your files. Many people find it easier to follow there: changes show up as side-by-side diffs (old and new versions) in the editor.

1. In VS Code, open the Extensions view: **Ctrl+Shift+X** (Windows) or **Cmd+Shift+X** (macOS).
2. Search for `Claude Code`. Pick **Claude Code** by **Anthropic** (extension ID `anthropic.claude-code`) and click **Install**. Check the publisher name: other extensions with similar names exist. If it says it needs a newer VS Code, update VS Code first (**Help** > **Check for Updates** on Windows, **Code** > **Check for Updates** on macOS).

<!-- screenshot: img/1-18-vscode-install-claude-code.png | tool: desktop | shows: VS Code Extensions view with "Claude Code" searched | highlight: the "Claude Code" listing by Anthropic and its "Install" button -->

3. Open any normal file, for example `README.md` in the Explorer. Never open a `.env` file while sharing your screen or taking screenshots.
4. Open the Claude Code panel: click the **Spark icon** at the top right of the editor (it only appears when a file is open), or click **✻ Claude Code** in the status bar at the bottom right.

<!-- screenshot: img/1-19-vscode-claude-panel.png | tool: desktop | shows: VS Code with README.md open and the Claude Code panel open on the sign-in screen | highlight: Spark icon in the editor toolbar, "✻ Claude Code" in the status bar, "Sign in" button -->

5. Click **Sign in** and finish in the browser with the same Claude account as before.
6. If VS Code asks **Trust this folder in Claude Code?**, trust it. It's the same repository you trusted in Step 1.10.
7. Look at the **mode indicator** at the bottom of the prompt box. It should say **Manual**. If it doesn't, click it and choose **Manual**. (The panel remembers the last mode you picked there, so picking **Manual** also sets it for your next conversations.)
8. Type `hello` and press **Enter** to check that it answers.

<!-- screenshot: img/1-20-vscode-claude-mode-indicator.png | tool: desktop | shows: the Claude Code panel prompt box after the first answer | highlight: the mode indicator showing "Manual" -->

How the panel relates to the terminal version:

- They share your settings (`~/.claude/settings.json`) and your conversation history. A chat from the panel can be resumed in the terminal with `claude --resume`.
- The extension carries its own private copy of Claude Code. It does **not** make `claude` work in a terminal; that's what Step 1.8 was for.
- Most slash commands work in the panel, including `/mcp`. The `!` shortcut for shell commands (Step 1.12) only works in the terminal version. You can always run `claude` in VS Code's own terminal (**Terminal** > **New Terminal**) to get the terminal version inside VS Code.
- The panel's mode names differ slightly: **Manual**, **Edit automatically** (the terminal calls it "accept edits"), **Plan** and **Auto**. You switch by clicking the mode indicator instead of pressing Shift+Tab.
- Useful shortcuts: **Ctrl+Esc** / **Cmd+Esc** jumps between the editor and the panel (on recent macOS versions, Cmd+Esc may be taken by the system Game Overlay; click the panel instead). **Alt+K** / **Option+K** inserts a reference to the current file and selected lines.
- When you select text in the editor, Claude sees the selection automatically.

> [!TIP]
> Want the panel to always start in Manual, whatever you picked last? Open VS Code's settings (**Ctrl+,** / **Cmd+,**), search for `initialPermissionMode`, and set **Claude Code: Initial Permission Mode** to `default`.

> [!TIP]
> **Ask Claude:** open `demo-saas/src/ami.ts`, select the `loadAmi` function, then ask in the panel: "Explain the selected code line by line for a beginner. Why does it check VITE_AMI_AGENT first, and what happens when the other two values are empty? Don't change anything."
>
> This teaches you to point Claude at exact code. The answer also shows why you changed `demo-saas/.env` in Step 1.7.

> [!NOTE]
> Prefer no terminal at all? The **Claude desktop app** includes Claude Code. Download it from https://claude.ai/claude-code/desktop-download, sign in, open the **Code** tab, choose **Local**, then **Open folder…** and pick your `ami-inclusive-ai-education` folder. Before your first message, check that the mode selector under the prompt box says **Manual**. You'll still need the terminal for the other tools in this guide.

## Step 1.12 — Claude Code basics: how to work with it

This is your reference for working with Claude Code. Come back to it whenever you need to.

### The essentials

| Type or press | What it does | Example or tip |
|---|---|---|
| `@` + a file name | Adds that file to your message (start typing, then **Tab** to pick) | `explain @demo-saas/src/ami.ts` |
| `!` + a command | Runs a terminal command yourself, and shows Claude the output (terminal only) | `!git status` |
| **Esc** | Stops Claude mid-answer. It keeps the work done so far. On a permission prompt, Esc means **No** | Use it as soon as Claude heads the wrong way |
| **Esc** **Esc** (on an empty prompt) | Opens the rewind menu to go back to an earlier point, code and conversation (same as `/rewind`). If the prompt has text, Esc Esc clears it instead | Undo a change you don't like |
| **Shift+Tab** | Switches the permission mode (see below). On some Windows terminals, use **Alt+M** | Watch the mode under the prompt box |
| `/clear` | Starts a fresh conversation. The old one stays saved | Do this between unrelated tasks |
| `/resume`, `claude -c`, `claude -r` | `/resume` picks an earlier conversation. In your terminal, `claude -c` continues the last one in this folder, and `claude -r` shows a list | Pick up yesterday's work |
| `/mcp` | Shows connected services (MCP servers) and lets you log in to them | You'll use it in [Module 2](02-supabase-vercel-mcp.md) |
| `/help`, `/` | `/help` lists commands. Typing `/` shows commands and skills as you type | `/ami` shows the Ami brand skill |
| `?` (on an empty prompt) | Shows keyboard shortcuts | Press `?` again to hide them |
| `/exit` | Leaves Claude Code. **Ctrl+C** twice or **Ctrl+D** twice also works | |
| `\` then **Enter** | Starts a new line without sending. **Ctrl+J** works too, and so does **Shift+Enter** in newer terminals | Write longer prompts |
| Paste an image | **Ctrl+V** on macOS, **Alt+V** on Windows | Show Claude a screenshot of an error |
| **Up arrow** | Brings back your earlier prompts | |

<!-- screenshot: img/1-21-claude-help.png | tool: terminal | shows: Claude Code after typing "/" with "ami" typed after it | highlight: the "/ami-brand" entry in the command menu; filter so the lead's personal skills don't show -->

### The permission modes, one by one

The current mode is always shown under the prompt box. **Shift+Tab** moves to the next one: Manual → Accept edits → Plan → Auto (if available) → back to Manual.

| Mode (what you see) | What Claude may do without asking | When to use it |
|---|---|---|
| **Manual** (`⏸ manual mode on`) | Only read files and run read-only commands like `git status`. It asks before every file change and every other command | While learning. Your default from Step 1.9 |
| **Accept edits** (`⏵⏵ accept edits on`; the VS Code panel calls it **Edit automatically**) | Also edit files, and run simple file commands (such as creating, moving or deleting files) inside the project. Other commands still ask | When you've agreed on a plan and will review all changes at the end with `git diff` |
| **Plan** (`⏸ plan mode on`) | Only read and think. It writes a plan and changes nothing until you approve it | Before any change bigger than a line or two |
| **Auto** (`⏵⏵ auto mode on`) | A separate safety checker reviews actions instead of you. Claude runs most commands itself, including pushing to GitHub | Not while learning |

<!-- screenshot: img/1-22-claude-mode-cycle.png | tool: terminal | shows: the status line under the prompt box after pressing Shift+Tab twice from Manual | highlight: "⏸ plan mode on" -->

When a plan is ready, Claude asks whether to go ahead and offers options like these:

| Option | What it means | While learning |
|---|---|---|
| **Yes, and use auto mode** | Starts the work in auto mode (it may say **Yes, auto-accept edits** instead) | Don't choose this |
| **Yes, manually approve edits** | Starts the work, and asks you before each change | Choose this when you want Claude to go ahead |
| **No, keep planning** | Changes nothing. Tell Claude what to change in the plan | Choose this to keep talking about the plan |

<!-- screenshot: img/1-23-claude-plan-approval.png | tool: terminal | shows: the plan approval question at the end of a plan | highlight: "Yes, manually approve edits" and "No, keep planning" -->

> [!WARNING]
> At that plan approval question, **Shift+Tab approves the plan**. If you want to keep planning or stop, press **Esc** or choose **No, keep planning** instead. Also: never start Claude Code with any "bypass permissions" or "skip permissions" option in this repo.

### How to read a permission prompt

In Manual mode, Claude stops and asks before it acts. A prompt for a command looks like this:

```text
Bash command

  npm test
  Run the test suite

This command requires approval

Do you want to proceed?
❯ 1. Yes
  2. Yes, and don't ask again for: npm test *
  3. Yes, and switch to auto mode
  4. No

Esc to cancel · Tab to amend
```

<!-- screenshot: img/1-24-claude-permission-prompt.png | tool: terminal | shows: a Bash permission prompt in Manual mode | highlight: the command line, "1. Yes" and "4. No"; annotate option 2 "only for harmless commands" -->

First read the command itself: what will it run, in which folder, and does it touch a `.env` file, delete anything, or send anything to GitHub, Supabase or Vercel? Then choose with the arrow keys and **Enter** (or press the option's number):

| Option | What it means | When to choose it |
|---|---|---|
| **Yes** | Allow this one action, once | Your normal answer while learning |
| **Yes, and don't ask again for: ...** | For a command: saves a permanent rule for this repo (in `.claude/settings.local.json` inside the project, which Git ignores). For a file edit: allows edits until the session ends | Only for harmless commands you run often, like `npm test` or `npm run build`. **Never** for `git push`, `git commit`, deleting files, or anything that deploys or changes Supabase or Vercel |
| **Yes, and switch to auto mode** | Approves this and turns on auto mode | Not while learning. It doesn't appear on every prompt |
| **No** (or **Esc**) | Doesn't run it. Claude waits for your instructions | Whenever it isn't what you expected. Then tell Claude what to do instead |

**Tab** lets you add a short comment to your answer, for example "No, use the other folder". Don't press **Shift+Tab** on a file-edit prompt: there it picks the option that allows edits for the rest of the session.

### Good prompt habits

- **Give context.** Say what you're trying to do, which part of the project it's about (dashboard, Ledgerly, widget, Supabase), and what you've already tried. Paste error messages, but never keys or `.env` contents.
- **Ask it to explain before changing.** "Explain how this works first. Don't change anything yet."
- **Ask for a plan** for anything bigger than a small fix: switch to Plan mode, or say "show me a plan first".
- **Say when you only want information:** "Don't edit files or run commands that change anything."
- **Point at files** with `@` instead of describing them.
- **Read what it wants to run** before you approve it, and review its changes (`git diff`, or the diff view in VS Code).
- **One task per conversation.** Use `/clear` when you switch to something unrelated.

> [!TIP]
> **Ask Claude:** press **Shift+Tab** until you see `⏸ plan mode on`, then ask: "How would I change the browser tab title of Ledgerly from 'Ledgerly' to 'Ledgerly (dev)'? Show me the file and the exact change. Plan only."
>
> Read the plan. At the approval question, choose **No, keep planning** (or press **Esc**) so nothing changes, then press **Shift+Tab** until you're back in `⏸ manual mode on`. This is how you check Claude's approach before any real change.

### The project skill: `/ami-brand`

A **skill** is a packaged set of instructions Claude loads when it's relevant. This repo includes one, `ami-brand` (in `.claude/skills/ami-brand/`), with Ami's colors, components, writing voice and design rules. Claude uses it on its own when you work on Ami's look or wording, and you can call it directly by typing `/ami-brand` or by saying "use brand". **Use it for any Ami UI or text work**: dashboard screens, the widget, sign-in, empty and error states, or marketing copy. For example: `/ami-brand Suggest a clearer error message for the sign-in screen. Suggest only; don't edit files.`

Type `/skills` to see all skills, then press **Esc** to close the list. Don't press **Space** or **Enter** on a skill in that list: that changes whether Claude can see it.

> [!NOTE]
> The repo doesn't have a `CLAUDE.md` file (standing instructions for Claude) yet. Don't run `/init` to create one unless the team lead asks: if several people do it at once, their pull requests conflict.

## Step 1.13 — Practice

Two short exercises to finish the module. Start `claude` in the repo folder (or use the VS Code panel), and check that you're in `⏸ manual mode on` (**Manual** in the panel).

**Exercise 1: get the big picture.**

> [!TIP]
> **Ask Claude:** "I'm a new teammate on this project. Without changing any files, explain this repository to me: what Ami is, what lives in src/, demo-saas/, widget/ and supabase/, and how those parts work together when a visitor asks the widget a question on Ledgerly. Keep it to about 10 bullets and list the 3 files I should read first."

Reading files doesn't need your approval, so this mostly runs without prompts. Follow up with a question of your own, for example "Which file reads the VITE_SUPABASE_URL setting? Don't open my .env files." Asking Claude to stay out of `.env` is a good habit even while those files only hold placeholders.

**Exercise 2: check your machine.**

> [!TIP]
> **Ask Claude:** "Check whether my computer is ready for this repo. Run node -v, npm -v, git --version, gh --version and gh auth status one at a time, then compare my Node version with what this project needs (22.12 or newer). Don't install or change anything. Just tell me what's OK and what isn't."

This time Claude asks before running some of the commands. For each prompt, read the command, check it's one of the ones you asked for, and choose **Yes** (not "don't ask again"). That's the habit you'll use every day: Claude proposes, you check, you approve. If Claude proposes anything else (for example installing something), choose **No** and remind it you only asked for a check.

## Done when

- [ ] You accepted the repository invitation, and the `gh repo view ... viewerPermission` check prints `WRITE` (or `MAINTAIN` / `ADMIN`).
- [ ] In a new terminal, `code --version`, `git --version`, `npm -v` and `gh --version` print versions, and `node -v` prints 22.12 or newer.
- [ ] `git config --global user.email` prints your `@users.noreply.github.com` address.
- [ ] `gh auth status` shows `Logged in to github.com account <your-github-username>`.
- [ ] The repo is in `$HOME\code\ami-inclusive-ai-education` (Windows) or `~/code/ami-inclusive-ai-education` (macOS), and it opens in VS Code without Restricted Mode.
- [ ] `.env` and `demo-saas/.env` exist, `demo-saas/.env` points at `localhost` and `<your-ref>`, and `git status` says `working tree clean`.
- [ ] `claude --version` works in a new terminal, and `claude doctor` shows `No installation issues found.` (or at least no errors).
- [ ] `claude` in the repo shows `⏸ manual mode on`, and you declined the team lead's `supabase` server (or weren't asked).
- [ ] The Claude Code panel opens in VS Code, you're signed in, and it shows **Manual**.
- [ ] You did both practice exercises and approved commands one at a time.

## Troubleshooting

| Symptom | What to do |
|---|---|
| `... is not recognized as the name of a cmdlet` (Windows) or `command not found` (macOS) right after installing | Close the terminal **window** completely (not just the tab) and open a new one. On macOS, quit Terminal with **Cmd+Q**. If you're in VS Code's terminal, quit VS Code completely and reopen it. If it's still missing: for `claude`, use the PATH fix in [Step 1.8](#step-18--install-claude-code); for `brew`, see below; for `code` on macOS, redo the **Shell Command** step in [Step 1.3](#step-13--install-the-tools). |
| `npm.ps1 cannot be loaded because running scripts is disabled on this system` (or the same for `npx.ps1`) | Run `Set-ExecutionPolicy -Scope CurrentUser -ExecutionPolicy RemoteSigned`, type `Y`, and try again. |
| `Set-ExecutionPolicy` says the setting is overridden by a policy at a more specific scope | Your organization controls it. Use `npm.cmd` and `npx.cmd` instead of `npm` and `npx`. |
| `winget` is not recognized | Update **App Installer** from the Microsoft Store, or install the tools from the websites (the box in [Step 1.3](#step-13--install-the-tools)). |
| `zsh: command not found: brew` after installing Homebrew | You skipped the **Next steps** lines. On Apple silicon, run `eval "$(/opt/homebrew/bin/brew shellenv zsh)"`, then make it permanent with `echo 'eval "$(/opt/homebrew/bin/brew shellenv zsh)"' >> ~/.zprofile`, and open a new terminal. On an Intel Mac, use `/usr/local/bin/brew` in both lines instead. |
| Homebrew stops with `Need sudo access on macOS` | Your Mac user isn't an Administrator. Use an admin account, or ask whoever manages the Mac to make yours one, then run the installer again. |
| `node -v` shows a version older than 22.12 | An old Node.js is installed. Windows: `winget upgrade --id OpenJS.NodeJS.LTS -e`. macOS: `brew upgrade node`. Then open a new terminal. If it still shows the old version, another copy of Node comes first: run `where.exe node` (Windows) or `which -a node` (macOS) to see which, and ask the team lead or Claude how to remove the old one. |
| Git opened a strange full-screen editor with `~` on every line (Vim) | Press **Esc**, type `:wq` and press **Enter** to save and leave. Then run `git config --global core.editor "code --wait"` so it doesn't happen again. |
| `gh repo view ... viewerPermission` prints `READ` | Accept the repository invitation ([Step 1.1](#step-11--what-you-need-before-you-start)), then run the check again. |
| `gh repo clone` says the folder `already exists and is not an empty directory` | You cloned before. Run `cd ami-inclusive-ai-education` and carry on with `git status`. |
| `git status` lists `.env`, `.env.txt` or `demo-saas/.env` | The file has the wrong name or is in the wrong folder. Rename it to exactly `.env` in VS Code's Explorer (right-click > **Rename**), and never `git add` it. |
| The Claude login page doesn't open | Press `c` in the terminal to copy the login link and paste it into your browser. If the browser then shows a code, paste it at **Paste code here if prompted**. |
| After login, Claude Code says your plan doesn't include Claude Code | The free Claude plan doesn't include it. Upgrade to Pro or Max (or ask the team lead about a Team seat), then run `/login` inside Claude Code. <!-- verify: exact message shown to a free-plan account --> |
| `The token '&&' is not a valid statement separator` | You're in PowerShell and pasted a command meant for another shell. Use the PowerShell version of the command, and run lines one at a time. |
| `'irm' is not recognized as an internal or external command` | You're in Command Prompt (CMD), not PowerShell. Open **Terminal** or **Windows PowerShell** and run the command there. |
| Claude runs commands without asking, or shows `⏵⏵ auto mode on` | Your Manual-mode setting didn't load. Press **Shift+Tab** (or **Alt+M** on Windows) until `⏸ manual mode on`, then check `settings.json` ([Step 1.9](#step-19--start-in-manual-mode-while-you-learn)) and run `claude doctor`. Until it's fixed, start with `claude --permission-mode default`. In the VS Code panel, click the mode indicator and choose **Manual**. |
| A settings error when Claude Code starts | `settings.json` isn't valid JSON: usually a missing comma, an extra comma after the last entry, or a missing `}`. Open it with `code $HOME/.claude/settings.json` and fix the red underlines. |
| You enabled the team lead's `supabase` MCP server by mistake | Exit Claude Code, run `claude mcp reset-project-choices`, start `claude` again, and choose the "without" option. |
| VS Code shows **Restricted Mode**, or the Claude Code panel doesn't work | Click **Restricted Mode** at the left of the status bar (or **Manage** in the banner at the top), then click **Trust**. |
| No Spark icon in VS Code | Open a file first (the icon only shows with a file open), or click **✻ Claude Code** in the status bar, or press **Ctrl+Shift+P** / **Cmd+Shift+P** and run **Claude Code: Open in New Tab**. |
| You cloned into **Documents**, **Desktop** or a OneDrive folder | Clone again into `$HOME\code` / `~/code` ([Step 1.6](#step-16--get-the-code)), copy your two `.env` files over, and delete the old copy. |

---
[Overview](README.md) · [Module 2 →](02-supabase-vercel-mcp.md)
