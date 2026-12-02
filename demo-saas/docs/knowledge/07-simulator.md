# The simulator: the on-screen micro:bit

## What the simulator is

The simulator is the picture of a micro:bit at the top of the left column of the Codebit editor. It is a pretend micro:bit that runs your program, so you can test your ideas without a real board.

The simulator shows everything a real micro:bit has:

- the 5 by 5 **LED screen** in the middle, which lights up red,
- **Button A** on the left and **Button B** on the right,
- the **Logo** (an oval with two dots) at the top middle,
- the gold **pins** strip along the bottom, with pads **0**, **1**, **2**, **3V** and **GND**.

You can select the buttons, pins and logo with your mouse to make things happen. When your code uses a sensor, such as shaking or light level, a control for it appears on the board.

Under the board is the simulator toolbar, with buttons to stop, restart, slow down, mute, take a screenshot and go fullscreen. Hold your mouse over a toolbar button to see its name.

## The simulator runs your program automatically

You don't need to press a "run" button. The simulator runs your program by itself, and starts it again every time you change your code.

Here is what happens when you change something, such as adding a block or changing a number:

1. The board turns grey for a moment while the program restarts.
2. The program starts again from the beginning, with **on start** first.
3. The board gets its colours back and your program runs. **forever** starts after **on start** has finished.

Because it restarts after every change, anything you were doing, such as a score you built up, starts over. That is normal. Sensor controls, such as the light level slider, keep the value you set.

To start your program over without changing it, select **Restart the simulator** (circular arrow) in the toolbar under the board.

In the JavaScript or Python view, the simulator waits until you pause typing for a moment. If the code has a mistake, the simulator keeps running the last version that worked until you fix it.

## Why the board changes colour

Each time your program starts, the simulator board gets a new accent colour. The colour shows on the triangles in the top left corner, the outline of the logo, and the triangles next to the **A** and **B** labels.

The colours are:

- light blue,
- yellow,
- green,
- red,
- purple.

The board never gets the same colour twice in a row, so you can see that your program really restarted. When there are two boards, they always have different colours.

When the program is stopped, restarting, or has hit an error, the accent colour turns grey and the lit LEDs turn grey too. This tells you the program is not running right now.

If the board stays grey, look under the toolbar. A red box means there is an error message to read. If there is no message, the program is stopped: select the green **Start the simulator** button (triangle) to run it again.

## Stop and play the simulator

The first button in the toolbar under the simulator board is **Stop the simulator**. It has a black square icon.

To stop your program:

1. Select **Stop the simulator** (square) under the board.
2. The program stops, the sound stops and the board turns grey.
3. The button changes into a green play triangle called **Start the simulator**.

To run your program again:

1. Select **Start the simulator** (green triangle) in the same place.
2. The program starts again from the beginning, with **on start**.

Stopping is handy when a program plays sound that you want to stop, or when you want to look at your blocks without the screen changing.

Changing your code also starts the program again, even if it was stopped.

## Restart the simulator

**Restart the simulator** is the second button in the toolbar under the simulator board. It has a circular arrow.

Select it to start your program again from the very beginning. The program resets:

- the LED screen clears,
- variables go back to their starting values,
- **on start** runs again, then **forever** starts.

The values you set on sensor controls, such as the light level or temperature, stay as they were.

Use **Restart the simulator** when:

- you want to test your program from the start, for example to see a welcome message again,
- a game is over and you want to play again,
- the board is showing something strange and you want a fresh start.

You don't need to restart after changing your code. The simulator restarts by itself after every change.

## Slow-Mo: run the program slowly

The **Slow-Mo** button is the third button in the toolbar under the simulator board. It has a small bug icon.

Select **Slow-Mo** to make your program run much slower: every pause and scroll takes about ten times longer, and each block waits a little before the next one runs. This helps you see exactly what your program does, one step at a time. It is great for finding mistakes, which is called debugging.

For example, if a light flashes too fast to see, or an animation skips a picture, turn on **Slow-Mo** and watch carefully.

While **Slow-Mo** is on, its button stays highlighted. To go back to normal speed, select the **Slow-Mo** button again.

Tip: if your program seems slow for no reason, check whether **Slow-Mo** is still turned on.

## Mute the simulator sound

The mute button is in the middle of the toolbar under the simulator board, on its own. It has a speaker icon and is called **Mute audio**.

