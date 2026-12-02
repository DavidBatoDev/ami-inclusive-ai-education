# A tour of the Codebit editor

## The Codebit editor at a glance

The editor is where you build your micro:bit program. It opens when you create or open a project. The screen has six main parts:

1. **The blue top bar** across the top. It has the Codebit logo on the left, the **Blocks** / **JavaScript** switch in the middle, and the **Home**, **Share**, **Help**, **Settings** and **Sign In** buttons on the right.
2. **The simulator** in the left column. It is a picture of a micro:bit that runs your program.
3. **The toolbox**, the white column of coloured categories between the simulator and the coding area. It starts with a **Search...** box.
4. **The coding area** (also called the workspace) on the right. It is the big light grey space where you put your blocks.
5. **The bottom bar** along the bottom. From left to right: the purple **Download** button with its **•••** part, the project name box with the **Save** button, the **Create GitHub repository** button, then **Undo**, **Redo**, **Zoom Out** and **Zoom In** on the right.
6. **The flyout**, a dark grey panel that opens to the right of the toolbox when you select a category. It shows the blocks in that category.

A new project starts with two blocks at the top of the coding area: **on start** on the left and **forever** to its right.

## The top bar: logo and going back to the Home page

The blue top bar runs across the top of the editor. On its left side is the Codebit logo: a white square with a grid of dots, the word "Codebit", a thin white line, and the words "micro:bit".

Select the Codebit logo to go back to the Home page. You can also select the **Home** button, the house icon near the top right corner.

Going back to the Home page is safe. Codebit saves your project first, so your blocks will be there when you open the project again from **My Projects**.

The top bar also holds:

- the **Blocks** / **JavaScript** switch in the middle,
- the **Home**, **Share**, **Help** and **Settings** icon buttons on the right,
- the light **Sign In** button in the far top right corner.

Hold your mouse over an icon button to see its name in a small tooltip.

## The Blocks / JavaScript switch and the Python option

In the middle of the blue top bar is a rounded switch with two parts: **Blocks** (puzzle-piece icon) and **JavaScript** (JS icon). The white part is the view you are using now.

- Select **Blocks** to build your program with drag-and-drop blocks.
- Select **JavaScript** to see and type your program as JavaScript code.

On the right end of the switch is a small down arrow, the **Choose a language** button. Select it to open a short menu with:

- **JavaScript**,
- **Python**.

The language you are using has a check mark. Choose **Python** to switch straight to the Python view. After that, the switch shows **Python** where it said **JavaScript**, and it keeps showing **Python** for this project until you choose **JavaScript** again.

Your program stays the same when you switch. The blocks, the JavaScript and the Python are three ways of showing one program. The simulator keeps running it whichever view you choose.

## Home, Share, Help and Settings buttons at the top right

Four white icon buttons sit on the right side of the blue top bar, just left of **Sign In**. From left to right:

- **Home** (house icon): goes back to the Home page. Your project is saved first.
- **Share** (three connected dots icon): opens the **Share Project** dialog, which makes a link to a copy of your project.
- **Help** (question mark in a circle): opens the Help menu with **Support**, **Reference**, **Blocks**, **JavaScript**, **Python**, **Hardware** and **Buy**. Each one opens a short help page. Select **Close** to close it.
- **Settings** (gear icon, tooltip "More..."): opens the Settings menu with **Project Settings**, **Extensions**, **Connect Device**, **Print...**, **Delete Project**, **Version History**, **Language**, **Theme**, **Green Screen**, **Screen Reader Mode**, **Report Abuse...**, **Reset** and **About...**.

To close a menu without choosing anything, select its button again, press the Esc key, or select anywhere outside the menu.

## The Help menu

Select **Help** (the question mark in a circle at the top right of the editor) to open the Help menu. Each item opens a help page in a dialog. Select **Close** to go back to your project.

- **Support**: how saving works, what to do if something does not work, and keyboard shortcuts such as Ctrl + S (save a copy to your computer), Ctrl + Z and Ctrl + Y (undo and redo) and Esc (close menus, dialogs and the open flyout).
- **Reference**: one line for every toolbox category, in its own colour, saying what its blocks do.
- **Blocks**: the basics of snapping blocks together, changing values and finding blocks.
- **JavaScript**: a short JavaScript example and tips for the code view.
- **Python**: the same example in Python, and how Python names are written.
- **Hardware**: the parts of the micro:bit, from the LED display to the radio and the power socket.
- **Buy**: titled **Buy a micro:bit**, with tips on choosing a board and kit. You don't need a micro:bit to start: every program runs in the simulator.

