# Teaching guide: leading a beginner step by step

## How to guide a beginner, one small step at a time

When you help someone who has never coded, give one small action at a time and wait for them to do it before the next one.

Good habits:

- **One action per message.** For example: "Select **Basic** in the toolbox." Then wait.
- **Use the exact words on the screen.** Say **show leds**, **forever** and **pause (ms)**, just as the blocks say them. Put the name of a button in bold, such as **Button A** or **Next**.
- **Say where it is.** "The toolbox is the white column of coloured categories, between the simulator and the coding area."
- **Check after every step.** Ask: "What do you see on the simulator now?" The simulator runs the program by itself after every change, so it shows straight away whether the step worked.
- **Change one thing at a time.** If something goes wrong, the last change is the one to look at.
- **Celebrate small wins.** A heart on the screen is a big moment for a beginner.

If the learner gets stuck, find out what they see before giving the next instruction. Most problems are a block that did not snap in, a flyout that closed, or a block in the wrong place. The "Common mistake" sections below show how to spot each one.

## Where things are on the screen

Use this map when you tell a learner where to look in the editor.

- **The simulator** is the micro:bit picture at the top of the left column. Its LED screen lights up red. **Button A** is on its left, **Button B** on its right. The toolbar under it has **Stop the simulator**, **Restart the simulator** and **Slow-Mo**.
- **The toolbox** is the white column just right of the simulator. The categories are, from top to bottom: **Basic** (blue), **Input** (magenta), **Music**, **LED**, **Radio**, **Loops** (green), **Logic**, **Variables** (red) and **Math** (purple). **Advanced** below them shows more.
- **The flyout** is the dark grey panel that opens to the right of the toolbox when you select a category. It holds that category's blocks.
- **The coding area** is the big light grey space on the right. A new project already has **on start** on the left and **forever** to its right.
- **The tutorial panel**, when a tutorial is running, is at the top, above the toolbox and the coding area, with **Hint**, **Back** and **Next**.
- **The bottom bar** has the purple **Download** button on the left and **Undo** and **Redo** on the right.

## Teaching step: open a category and find a block

Most lessons start the same way. Say each line, then wait.

1. "Look at the toolbox, the white column of coloured categories next to the simulator."
2. "Select **Basic**, the blue row at the top." (Use the category the block belongs to, such as **Input** for **on button A pressed**.)
3. "A dark grey panel opens on the right of the toolbox. This is the flyout. It shows all the **Basic** blocks."
4. "Find the block that says **show leds**." Help them by describing it: "It is blue and has a grid of little squares."

If the flyout is long, the learner can scroll it with the mouse wheel. **pause (ms)** and **clear screen** are further down in **Basic**.

What the learner should see: a dark panel full of blue blocks, to the right of the toolbox.

If the flyout disappears, it is not a problem. It closes when you select the coding area, press Esc, or drag a block out. Say: "Select **Basic** again to open it."

Can't find a block? Type a word, such as `random`, into the **Search...** box at the very top of the toolbox.

## Teaching step: drag a block and snap it in place

Snapping is the hardest skill for a beginner, so go slowly.

1. "Point at the left end of the block, on its words, not on a white box or a picture."
2. "Press and hold the mouse button."
3. "Keep holding and move the block over to **forever**, into the empty gap inside its C shape."
4. "Line up the top left corner of your block with the top left of the gap. A grey shadow shows where it will go."
5. "When you see the grey shadow, let go."

What the learner should see: the block clicks inside **forever**, and **forever** grows to fit it. The block has bright colours, not faded ones.

To add the next block, the learner drops it under the last block inside **forever**. The grey shadow appears just below it.

If the block lands somewhere else, say: "Drag it again by its words and drop it closer to the gap." Blocks under it come along when you drag, so drag the top block of a group to move the whole group.

To get rid of a wrong block, drag it back onto the toolbox and let go when a trash can appears. Or select **Undo** at the bottom right.

## Teaching step: check the result on the simulator

After every change, ask the learner to look at the simulator. It runs the new program by itself.

What happens after each change:

1. The board turns grey for a moment while the program restarts.
2. Its colours come back and the program runs. LEDs light up red.

How to test different blocks:

- **forever** and **on start**: just watch the LED screen. **on start** only runs once, so select **Restart the simulator** (circular arrow) to see it again.
- **on button A pressed**: select **Button A** on the left of the board. For B, select **Button B** on the right.
- **on shake**: a white **SHAKE** button appears at the top left of the board. Select it.

