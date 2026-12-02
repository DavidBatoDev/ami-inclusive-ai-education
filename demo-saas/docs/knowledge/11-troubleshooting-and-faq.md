# Troubleshooting and frequently asked questions

## Why do my blocks look faded or grey?

Some blocks look different from normal ones. There are two kinds.

**1. Faded blocks with pale stripes.** The block is not inside **on start**, **forever**, an event or a function, so it does not run. Blocks like **show icon**, **show number** or **play tone** only run when they are snapped inside one of these. A block left on its own looks washed out and striped.

To fix it:

1. Drag the faded block by its coloured part into **on start**, **forever** or an event block such as **on button A pressed**.
2. Let go when it snaps into the notch. The stripes go away.

**2. Grey blocks with code written on them.** If you typed code in the **JavaScript** or **Python** view that has no matching block, it shows as a grey block with the code on it. It still runs. To change it, select **JavaScript** at the top middle and edit the code there.

If the simulator board is grey, that is different: the program is stopped, restarting or has an error. Read any red message under the board, or select the green **Start the simulator** button.

## Nothing happens on the simulator

If your program doesn't seem to do anything on the simulator, check these things:

1. **Is the board grey?** The program is stopped. Select the green **Start the simulator** button (triangle) in the toolbar under the board.
2. **Are your blocks faded and striped?** Loose blocks don't run. Snap them into **on start**, **forever** or an event block.
3. **Are your blocks in an event?** Blocks in **on button A pressed** only run when you select **Button A** on the board. Blocks in **on shake** run when you select **SHAKE** at the top left of the board.
4. **Is it in on start?** **on start** runs only once, at the beginning. Select **Restart the simulator** (circular arrow) under the board to see it again.
5. **Is it too fast to see?** Add **pause (ms)** from **Basic** between blocks, and choose **500** or **1000**.
6. **Is Slow-Mo on?** The **Slow-Mo** button (bug icon) under the board makes everything slow. Select it again to turn it off.
7. **Is there a red message under the board?** That is an error message. See "The board shows an error message".

## My block won't snap into place

If a block won't click into another block, check these things:

1. **Does the shape fit?** Round blocks (like **pick random 0 to 10** or a variable) only go into round slots. Hexagon blocks (like **true** or **0 = 0**) only go into hexagon slots, like the one in **if true then**. Puzzle-shaped blocks (like **show icon**) go inside C-shaped blocks or under other puzzle blocks.
2. **Are you holding it by the right spot?** Drag the block by its coloured part, not by a white number box or a dropdown.
3. **Are you dropping it close enough?** Line up the top left corner of your block with the notch. A grey shadow shows where it will go before you let go.
4. **Is it an event block?** **on start**, **forever**, **on button A pressed** and the other event blocks never go inside anything. They sit on their own in the coding area.
5. **Some blocks are the last in a stack.** Blocks like **break**, **continue**, **return** and **reset** have no bump on the bottom, so nothing snaps under them.

## I lost my project. Where is it?

Your projects are saved automatically in the web browser where you made them. Try these steps:

1. Go to the Home page with the **Home** button (house icon) at the top right of the editor.
2. Look in **My Projects**, just under the banner. Projects are listed newest first.
3. Select **View All** next to **My Projects**. The **My Projects** dialog lists every project saved in this browser.
4. Check the name. A project without a name is called **Untitled**.

If it is still missing:

- Are you using the same computer and the same browser as before? Projects don't move between devices or browsers by themselves.
- Were you in a private or incognito window? Projects made there are deleted when the window closes.
- Was the browser's history or site data cleared, or was **Reset** used? That deletes the saved projects.

If you have a project file (like `microbit-Dice.json`) or a share link, you can bring the project back with **Import** on the Home page.

If the project is there but your latest changes are not, try **Version History** in the Settings menu (gear icon).

## How do I get my project to another computer?

Projects are saved in one browser on one computer. To move a project, save it as a file and open the file on the other computer.