There is also a **Downloading your project** help page. Open it with **Help** in the **•••** menu next to **Download**.

## The Sign In button

The **Sign In** button is the light button in the far top right corner of the screen, at the right end of the blue top bar. It has the words "Sign In" and a small person icon with a plus.

Codebit does not use accounts, so you never need to sign in. Selecting **Sign In** opens a **Sign in** dialog that explains:

- you don't need an account, because your projects are saved automatically in this browser, on this device,
- to move a project to another computer, use **Download as File** from the **•••** menu next to **Download**, then use **Import** on the other computer's Home page.

Select **Got it** to close the dialog.

Clearing the browser's site data also deletes the projects saved in it, so download the ones you want to keep.

## The simulator on the left side of the editor

The simulator is the picture of a micro:bit at the top of the left column of the editor. It runs your program automatically, every time you change a block.

On the simulator board you can see:

- the 5 by 5 **LED screen** in the middle,
- **Button A** on the left and **Button B** on the right,
- the **Logo** at the top middle, which you can touch,
- the gold **pins** strip at the bottom with pads **0**, **1**, **2**, **3V** and **GND**.

You can select the on-screen buttons, pins and logo with your mouse, just like pressing a real micro:bit.

Under the board is the simulator toolbar. Extra controls, like a **SHAKE** button or a light level slider, appear on the board only when your code uses them. If your program has an error, a red message appears under the toolbar.

In the **JavaScript** and **Python** views, an **Explorer** bar also appears in this column, under the simulator.

The coloured corners of the board change each time your program restarts. The board turns grey while it is stopped or restarting.

## The simulator toolbar under the board

The simulator toolbar is a row of small buttons just under the simulator board, in the left column. The buttons are in three groups. From left to right, with the names you see when you hold your mouse over them:

1. **Stop the simulator** (square icon): stops the program. The board turns grey and the button becomes a green play triangle called **Start the simulator**. Select it to run the program again.
2. **Restart the simulator** (circular arrow): starts the program again from the beginning.
3. **Slow-Mo** (bug icon): runs the program about ten times slower, so you can watch each step. Select it again to go back to normal speed.
4. **Mute audio** (speaker icon): turns the simulator's sound off. It then shows a crossed-out speaker called **Unmute audio**.
5. **Take Screenshot** (camera icon): saves a picture of the board as `microbit-screenshot.png`.
6. **Launch in fullscreen** (expand arrows): shows the simulator big, over the whole page. Select **Exit fullscreen**, or press the Esc key, to go back.

## Hide or show the simulator with the grey tab

On the right edge of the simulator column, about halfway down, there is a narrow grey tab with a small white arrow pointing left. It sits between the simulator and the toolbox. Its name is **Hide the simulator**.

- Select the grey tab to hide the simulator. The simulator column shrinks to a thin strip, and the toolbox and coding area get more space. The purple **Download** button in the bottom bar shrinks to a download icon.
- Select the tab again to show the simulator. Its arrow now points right and its name is **Show the simulator**.

Hiding the simulator is useful on a small screen or when you want more room for a big program. The simulator keeps running out of sight, and it shows your latest program when you open it again.

Codebit remembers whether you hid the simulator, so it stays the way you left it next time, for every project.

## The toolbox: the Search box and the categories

The toolbox is the white column between the simulator and the coding area. It lists the block categories, each with its own colour bar and icon.

At the very top of the toolbox is the **Search...** box with a magnifying glass. Type words there, such as `icon` or `random`, to find blocks.

Under the search box are the main categories, in this order:

**Basic**, **Input**, **Music**, **LED**, **Radio**, **Loops**, **Logic**, **Variables** and **Math**.

Select a category to open its flyout: a dark grey panel that opens to the right of the toolbox, over the coding area. The flyout shows the category's name at the top and its blocks below. Drag a block from the flyout into the coding area to use it.

To close the flyout, select the same category again, select an empty part of the coding area, or press the Esc key. Dragging a block out of the flyout also closes it.

Blocks are the same colour as their category, so a blue block comes from **Basic** and a green block comes from **Loops**.

## Advanced, Extensions and the "more" rows in the toolbox

Below **Math** in the toolbox are two special rows.