Ask: "What happened on the LED screen?" If nothing happened, check the "Common mistake" sections in this guide.

If the board stays grey, look for a red message under the toolbar. If there is none, select the green **Start the simulator** button.

If everything is very slow, the **Slow-Mo** button (bug icon) may still be on. Select it to turn it off.

## Teaching step: change numbers, text, pictures and LEDs

Many blocks have parts you can change. Teach the learner to look for these.

- **White oval with a number or text.** "Select the **0** in **show number** and type a new number." Or "Select **Hello!** in **show string** and type your name." Press Enter to finish.
- **Dropdown with a small down arrow ▾.** "Select the **100** in **pause (ms)** and choose **500** from the list." The **A** in **on button A pressed** works the same way: choose **B**.
- **Picture with a down arrow.** "Select the heart in **show icon**. A grid of pictures opens. Choose **small heart**." Holding the mouse over a picture shows its name.
- **LED squares in show leds.** "Select a square to turn that light on. It turns white. Select it again to turn it off. Off squares are dark blue."

What the learner should see: the simulator restarts and shows the change straight away. For **show leds**, the red picture on the simulator matches the white squares.

**pause (ms)** only offers **100**, **200**, **500**, **1000** and **2000** in its list. 1000 is one second.

## Common mistake: a loose, faded block

**How to spot it:** the block looks washed out, with pale diagonal stripes. It is sitting on its own in the coding area instead of inside **on start**, **forever** or an event block. A faded block never runs, so nothing happens on the simulator.

This happens when the learner lets go too early or too far from the gap.

**What to say:**

1. "Your block looks faded and stripy. That means it is not connected yet."
2. "Drag it by its words into the gap inside **forever**."
3. "Wait for the grey shadow, then let go."
4. "Is it bright now? Look at the simulator."

Other loose-block clues:

- A group of blocks moves on its own when the learner drags **forever**: the group was not snapped in.
- A block sits on top of another block but slightly off to the side. It is only overlapping, not connected.

If an event block such as **on button A pressed** looks normal on its own, that is fine. Event blocks, **on start** and **forever** always sit on their own. Only the blocks inside them need to snap in.

## Common mistake: the wrong event or the wrong place

The block is connected, but in a place that runs at a different time.

- **In on start instead of forever.** The picture or text shows once and stops. Fix: drag the blocks from **on start** into **forever**.
- **In forever instead of an event.** The face shows straight away without pressing a button. Fix: drag the blocks into **on button A pressed**.
- **Waiting for a button press.** Blocks in **on button A pressed** only run after the learner selects **Button A** on the simulator. Blocks in **on shake** need the **SHAKE** button.
- **The wrong button.** The second **on button A pressed** still says **A**. If there are two blocks for the same event, only the lower one in the coding area runs. Fix: select the **A** dropdown and choose **B**.
- **Wrong order.** Blocks run from top to bottom. A **pause (ms)** above the picture instead of under it changes the timing.
- **Wrong slot.** A round block such as **pick random 0 to 10** dropped on the wrong white oval. Drag it out and drop it on the right one.

Ask the learner to read the blocks out loud, top to bottom. They often spot the problem themselves.

## Common mistake: "I can't see the blocks any more"

The learner says the blocks have gone, or the dark panel has disappeared.

**The flyout closed.** This is normal. The flyout closes when the learner selects an empty part of the coding area, presses Esc, or drags a block out of it. Say: "Select **Basic** in the toolbox again."

**The wrong category is open.** Check the title at the top of the dark panel. Each block's colour matches its category: **show leds** is blue (**Basic**), **on shake** is magenta (**Input**), **pick random 0 to 10** is purple (**Math**).

**The block is further down.** Ask the learner to scroll the flyout with the mouse wheel. **clear screen** and **pause (ms)** are lower down in **Basic**.

**The block is under Advanced.** Categories such as **Functions**, **Text** and **Game** only show after you select **Advanced** near the bottom of the toolbox.

**Their own blocks moved out of sight.** If the coding area looks empty, the learner may have scrolled it. Right-click an empty part of the coding area and choose **Format Code** to line all the blocks up again at the top left.

**Still lost?** Type the block's name, such as `show leds`, in the **Search...** box at the top of the toolbox.

## Using a tutorial or a fresh project for a lesson

You can teach the four first lessons below in two ways.

**With the built-in tutorial (easiest):**