On the first computer:

1. Open the project in the editor.
2. Select the three dots (**•••**, called **More download options**) on the right end of the purple **Download** button, at the bottom left.
3. Choose **Download as File**. A file named like `microbit-Dice.json` is saved, usually in the Downloads folder.
4. Move the file to the other computer, for example with a USB stick, email or a shared drive.

On the other computer:

1. Open Codebit and go to the Home page.
2. Select **Import** (right side, on the **My Projects** line), then **Import File...**.
3. Pick the `microbit-Dice.json` file. The project opens and is saved in **My Projects**.

Another way: select **Share** at the top right of the editor, select **Share** in the dialog, then **Copy** the link and open it on the other computer. It opens a copy of the project there.

## The board shows an error message

If the simulator stops, the board turns grey and a red box with a message appears under the board, something in the program went wrong while it ran. The message often starts with a line number, like "Line 3: ...".

What to do:

1. **Undo your last change.** Select **Undo** (arrow curving left) at the bottom right of the editor. If the message goes away, the last change caused it.
2. **Check the code line.** Select **JavaScript** at the top middle of the editor. Find the line number from the message on the left side of the code. Look for typos, a missing bracket `)` or `}`, or a missing quote `"`.
3. **Check names.** Spelling and capital letters matter in code: `basic.showIcon` works, `Basic.showicon` does not.
4. **Look for red underlines.** In the code views, mistakes are underlined in red. Hold your mouse over one to read the message.
5. **Fix it.** The simulator restarts by itself when you change the code.

Errors are rare when you only use blocks, because blocks only fit together in ways that work. They usually come from typing code in the **JavaScript** or **Python** view.

## I can't hear any sound

If a **Music** block doesn't make a sound, check these things in order:

1. **Is the simulator muted?** Look at the speaker button in the middle of the toolbar under the board. If it shows a crossed-out speaker (**Unmute audio**), select it to turn sound on.
2. **Is your computer's volume on?** Check the volume and that headphones or speakers are connected.
3. **Click the page first.** Browsers only play sound after you have clicked or tapped on the page at least once.
4. **Is the volume set very low?** Look for a **set volume** block in your program. The volume goes from 0 (silent) to 255. The default is 127.
5. **Is the sound block running?** Make sure the **Music** block is inside **on start**, **forever** or an event, and does not look faded.
6. **Is something stopping it?** A **stop all sounds** or **stop melody all** block right after it will cut the sound off.
7. **Is the simulator stopped?** A grey board makes no sound. Select the green **Start the simulator** button.

## Why did two micro:bit boards appear?

When your program uses any block from the **Radio** category, the simulator shows two boards, labelled **micro:bit 1** and **micro:bit 2**. This is on purpose.

Radio blocks send messages between micro:bits, so you need two boards to test them. In the simulator:

- Both boards run the same program.
- When one board sends a message (for example with **radio send string**), the other board receives it (with **on radio received receivedString**).
- Each board has its own accent colour, so you can tell them apart.

To test, select **Button A** (or whatever your program uses) on **micro:bit 1**, and watch **micro:bit 2**.

The second board goes away when you remove all the **Radio** blocks from your program.

On real micro:bits, every board must have the same group number. Put **radio set group 1** in **on start**, and use the same number on all of them.

## How do I put my code on a real micro:bit?

Codebit is for learning and testing: you build programs and run them on the on-screen simulator.

When you select **Download**, Codebit saves a project file named like `microbit-Dice.json`. This file keeps your blocks and code so you can open them again in Codebit with **Import**. It is not a program file that a micro:bit can run. The **Pair** step only connects the board to your browser: it does not copy your program onto the micro:bit.

A real micro:bit runs a program file ending in `.hex`. Codebit does not make `.hex` files. You need a micro:bit editor that can build one, and then you copy the `.hex` file onto the micro:bit, which shows up on your computer like a USB drive called MICROBIT.

Tips for moving your work:

