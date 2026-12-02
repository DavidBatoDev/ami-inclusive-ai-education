# Codebit for micro:bit

A browser-only block and code editor for the BBC micro:bit, modelled on the MakeCode for micro:bit editor: same layout, toolbox, blocks, simulator, dialogs and flows. Projects live in the visitor's `localStorage`; there is no backend. It is the host page for the Ami widget, which teaches visitors how to build micro:bit programs by pointing at the controls.

Built with Vite 8, React 19, TypeScript, Blockly 13 and Monaco.

## Run it

```sh
npm install          # once
npm run dev          # http://localhost:5500
npm run build        # typecheck + production build to dist/
npm run typecheck
```

From the repository root, `npm run dev` starts this app on port 5500 next to the Ami dashboard.

## Routes

| Path | Page |
|---|---|
| `/` | Home: hero carousel, My Projects, tutorial and example galleries |
| `/editor` | Editor for the current project (creates "Untitled" when there is none) |
| `/editor#pub:<data>` | Share link: imports the shared project as a new project and opens it |
| anything else | Redirects to `/` |

`vercel.json` rewrites every path to `index.html`, so the routes work on reload.

## Storage keys

All keys start with `mb.`; **Settings > Reset** clears them (and only them).

| Key | Holds |
|---|---|
| `mb.projects` | Every project: name, mode, Blockly JSON, TypeScript, Python, tutorial step |
| `mb.versions` | Version History snapshots (up to 30 per project) |
| `mb.currentProjectId` | The project `/editor` opens |
| `mb.settings` | Language, theme, green screen, screen reader mode, mute, collapsed simulator, download dialog |
| `mb.home.projectsView` | Grid or list view in the My Projects dialog |

## Module map

| Folder | What |
|---|---|
| `src/contracts.ts` | Shared types: `Project`, `Settings`, `BlockSpec`, `CategoryInfo`, ... |
| `src/app/` | Router (History API), share links, header (`MainMenu`), app dialogs (sign in, language, theme, about, reset, report abuse) |
| `src/store/` | Projects, versions and settings in `localStorage`, with React hooks and cross-tab sync |
| `src/ui/` | UI kit: Modal, ModalButton, Menu, toast, Toggle, Tooltip, Spinner, icons |
| `src/home/` | Home page, project dialogs (create, view all, search, import) |
| `src/tutorials/`, `src/art/` | Tutorial and example content, original SVG card and hero art |
| `src/editor/` | Editor page: header toggle, simulator column, toolbox + workspace, Monaco code view, bottom bar, download/share/help/settings dialogs, tutorial panel, version history |
| `src/blocks/` | Blockly setup: block registration, renderer, theme, custom fields (LED grid, icon/arrow pickers, piano, melody, slider), flyout, HTML toolbox, snippet flyout, context menus |
| `src/blocks/catalog/` | Every block in toolbox order: JSON definition, defaults, TypeScript and Python templates |
| `src/lang/` | Blocks to TypeScript/Python, TypeScript to blocks, TypeScript to Python, Python to TypeScript |
| `src/sim/runtime/` | Simulator runtime: runs the TypeScript in cooperative fibers (pause, events, radio between two boards, music, serial, sensors) |
| `src/sim/ui/` | Board drawing, toolbar, sensor controls, serial console |
| `src/shared/microbit.ts` | Icons, arrows, notes, beats, melodies, sounds and gestures shared by blocks, language tools and simulator |

## Accessibility

Every control is a real button, link or input (or carries the matching `role`) with a visible-text `aria-label`, so assistive tools and the Ami widget can find it. Blocks in the flyout and on the workspace are `role="button"` with labels such as "show icon block". Major regions have stable ids: `#mainmenu`, `#simulator`, `#toolbox`, `#blocksArea`, `#codeArea`, `#editorBottomBar`, `#downloadButton`, `#projectNameInput`.

## Ami

The Ami widget is installed exactly as a customer would install it: the `<script>` snippet at the end of `index.html`. Replace it with the snippet from **Install on your website** in your Ami dashboard to point the editor at your own deployment.
