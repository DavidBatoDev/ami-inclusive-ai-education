# Working with blocks

## Open a category and find a block

Blocks live in the toolbox, the white column of coloured categories between the simulator and the coding area.

To find a block:

1. Select a category in the toolbox, for example **Basic**.
2. A dark grey panel called the flyout opens to the right of the toolbox. Its title shows the category's icon and name.
3. Look through the blocks in the flyout. Some categories group their blocks under small white headings with a dotted underline, such as **Melody** and **Tone** in **Music**, or **Conditionals** and **Comparison** in **Logic**.
4. If the flyout is long, scroll it with your mouse wheel.

To close the flyout, select the same category again, select an empty spot in the coding area, or press the Esc key.

Can't see the category you need? Select **Advanced** near the bottom of the toolbox to show **Functions**, **Arrays**, **Text**, **Game**, **Images**, **Pins**, **Serial** and **Control**. Some categories also have a **more** row with extra blocks, which appears under the category after you open it.

## Drag a block into the coding area

To use a block, drag it from the flyout into the coding area.

1. Select a category in the toolbox, for example **Basic**.
2. In the flyout, press and hold your mouse button on a block, for example **show icon**. Hold it by its coloured part, such as the words on its left side.
3. Keep holding and move the mouse to the right, into the light grey coding area.
4. Let go of the mouse button. The block stays where you dropped it.

The flyout closes by itself when you drag a block out.

To move a block that is already in the coding area, drag it by its coloured part (not by a white number box or a dropdown). When you drag a block, every block snapped under it comes along too.

A block only runs when it is snapped inside **on start**, **forever**, a function or an event block such as **on button A pressed**. A block left on its own looks faded, with pale diagonal stripes, and does nothing.

## Snap blocks into forever, on start and event blocks

Blocks fit together like puzzle pieces. Most blocks you use go inside a bigger block shaped like a C, such as **forever**, **on start** or **on button A pressed**.

To snap a block in place:

1. Drag the block over the gap inside the C shape, for example the gap inside **forever**.
2. Line up the top left corner of your block with the top left of the gap. The little bump on top of your block fits the notch at the top of the gap.
3. When it is close enough, a grey shadow of the block appears where it will go.
4. Let go. The block clicks into place and the C shape grows to fit it.

To add more blocks, snap each new one under the last one. They run from top to bottom.

To take a block out, drag it away. Any blocks under it come with it. To pull out just one block from the middle, drag the blocks under it back up after you move it.

If the block does not stick, it is not close enough. Move it nearer to the notch and try again.

## Block shapes and what they mean

The shape of a block tells you where it can go.

- **Container blocks** like **on start**, **forever** and **on button A pressed** have a flat top and a C-shaped mouth. They hold other blocks. They are never placed inside anything.
- **Statement blocks** like **show icon**, **show number** and **pause (ms)** are like puzzle pieces with a notch on top and a bump underneath. They stack inside container blocks and under each other. Each one does an action.
- **Loop and if blocks** like **repeat 4 times** and **if true then** are statement blocks with their own C-shaped mouth, so they hold blocks too.
- **Round blocks** (reporters) like **pick random 0 to 10**, **light level** or a variable give back a number or text. They fit into round slots.
- **Hexagon blocks** (six-sided, pointy ends) like **true**, **button A is pressed** or **0 = 0** give back true or false. They fit into hexagon slots, like the one in **if true then**.

A few statement blocks, such as **break**, **continue**, **return** and **reset**, have no bump underneath, so nothing can go under them.

If a block will not fit somewhere, check that the shapes match.

## Change numbers, text and dropdowns in a block

Many blocks have white ovals and dropdowns you can change.

**Numbers and text (white ovals):**

1. Select the white oval, for example the **0** in **show number 0** or the **Hello!** in **show string "Hello!"**.
2. Type a new number or word.
3. Press Enter or select somewhere else.

**Dropdowns (a small down arrow ▾):**

1. Select the dropdown, for example the **A** in **on button A pressed**.
2. Choose an option from the list, for example **B** or **A+B**.

You can also drop a round block into a white oval. For example, drag **pick random 0 to 10** from **Math** onto the **0** in **show number 0**.

The **pause (ms)** block has a dropdown with **100**, **200**, **500**, **1000** and **2000** milliseconds. 1000 ms is 1 second. For a different time, drag the round **0** number block from **Math** onto the dropdown and type any number.

## The slider on x, y and other number boxes

Some number boxes open a slider when you select them. A slider lets you drag a little handle to pick a number in a set range, instead of typing. It shows the name of the box and the number you picked.

Sliders appear in these places:

- **x** and **y** in the **LED** blocks **plot**, **toggle**, **unplot** and **point**, and in **create sprite at x: 2 y: 2** in **Game**. The range is 0 to 4, because the LED screen is 5 lights wide and 5 lights tall.
- **set brightness 255** and **plot x 0 y 0 brightness 255** in LED's **more** row, range 0 to 255.
- **set volume 127** in **Music**, range 0 to 255.
- **digital write pin** (0 to 1), **analog write pin** (0 to 1023) and **servo write pin** (0 to 180) in **Pins**.