- Your JavaScript and Python code use the standard micro:bit blocks and names. Select **JavaScript** or **Python** at the top middle of the editor to see and copy your code.
- Keep your project file as a backup of your work.

## I can't find a block

Blocks are spread over many categories. Here is how to find one:

1. **Use search.** Type a word into the **Search...** box at the top of the toolbox, for example `random`, `sound`, `brightness` or `sprite`. Matching blocks appear, from every category.
2. **Open Advanced.** Many categories are hidden under **Advanced** near the bottom of the toolbox: **Functions**, **Arrays**, **Text**, **Game**, **Images**, **Pins**, **Serial** and **Control**. Select **Advanced** to show them.
3. **Open more.** Some categories have a **more** row with extra blocks. Select the category first (for example **LED**), then the **more** row that appears under it. **set brightness** is in **LED** › **more**.
4. **Scroll the flyout.** Some flyouts are long. In **Input** and **Music**, scroll down to the **micro:bit (V2)** heading for blocks like **on logo pressed**, **on loud sound** and **play sound giggle**.
5. **Variables and functions.** Their blocks only appear after you select **Make a Variable...** or **Make a Function...**.

## How do I undo a mistake?

There are several ways to take back a change.

**Undo button:** select **Undo** (arrow curving left) at the bottom right of the editor. Each press takes back one more change, such as moving, adding or deleting a block. **Redo** (arrow curving right) puts back what you undid.

**Keyboard:** press Ctrl+Z to undo and Ctrl+Y to redo. On a Mac, use Cmd+Z and Cmd+Y.

**Version History:** to go back further, select the gear icon (**Settings**) at the top right, choose **Version History**, and select **Restore** next to an older version. Codebit saves your current work as a version first, so you can change your mind.

**Deleted all blocks by mistake?** Select **Undo** straight away to bring them back.

Undo works in the **Blocks** view and in the **JavaScript** and **Python** views.

## How big is the LED screen? What are x and y?

The micro:bit's LED screen has 25 lights in a square: 5 across and 5 down.

Each light has an address made of two numbers, **x** and **y**:

- **x** goes across, from **0** on the left to **4** on the right.
- **y** goes down, from **0** at the top to **4** at the bottom.

So:

- **x 0 y 0** is the top left corner.
- **x 4 y 0** is the top right corner.
- **x 2 y 2** is the middle.
- **x 4 y 4** is the bottom right corner.

The **LED** category uses these numbers in **plot x 0 y 0**, **unplot**, **toggle** and **point**. When you select an **x** or **y** number, a slider from 0 to 4 opens. Numbers bigger than 4 are off the screen, so nothing lights up.

The **show leds** block lets you draw on all 25 lights at once by selecting squares in its 5 by 5 grid.

## Why does my number scroll instead of staying still?

**show number** keeps a single digit (0 to 9) still on the LED screen. Numbers with two or more digits, like 10 or 25, and negative numbers are too wide for 5 lights, so they scroll across the screen from right to left.

**show string** works the same way: a single letter stays still, and longer text scrolls.

Scrolling takes time. While a long number or word scrolls, the next block waits for it to finish.

Tips:

- To show a number from 0 to 100 as a picture instead, try **plot bar graph of 0 up to 0** from **LED**. Put your number in the first slot and the biggest number (like 100) in the second.
- To make text scroll after a pause, add **pause (ms)** from **Basic** after it.
- To stop scrolling early, use **stop animation** from **LED** › **more**.

## My animation is too fast or only shows the last picture

The micro:bit runs blocks very fast. If you put two pictures one after the other, you may only see one, or they may flicker.

To fix it, add pauses:

1. Select **Basic** in the toolbox.
2. Drag **pause (ms) 100** between your picture blocks, for example between two **show leds** or **show icon** blocks.
3. Select the **100** dropdown and choose a longer time, such as **500** (half a second) or **1000** (one second).

Also check where your blocks are:

- In **on start**, the pictures play only once. Put them in **forever** to repeat.
- If an event like **on button A pressed** shows a picture while **forever** is also drawing, **forever** may draw over it straight away.