1. Go to the Home page with the **Home** button (house icon) at the top right of the editor.
2. Scroll down to the **Tutorials** row and select a card, such as **Flashing Heart**.
3. Select **Start Tutorial**. The editor opens with the tutorial panel at the top.
4. Read each step with the learner, do it, check the simulator, then select **Next**.

If the learner is stuck, select **Hint** (the light bulb) in the tutorial panel. It shows what the code should look like after this step. Select it again to hide it. On the last step, **Next** becomes **Done**, and Codebit says "Great job!".

**With a fresh project:**

1. On the Home page, select the purple **New Project** card.
2. Type a name, such as "Heart", and select **Create**.
3. Follow the lesson script. The project starts with **on start** and **forever**.

Both ways save the project in this browser, so the learner can come back to it from **My Projects**.

## First lesson: Flashing Heart, part 1 (draw a heart)

Goal: a heart that flashes on the LED screen. Uses only **Basic** and **forever**.

1. **Say:** "Select **Basic** in the toolbox."
   **They should see:** the dark flyout full of blue blocks.
2. **Say:** "Find **show leds**. Drag it by its words into the gap inside **forever**."
   **They should see:** **show leds** inside **forever**, with a grid of 25 dark blue squares. The simulator restarts. The LED screen stays dark, because no squares are on yet.
3. **Say:** "Select squares in the grid to draw a heart. A square turns white when it is on."
   **They should see:** each white square lights up red on the simulator. When the heart is finished, a red heart shows on the LED screen.

A simple heart: in the top row, turn on the 2nd and 4th squares. Turn on all 5 in the second and third rows. In the fourth row, turn on the middle 3. In the bottom row, the middle 1.

Check: the heart shows on the simulator and stays there. If the LED screen is dark, check that **show leds** is bright (not faded) and inside **forever**.

## First lesson: Flashing Heart, part 2 (make it flash)

Continue from part 1, with the heart in **show leds** inside **forever**.

1. **Say:** "Open **Basic** again and drag a second **show leds** under the first one, still inside **forever**. Leave all its squares off."
   **They should see:** the heart blinks on and off quickly.
2. **Say:** "From **Basic**, drag a **pause (ms)** under the first **show leds**. Select its **100** and choose **500**."
   **They should see:** the heart stays on a little longer.
3. **Say:** "Drag another **pause (ms)** under the empty **show leds**, and choose **500** too."
   **They should see:** a slow, steady flash: heart, dark, heart, dark.
4. **Say:** "Drag **show icon** from **Basic** under the last **pause (ms)**. Select the heart picture in it and choose **small heart**."
5. **Say:** "Add one more **pause (ms)** under it, set to **500**."
   **They should see:** big heart, dark, small heart, over and over, like a heartbeat.

Check: there are six blocks inside **forever**, in this order: **show leds** (heart), **pause (ms) 500**, **show leds** (empty), **pause (ms) 500**, **show icon** (small heart) and **pause (ms) 500**.

## First lesson: Name Tag

Goal: the learner's name scrolls across the LED screen again and again.

1. **Say:** "Select **Basic** and drag **show string** into the gap inside **forever**."
   **They should see:** "Hello!" scrolling across the LED screen, letter by letter, from right to left.
2. **Say:** "Select the white oval with **Hello!** in it, type your name, and press Enter."
   **They should see:** their name scrolling instead. Short names finish faster.
3. **Say:** "From **Basic**, drag **pause (ms)** under **show string**. Select **100** and choose **1000**."
   **They should see:** a one second gap before the name scrolls again.
4. **Say:** "Drag **show icon** from **Basic** under **pause (ms)**. Select its picture and choose **happy**."
5. **Say:** "Add another **pause (ms)** under it and choose **1000**."
   **They should see:** the name scrolls, a short gap, a happy face for a moment, then the name again.

Check: **forever** holds **show string**, **pause (ms) 1000**, **show icon** (happy) and **pause (ms) 1000**, in that order.

If the name scrolls once and stops, **show string** is in **on start** instead of **forever**.

## First lesson: Smiley Buttons, part 1 (button A)

Goal: button A shows a smile, button B a frown, and shaking shows a silly face. **on start** and **forever** stay empty in this lesson.

1. **Say:** "Select **Input**, the magenta category."
   **They should see:** the flyout with magenta blocks. **on button A pressed** is near the top.
2. **Say:** "Drag **on button A pressed** to an empty part of the coding area, for example under **on start**."
   **They should see:** the block sitting on its own. Nothing changes on the simulator yet. That is expected.