- **Extensions** (grey, with a plus-in-a-circle icon) opens the **Extensions** dialog instead of a flyout.
- **Advanced** (dark, with a down arrow) shows more categories. Select **Advanced** and these appear under it: **Functions**, **Arrays**, **Text**, **Game**, **Images**, **Pins**, **Serial** and **Control**. The arrow turns to point up. Select **Advanced** again to hide them.

Some categories have extra blocks in a **more** row, with a three-dots icon. The **more** row appears just under its category, slightly indented, after you open that category. It then stays visible. Categories with a **more** row are **Input**, **LED**, **Radio**, **Game**, **Pins**, **Serial** and **Control**.

For example, to find **set brightness**, select **LED**, then select the **more** row that appears under **LED**.

If the list of categories is taller than the screen, scroll the toolbox up and down.

## The coding area (workspace)

The coding area, also called the workspace, is the large light grey space on the right side of the editor. This is where you build your program.

A new project starts with two blocks at the top of the coding area: **on start** on the left and **forever** to its right.

In the coding area you can:

- drag blocks in from the flyout,
- snap blocks together inside **on start**, **forever** and event blocks,
- move a group of blocks by dragging its top block,
- move around by dragging an empty part of the coding area, by scrolling with the mouse wheel, or with the scrollbars,
- right-click an empty part for the workspace menu: **Add Comment**, **Paste**, **Delete All Blocks**, **Format Code**, **Collapse Blocks**, **Expand Blocks** and **Snapshot**,
- right-click a block for the block menu: **Duplicate**, **Add Comment**, **Delete Block** and **Help**.

To delete a block, drag it back onto the toolbox. A trash can appears over the toolbox to show the block will be deleted. Use **Zoom In** and **Zoom Out** at the bottom right to make blocks bigger or smaller.

## The Download button and the ••• menu at the bottom left

The purple **Download** button is in the bottom left corner of the editor, in the bottom bar, right under the simulator.

Select **Download** to save your project as a file on your computer, named after your project, like `microbit-Dice.json`. Unless you turned the guide off, a short **Download** guide opens first, with the **1. Connect your micro:bit to your computer** and **2. Pair your micro:bit to your browser** steps.

On the right end of the **Download** button is a darker purple part with three dots. Its name is **More download options**. Select it to open a small menu above the button with:

- **Connect Device**: opens the connect and pair steps.
- **Download as File**: saves the project file straight away and shows the **Download completed...** dialog.
- **Help**: opens the **Downloading your project** help page.

You can open a downloaded project file again later with **Import** on the Codebit Home page.

## The project name box, Save button and GitHub button

In the middle of the bottom bar, to the right of the **Download** button, is the project name box. It shows your project's name, for example **Untitled**. Its name for screen readers is **Type a name for your project**.

To rename your project:

1. Select the project name box at the bottom of the editor.
2. Delete the old name and type a new one.
3. Press Enter or select somewhere else. The new name is saved automatically. Press Esc instead to cancel.

Attached to the right side of the name box is the blue **Save** button with a floppy disk icon. Select **Save** (or press Ctrl + S) to save your project as a file on your computer, named like `microbit-<Name>.json`. Codebit shows "Saved to your computer".

Just right of **Save**, after a small gap, is a blue button with a cat icon called **Create GitHub repository**. It opens a dialog that says "GitHub isn't connected on this device." and offers **Download as File** or **Close**. You do not need GitHub: your projects are saved in this browser automatically.

## Undo, Redo, Zoom Out and Zoom In at the bottom right

In the bottom right corner of the editor, in the bottom bar, are two pairs of blue buttons.

The left pair:

- **Undo** (arrow curving left): takes back your last change, such as moving or deleting a block. Select it again to undo more.
- **Redo** (arrow curving right): puts back a change you undid.

The right pair:

- **Zoom Out** (minus in a circle): makes the blocks smaller, so more fit on the screen.
- **Zoom In** (plus in a circle): makes the blocks bigger and easier to read.

In the **JavaScript** and **Python** views, **Zoom Out** and **Zoom In** make the code text smaller or bigger, and **Undo** and **Redo** work on your typing.

A button looks faded when it cannot be used. For example, **Redo** is faded until you have undone something.

Keyboard shortcuts also work: Ctrl+Z to undo and Ctrl+Y to redo (on a Mac, use Cmd instead of Ctrl).