To use a slider:

1. Select the number box, for example the **0** after **x** in **plot x 0 y 0**.
2. Drag the handle left or right, or type a number.
3. Press Enter or select somewhere else to close the slider.

## Draw a picture with the LED grid in show leds

The **show leds** block, in the **Basic** category, has a 5 by 5 grid of squares. Each square is one light on the micro:bit's LED screen.

To draw a picture:

1. Drag **show leds** from **Basic** into **on start** or **forever**.
2. Select a square in the grid to turn that light on. It turns white on the block.
3. Select the same square again to turn it off. Off squares are dark blue.
4. Keep going until you have drawn your picture, such as a smiley face or a letter.

The simulator on the left shows your picture in red straight away.

To make an animation, stack two or more **show leds** blocks inside **forever**, each with a different picture. Add **pause (ms)** blocks between them to slow it down.

The **create image** block in **Images** (under **Advanced**) has the same kind of grid. **create big image** has a wider grid with 10 columns, for two screens side by side.

## Pick an icon or an arrow

**show icon** in the **Basic** category shows a ready-made picture on the LED screen. Its default icon is a heart.

To choose a different icon:

1. Select the small picture with the down arrow inside **show icon**.
2. A grid of icons opens. Each shows what the LED screen will look like. Hold your mouse over one to see its name.
3. Select the icon you want.

There are 40 icons: **heart**, **small heart**, **yes**, **no**, **happy**, **sad**, **confused**, **angry**, **asleep**, **surprised**, **silly**, **fabulous**, **meh**, **t-shirt**, **roller skate**, **duck**, **house**, **tortoise**, **butterfly**, **stick figure**, **ghost**, **sword**, **giraffe**, **skull**, **umbrella**, **snake**, **rabbit**, **cow**, **quarter note**, **eighth note**, **pitchfork**, **target**, **triangle**, **left triangle**, **chess board**, **diamond**, **small diamond**, **square**, **small square** and **scissors**.

**show arrow** in **Basic** works the same way. Its picture grid has **North**, **North East**, **East**, **South East**, **South**, **South West**, **West** and **North West**.

## Pick a note with the piano picker

Music blocks that play a note have a white note box. It shows **Middle C** by default. Selecting it opens a piano picker.

You find the note box in:

- **play tone Middle C for 1 beat until done** in **Music**,
- **ring tone (Hz) Middle C** in **Music**,
- the round **Middle C** note block in **Music**.

To choose a note:

1. Select the note box, for example **Middle C**.
2. A small piano keyboard opens, two octaves wide. The note name above the keys changes as you point at a key.
3. Use the arrows above the keys (**Lower notes** and **Higher notes**) to move between the low and high octaves. Notes go from **Low C** up to **High B**, including black keys such as **Middle C#**.
4. Select a key. The picker closes and the note box shows the note's name.

The number of beats is a dropdown too: **1**, **1/2**, **1/4**, **1/8**, **1/16**, **2** or **4** beats. A beat is the length of one note at the current tempo, which starts at 120 beats per minute.

## Write a tune with the melody editor

The first block in the **Music** category is **play melody ... at tempo 120 (bpm) until done**. Its melody box is a white pill with a music note and 8 small squares, one for each step of your tune. White squares are rests (silence).

To write a tune:

1. Drag the **play melody** block from **Music** into **on start**, **forever** or an event such as **on button A pressed**.
2. Select the melody box. The melody editor opens: a grid with 8 columns (the steps) and 8 rows of notes, **C**, **D**, **E**, **F**, **G**, **A**, **B** and **C5**, from bottom to top.
3. In each column, select the square of the note you want. Each step plays one note. Select a lit square again to make that step a rest.
4. Change the **Tempo** box at the bottom to play faster (bigger number) or slower.
5. Select **Done**. **Clear** empties the whole tune.

The last dropdown in the block decides how the tune plays: **until done** (the next block waits), **in background** (the next blocks run while it plays) or **looping in background** (the tune repeats).

## Delete a block

There are three ways to delete a block from the coding area.

**Drag it to the toolbox:**

1. Drag the block from the coding area back onto the toolbox column on the left.
2. A trash can appears over the toolbox. Let go. The block disappears.

**Use the keyboard:**

1. Select the block once so it has a yellow outline.
2. Press the Delete key or the Backspace key.

**Use the right-click menu:**

1. Right-click the block.
2. Choose **Delete Block**. If other blocks are inside it, the menu says, for example, **Delete 3 Blocks**.

Dragging a block takes the blocks under it along, so they are deleted too. With the keyboard or **Delete Block**, only that block and the blocks inside it are deleted. Blocks snapped under it stay and move up.