To watch each step slowly, select **Slow-Mo** (the bug button) under the simulator board.

## How do I start over with an empty project?

You have two choices.

**Start a brand new project (keeps the old one):**

1. Select **Home** (house icon) at the top right of the editor.
2. Select the purple **New Project** card on the Home page.
3. Type a name and select **Create**.

**Clear the blocks in this project:**

1. Right-click an empty part of the coding area.
2. Choose **Delete All Blocks**.
3. If there are more than 3 blocks, a **Delete All Blocks** dialog asks first, for example "Delete all 6 blocks?". Select **Delete**, or **Cancel** to keep them.

After **Delete All Blocks**, you may want **on start** and **forever** again: drag them from **Basic**.

Changed your mind? Select **Undo** at the bottom right straight away.

To delete the whole project, select the gear icon (**Settings**) at the top right and choose **Delete Project**.

## Do I need to sign in? Is there an account?

No. Codebit has no accounts, usernames or passwords. Anyone can start coding straight away.

The **Sign In** button at the top right of the screen opens a dialog that explains how saving works:

- Projects are saved automatically in this browser, on this device.
- To use a project on another computer, select the **•••** button next to **Download** and choose **Download as File**, then use **Import** on the other computer's Home page.

For teachers: because there are no accounts, each student's work stays on the computer and browser they used. Ask students to download their project files at the end of a lesson, or to send a **Share** link, so their work is not lost. On shared computers, **Reset** in the Settings menu clears all projects for the next class.

## Where did the simulator go?

If you can't see the micro:bit on the left side of the editor, the simulator is probably hidden.

To bring it back:

1. Look at the far left of the editor, left of the toolbox (the column of categories).
2. Find the thin strip with a narrow grey tab and a small white arrow pointing right. It is called **Show the simulator**.
3. Select it. The simulator column opens again and runs your program.

To hide the simulator again, select the same grey tab (**Hide the simulator**) on the right edge of the simulator column.

If the simulator is showing but looks huge and covers everything, it is in fullscreen. Press the Esc key, or select **Exit fullscreen** (the last button in its toolbar).

If the simulator is there but the board is grey, the program is stopped. Select the green **Start the simulator** button under the board.

## The SHAKE button or the light slider is missing

The simulator only shows sensor controls when your program uses them. This keeps the simulator simple.

- The **SHAKE** button (top left of the board) appears when your code has **on shake** or **is shake gesture** from **Input**.
- The **gesture** dropdown (under the board) appears for other gestures, such as **tilt left**.
- The light level slider (sun icon, top left) appears when your code has **light level**.
- The thermometer (near the top left) appears when your code has **temperature (°C)**.
- The compass dial (top right) appears when your code has **compass heading (°)**.
- The sound level slider (right side) appears when your code has **sound level** or **on loud sound**.
- The **A+B** button (under **Button B**) appears when your code uses **A+B**.

If a control is missing:

1. Check that the block is really in your program, and not faded (outside an event).
2. Check that the dropdown is right. For example, **on shake** might have been changed to **tilt left**.
3. Wait a moment: controls appear after the simulator restarts with your new code.

## Why doesn't my second on button A pressed block work?

Each event should have only one block. If your program has two **on button A pressed** blocks, only one of them runs when you press A: the one lower down in the coding area (or further right, if they are level). The other one is quietly ignored.

To fix it:

1. Find both **on button A pressed** blocks in the coding area.
2. Drag all the blocks out of one and snap them into the other, in the order you want.
3. Delete the empty block by dragging it onto the toolbox.

Did you mean to use button B? Select the **A** dropdown on the second block and change it to **B**.

The same rule applies to other events, such as **on shake**, **on pin P0 pressed** and **on radio received**. You can have many different events, but only one of each kind.

Tip: right-click an empty part of the coding area and choose **Format Code** to line up all your blocks, so it is easy to spot doubles.