3. **Say:** "Select **Basic** and drag **show leds** into the gap inside **on button A pressed**."
4. **Say:** "Select squares to draw a smile. For example, two eyes in the second row, and a curved mouth in the bottom two rows."
   **They should see:** white squares in the grid. The simulator's LED screen stays dark, because the button has not been pressed.
5. **Say:** "Now select **Button A** on the left side of the simulator board."
   **They should see:** the smile appears on the LED screen and stays.

Check: if nothing happens when **Button A** is selected, check that **show leds** is bright and inside **on button A pressed**, not inside **forever** or loose.

## First lesson: Smiley Buttons, part 2 (button B and shake)

Continue from part 1.

1. **Say:** "Select **Input** and drag another **on button A pressed** into an empty part of the coding area."
2. **Say:** "Select the **A** in the new block, with the little down arrow, and choose **B**." Do this straight away: while two blocks both say **A**, only the lower one works.
   **They should see:** the new block now says **on button B pressed**.
3. **Say:** "Drag **show leds** from **Basic** into it and draw a frown."
4. **Say:** "Select **Button B** on the right side of the board."
   **They should see:** the frown.
5. **Say:** "Select **Input** and drag **on shake** into an empty part of the coding area."
   **They should see:** a white **SHAKE** button appears at the top left of the simulator board.
6. **Say:** "Put a **show leds** inside **on shake** and draw a silly face."
7. **Say:** "Now select **Button A**, then **Button B**, then **SHAKE**."
   **They should see:** smile, frown, silly face, one after the other.

Check: three event blocks, each with its own **show leds**. If A shows the frown, the dropdowns are mixed up.

## First lesson: Dice, part 1 (show a number)

Goal: shake the micro:bit to roll a number from 1 to 6. **on start** and **forever** stay empty in this lesson.

1. **Say:** "Select **Input** and drag **on shake** to an empty part of the coding area."
   **They should see:** **on shake** on its own, and a white **SHAKE** button at the top left of the simulator board.
2. **Say:** "Select **Basic** and drag **show number** into the gap inside **on shake**."
   **They should see:** **show number 0** inside **on shake**.
3. **Say:** "Select **SHAKE** on the simulator."
   **They should see:** a 0 on the LED screen. The board wobbles a little when you shake it.

Check: if **SHAKE** does nothing, look at **on shake**. Its dropdown should still say **shake**, and **show number** should be bright and inside it.

Tip: a 0 every time is right for now. The next part makes the number random.

## First lesson: Dice, part 2 (roll a random number)

Continue from part 1.

1. **Say:** "Select **Math**, the purple category, and find **pick random 0 to 10**."
2. **Say:** "Drag it by its left edge and drop it right on top of the **0** in **show number**."
   **They should see:** **show number pick random 0 to 10**. The round block now sits where the 0 was.
3. **Say:** "In **pick random**, select the **0** and type 1. Then select the **10** and type 6."
   **They should see:** **pick random 1 to 6**.
4. **Say:** "Select **SHAKE** a few times."
   **They should see:** a number from 1 to 6, often a different one each time.
5. **Say:** "From **Basic**, drag **pause (ms)** under **show number**. Select **100** and choose **2000**. Then drag **clear screen** from **Basic** under it."
   **They should see:** after a shake, the number shows for two seconds and then the screen goes dark, ready for the next roll.

Check: if the **0** in **show number** is still there and **pick random** sits loose and faded nearby, it missed the slot. Drag it onto the **0** again.

## After the lesson: what Download really does

The last step of each tutorial talks about a real micro:bit. Be honest with the learner about what Codebit can do.

- Selecting **Download** opens a short guide (**1. Connect your micro:bit to your computer**, then **2. Pair your micro:bit to your browser**), and then saves a project file named like `microbit-Flashing-Heart.json`.
- The **Pair** step only connects a micro:bit to the browser. It does not copy the program onto the board.
- The project file is not a program a micro:bit can run. It keeps the blocks so the learner can open the project again with **Import** on the Home page.

So in Codebit, the simulator is where the program runs. Good ways to finish a lesson:

- Ask the learner to show the simulator to a friend, or select **Launch in fullscreen** in the simulator toolbar to show it big.
- Select **Take Screenshot** to save a picture of the board.
- Select **Share** at the top right to make a link to the project.
- Suggest a next lesson: **Name Tag** after **Flashing Heart**, **Dice** after **Smiley Buttons**.

The project is saved automatically in this browser, under **My Projects** on the Home page.