Deleted something by mistake? Select **Undo** (the arrow curving left) at the bottom right of the editor, or press Ctrl+Z.

## Duplicate, copy and paste blocks

Duplicating makes a copy of a block, including everything inside it. It saves time when you need the same block again.

To duplicate a block:

1. Right-click the block in the coding area.
2. Choose **Duplicate**.
3. A copy appears next to the original. Drag it where you want it.

You can also copy and paste with the keyboard:

1. Select a block so it has a yellow outline.
2. Press Ctrl+C to copy (Cmd+C on a Mac).
3. Press Ctrl+V to paste (Cmd+V on a Mac). The copy appears in the coding area.

**Paste** is also in the menu you get by right-clicking an empty part of the coding area. The copy appears where you right-clicked.

Tip: if you duplicate an event block such as **on button A pressed**, change its dropdown in the copy, for example to **B**. If two event blocks are the same, only one of them works: the one lower down in the coding area.

## Add comments to your blocks

A comment is a note you write for yourself or for others. It does not change what the program does. Comments help you remember what your blocks are for.

To add a comment to a block:

1. Right-click the block in the coding area.
2. Choose **Add Comment**.
3. A small note box appears next to the block. Type your note, for example "Shows a happy face when A is pressed".
4. Select somewhere else to close it. A small question mark icon on the block shows it has a comment. Select the icon to open the note again.

To remove a comment, right-click the block and choose **Remove Comment**.

You can also right-click an empty part of the coding area and choose **Add Comment** to place a note on its own, for example a title for your project.

## The right-click menus in the coding area

Right-click an empty part of the coding area (not on a block) to open the workspace menu:

- **Add Comment**: adds a note box to the coding area.
- **Paste**: pastes a block you copied with Ctrl+C, where you right-clicked.
- **Delete All Blocks**: deletes every block. With more than 3 blocks, a **Delete All Blocks** dialog asks first, for example "Delete all 5 blocks?", with **Cancel** and **Delete**.
- **Format Code**: tidies your blocks into neat rows so none overlap, with **on start** first.
- **Collapse Blocks**: folds every block into a single short line to save space.
- **Expand Blocks**: opens all folded blocks again.
- **Snapshot**: saves a picture of all your blocks as `microbit-blocks.png`.

Right-clicking a block gives the block menu:

- **Duplicate**: makes a copy.
- **Add Comment** (or **Remove Comment**): a note on the block.
- **Delete Block**: deletes it.
- **Help**: a small box with the block's name, its category and what it does. Select **Close** to close it.

If you delete all blocks by mistake, select **Undo** at the bottom right.

## Undo, redo and zoom while building

You can undo mistakes and change how big the blocks look with the four blue buttons in the bottom right corner of the editor.

- **Undo** (arrow curving left): takes back your last change. Select it several times to go back several steps. Keyboard: Ctrl+Z.
- **Redo** (arrow curving right): puts back what you just undid. Keyboard: Ctrl+Y.
- **Zoom Out** (minus in a circle): makes blocks smaller, so you can see a big program.
- **Zoom In** (plus in a circle): makes blocks bigger and easier to read.

On a Mac, use Cmd instead of Ctrl.

You can also move around the coding area by dragging an empty spot, by scrolling with the mouse wheel, or with the scrollbars at the right and bottom edges. If your blocks are messy or lost off-screen, right-click an empty part of the coding area and choose **Format Code** to line them up.

## Faded, striped blocks and grey code blocks

**A faded block with pale diagonal stripes** is not inside **on start**, **forever**, a function or an event block. It keeps its colour but looks washed out, and it does not run. This is the most common beginner mistake.

To fix it:

1. Find the faded block in the coding area.
2. Drag it by its coloured part into **on start**, **forever** or an event block such as **on button A pressed**.
3. Let go when it snaps into the notch. The stripes go away.

Event blocks, **on start**, **forever** and function blocks never look faded, because they sit on their own.

**A grey block with code written on it** comes from the JavaScript or Python view: it is code that has no matching block. It still runs. To change it, select **JavaScript** at the top middle and edit the code there.

The simulator board also turns grey for a moment while it restarts after a change, and while it is stopped. That is normal. Select the green **Start the simulator** button under the board if it stays grey.

## Search for a block

If you know what you want but not which category it is in, use search.

1. Select the **Search...** box at the top of the toolbox, between the simulator and the coding area.
2. Type a word, for example `random`, `icon`, `sound` or `shake`.
3. After a moment the flyout opens with the title **Search** and every block that matches. The best matches are at the top. If nothing matches, it says **No blocks found**.
4. Drag the block you want into the coding area.

Search looks at the words on the blocks, the category names and the block descriptions. Typing `led` shows the **LED** blocks. Typing `button` shows **on button A pressed**, **button A is pressed** and more.

To clear the search, delete the text in the **Search...** box or press Esc in it. Search also finds blocks from the **Advanced** and **more** categories, so it is the quickest way to find a hidden block.