Select **Mute audio** to turn off all sound from the simulator. The icon changes to a crossed-out speaker and the button is now called **Unmute audio**. Select it again to turn the sound back on.

Codebit remembers your choice in this browser, so the simulator stays muted next time.

If you don't hear any sound from a **Music** block, check:

1. Is the simulator muted? Select **Unmute audio**.
2. Is your computer's volume turned up?
3. Does your program set the volume very low with **set volume**? The default is 127 out of 255.
4. Have you clicked on the page at least once? Some browsers only allow sound after you click on the page.

## Take a screenshot of the simulator

**Take Screenshot** is the first button in the last group of the toolbar under the simulator board. It has a camera icon.

Select **Take Screenshot** to save a picture of the simulator board, showing what is on the LED screen right now. The picture is saved as `microbit-screenshot.png`, usually in your Downloads folder. Sensor controls, such as the **SHAKE** button or sliders, are left out of the picture. When there are two boards, the picture shows the first one.

It is useful for:

- adding a picture of your project to a worksheet or a slideshow,
- showing a teacher or friend what your program displays,
- keeping a record of a drawing you made with **show leds**.

Tip: to capture a moving animation at the right moment, select **Stop the simulator** first so the picture holds still, then select **Take Screenshot**. Or turn on **Slow-Mo** to make it easier to catch the moment.

## Fullscreen simulator

**Launch in fullscreen** is the last button in the toolbar under the simulator board. It has an icon with arrows pointing outwards.

Select **Launch in fullscreen** to show the simulator big, over the whole page, with your project's name at the top. This is useful for:

- showing your project to the class on a projector,
- playing a game you made,
- looking closely at the LED screen.

You can still use the board in fullscreen: select **Button A**, **Button B**, the pins, the logo and the sensor controls as usual. The toolbar is there too.

To leave fullscreen, select **Exit fullscreen** (the last toolbar button, arrows pointing inwards) or press the Esc key on your keyboard.

## Press buttons A, B and A+B on the simulator

The simulator board has two buttons, just like a real micro:bit:

- **Button A** is on the left side of the LED screen, with an **A** label under it.
- **Button B** is on the right side of the LED screen, with a **B** label above it.

To press a button, select it with your mouse. The button looks pressed while you hold it. Letting go counts as a full press, which runs your **on button A pressed** block.

To press both buttons together for **on button A+B pressed**, use the small extra button labelled **A+B**, under **Button B** on the right. It appears on the board only when your code uses **A+B**. Its name for screen readers is **Buttons A and B**.

Holding the mouse down on a button keeps it pressed, which is useful for testing **button A is pressed** inside **forever**.

Keyboard: you can also move to a button with the Tab key and press it with the Space bar or Enter key.

## Touch pins 0, 1, 2 and the logo on the simulator

The gold strip at the bottom of the simulator board has five pads: **0**, **1**, **2**, **3V** and **GND**.

To touch a pin:

1. Make sure your code uses a pin, for example **on pin P0 pressed** from **Input**.
2. Select the gold pad labelled **0** at the bottom left of the board.
3. Letting go counts as a full press and runs **on pin P0 pressed**.

Pads **1** and **2** work the same way for **P1** and **P2**. On a real micro:bit you must also hold **GND**, but on the simulator you just select the pad.

When your code reads a pin with blocks from **Pins**, such as **analog read pin P0**, you can also drag up and down on a pad to give it an input level from 0 to 1023. The hole in the pad fills with colour to show the level.

The **Logo** is the oval with two dots at the top middle of the board. Select it to test **on logo pressed** and **logo is pressed** from the **micro:bit (V2)** part of **Input**. Hold the mouse down on the logo for at least one second for **long pressed**.

## The SHAKE button, gestures and tilting the board

When your code uses **on shake** or **is shake gesture** from **Input**, a white **SHAKE** button appears at the top left of the simulator board.

To shake the simulated micro:bit, select **SHAKE**. The board wobbles and your **on shake** blocks run, just as if you shook a real micro:bit. You can select **SHAKE** as many times as you like, for example to roll a dice again and again.

When your code uses another gesture, such as **tilt left**, **logo up** or **free fall**, a small dropdown that says **gesture** appears under the board. Choose a gesture from it to make it happen.

