# Codebit knowledge base (for the AI helper)

These Markdown files are the knowledge sources for the AI helper inside Codebit for micro:bit. Upload each numbered file as one knowledge source. This README is not uploaded.

Each file is split into passages by heading, so every `##` section covers one topic, stands on its own, and names on-screen controls with their exact labels in **bold** (or, for icon-only buttons, the name shown when you hold the mouse over them). Keep it that way when you edit: 80 to 300 words per section, under 1,400 characters so a section stays one passage, no `###` subheadings, and no line inside a code block that starts with `#`. The ingest splitter treats any line starting with `#` as a heading, even inside a code block.

Every label and behaviour in these files was checked against the app's source code (the `src` folder). When the app changes a label, dialog, menu item or behaviour, update the matching section here too.

| File | What it covers |
| --- | --- |
| `01-welcome-and-home-page.md` | What Codebit and the micro:bit are. The Home page: the six-slide banner, **New Project** and the **Create a Project** dialog, **My Projects**, **View All**, **Search**, **Import**, tutorial and example rows, starting a tutorial, the tutorial panel (**Hint**, **Back**, **Next**, **Done**, **Exit tutorial**), **Sign In**, the Home Settings menu and footer. |
| `02-editor-layout.md` | A tour of every editor region and control, with where it is on screen: top bar, the **Choose a language** switch, the Help and Settings menus, the simulator and its toolbar, the grey hide tab, the toolbox, the coding area, and the bottom bar (**Download**, **•••**, name box, **Save**, **Create GitHub repository**, **Undo**, **Redo**, zoom). |
| `03-working-with-blocks.md` | Opening categories, dragging and snapping, block shapes, editing values, sliders, the LED grid, icon, note and melody pickers, deleting, duplicating, comments, right-click menus, undo and zoom, faded loose blocks, and block search. |
| `04-on-start-forever-and-events.md` | **on start** compared with **forever**, every main event block, **every 500 ms**, how events and forever run together, and why two copies of the same event don't both run. |
| `05-variables-and-functions.md` | **Make a Variable...**, **set**, **change**, variable blocks, renaming, deleting and naming tips. **Make a Function...** and the **Edit Function** dialog, **call**, parameters and **return**. |
| `06-block-reference.md` | One section per toolbox category, including the **more** rows, listing every block with its default values. |
| `07-simulator.md` | The on-screen micro:bit: auto-run, board colours, every toolbar button by name, buttons, pins and logo, **SHAKE**, gestures, tilting and the sensor controls, two boards for radio, **Show data Simulator**, error messages, and hiding the simulator. |
| `08-javascript-and-python.md` | Switching views, how blocks become JavaScript and Python, editing code, the **Unable to convert** dialogs, grey code blocks, the toolbox in code view, typing help, and the **Explorer**. |
| `09-saving-downloading-sharing.md` | Autosave, renaming, **Save**, the **Download** steps and **Download completed...** dialog, the **•••** menu, project files, **Import**, **Share**, **Version History**, **Delete Project**, **Reset**, and every Settings menu item (Project Settings, Extensions, Language, Theme, Green Screen, Screen Reader Mode, Print, About, Report Abuse). |
| `10-project-recipes.md` | 14 complete step-by-step builds, each ending with its final JavaScript exactly as the **JavaScript** view shows it. |
| `11-troubleshooting-and-faq.md` | 19 questions and answers about common problems. |
| `12-teaching-guide.md` | How to lead a beginner one click at a time: where things are, the exact clicks for finding, snapping and changing blocks, how to check the simulator, common mistakes and how to spot them, and lesson scripts for **Flashing Heart**, **Name Tag**, **Smiley Buttons** and **Dice** with what the learner should see after each step. |
