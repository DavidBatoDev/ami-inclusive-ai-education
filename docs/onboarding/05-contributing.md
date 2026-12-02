# Module 5 — Contributing

> **Goal:** get a change from your computer into the team's `main` branch through a reviewed pull request, by hand and with Claude Code.  **Time:** ~45–60 min.  **Before this:** Module 3 done ([Run Ami locally](03-run-the-app.md)). Module 4 is optional.

This module teaches the routine you'll use every working day: get the latest code, make a branch, commit, push, open a pull request, respond to review, and merge. You'll also learn what to do when someone else changed the same lines as you (a merge conflict), and how to undo common mistakes. It matters here because `main` is not just "the latest code": **merging to `main` deploys the team's live site**. The steps below make sure every change gets a second pair of eyes first. You finish by opening your first real pull request.

**In this module**
1. [Step 5.1 — How the team works](#step-51--how-the-team-works)
2. [Step 5.2 — Start every work session up to date](#step-52--start-every-work-session-up-to-date)
3. [Step 5.3 — Create a branch](#step-53--create-a-branch)
4. [Step 5.4 — Make and check your changes](#step-54--make-and-check-your-changes)
5. [Step 5.5 — Commit your changes](#step-55--commit-your-changes)
6. [Step 5.6 — Push your branch to GitHub](#step-56--push-your-branch-to-github)
7. [Step 5.7 — Open a pull request](#step-57--open-a-pull-request)
8. [Step 5.8 — Update your pull request after review](#step-58--update-your-pull-request-after-review)
9. [Step 5.9 — When main moves: bring it into your branch](#step-59--when-main-moves-bring-it-into-your-branch)
10. [Step 5.10 — Merge and clean up](#step-510--merge-and-clean-up)
11. [Step 5.11 — Let Claude Code handle git, safely](#step-511--let-claude-code-handle-git-safely)
12. [Step 5.12 — Your first pull request (practice)](#step-512--your-first-pull-request-practice)
13. [Step 5.13 — Git cheat sheet and oops recipes](#step-513--git-cheat-sheet-and-oops-recipes)

> [!NOTE]
> Steps 5.2 to 5.10 use your practice change as the running example: adding your GitHub username to the **Onboarded** list in [the overview](README.md#onboarded). You can follow along for real as you read (that *is* your practice pull request), or read first and do it all in one go in [Step 5.12](#step-512--your-first-pull-request-practice).

## Step 5.1 — How the team works

Before typing any commands, it helps to see the whole loop once. Every change, big or small, goes around it.

A few words first:

- **Commit**: a saved snapshot of your changes, with a short message saying what changed. Commits live on your computer until you push them.
- **Push**: upload your commits to GitHub.
- **Pull**: download other people's commits from GitHub into your copy.
- **Pull request (PR)**: a page on GitHub that says "please merge my branch into `main`". The team lead reviews it there.
- **Merge**: combine one branch's changes into another.

```mermaid
flowchart LR
    A["main on GitHub"] -->|git pull| B["main on your computer"]
    B -->|git switch -c| C["your branch"]
    C -->|git add + git commit| C
    C -->|git push| D["your branch on GitHub"]
    D -->|gh pr create| E["pull request"]
    E -->|team lead reviews| F{"approved?"}
    F -->|changes requested| C
    F -->|Squash and merge| A
    A -->|automatic deploy| G["team's live site"]
```

In words:

1. **`main` is the shared source of truth.** It always holds the code everyone agreed on.
2. **Merging to `main` deploys production.** The team lead's Vercel projects are connected to the repository, so whatever lands on `main` goes live on the team's site within minutes.
3. **You never work on `main` directly.** You create a **branch** (your own line of work), commit there, and push the branch.
4. **You open a pull request** and ask the team lead to review it.
5. **The team lead reviews.** They either approve it or ask for changes. You fix, push again, and the PR updates by itself.
6. **After approval, the PR is merged** with **Squash and merge**, which turns all your branch's commits into one tidy commit on `main`.

The rules that keep this safe:

| Always | Never |
|---|---|
| Start from an up-to-date `main` | Commit or push to `main` directly |
| One branch per change | Force-push (`git push --force` or `-f`) |
| Read `git status` before every commit | Rebase a branch you already pushed (`git rebase`) |
| Ask the team lead to review | Merge before the team lead approves |
| Keep `.env` files and keys out of commits | Paste keys or `.env` contents into a PR, chat or Claude |

> [!IMPORTANT]
> At the time of writing, `main` is not locked on GitHub (there is no branch protection rule). Nothing stops a `git push origin main` except you. That's why these rules matter, and why Claude Code should stay in Manual mode when it does git work for you ([Step 5.11](#step-511--let-claude-code-handle-git-safely)). If the team lead turns on protection later, a direct push to `main` is simply refused; the routine below stays the same.

## Step 5.2 — Start every work session up to date

Other people merge into `main` while you're away. Starting from the newest `main` means fewer conflicts later and no surprises when you run the app.

1. Open a terminal. You can use PowerShell (Windows) or Terminal (macOS) as in Module 1, or the terminal built into VS Code: **View** > **Terminal**, or press Ctrl+\` (the backtick key, left of the 1 key) on both Windows and macOS. When VS Code has the project open, its terminal already starts in the project folder, so you can skip the `cd` in the next sub-step.
2. Go to the project folder.

**Windows (PowerShell)**
```powershell
cd $HOME\code\ami-inclusive-ai-education
```

**macOS (Terminal)**
```bash
cd ~/code/ami-inclusive-ai-education
```

If Windows says `Cannot find path ... because it does not exist`, or macOS says `cd: no such file or directory`, you cloned the project somewhere else in [Module 1, Step 1.6](01-getting-started.md#step-16--get-the-code). `cd` into that folder instead.

Check that you're in the right repository:

**Windows (PowerShell) and macOS (Terminal)**
```bash
git remote -v
```

You should see exactly two lines, both named `origin` and both pointing at the team repository:
```text
origin  https://github.com/DavidBatoDev/ami-inclusive-ai-education.git (fetch)
origin  https://github.com/DavidBatoDev/ami-inclusive-ai-education.git (push)
```

`fatal: not a git repository` means you're in the wrong folder. Any other remote name (such as `fork` or `upstream`), or `origin` pointing at your own account, means the GitHub CLI made a fork at some point: fix that first with the matching row in [Troubleshooting](#troubleshooting).

3. Check that you have no uncommitted work in progress.

**Windows (PowerShell) and macOS (Terminal)**
```bash
git status
```

You should see (the branch name may differ):
```text
On branch main
Your branch is up to date with 'origin/main'.

nothing to commit, working tree clean
```

If you deployed to Vercel and linked Supabase in Module 2, you'll most likely see two extra entries instead. They are expected:
```text
On branch main
Your branch is up to date with 'origin/main'.

Changes not staged for commit:
  (use "git add <file>..." to update what will be committed)
  (use "git restore <file>..." to discard changes in working directory)
        modified:   .gitignore

Untracked files:
  (use "git add <file>..." to include in what will be committed)
        supabase/.gitignore

no changes added to commit (use "git add" and/or "git commit -a")
```

- `modified: .gitignore` comes from `vercel link`, which added a `.vercel` line to it. Check with `git diff .gitignore`: the added lines (starting with `+`) should hold only `.vercel`, possibly with an empty `+` line before it. Anything else added there is not from Module 2; ask the team lead.
- `supabase/.gitignore` (untracked) comes from `npx supabase@3 link`. It hides your link file.

These two are your **Module 2 leftovers**. They belong to your computer only: never stage or commit them. They stay where they are when you switch branches, and that's fine. This module calls them "the Module 2 leftovers" from now on, and every `git status` you see may include them. To make them disappear from `git status` for good, see the box below.

<details>
<summary>Optional: hide the Module 2 leftovers from git status</summary>

Git has a private ignore list inside your clone, `.git/info/exclude`. It works like `.gitignore` but is never committed, so it only affects your computer. Move the two entries there, then put the shared `.gitignore` back the way it is on GitHub.

**Windows (PowerShell)**
```powershell
Add-Content -Path .git\info\exclude -Value ".vercel"
Add-Content -Path .git\info\exclude -Value "supabase/.gitignore"
git restore .gitignore
git status
```

**macOS (Terminal)**
```bash
echo ".vercel" >> .git/info/exclude
echo "supabase/.gitignore" >> .git/info/exclude
git restore .gitignore
git status
```

You should see `nothing to commit, working tree clean`. Your `.vercel` folder and Supabase link still work as before; Git just stops listing them. If you run `vercel link` again later, it may add the `.vercel` line to `.gitignore` again; run `git restore .gitignore` once more. <!-- verify: whether vercel link / vercel deploy re-adds .vercel to .gitignore when .vercel is already ignored through .git/info/exclude -->

</details>

<!-- screenshot: img/5-01-terminal-git-status-leftovers.png | tool: terminal | shows: git status on main with "modified: .gitignore" and untracked "supabase/.gitignore" | highlight: the two leftover lines, "Your branch is up to date with 'origin/main'." -->

Anything **else** listed under `Changes not staged for commit` or `Untracked files` is work in progress. Finish it on its branch first (Steps 5.4 to 5.6), or ask yourself whether you still need it. If you see `Your branch is ahead of 'origin/main'` while on `main`, you committed on `main` by accident: stop and follow [Committed on main by accident](#committed-on-main-by-accident-not-pushed-yet) before you pull.

4. Switch to `main` and download the latest version. Run these as two separate lines (Windows PowerShell 5.1 doesn't accept `&&`).

**Windows (PowerShell) and macOS (Terminal)**
```bash
git switch main
git pull origin main
```

You should see either this, when nothing new was merged since your last pull:
```text
Already on 'main'
Your branch is up to date with 'origin/main'.
From https://github.com/DavidBatoDev/ami-inclusive-ai-education
 * branch            main       -> FETCH_HEAD
Already up to date.
```

or this, when you were on another branch and there are new commits (the file list and numbers will differ):
```text
Switched to branch 'main'
Your branch is up to date with 'origin/main'.
remote: Enumerating objects: 9, done.
...
From https://github.com/DavidBatoDev/ami-inclusive-ai-education
 * branch            main       -> FETCH_HEAD
   1a2b3c4..5d6e7f8  main       -> origin/main
Updating 1a2b3c4..5d6e7f8
Fast-forward
 docs/onboarding/README.md                     |  1 +
 package-lock.json                             | 24 ++++++------
 package.json                                  |  2 +-
 supabase/migrations/0012_example.sql          | 18 +++++++++
 4 files changed, 33 insertions(+), 12 deletions(-)
 create mode 100644 supabase/migrations/0012_example.sql
```

If you have the Module 2 leftovers, `git switch` also prints a line `M       .gitignore` before `Your branch is up to date`. That just reminds you the file is modified on your computer.

What the words mean:
- **`Already up to date.`** Your `main` already matches GitHub's `main`. Nothing to do.
- **`Fast-forward`** Git moved your `main` forward to GitHub's newest commit. This is the normal, healthy result.
- **`create mode 100644 <path>`** A file that is new in this pull.
- **`Your branch is up to date with 'origin/main'`** (printed by `git switch`) only compares with the last time you downloaded. It doesn't check GitHub. That's why you always run `git pull` too.

If the pull stops with `error: Your local changes to the following files would be overwritten by merge`, see [Troubleshooting](#troubleshooting). Nothing was changed; Git refused before touching anything.

5. Read the file list from the pull and catch up where needed. Your computer and your Supabase project don't update themselves. (Missed the list because it scrolled away? Right after a pull that printed `Fast-forward`, run `git diff --stat ORIG_HEAD HEAD` to see it again.)

| If the pull changed... | Run this | Why |
|---|---|---|
| `package.json` or `package-lock.json` | `npm install` | New or updated libraries for the dashboard |
| `demo-saas/package.json` or `demo-saas/package-lock.json` | `npm --prefix demo-saas install` | Ledgerly has its own libraries |
| a new file in `supabase/migrations/` | `npx supabase@3 db push --remote --dry-run` to preview, then `npx supabase@3 db push --remote` | Adds the new tables or columns to **your own** Supabase project, the one you linked in Module 2 ([Step 2.5](02-supabase-vercel-mcp.md#step-25--create-the-database-tables)) |
| anything in `supabase/functions/` | `npx supabase@3 functions deploy --use-api --no-verify-jwt` | Puts the new server code on **your own** project ([Module 2, Step 2.6](02-supabase-vercel-mcp.md#step-26--deploy-the-edge-functions)) |
| `.env.example` | Compare with your `.env` | A new setting may need a value |
| `demo-saas/index.html` | Usually nothing | Your copy is skipped ([Module 3, Step 3.7](03-run-the-app.md#step-37--see-ami-inside-ledgerly)), so Git keeps your snippet. If the pull refuses because of this file, see [Troubleshooting](#troubleshooting) |
| `widget/src/` | Usually nothing | Whoever changes the widget also commits the rebuilt `public/widget/ami.js`, so it arrives in the same pull (see [Step 5.5](#step-55--commit-your-changes)) |

If `npm run dev` was running, stop it (Ctrl+C) and start it again after any of these ([Module 3, Step 3.2](03-run-the-app.md#step-32--start-everything-with-npm-run-dev)).

> [!WARNING]
> Before any `npx supabase@3 db push --remote` or `functions deploy`, make sure the project the CLI is linked to is **yours**. The dry run's **Target** line names the project it will change (as in Module 2); if it ever shows a ref that isn't yours, stop. Never link or push to the team lead's project. Pull requests never need a database change on anyone else's project: each teammate applies new migrations to their own.

> [!TIP]
> **Ask Claude:** "I just ran `git pull origin main`. Look at what changed in that pull (`git diff --stat ORIG_HEAD HEAD`) and tell me whether I need to run `npm install`, `npm --prefix demo-saas install`, push new migrations to my own Supabase project, or redeploy Edge Functions. Only tell me; don't run anything that changes files or my Supabase project."

**Check it worked:** `git status` says `On branch main` and `Your branch is up to date with 'origin/main'`, and lists nothing except, possibly, the two Module 2 leftovers.

## Step 5.3 — Create a branch

A branch keeps your work separate from `main` until it's reviewed. One branch holds one change: a fix, a feature, a doc update. Small branches are easier to review and cause fewer conflicts.

Name branches `type/short-description`: lowercase, words joined with hyphens, no spaces. The type is the same word you'll use in your commit message ([Step 5.5](#step-55--commit-your-changes)).

| Example branch name | For |
|---|---|
| `feat/widget-voice-hint` | A new feature in the widget |
| `fix/api-guide-steps` | A bug fix in the Edge Functions |
| `docs/onboarded-<your-github-username>` | Your practice PR: a documentation change |
| `style/web-empty-states` | A visual change in the dashboard |
| `chore/update-vite` | Tooling or housekeeping |

1. Make sure you did [Step 5.2](#step-52--start-every-work-session-up-to-date) just now, so you branch from the newest `main`.
2. Create the branch and switch to it in one command. Replace `<your-github-username>` with your GitHub username, without the angle brackets.

**Windows (PowerShell) and macOS (Terminal)**
```bash
git switch -c docs/onboarded-<your-github-username>
```

You should see:
```text
Switched to a new branch 'docs/onboarded-<your-github-username>'
```

3. Check which branch you're on.

**Windows (PowerShell) and macOS (Terminal)**
```bash
git branch
git status
```

You should see (the `*` marks the branch you're on):
```text
* docs/onboarded-<your-github-username>
  main
On branch docs/onboarded-<your-github-username>
nothing to commit, working tree clean
```

If you have the Module 2 leftovers, `git status` lists them here too instead of `working tree clean`. That's expected. Notice there's no `Your branch is up to date with ...` line yet: the branch exists only on your computer until you push it in [Step 5.6](#step-56--push-your-branch-to-github).

VS Code also shows the current branch name in the bottom-left corner of the window. Glance at it before you start editing. Clicking it opens a list of branches to switch to, which does the same as `git switch`.

<!-- screenshot: img/5-02-vscode-branch-indicator.png | tool: desktop | shows: VS Code window with the new branch checked out | highlight: the branch name "docs/onboarded-<your-github-username>" in the bottom-left status bar -->

To go back to a branch that already exists, leave out `-c`: `git switch main` or `git switch <branch-name>`.

If Windows PowerShell answers `The '<' operator is reserved for future use.`, or macOS answers `parse error near`, you pasted the command with the placeholder still in it. Replace `<your-github-username>`, angle brackets included, with your username, for example `git switch -c docs/onboarded-octocat`.

> [!WARNING]
> Uncommitted changes travel with you when you switch branches. If you edit files on `main` by mistake, don't panic: run `git switch -c <branch-name>` right away and your edits move onto the new branch. Just don't commit while `git status` says `On branch main`.

## Step 5.4 — Make and check your changes

Now you edit files. Before you save anything into Git, you look at exactly what changed. This is where you catch stray files, debug leftovers and, most importantly, secrets.

1. Open the file in VS Code. For the practice change:

**Windows (PowerShell) and macOS (Terminal)**
```bash
code docs/onboarding/README.md
```

2. Scroll to the **Onboarded** section at the bottom. Click at the end of the last name in the list, press **Enter**, and type your username in the same format as the lines above it (a hyphen, a space, then the name):

```markdown
- <your-github-username>
```

Don't add any empty lines. Starting from the end of the last name (rather than typing on the empty line below it) keeps the file ending the way it did before. If `git diff` in sub-step 5 shows `\ No newline at end of file`, you typed on that empty last line: it's harmless, but you can put the cursor at the end of your name and press **Enter** once to tidy it.

3. Save the file: Ctrl+S (Windows) or Cmd+S (macOS). A dot on the editor tab means "not saved yet". Git can't see unsaved changes.
4. Ask Git what changed.

**Windows (PowerShell) and macOS (Terminal)**
```bash
git status
```

You should see (plus the Module 2 leftovers, if you have them):
```text
On branch docs/onboarded-<your-github-username>
Changes not staged for commit:
  (use "git add <file>..." to update what will be committed)
  (use "git restore <file>..." to discard changes in working directory)
        modified:   docs/onboarding/README.md

no changes added to commit (use "git add" and/or "git commit -a")
```

`git status` still says `nothing to commit`? The file isn't saved, or you edited a different copy. Check the VS Code tab has no dot, and that the window title shows `ami-inclusive-ai-education`.

How to read `git status`:

| Section | Meaning |
|---|---|
| `Changes not staged for commit` / `modified:` | A file Git already tracks, changed since the last commit. Not yet chosen for the next commit. |
| `Untracked files` | A brand-new file Git has never seen. It won't be committed unless you add it. |
| `Changes to be committed` | Files you've **staged** with `git add`. These go into the next commit. |
| `nothing to commit, working tree clean` | No changes at all since the last commit. |

5. See the exact lines that changed.

**Windows (PowerShell) and macOS (Terminal)**
```bash
git diff
```

You should see something like this (the numbers after `@@` and `index` will differ, and the list may already hold more names):
```text
diff --git a/docs/onboarding/README.md b/docs/onboarding/README.md
index 1a2b3c4..5d6e7f8 100644
--- a/docs/onboarding/README.md
+++ b/docs/onboarding/README.md
@@ -73,3 +73,4 @@ For how the parts fit together, read [docs/architecture.md](../architecture.md) after Module 3.
 Your practice pull request in [Module 5](05-contributing.md) adds your GitHub username to this list. Add yours at the bottom, keeping one name per line.

 - DavidBatoDev
+- <your-github-username>
```

Lines starting with `+` were added, lines starting with `-` were removed. The rest is context. For the practice change you should see exactly one `+` line and no `-` line. If you see a `-` line and a `+` line for the **same** name, you changed an existing line by accident: undo with Ctrl+Z / Cmd+Z in VS Code and save again.

> [!NOTE]
> If the output fills the screen and the last line shows `:` or `(END)`, Git opened a scrolling viewer. Use the arrow keys to scroll and press `q` to get back to the prompt. On Windows you may also see `warning: in the working copy of '...', LF will be replaced by CRLF the next time Git touches it`. That's normal and harmless.

6. Optional: look at the same information in VS Code. Click the **Source Control** icon in the left bar, or press Ctrl+Shift+G (Windows and macOS). Changed files appear under **Changes** with a letter: **M** = modified, **U** = untracked (new), **D** = deleted. Click a file to see a side-by-side view of what changed.

Don't use the **Commit** button or the **+** (stage) icons in that view for now. This module does the commit in the terminal so you see every step; the buttons do the same things once you're comfortable.

<!-- screenshot: img/5-03-vscode-source-control.png | tool: desktop | shows: VS Code Source Control view with docs/onboarding/README.md under Changes and the side-by-side diff open | highlight: the Source Control icon in the left bar, the "M" letter next to the file -->

**Files that must never go into a commit:**

| File or folder | Why it might show up | What to do |
|---|---|---|
| `.env` | It holds your settings. It's listed in `.gitignore`, so normally Git hides it. | If it ever appears in `git status`, **stop** and tell the team lead. Don't commit. |
| `demo-saas/index.html` with your own Ami snippet | You pasted your snippet in Module 3. `--skip-worktree` normally hides it | Leave it out. Never commit your snippet over the team's |
| `.gitignore` shown as `modified` | Module 2 leftover: `vercel link` added a `.vercel` line to it | Leave it out of your commit unless the team lead asks for it |
| `supabase/.gitignore` (untracked) | Module 2 leftover: created by `npx supabase@3 link`. It hides `supabase/.link.json` | Leave it out |
| `supabase/.temp/`, `supabase/.link.json` | Created by the Supabase CLI. Normally hidden by `.gitignore` rules | If one ever shows up, leave it out |
| `.vercel/` | Created by `vercel link`. Normally hidden by the `.vercel` line | Leave it out |
| `.DS_Store` (macOS) | Finder creates these in folders you open. The repo's `.gitignore` doesn't list it | Leave it out |
| `.claude/settings.local.json` | Your personal Claude Code permissions. Already in `.gitignore` | Leave it out if it ever shows up |
| Screenshots, notes, test files you made | You saved them in the project folder | Move them out of the folder, or leave them out |

To double-check that Git ignores your `.env` file:

**Windows (PowerShell) and macOS (Terminal)**
```bash
git check-ignore -v .env
```

You should see the `.gitignore` rule that hides it (the line number may differ):
```text
.gitignore:1:.env       .env
```

If a file is missing from that output, it is **not** ignored. Don't commit, and ask the team lead. (The command checks the rules, so it gives the same answer whether or not the file exists yet.)

> [!TIP]
> **Ask Claude:** "Explain my `git status` and `git diff` in plain words. Tell me which changed files belong to my change and which ones I should leave out of the commit, and why. Don't stage, commit or edit anything."

## Step 5.5 — Commit your changes

A commit has two parts: choosing which changes go in (**staging**, with `git add`), and saving them with a message (`git commit`). Staging lets you commit only the files that belong to this change, even when other files are also modified.

1. Stage the file by name. Naming the files is the safe habit: only what you list goes in.

**Windows (PowerShell) and macOS (Terminal)**
```bash
git add docs/onboarding/README.md
git status
```

You should see the file move to `Changes to be committed`:
```text
On branch docs/onboarded-<your-github-username>
Changes to be committed:
  (use "git restore --staged <file>..." to unstage)
        modified:   docs/onboarding/README.md
```

If you have the Module 2 leftovers, they stay below, under `Changes not staged for commit` and `Untracked files`. That's correct: only what's under `Changes to be committed` goes into the commit.

> [!WARNING]
> `git add .`, `git add -A` and `git commit -a` stage **everything** that changed, including the Module 2 leftovers and stray files from the table in Step 5.4. Don't use them while you're learning; name your files instead. Staged something by mistake? `git restore --staged <file>` takes it back out without losing your edits.

To check exactly what will be committed, run `git diff --staged`. It shows only staged changes. For the practice change it shows the same single `+` line as before.

2. Write the commit message in the team's style: `type(scope): summary`. Replace `<your-github-username>` with your username before you press Enter. The quotes protect the placeholder from the shell, so a forgotten placeholder would end up in the message as-is.

**Windows (PowerShell) and macOS (Terminal)**
```bash
git commit -m "docs: add <your-github-username> to the onboarded list"
```

You should see:
```text
[docs/onboarded-<your-github-username> 9a8b7c6] docs: add <your-github-username> to the onboarded list
 1 file changed, 1 insertion(+)
```

3. Check that the commit is there.

**Windows (PowerShell) and macOS (Terminal)**
```bash
git log --oneline -3
```

You should see your commit on top, with the latest `main` commits below it (your commit ids and the messages below yours will differ):
```text
9a8b7c6 (HEAD -> docs/onboarded-<your-github-username>) docs: add <your-github-username> to the onboarded list
5d6e7f8 (origin/main, origin/HEAD, main) feat(widget): hold Ctrl+Space to talk to Ami
1a2b3c4 feat(widget): walk guide plans locally without a server round trip per step
```

### The commit message style

Every message in this repository's history follows the same pattern, so `git log` reads like a changelog:

```text
type(scope): summary
```

- **type**: what kind of change (table below).
- **scope** (optional): which part of the project. Leave it out, with its brackets, for repo-wide changes, as in `docs: demo SaaS`.
- **summary**: what the change does, starting with a lowercase verb in the imperative ("add", "fix", "show", not "added" or "fixes"), with no period at the end. Names keep their capitals (Ami, Ledgerly). Aim for under about 72 characters.

| Type | Use it for | Real example from this repo |
|---|---|---|
| `feat` | A new feature or new behaviour | `feat(widget): hold Ctrl+Space to talk to Ami` |
| `fix` | A bug fix | `fix(api): offer only pointing tools in guide sessions so Ami points at links instead of failing` |
| `docs` | Documentation only | `docs(brand): tidy skill wording` |
| `style` | Look and feel: layout, colours, type, no change in behaviour | `style(brand): update type scale, display font and color tokens` |
| `chore` | Tooling, config, scripts, housekeeping | `chore: run dashboard and demo together with npm run dev` |
| `build` | Build setup or built files | `build(widget): publish ami.js with the dashboard` |
| `perf` | Speed improvements | `perf(db): index foreign keys` |

| Scope | Part of the project |
|---|---|
| `web` | Dashboard screens (`src/web/`) |
| `ui` | Shared components (`src/components/ui/`) |
| `brand` | Brand tokens, assets and guide (`src/brand/`, `docs/brand/`, the `ami-brand` skill) |
| `widget` | The website widget (`widget/`, `public/widget/ami.js`) |
| `api` | Edge Functions (`supabase/functions/`) |
| `knowledge` | Knowledge upload and extraction |
| `db` | Database migrations (`supabase/migrations/`) |
| `demo-saas` | Ledgerly (`demo-saas/`). Older commits use `demo` for the same thing |

Not sure which type or scope fits? Look at how similar changes were described: `git log --oneline -20 -- <folder>` lists the last 20 commits that touched that folder, for example `git log --oneline -20 -- widget`.

> [!NOTE]
> **Changing the widget?** The widget's source is in `widget/src/`, but Ledgerly and the dashboard load the built file `public/widget/ami.js`. Whenever you change `widget/src/`, run `npm run build:widget` and commit the rebuilt `public/widget/ami.js` in the same commit, as every widget commit since `build(widget): publish ami.js with the dashboard` does. Only do this when you changed the widget; otherwise leave `public/widget/ami.js` alone.

> [!TIP]
> **Ask Claude:** "Look at my staged changes (`git diff --staged`) and the last 20 commit messages (`git log --oneline -20`). Suggest a commit message in this repo's `type(scope): summary` style and explain why you chose that type and scope. Only suggest it; don't commit."

<details>
<summary>A strange full-screen editor opened when I committed</summary>

If you run `git commit` without `-m "..."`, Git opens an editor so you can type the message. With the setup from [Module 1, Step 1.4](01-getting-started.md#step-14--tell-git-who-you-are), that's a VS Code tab named `COMMIT_EDITMSG`. Type the message on the first line, save, and close the tab; the terminal continues. If instead the terminal itself turned into a full-screen editor with `~` lines down the left side, that's Vim. Press Esc, type `:q!` and press Enter to leave without committing, then run the commit again with `-m "..."`. To make VS Code the editor from now on, run `git config --global core.editor "code --wait"`.

</details>

## Step 5.6 — Push your branch to GitHub

Your commit exists only on your computer so far. Pushing uploads the branch to GitHub so the team lead can see it.

1. Push the branch the first time with `-u`, which links your local branch to the one on GitHub. After that, a plain `git push` is enough.

**Windows (PowerShell) and macOS (Terminal)**
```bash
git push -u origin docs/onboarded-<your-github-username>
```

You should see (numbers will differ):
```text
Enumerating objects: 9, done.
Counting objects: 100% (9/9), done.
Delta compression using up to 8 threads
Compressing objects: 100% (4/4), done.
Writing objects: 100% (5/5), 512 bytes | 512.00 KiB/s, done.
Total 5 (delta 3), reused 0 (delta 0), pack-reused 0
remote: Resolving deltas: 100% (3/3), completed with 3 local objects.
remote:
remote: Create a pull request for 'docs/onboarded-<your-github-username>' on GitHub by visiting:
remote:      https://github.com/DavidBatoDev/ami-inclusive-ai-education/pull/new/docs/onboarded-<your-github-username>
remote:
To https://github.com/DavidBatoDev/ami-inclusive-ai-education.git
 * [new branch]      docs/onboarded-<your-github-username> -> docs/onboarded-<your-github-username>
branch 'docs/onboarded-<your-github-username>' set up to track 'origin/docs/onboarded-<your-github-username>'.
```

The line `* [new branch]` means GitHub now has your branch. The `pull/new/...` address is a shortcut to open a pull request for it; you'll use it in [Step 5.7](#step-57--open-a-pull-request), Option C.

<!-- screenshot: img/5-04-terminal-git-push-new-branch.png | tool: terminal | shows: output of the first git push -u origin for the practice branch | highlight: the "remote: Create a pull request for ..." address, the "* [new branch]" line, "set up to track" -->

If a browser window opens asking you to sign in to GitHub, that's Git's credential manager (mostly on Windows). Sign in with your GitHub account and the push continues. If instead the terminal asks `Username for 'https://github.com':`, press Ctrl+C, run `gh auth setup-git` once, and push again. GitHub doesn't accept account passwords in the terminal.

If the push fails with `Permission to DavidBatoDev/ami-inclusive-ai-education.git denied` or `error: 403`, you haven't accepted the repository invitation yet. See [Troubleshooting](#troubleshooting).

2. Check it worked.

**Windows (PowerShell) and macOS (Terminal)**
```bash
git status
```

You should see (plus the Module 2 leftovers, if you have them):
```text
On branch docs/onboarded-<your-github-username>
Your branch is up to date with 'origin/docs/onboarded-<your-github-username>'.

nothing to commit, working tree clean
```

`Your branch is up to date with 'origin/...'` is new: your branch is now linked to its copy on GitHub. On GitHub, the repository page lists your branch under the branch drop-down (it shows **main** by default). From the terminal, `git branch -r` lists the branches GitHub has; yours is `origin/docs/onboarded-<your-github-username>`.

From now on, every time you commit more on this branch, run `git push` to upload it.

> [!WARNING]
> Never run `git push origin main`, and never add `--force` or `-f` to a push. If Git rejects a push, read [Troubleshooting](#troubleshooting) instead of forcing it. A force-push can erase other people's work.

## Step 5.7 — Open a pull request

The pull request is where review happens. It shows your changes, lets the team lead comment on specific lines, and has the button that merges into `main`. Pick **one** of the three ways below. The result is the same.

### Option A: `gh pr create`, step by step (recommended the first time)

1. Optional, once per computer: make the GitHub CLI open VS Code when you write the PR description. Without this it uses Notepad on Windows and `nano` (a text editor that runs inside the terminal) on macOS. The GitHub CLI has its own editor setting; it doesn't use the Git editor you set in Module 1.

**Windows (PowerShell) and macOS (Terminal)**
```bash
gh config set editor "code --wait"
gh config get editor
```

You should see `code --wait` printed by the second line.

2. Make sure you're on your branch and it's pushed: `git status` should say `Your branch is up to date with 'origin/docs/onboarded-<your-github-username>'`. Then start the pull request.

**Windows (PowerShell) and macOS (Terminal)**
```bash
gh pr create
```

3. Answer the prompts. Use the arrow keys to move and Enter to choose.
   - **Title (required):** when the branch has exactly one commit, gh suggests that commit's message, shown in brackets after the question. Check it follows `type(scope): summary` and press Enter to accept it, or type a whole new title and press Enter. Reviewers see this title first, and after a squash merge it usually becomes the commit message on `main` ([Step 5.10](#step-510--merge-and-clean-up)), so it matters.
   - **Body:** the prompt reads `? Body [(e) to launch code --wait, enter to skip]` (or `notepad` / `nano`). Press `e` to open the editor, paste the description template from below, fill it in, save, and close the tab (or Notepad). Back in the terminal, the prompt continues by itself. If `nano` opened inside the terminal on macOS, save with Ctrl+O then Enter, and leave with Ctrl+X.
   - **What's next?** choose **Submit**. Choose **Submit as draft** instead if the work isn't ready for review yet. (**Continue in browser** opens the same form on GitHub, and **Add metadata** lets you pick reviewers in the terminal.)

You should see:
```text
Creating pull request for docs/onboarded-<your-github-username> into main in DavidBatoDev/ami-inclusive-ai-education

? Title (required) docs: add <your-github-username> to the onboarded list
? Body <Received>
? What's next? Submit
https://github.com/DavidBatoDev/ami-inclusive-ai-education/pull/<number>
```
<!-- verify: exact rendering of the answered Body line ("<Received>") in the current gh release -->

The last line is your pull request's address. `<number>` is the PR number GitHub gave it.

If gh first prints `Warning: 2 uncommitted changes`, it's counting the Module 2 leftovers. The pull request only contains your commits, so that's fine. A bigger number than you expect means you have unsaved or uncommitted work: cancel with Ctrl+C and check `git status`.

<!-- screenshot: img/5-05-terminal-gh-pr-create.png | tool: terminal | shows: an interactive gh pr create run for the practice branch | highlight: the "Title (required)" line with the suggested title, the "Body [(e) to launch ...]" line, the "What's next?" menu with Submit selected -->

> [!IMPORTANT]
> If gh asks `Where should we push the '<branch-name>' branch?`, choose **Cancel**, especially if it offers **Create a fork**. It means either the branch isn't pushed yet (do [Step 5.6](#step-56--push-your-branch-to-github) first, then run `gh pr create` again) or you haven't accepted the repository invitation (see [Troubleshooting](#troubleshooting)).

### Option B: `gh pr create` in one line

Good once you know the routine. This also requests the review in the same command.

**Windows (PowerShell) and macOS (Terminal)**
```bash
gh pr create --title "docs: add <your-github-username> to the onboarded list" --body "Adds my GitHub username to the Onboarded list (Module 5 practice PR)." --reviewer DavidBatoDev
```

`DavidBatoDev` is the team lead's GitHub username, the same name you see in the repository address. Keep the quotes exactly as shown: in both PowerShell and zsh, the double quotes keep the title and body together as one value each.

You should see:
```text
Creating pull request for docs/onboarded-<your-github-username> into main in DavidBatoDev/ami-inclusive-ai-education

https://github.com/DavidBatoDev/ami-inclusive-ai-education/pull/<number>
```

For a longer description, write it in a file outside the project folder and pass `--body-file <path-to-file>` instead of `--body "..."`. Or run `gh pr create --web` to fill in the form in your browser (Option C).

### Option C: the GitHub website

1. Open https://github.com/DavidBatoDev/ami-inclusive-ai-education in your browser, signed in to GitHub. For a while after a push, a yellow banner at the top says your branch had recent pushes. (Shortcut: paste the `pull/new/...` address from your push output into the browser; it opens the form in sub-step 3 directly.)
2. Click **Compare & pull request**. No banner? Open the **Pull requests** tab, click **New pull request**, and choose your branch in the **compare:** drop-down.
3. Check the bar at the top reads **base: main** ← **compare: docs/onboarded-<your-github-username>**, and that it says **Able to merge**. If **base** shows anything other than `main`, change it.
4. Type the title and paste the description template into the big text box.
5. In the right sidebar, click **Reviewers** (or the gear icon next to it) and choose the team lead.
6. Click **Create pull request**. (For work that isn't ready, click the arrow next to it, choose **Create draft pull request**, then click **Draft pull request**.)

<!-- screenshot: img/5-06-github-compare-pull-request.png | tool: web | shows: repository home page right after pushing a branch | highlight: the yellow banner with the "Compare & pull request" button -->

<!-- screenshot: img/5-07-github-open-pull-request-form.png | tool: web | shows: the "Open a pull request" form | highlight: "base: main" and "compare:" selectors, "Able to merge", the Reviewers heading in the sidebar, the "Create pull request" button -->

### The description template

Use this for every PR. Delete the parts that don't apply.

```markdown
## What
One or two sentences: what this PR changes.

## Why
The problem it solves, or the task it belongs to.

## How to test
1. `gh pr checkout <number>`, then `npm run dev`
2. Open http://localhost:3917 (dashboard) or http://localhost:5500 (Ledgerly) and go to ...
3. You should see ...

Needs after pulling: none / `npm install` / new migration / Edge Function redeploy

## Screenshots
Before and after images, for anything that changes on screen.
```

> [!WARNING]
> PRs on this repository are public. Never put keys, `.env` contents, passwords or your Supabase project ref in a PR title, description, comment or screenshot. Crop screenshots so no key or email address shows.

### Ask for a review and keep an eye on it

1. If you didn't add a reviewer yet (Option A), request the team lead now. Run it while you're on your branch; gh finds the PR for the current branch.

**Windows (PowerShell) and macOS (Terminal)**
```bash
gh pr edit --add-reviewer DavidBatoDev
```

You should see your PR's address printed. Then check the PR.

**Windows (PowerShell) and macOS (Terminal)**
```bash
gh pr view
```

You should see the title, `Open`, the branch, and a line like:
```text
Reviewers: DavidBatoDev (Requested)
```

If the output fills the screen and ends with `:`, press `q` to get back to the prompt.

2. Other useful checks:
   - `gh pr status` lists your open PRs and the PR for your current branch.
   - `gh pr view --web` opens the PR in your browser.
3. Post the PR link in the team chat so the team lead knows it's waiting.

> [!NOTE]
> You may see checks or a comment from Vercel on your PR. That's the team lead's Vercel project building a preview of your branch. Preview links on the team lead's projects are protected by a Vercel login, so you may not be able to open them; that's expected. You don't need to do anything with them unless the team lead asks. To try your change yourself, run it locally ([Module 3](03-run-the-app.md)). <!-- verify: whether Vercel builds previews / comments on PRs from collaborators' branches on the lead's projects (research: likely yes for a public personal repo; previews sit behind Vercel Authentication) -->

**Check it worked:** the PR page on GitHub shows a green **Open** badge, your one commit under **Commits**, your one-line change under **Files changed**, and the team lead under **Reviewers**.

## Step 5.8 — Update your pull request after review

Reviews are normal and useful, not a test. The team lead may approve straight away, leave comments, or ask for changes. You fix things **on the same branch**, and the PR updates by itself. Don't open a new PR.

1. Read the review. You'll get a GitHub notification and usually an email.
   - On GitHub, the **Conversation** tab shows the overall verdict: **Approved**, **Changes requested**, or just comments.
   - The **Files changed** tab shows comments attached to specific lines.
   - In the terminal: `gh pr view --comments`.
2. Make sure you're on your branch, then edit and save the files.

**Windows (PowerShell) and macOS (Terminal)**
```bash
git switch docs/onboarded-<your-github-username>
```

3. Check, stage, commit and push, exactly as before.

**Windows (PowerShell) and macOS (Terminal)**
```bash
git status
git diff
git add docs/onboarding/README.md
git commit -m "docs: fix the format of my onboarded entry"
git push
```

The last lines of the push output should show your branch name, like `9a8b7c6..3e4f5a6  docs/onboarded-<your-github-username> -> docs/onboarded-<your-github-username>`. Refresh the PR page: the new commit appears in the timeline and under **Commits**.

4. Reply to each comment on GitHub so the reviewer knows what you did, for example "Fixed in the latest push." Click **Resolve conversation** under a comment once it's dealt with. From the terminal you can leave a general comment with:

**Windows (PowerShell) and macOS (Terminal)**
```bash
gh pr comment --body "Thanks, I pushed the fixes. Ready for another look."
```

5. Ask for another review: in the PR's right sidebar, next to the team lead's name under **Reviewers**, click the circular-arrows icon (**Re-request review**).

<!-- screenshot: img/5-08-github-rerequest-review.png | tool: web | shows: the Reviewers section of a PR sidebar after a review | highlight: the circular-arrows "Re-request review" icon next to the reviewer's name -->

> [!NOTE]
> Small follow-up commits like "fix typo" are fine on a branch. With **Squash and merge** they all become a single commit on `main`, and once a PR has more than one commit GitHub titles that commit with the PR title. That's also why you never need to rewrite commits you already pushed. If the PR title itself needs fixing, run `gh pr edit --title "type(scope): better summary"` or click **Edit** next to the title on GitHub.

> [!TIP]
> **Ask Claude:** "Read the review comments on my pull request with `gh pr view --comments`. For each comment, explain what the reviewer is asking for and propose the change. Show me the plan first and don't edit any files until I say go."

## Step 5.9 — When main moves: bring it into your branch

While your PR waits, teammates merge their own work into `main`. Sometimes you need those changes in your branch: to test against them, or because GitHub says **This branch has conflicts that must be resolved**. You bring them in by **merging** `main` into your branch.

> [!WARNING]
> Always **merge**, never **rebase**, a branch you've already pushed. Rebasing rewrites history and then needs a force-push, which can wipe out commits. If a tool or a website suggests `git rebase` or `git push --force`, say no and use the steps below.

1. Make sure your branch has nothing uncommitted. `git status` must say `On branch <branch-name>` (yours, not `main`) and list nothing except, possibly, the Module 2 leftovers. If it lists your own work, commit it first (Step 5.5).
2. While on **your branch**, pull `main` into it.

**Windows (PowerShell) and macOS (Terminal)**
```bash
git status
git pull origin main
```

One of three things happens.

**a) Nothing new:** `Already up to date.` You're done.

**b) A clean merge.** Git combines the two and creates a "merge commit". Because Module 1 made VS Code Git's editor, VS Code opens a tab named `MERGE_MSG` with a message like `Merge branch 'main' of https://github.com/... into <branch-name>`. Keep the text as it is and close the tab (Ctrl+W / Cmd+W). While the tab is open, the terminal shows `hint: Waiting for your editor to close the file...`. (If the terminal itself turns into a full-screen editor with `~` down the left side, that's Vim: press Esc, type `:wq`, press Enter.) After you close it:

```text
Merge made by the 'ort' strategy.
 src/web/screens/Agents.tsx | 12 +++++++-----
 1 file changed, 7 insertions(+), 5 deletions(-)
```

Then upload the merge: run `git push`. Done.

**c) A conflict.** You and someone else changed the same lines, and Git needs you to decide:

```text
Auto-merging docs/onboarding/README.md
CONFLICT (content): Merge conflict in docs/onboarding/README.md
Automatic merge failed; fix conflicts and then commit the result.
```

Nothing is broken and nothing is lost. Continue below.

### Resolve a merge conflict in VS Code

3. List the conflicted files.

**Windows (PowerShell) and macOS (Terminal)**
```bash
git status
```

You should see (plus the Module 2 leftovers, if you have them):
```text
On branch docs/onboarded-<your-github-username>
Your branch is up to date with 'origin/docs/onboarded-<your-github-username>'.

You have unmerged paths.
  (fix conflicts and run "git commit")
  (use "git merge --abort" to abort the merge)

Unmerged paths:
  (use "git add <file>..." to mark resolution)
        both modified:   docs/onboarding/README.md

no changes added to commit (use "git add" and/or "git commit -a")
```

You may also see a `Changes to be committed:` section listing other files. Those are `main`'s changes that merged cleanly and are waiting for the merge commit. Leave them as they are.

<!-- screenshot: img/5-09-terminal-merge-conflict-status.png | tool: terminal | shows: git pull origin main ending in a CONFLICT, followed by git status | highlight: "CONFLICT (content): Merge conflict in docs/onboarding/README.md", "You have unmerged paths.", "both modified:" -->

4. Open each `both modified` file in VS Code (for the practice PR: `code docs/onboarding/README.md`). In the **Source Control** view they're listed under **Merge Changes**. Inside the file, Git has marked the conflict like this (the long code after `>>>>>>>` is the id of `main`'s newest commit and will differ):

```text
- DavidBatoDev
<<<<<<< HEAD
- <your-github-username>
=======
- a-teammate
>>>>>>> 5d6e7f8a9b0c1d2e3f4a5b6c7d8e9f0a1b2c3d4e
```

   - Between `<<<<<<< HEAD` and `=======` is **your** version (VS Code calls it the **Current Change**).
   - Between `=======` and `>>>>>>>` is the version coming from `main` (the **Incoming Change**).

5. Above the conflict, VS Code shows small clickable links. Pick one:
   - **Accept Current Change**: keep only yours.
   - **Accept Incoming Change**: keep only `main`'s.
   - **Accept Both Changes**: keep both, yours first. For the Onboarded list this is the right choice: both names stay.
   - **Compare Changes**: show the two side by side before you decide.

   If neither version is right on its own, edit the text by hand into what it should be, and delete the three marker lines (`<<<<<<<`, `=======`, `>>>>>>>`).

   VS Code may also show a **Resolve in Merge Editor** button at the bottom right. It opens a three-panel view of the same choice. Either way works; the links above the conflict are the simplest. (If you use the merge editor, its **Complete Merge** button only marks that one file as resolved; you still finish the merge in sub-step 8.)

<!-- screenshot: img/5-10-vscode-merge-conflict.png | tool: desktop | shows: a conflict in docs/onboarding/README.md with the CodeLens row above it | highlight: "Accept Current Change | Accept Incoming Change | Accept Both Changes | Compare Changes" -->

After **Accept Both Changes** on the practice file, the end of the list reads:
```text
- DavidBatoDev
- <your-github-username>
- a-teammate
```

6. Save the file. Search it (Ctrl+F / Cmd+F) for `<<<<<<<`, `=======` and `>>>>>>>`: there must be no matches left.
7. Check the project still builds. For a documentation-only conflict you can skip this, but for any code conflict it's required.

**Windows (PowerShell) and macOS (Terminal)**
```bash
npm run build
npm test
```

`npm run build` should end with a line like `✓ built in 3.21s` and no `error`. `npm test` runs the tests and should report no failed tests. If you see TypeScript errors in a file you just resolved, the merged result isn't right yet: open it again. If the conflict was inside `demo-saas/`, also run `npm --prefix demo-saas run build`, because Ledgerly is built separately. (Windows: if PowerShell says `npm.ps1 cannot be loaded because running scripts is disabled on this system`, run `Set-ExecutionPolicy -Scope CurrentUser -ExecutionPolicy RemoteSigned`, type `Y`, and run the command again. See [Module 1 Troubleshooting](01-getting-started.md#troubleshooting).)

8. Mark the file as resolved, finish the merge, and upload it.

**Windows (PowerShell) and macOS (Terminal)**
```bash
git add docs/onboarding/README.md
git commit --no-edit
git push
```

You should see:
```text
[docs/onboarded-<your-github-username> 7b8c9d0] Merge branch 'main' of https://github.com/DavidBatoDev/ami-inclusive-ai-education into docs/onboarded-<your-github-username>
...
To https://github.com/DavidBatoDev/ami-inclusive-ai-education.git
   9a8b7c6..7b8c9d0  docs/onboarded-<your-github-username> -> docs/onboarded-<your-github-username>
```

**Check it worked:** `git status` says `Your branch is up to date with 'origin/<branch-name>'` and lists nothing except, possibly, the Module 2 leftovers. Refresh the PR page: the conflict warning is gone and a `Merge branch 'main' ...` commit appears in the timeline.

`git commit --no-edit` says `error: Committing is not possible because you have unmerged files`? A conflicted file wasn't added yet. Run `git status`, finish the file listed under `both modified`, `git add` it, and commit again.

> [!TIP]
> **Escape hatch.** Confused halfway through? Run `git merge --abort`. It puts your branch back exactly as it was before `git pull origin main`, and you can try again later or ask for help. It works until you run the final `git commit`.

> [!TIP]
> **Ask Claude:** "I ran `git pull origin main` on my branch and got a merge conflict. Show me the conflicting files, explain what my side and main's side each changed, and propose how to combine them. Don't run `git add`, `git commit` or `git merge --abort` until I say so."

<details>
<summary>Conflicts in package-lock.json, demo-saas/package-lock.json or public/widget/ami.js</summary>

These files are generated by tools, so don't edit their conflict markers by hand. Take `main`'s copy (during this merge, Git calls `main`'s side "theirs"), then let the tool rebuild the file with your changes included.

For the dashboard's lock file:

**Windows (PowerShell) and macOS (Terminal)**
```bash
git checkout --theirs package-lock.json
npm install
git add package-lock.json
```

For Ledgerly's lock file:

**Windows (PowerShell) and macOS (Terminal)**
```bash
git checkout --theirs demo-saas/package-lock.json
npm --prefix demo-saas install
git add demo-saas/package-lock.json
```

For the built widget file (only if your branch changed `widget/src/`):

**Windows (PowerShell) and macOS (Terminal)**
```bash
git checkout --theirs public/widget/ami.js
npm run build:widget
git add public/widget/ami.js
```

Then finish as in step 8: `git commit --no-edit` and `git push`.

</details>

> [!NOTE]
> `gh pr update-branch` does the same merge on GitHub's side instead of your computer. It only works when there's no conflict. Never add `--rebase` to it. Afterwards, run `git pull` on your branch so your computer has the merge commit too; otherwise your next `git push` is rejected (see [Troubleshooting](#troubleshooting)).

## Step 5.10 — Merge and clean up

Merging puts your change on `main`, which **deploys it to the team's live site**. So the rule is simple: a PR is merged only after the team lead has approved it. Usually the team lead merges. If the team lead approves and asks you to merge it yourself, here's how.

1. Open the PR on GitHub (`gh pr view --web`). Check the **Conversation** tab shows the team lead's **Approved** review and no conflict warning.
2. Scroll to the merge box at the bottom of the **Conversation** tab. At the time of writing, the green button says **Merge pull request** by default, which is **not** the one you want. Click the small arrow on its right side and choose **Squash and merge**; the button changes to **Squash and merge**. (If **Squash and merge** is already showing or is the only option, that's fine.)
3. Click **Squash and merge**. GitHub shows an editable box with the commit title it will use, followed by the PR number, like `docs: add <your-github-username> to the onboarded list (#<number>)`. With one commit in the PR, the suggested title is that commit's message; with several, it's the PR title. Make sure it follows `type(scope): summary`, and fix it in the box if it doesn't.
4. Click **Confirm squash and merge**. The PR badge turns purple and says **Merged**.
5. Click **Delete branch** next to the message that the branch can be safely deleted. (If you don't see it, the branch was already deleted for you.)

<!-- screenshot: img/5-11-github-squash-and-merge.png | tool: web | shows: the merge box at the bottom of a PR's Conversation tab with the merge-method menu open | highlight: the arrow next to the green merge button, the "Squash and merge" option -->

<!-- screenshot: img/5-12-github-delete-branch.png | tool: web | shows: a PR right after merging | highlight: the purple "Merged" badge, the "Delete branch" button -->

The terminal alternative, for whoever does the merge, does the same thing, deletes the branch on GitHub and on your computer, and switches you to an up-to-date `main`:

**Windows (PowerShell) and macOS (Terminal)**
```bash
gh pr merge --squash --delete-branch
```

Use it only after approval, and only from your PR's branch. Never run it with `--admin`. If you used it, sub-step 6 is already mostly done: `git branch -D` will say `branch '...' not found`, which is fine.

6. Clean up your computer: go back to `main`, download the merged result, and delete your old branch.

**Windows (PowerShell) and macOS (Terminal)**
```bash
git switch main
git pull origin main
git branch -D docs/onboarded-<your-github-username>
git fetch --prune
```

You should see, among the pull output, your change arriving on `main` (a `Fast-forward` listing `docs/onboarding/README.md`), and then:
```text
Deleted branch docs/onboarded-<your-github-username> (was 7b8c9d0).
```

and from `git fetch --prune`, a line like this (or nothing, if Git already pruned it):
```text
 - [deleted]         (none)     -> origin/docs/onboarded-<your-github-username>
```

Why capital `-D`? A squash merge creates a brand-new commit on `main`, so Git can't tell your branch was merged and refuses a lowercase `-d` with `error: The branch '...' is not fully merged`. That's expected. Use `-D` **only after GitHub shows the PR as Merged**. `git fetch --prune` then removes Git's leftover reference to the deleted branch on GitHub.

7. Check it worked.

**Windows (PowerShell) and macOS (Terminal)**
```bash
git branch
git log --oneline -3
```

You should see only `main` in the branch list, and your squashed commit at the top of the log:
```text
* main
4c5d6e7 (HEAD -> main, origin/main, origin/HEAD) docs: add <your-github-username> to the onboarded list (#<number>)
5d6e7f8 feat(widget): hold Ctrl+Space to talk to Ami
...
```

Your next change starts again at [Step 5.2](#step-52--start-every-work-session-up-to-date) with a new branch. Don't reuse a merged branch.

## Step 5.11 — Let Claude Code handle git, safely

Claude Code can do this whole routine for you: create the branch, write the commit message in the team's style, push, and open the PR with `gh`. That's a big time saver, as long as you stay in control of the steps that leave your computer.

### Before you start: Manual mode

1. Open a terminal in the project folder (as in [Step 5.2](#step-52--start-every-work-session-up-to-date)) and start Claude Code with `claude`.
2. Look at the status line under the prompt box. It should say `⏸ manual mode on`. If it says `⏵⏵ auto mode on` (or another mode), press **Shift+Tab** until it says manual. On Windows, if Shift+Tab does nothing, try **Alt+M**. If you did [Module 1, Step 1.9](01-getting-started.md#step-19--start-in-manual-mode-while-you-learn), Manual is already your default; otherwise quit with `/exit` and start again with `claude --permission-mode default`.
3. Make sure the GitHub CLI is logged in, because Claude opens pull requests with `gh`. Type `!gh auth status` in Claude Code (the `!` runs it yourself, in the terminal version). It should say `Logged in to github.com account <your-github-username>`.

Why it matters: in **auto** mode Claude decides by itself which actions are safe, and pushing to any branch, **including `main`**, counts as allowed. Since `main` deploys production, you want to approve every push yourself.

### What Claude will ask you, and what to answer

| Claude wants to run | Does it ask? | Your answer |
|---|---|---|
| `git status`, `git diff`, `git log`, `git branch` (listing only) | Usually no: these only read | Nothing to do |
| `git switch -c <branch-name>` | Yes | **Yes**, after checking the name isn't `main` |
| `git add <file>` | Yes | **Yes**, after checking the file list has no `.env`, no Module 2 leftovers (`.gitignore`, `supabase/.gitignore`) and no stray files |
| `git add .`, `git add -A`, `git commit -a` | Yes | **No**. Ask Claude to name the files instead |
| `git commit -m "..."` | Yes | **Yes**, after reading the message |
| `git push -u origin <branch-name>` | Yes | **Yes** (option 1) if the branch isn't `main` |
| `gh pr create ...` | Yes | **Yes**, after reading the title and body in the command |
| `gh pr merge ...` | Yes | **No**, unless the team lead approved the PR and asked you to merge it |
| `git push origin main`, anything with `--force` or `-f`, `git rebase`, `git reset --hard`, `git clean`, `git checkout -- .`, `git restore .` | Yes | **No**. Then tell Claude what to do instead |

A permission prompt looks like this (wording and order may differ slightly between versions; on Windows it may say **PowerShell command** instead of **Bash command**):

```text
Bash command

  git push -u origin docs/onboarded-<your-github-username>
  Push the branch to GitHub

This command requires approval

Do you want to proceed?
❯ 1. Yes
  2. Yes, and don't ask again for: git push *
  3. Yes, and switch to auto mode
  4. No

Esc to cancel · Tab to amend
```
<!-- verify: exact line order of a git push permission prompt in the current Claude Code CLI on Windows and macOS (the docs' example shows the same elements for npm test) -->

<!-- screenshot: img/5-13-terminal-claude-git-push-prompt.png | tool: terminal | shows: Claude Code asking to run git push -u origin for the practice branch, with the mode indicator visible | highlight: the command line, "1. Yes", "2. Yes, and don't ask again", the "⏸ manual mode on" status line -->

Read the command line itself, not just Claude's one-line description of it. Option 3 doesn't appear on every prompt. To answer, press the number or move with the arrow keys and press Enter. **Esc** (or **No**) declines, and Claude waits for your instructions.

> [!WARNING]
> For `git push` and `gh pr create`, always choose **1. Yes**. Never choose **Yes, and don't ask again**: it saves a permanent rule in this repo's `.claude/settings.local.json`, and Claude will push without asking from then on, in every future session. Never choose **Yes, and switch to auto mode** in the middle of git work. If you picked one by mistake, type `/permissions` in Claude Code, find the `git push` rule, and remove it. In the VS Code panel, the approval card can also offer to save a rule to the project's shared settings file; never choose that, because it would change the rule for everyone.

### Prompts that work

Copy these into Claude Code and change the parts in angle brackets. Each one gives Claude context, asks it to show you things before acting, and states what it must not do.

Do the whole routine (branch, commit, push, PR):

```text
I've finished my change. First show me git status and git diff and explain what changed.
Then: if I'm on main, create a branch called <branch-name> (my uncommitted changes come
along). Commit only the files that belong to this change, naming each file in git add.
Don't stage .env files, .gitignore or supabase/.gitignore. Use this repo's commit
style (check git log --oneline -20). Push the branch and open a pull request with gh,
with a What / Why / How to test description and DavidBatoDev as reviewer. Show me the
commit message and the PR title and body before you run those commands. Never commit
to main, never push to main, never force-push.
```

Review your work before the PR:

```text
Review my branch against main (git diff main...HEAD) for bugs, leftover debug code,
and anything that must not be committed, such as keys, .env files or the team lead's
Supabase project. List what you find. Don't change any files.
```

Bring in the latest main:

```text
Bring the latest main into my current branch by merging (git pull origin main), not
rebasing. If there are conflicts, stop and explain each one before changing anything.
After I agree on the resolution, run npm run build, then show me what you'll commit.
```

Clean up after a merge:

```text
My PR for <branch-name> shows Merged on GitHub (check with gh pr view <branch-name>).
Switch to main, pull origin main, delete the local branch and prune. Show each command
before you run it.
```

A few more habits:

- **You own what Claude writes.** Read the PR title and description it generated before you submit. After a squash merge, that title (or the single commit's message) becomes the commit on `main`.
- **Check the result yourself.** After Claude says it's done, run `!git status` and `!gh pr view` and compare with [Step 5.7](#step-57--open-a-pull-request): right branch, one PR, the team lead as reviewer, only your files under **Files changed**.
- By default Claude Code adds a `Co-Authored-By: Claude ... <noreply@anthropic.com>` line to the commits it makes and a "Generated with Claude Code" line to the PR descriptions it writes. That's fine to keep; it shows reviewers which parts Claude helped with.
- Type `!git status` in the Claude Code terminal to run a command yourself and let Claude see the output. (This works in the terminal version, not in the VS Code panel.)
- `claude --from-pr <number>` reopens the Claude Code sessions linked to a PR it created, handy when review comments come back days later.

## Step 5.12 — Your first pull request (practice)

Time to do the full loop for real. You'll add your GitHub username to the **Onboarded** list at the bottom of [docs/onboarding/README.md](README.md#onboarded), and get it merged. If you followed along in Steps 5.2 to 5.10, you've already done this: check the **Done when** list below.

Do it by hand the first time. Once it's merged, try your next change with Claude Code using the prompts in [Step 5.11](#step-511--let-claude-code-handle-git-safely).

1. Get the latest `main` ([Step 5.2](#step-52--start-every-work-session-up-to-date)).

**Windows (PowerShell) and macOS (Terminal)**
```bash
git switch main
git pull origin main
```

2. Create your branch ([Step 5.3](#step-53--create-a-branch)).

**Windows (PowerShell) and macOS (Terminal)**
```bash
git switch -c docs/onboarded-<your-github-username>
```

3. Open the file, add `- <your-github-username>` as the last line of the **Onboarded** list, and save ([Step 5.4](#step-54--make-and-check-your-changes)).

**Windows (PowerShell) and macOS (Terminal)**
```bash
code docs/onboarding/README.md
```

4. Check the change: `git status` must list only `docs/onboarding/README.md` (plus the Module 2 leftovers, if you have them), and `git diff` must show exactly one `+` line.

**Windows (PowerShell) and macOS (Terminal)**
```bash
git status
git diff
```

5. Stage and commit ([Step 5.5](#step-55--commit-your-changes)).

**Windows (PowerShell) and macOS (Terminal)**
```bash
git add docs/onboarding/README.md
git commit -m "docs: add <your-github-username> to the onboarded list"
```

6. Push ([Step 5.6](#step-56--push-your-branch-to-github)).

**Windows (PowerShell) and macOS (Terminal)**
```bash
git push -u origin docs/onboarded-<your-github-username>
```

7. Open the PR with the team lead as reviewer ([Step 5.7](#step-57--open-a-pull-request)), then open it in your browser to check it.

**Windows (PowerShell) and macOS (Terminal)**
```bash
gh pr create --title "docs: add <your-github-username> to the onboarded list" --body "Adds my GitHub username to the Onboarded list (Module 5 practice PR)." --reviewer DavidBatoDev
gh pr view --web
```

In every command of this step, `<your-github-username>` must be replaced with your username before you press Enter. On the PR page, **Files changed** should show `1` and a single green line with your name.

8. Post the PR link in the team chat and wait for the review ([Step 5.8](#step-58--update-your-pull-request-after-review)).
9. If a teammate's practice PR was merged first, yours will probably have a conflict at the bottom of the list. That's useful practice: follow [Step 5.9](#step-59--when-main-moves-bring-it-into-your-branch) and choose **Accept Both Changes**.
10. After the team lead approves and the PR is merged, clean up ([Step 5.10](#step-510--merge-and-clean-up)).

**Check it worked:** open https://github.com/DavidBatoDev/ami-inclusive-ai-education/blob/main/docs/onboarding/README.md and scroll to the bottom. Your username is in the **Onboarded** list.

## Step 5.13 — Git cheat sheet and oops recipes

Keep this section open in a browser tab for your first few weeks.

### Cheat sheet

| Command | What it does |
|---|---|
| `git status` | What changed, what's staged, which branch you're on. Run it often. |
| `git diff` | The exact lines changed and not yet staged |
| `git diff --staged` | The exact lines that will go into the next commit |
| `git log --oneline -10` | The last 10 commits, one per line |
| `git switch main` | Go to the `main` branch |
| `git pull origin main` | Download the newest `main` and merge it into the branch you're on |
| `git switch -c <branch-name>` | Create a new branch and switch to it |
| `git switch <branch-name>` | Switch to a branch that already exists |
| `git branch` | List your local branches; `*` marks the current one |
| `git add <file>` | Stage a file for the next commit |
| `git commit -m "type(scope): summary"` | Save the staged changes as a commit |
| `git push -u origin <branch-name>` | First push of a new branch |
| `git push` | Every later push of the same branch |
| `gh pr create` | Open a pull request for the current branch |
| `gh pr view --web` | Open the current branch's PR in the browser |
| `gh pr view --comments` | Read the PR and its review comments in the terminal |
| `gh pr status` | Your open PRs at a glance |
| `git merge --abort` | Cancel a merge that went wrong and go back to before it |
| `git stash` / `git stash pop` | Put uncommitted changes aside for a moment, then bring them back |
| `git branch -D <branch-name>` | Delete a local branch (only after its PR shows Merged) |
| `git fetch --prune` | Forget branches that were deleted on GitHub |
| `git remote -v` | Show which GitHub repository `origin` points at |
| `git diff --stat ORIG_HEAD HEAD` | Right after a pull: which files it changed |
| `git check-ignore -v .env` | Confirm Git ignores your `.env` file |

### Oops recipes

#### Unstage a file

You staged a file you didn't mean to. This only unstages it; your edits stay.

**Windows (PowerShell) and macOS (Terminal)**
```bash
git restore --staged <file>
```

#### Throw away your changes in one file

This puts the file back the way it was in the last commit.

**Windows (PowerShell) and macOS (Terminal)**
```bash
git restore <file>
```

> [!WARNING]
> `git restore <file>` deletes your uncommitted edits in that file for good. There is no undo. If in doubt, copy the file somewhere outside the project first.

#### Fix the last commit message (not pushed yet)

**Windows (PowerShell) and macOS (Terminal)**
```bash
git commit --amend -m "fix(widget): the correct message"
```

Already pushed? Leave the commit alone; changing it would need a force-push. With squash merging, `main` gets one new commit whose title is chosen in the **Squash and merge** box ([Step 5.10](#step-510--merge-and-clean-up)). Fix the PR title with `gh pr edit --title "type(scope): summary"`, and mention the wrong commit message in the PR so whoever merges corrects the title in that box.

#### Add a forgotten file to the last commit (not pushed yet)

**Windows (PowerShell) and macOS (Terminal)**
```bash
git add <file>
git commit --amend --no-edit
```

#### Undo the last commit but keep the changes (not pushed yet)

**Windows (PowerShell) and macOS (Terminal)**
```bash
git reset --soft HEAD~1
```

Your changes go back to being staged, ready to commit again.

#### Committed on main by accident (not pushed yet)

Move the commit to a new branch and put `main` back to match GitHub.

1. Check that nothing is uncommitted: `git status` must say `nothing to commit, working tree clean`, or list only the Module 2 leftovers. (It will also say `Your branch is ahead of 'origin/main' by 1 commit`.)
2. Run these three lines:

**Windows (PowerShell) and macOS (Terminal)**
```bash
git branch <branch-name>
git reset --keep origin/main
git switch <branch-name>
```

The first line creates a new branch that holds your commit. The second moves `main` back to the last version you downloaded from GitHub. The third switches to the new branch.

3. Check: `git log --oneline -3` shows your commit on top. Then `git switch main` and `git status` say `Your branch is up to date with 'origin/main'`. Switch back to your branch and carry on from [Step 5.6](#step-56--push-your-branch-to-github).

#### Pushed to main by accident

Tell the team lead right away: it may already be deploying to the live site. Don't try to undo it yourself, and don't force-push.

#### Pushed a key, password or .env contents

1. **Tell the team lead immediately**, in the team chat: which file, which kind of key, and the commit or PR link. Don't paste the key itself.
2. **Rotate the key**: in the service it came from (Supabase, OpenAI, Anthropic, Vercel...), create a new key, delete or revoke the leaked one, and put the new one in your `.env`.
3. Then remove the value from the file in a normal commit. The team lead decides whether the history needs cleaning.

> [!IMPORTANT]
> Deleting the commit or the file is **not** enough. The repository is public: automated scanners copy leaked keys from GitHub within minutes, and old commits stay reachable in clones and caches. The only fix is to make the leaked key useless by revoking it.

## Done when

- [ ] You start every work session with `git switch main` and `git pull origin main`, and you know when to re-run installs or push migrations to your own Supabase project.
- [ ] Your practice PR, `docs: add <your-github-username> to the onboarded list`, shows **Merged** on GitHub, approved by the team lead.
- [ ] Your username appears in the **Onboarded** list on `main`.
- [ ] On your computer, `git branch` shows only `main`, and `git status` says `up to date with 'origin/main'` and lists nothing except, possibly, the two Module 2 leftovers.
- [ ] You know how to bring `main` into a branch, resolve a conflict in VS Code, and back out with `git merge --abort`.
- [ ] Claude Code shows `⏸ manual mode on`, and `/permissions` lists no allow rule for `git push`.

## Troubleshooting

| Symptom | What to do |
|---|---|
| `! [rejected] ... (fetch first)` or `(non-fast-forward)` when pushing | GitHub has commits on your branch that you don't have (for example, someone clicked **Update branch** or fixed a conflict on the website). Run `git pull`, then `git push`. Never add `--force`. |
| `fatal: Need to specify how to reconcile divergent branches.` | Run `git config --global pull.rebase false` once ([Module 1, Step 1.4](01-getting-started.md#step-14--tell-git-who-you-are)), then run the pull again. |
| The terminal turned into a full-screen editor with `~` down the left side | That's Vim. To save the message and continue: press Esc, type `:wq`, press Enter. To bail out: Esc, `:q!`, Enter. Then run `git config --global core.editor "code --wait"`. |
| `hint: Waiting for your editor to close the file...` and nothing happens | A `MERGE_MSG` or `COMMIT_EDITMSG` tab is open in VS Code, maybe in another window. Close that tab. |
| `remote: Permission to DavidBatoDev/ami-inclusive-ai-education.git denied to <your-github-username>.` or `The requested URL returned error: 403` | You haven't accepted the repository invitation. Accept it from the invitation email or from https://github.com/notifications, then push again. Still failing? Run `gh auth status` to check you're logged in with the right account, then `gh auth setup-git`. |
| `Username for 'https://github.com':` appears when you push | Git isn't using your GitHub CLI login. Press Ctrl+C, run `gh auth setup-git` once, and push again. Don't type your GitHub password: GitHub doesn't accept it here. |
| `gh pr create` asks `Where should we push...` and offers **Create a fork** | Choose **Cancel**. Accept the invitation if you haven't, run `git push -u origin <branch-name>`, then `gh pr create` again. |
| gh already created a fork: it printed `Changed DavidBatoDev/ami-inclusive-ai-education remote to "upstream"` or `Added ... as remote "fork"`, or `git remote -v` shows a remote named `fork` or `upstream`, or `origin` points at your own account | First accept the invitation. If there's a `fork` remote, run `git remote remove fork`. If there's an `upstream` remote, run `git remote remove origin`, then `git remote rename upstream origin`. Then `git remote -v` must show only `origin` pointing at `DavidBatoDev/ami-inclusive-ai-education`. Push with `git push -u origin <branch-name>`, close the PR that came from the fork, and open a new one. You can delete the fork from your own GitHub account afterwards. Ask Claude to explain your `git remote -v` output if unsure. |
| `gh pr create` says `a pull request for branch "..." into branch "main" already exists` | You already opened one for this branch; the next line of the message is its address. Run `gh pr view --web` to open it. New commits you push appear in that PR by themselves. |
| `gh pr create` prints `Warning: 2 uncommitted changes` | Usually the two Module 2 leftovers, which is fine. If the number is higher, check `git status` for work you forgot to commit. |
| `gh` says you're not logged in, or `HTTP 401: Bad credentials` | Run `gh auth login` again ([Module 1, Step 1.5](01-getting-started.md#step-15--log-in-to-github-from-the-terminal)), then `gh auth status`. |
| `Author identity unknown` / `Please tell me who you are` when committing | Git doesn't know your name and email yet. Do [Module 1, Step 1.4](01-getting-started.md#step-14--tell-git-who-you-are), then commit again. |
| `error: cannot run code: No such file or directory`, or `There was a problem with the editor 'code --wait'` | The `code` command isn't on your PATH. On macOS, open VS Code, press Cmd+Shift+P, run **Shell Command: Install 'code' command in PATH**, then open a new terminal window. Until then, add `-m "..."` to `git commit`, use `git commit --no-edit` to finish a merge, and use `git pull --no-edit origin main`. |
| `error: Your local changes to the following files would be overwritten by merge:` followed by `.gitignore` | `main` changed `.gitignore`, and yours holds the Module 2 `.vercel` line. Check `git diff .gitignore` shows only `+.vercel`, then run `git restore .gitignore` and pull again. If `.vercel/` then shows as untracked, use the optional box in [Step 5.2](#step-52--start-every-work-session-up-to-date) to hide it. For any other file in that list: commit it on your branch, or `git stash`, pull, then `git stash pop`. |
| `npm.ps1 cannot be loaded because running scripts is disabled on this system` (Windows) | Run `Set-ExecutionPolicy -Scope CurrentUser -ExecutionPolicy RemoteSigned`, type `Y`, and try again ([Module 1 Troubleshooting](01-getting-started.md#troubleshooting)). |
| `Your branch is behind 'origin/main' by 3 commits, and can be fast-forwarded.` | Run `git pull origin main`. |
| `Your branch is ahead of 'origin/main' by 1 commit.` while on `main` | You committed on `main`. Follow [Committed on main by accident](#committed-on-main-by-accident-not-pushed-yet) before you push anything. |
| `error: Your local changes to the following files would be overwritten by checkout` | You have uncommitted edits. Commit them on the right branch first, or run `git stash`, switch, then `git stash pop`. |
| `fatal: a branch named '...' already exists` | Switch to it with `git switch <branch-name>`, or pick a different name. |
| `fatal: not a git repository` | You're in the wrong folder. `cd` into `ami-inclusive-ai-education` ([Step 5.2](#step-52--start-every-work-session-up-to-date)). |
| `There is no tracking information for the current branch.` | Push the branch once with `git push -u origin <branch-name>`. To get `main`, use `git pull origin main`. |
| `error: The branch '...' is not fully merged.` | Normal after a squash merge. Confirm the PR shows **Merged**, then use `git branch -D <branch-name>`. |
| Windows: `The '<' operator is reserved for future use.` / macOS: `parse error near` or `no such file or directory` | You copied a placeholder. Replace `<branch-name>` or `<your-github-username>`, angle brackets included, with the real value. |
| `remote: error: GH007: Your push would publish a private email address.` | Set your noreply email ([Module 1, Step 1.4](01-getting-started.md#step-14--tell-git-who-you-are)), then fix the commit with `git commit --amend --reset-author --no-edit` and push again. |
| The PR says **This branch has conflicts that must be resolved** | Follow [Step 5.9](#step-59--when-main-moves-bring-it-into-your-branch). |
| `.env` shows up in `git status` | Don't commit. Check `git check-ignore -v .env` and tell the team lead. |
| `git pull` says your local changes to `demo-saas/index.html` would be overwritten | Someone changed Ledgerly's page. Copy your Ami snippet somewhere safe, then run `git update-index --no-skip-worktree demo-saas/index.html`, `git checkout -- demo-saas/index.html` and `git pull origin main`. Paste your snippet back in and run `git update-index --skip-worktree demo-saas/index.html` again. |

---
[← Module 4](04-hermes-agent-optional.md) · [Overview](README.md) · Skipped Module 4? [← Module 3](03-run-the-app.md)
