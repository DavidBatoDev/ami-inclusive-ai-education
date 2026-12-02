# Ami team onboarding

Welcome to the team. This guide takes you from an empty laptop to three things:

1. **Ami running on your own computer**, connected to your own Supabase project, with Ami answering questions inside the Ledgerly demo app.
2. **Claude Code set up and connected** to your Supabase and Vercel accounts, and enough practice to use it every day.
3. **Your first pull request merged** into the team repository.

Ami is a helper inside your website. A business teaches Ami how it works, pastes one script tag into its site, and Ami helps visitors: it answers from what the business publishes, points at the exact button on the page, and with the visitor's approval can fill fields and click. This repository contains the Ami dashboard, the website widget, the Supabase backend, and Ledgerly, a small invoicing app we use to try the widget.

> [!NOTE]
> Plan on **4 to 5 hours** in total, spread over two or three sessions. Most of that is installing tools and waiting for downloads. You only do Modules 1 and 2 once. The module pages are long because they spell out every click and every command, and show what you should see after each one. Follow them top to bottom and you won't need to guess.

## How this guide works

Do the modules in order. Each one ends with a **Done when** checklist; don't start the next module until every box is true.

| # | Module | What you'll do | Time | |
|---|---|---|---|---|
| 1 | [Getting started](01-getting-started.md) | Install VS Code, Git, Node.js and the GitHub CLI. Log in to GitHub, download the code, create your `.env` files, install Claude Code and learn the basics. | 90–120 min | Required |
| 2 | [Your own Supabase + Vercel, connected to Claude Code](02-supabase-vercel-mcp.md) | Create your own Supabase project, set up its database and server functions, deploy your own copy to Vercel, and connect both to Claude Code through MCP. | 60–75 min | Required |
| 3 | [Run Ami locally](03-run-the-app.md) | `npm install`, then `npm run dev`. Create your Ami account, connect a model provider, build an agent, and see Ami working inside Ledgerly. | 45–60 min | Required |
| 4 | [Hermes Agent](04-hermes-agent-optional.md) | Install Hermes, a separate open-source agent you can keep running and reach from chat apps. | 20–30 min | Optional |
| 5 | [Contributing](05-contributing.md) | The team's daily git routine: pull, branch, commit, push, open a pull request, handle a merge conflict, and merge. Ends with your first real PR. | 45–60 min | Required |

Throughout the guide you'll see:

- **Windows (PowerShell)** and **macOS (Terminal)** blocks. Run only the one for your computer. When a command is the same on both, there is a single block.
- **"You should see"** blocks. Compare them with your terminal before moving on. Numbers such as versions will differ a little.
- **Ask Claude** tips. Copy the prompt into Claude Code. This is how you learn Claude Code: by using it on the real project from day one.
- Placeholders in angle brackets, like `<your-ref>` or `<your-github-username>`. Replace the whole thing, brackets included, with your own value.

## Ground rules

These five rules keep the team's work and accounts safe. They apply from your very first command.

1. **Never commit or share secrets.** Your `.env` files stay on your computer. Never paste keys, passwords or `.env` contents into Claude, chat, issues or pull requests.
2. **Use your own Supabase project.** Everything you build or break happens in your project. Never connect a tool to the team lead's project.
3. **Never push to `main`.** Merging to `main` deploys the team's live site. Work on a branch, open a pull request, and let the team lead review it.
4. **Read before you approve.** Claude Code asks before it runs commands or edits files (once you set Manual mode in Module 1). Read what it wants to do, and say no when you're unsure.
5. **Ask for help after 15 minutes.** If you're stuck, first ask Claude (tell it what you ran and paste the error, without secrets). Still stuck? Post in the team chat with the step number, the command and the full error text.

## Map of the repository

| Folder | What's in it |
|---|---|
| `src/` | The Ami dashboard (React, Vite, Tailwind). `src/web/screens/` has one file per page. |
| `demo-saas/` | **Ledgerly**, the demo invoicing app the widget runs inside. It has its own `package.json`. |
| `widget/` | The website widget (`ami.js`) that businesses paste into their site. |
| `supabase/migrations/` | SQL files that create the database tables, run in number order. |
| `supabase/functions/` | Server code (Edge Functions): `providers`, `agents-assist`, `knowledge`, `widget`. |
| `docs/` | Architecture notes, brand guide, and this onboarding guide. |
| `.claude/` | Claude Code project files, including the `ami-brand` skill. |

For how the parts fit together, read [docs/architecture.md](../architecture.md) after Module 3.

## Words you'll meet

| Word | Meaning |
|---|---|
| Terminal | A window where you type commands. PowerShell on Windows, Terminal on macOS. |
| Repository (repo) | The project folder, tracked by Git, with its full history. Ours lives on GitHub. |
| Branch | Your own line of work inside the repo, so your changes don't affect anyone until they're reviewed. |
| Pull request (PR) | A request on GitHub to merge your branch into `main`. Teammates review it there. |
| Environment variable | A setting your app reads at startup, stored in a `.env` file, such as your Supabase address. |
| Migration | A numbered SQL file that changes the database structure. Running them in order builds the database. |
| Edge Function | Server code hosted by Supabase that the dashboard and widget call. |
| MCP | Model Context Protocol. It lets Claude Code connect to services such as Supabase and Vercel to look things up for you. |
| Claude Code | Anthropic's coding assistant. It runs in your terminal or in VS Code, reads the project, runs commands and edits files with your approval. |

## Onboarded

Your practice pull request in [Module 5](05-contributing.md) adds your GitHub username to this list. Add yours at the bottom, keeping one name per line.

- DavidBatoDev