When your code reads tilt or motion, such as **acceleration (mg)**, **rotation (°)** or the **tilt**, **logo** and **screen** gestures, you can tilt the board: press the mouse on an empty part of the board and drag. The board leans towards the mouse. Let go to make it flat again. With the keyboard, select the board and use the arrow keys.

If you don't see **SHAKE**, check that your program really uses **on shake** and that its dropdown still says **shake**.

## Light level, temperature, compass and sound controls

Extra controls appear on the simulator board only when your code uses that sensor. This keeps the simulator tidy.

- **Light level**: a white slider with a sun icon at the top left of the board. It appears when your code uses **light level**. Drag it up for bright light and down for darkness, from 0 (dark) to 255 (bright). It starts at 128.
- **Temperature**: a thermometer near the top left, for **temperature (°C)**. Drag it to change the temperature, from -5 °C to 50 °C. It starts at 21 °C.
- **Compass heading**: a round dial with N, E, S and W at the top right, for **compass heading (°)**. Drag the red needle around, from 0 to 359 degrees. 0 is north, 90 is east, 180 is south, 270 is west. It starts at 90.
- **Sound level**: a slider with a microphone icon on the right side, for **sound level** or **on loud sound**. Slide it up for a loud noise, from 0 (silent) to 255 (loud). It starts at 0.

These controls also work with the keyboard: select one, then use the arrow keys. They keep their values when the program restarts.

## Two boards appear for radio programs

When your code uses any **Radio** block, such as **radio send number** or **on radio received**, the simulator shows two micro:bit boards, labelled **micro:bit 1** and **micro:bit 2**.

This lets you test radio messages:

- Both boards run the same program.
- When one board sends a message, the other board receives it.
- Each board has its own accent colour, so you can tell them apart.

For example, with **on button A pressed** → **radio send string "Hi"** and **on radio received receivedString** → **show string receivedString**:

1. Select **Button A** on **micro:bit 1**.
2. Watch "Hi" scroll on **micro:bit 2**.

Both boards use the same group from **radio set group**, because they run the same program. On real micro:bits, each board needs the same group number to hear the other.

When you remove all the radio blocks, the second board goes away.

## Show data Simulator: the serial console

When your code uses a **Serial** block, such as **serial write line** or **serial write value "x" = 0**, a button with a chart icon appears under the simulator toolbar. It says **Show data** with **Simulator** under it.

To see the data:

1. Add a **Serial** block to your program. **Serial** is under **Advanced** in the toolbox.
2. Select **Show data Simulator** under the board.
3. A **Serial** panel opens under the button. It lists the lines your program sends, newest at the bottom, and counts them. Lines that are numbers, or a name and a number like `x:5` from **serial write value**, also appear as a line chart above the list.

Until data arrives, it says "Nothing received yet." With two radio boards, buttons at the top let you choose **micro:bit 1** or **micro:bit 2**.

To close the panel, select **Hide data** (the X at its top right). The panel keeps the most recent 500 lines.

## Error messages under the simulator

If something goes wrong when your program runs, the simulator stops, the board turns grey and a red box with a message appears under the toolbar. The message often starts with the line number of the code that caused the problem, for example "Line 3: ...".

What to do:

1. Read the message under the board.
2. If you just changed something, select **Undo** (bottom right of the editor) to go back.
3. If you are in the **JavaScript** or **Python** view, find that line number on the left of the code. Mistakes are also underlined in red: hold your mouse over the red line to read the message.
4. Fix the mistake. The simulator restarts by itself when the code changes.

Common causes are typos in JavaScript or Python, a missing bracket or quote, and using a block or name that does not exist.

Programs built only from blocks rarely show errors, because blocks only fit together in ways that work.

## Hide or show the simulator

The simulator can be hidden to give more space to your blocks.

To hide it:

1. Find the narrow grey tab on the right edge of the simulator column, about halfway down, between the simulator and the toolbox.
2. Select the tab. It has a small white arrow pointing left and is called **Hide the simulator**.
3. The simulator column shrinks to a thin strip. The **Download** button shrinks to a download icon.

To show it again:

1. Select the grey tab on the thin strip. Its arrow now points right and it is called **Show the simulator**.
2. The simulator comes back, showing your latest program.

Codebit remembers whether the simulator is hidden, in this browser.

If you can't see the simulator at all, it is probably hidden. Look for the grey tab at the far left of the editor, just left of the toolbox, and select it.
