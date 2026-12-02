# Block reference: every toolbox category

## Basic category blocks

**Basic** (blue) is the first category in the toolbox, between the simulator and the coding area. It has the blocks for the LED screen and the main program blocks. Values in the block names are the defaults.

- **show number 0**: shows a number on the LED screen. A single digit stays still; longer numbers scroll.
- **show leds**: draws a picture on a 5 by 5 grid. Select squares to turn lights on (all off at first).
- **show icon** (heart): shows one of 40 ready-made icons, such as **happy**, **sad**, **yes** or **duck**.
- **show string "Hello!"**: scrolls text across the screen, one letter at a time. One letter stays still.
- **clear screen**: turns off all the LEDs.
- **forever**: runs the blocks inside again and again, forever.
- **on start**: runs the blocks inside once, when the program starts.
- **pause (ms) 100**: waits before the next block. Choose **100**, **200**, **500**, **1000** or **2000** milliseconds (1000 ms = 1 second).
- **show arrow North**: shows an arrow. Choose **North**, **North East**, **East**, **South East**, **South**, **South West**, **West** or **North West**.

Most beginner projects use only **Basic** blocks plus one event from **Input**.

## Input category blocks

**Input** (magenta) is the second category: events for buttons, movement and touch, and blocks that read the sensors.

- **on button A pressed**: runs when a button is pressed. Choose **A**, **B** or **A+B**.
- **on shake**: runs on a movement. Choose **shake**, **logo up**, **logo down**, **screen up**, **screen down**, **tilt left**, **tilt right**, **free fall**, **3g**, **6g** or **8g**.
- **on pin P0 pressed**: runs when pin **P0**, **P1** or **P2** is touched (or **released**).
- **button A is pressed**: true while the button is held down (hexagon).
- **acceleration (mg) x**: movement force along **x**, **y**, **z** or overall **strength**.
- **pin P0 is pressed**: true while a pin is touched (hexagon).
- **light level**: brightness on the LED screen, from 0 (dark) to 255 (bright).
- **compass heading (°)**: direction the board points, from 0 to 359. 0 is north.
- **temperature (°C)**: the temperature in degrees Celsius.
- **is shake gesture**: true while a gesture is happening (hexagon).

Under the **micro:bit (V2)** heading:

- **on loud sound**: runs when the microphone hears a **loud** (or **quiet**) sound.
- **on logo pressed**: runs when the logo is **pressed**, **released**, **touched** or **long pressed**.
- **logo is pressed**: true while the logo is touched (hexagon).
- **sound level**: how loud it is, from 0 (silent) to 255 (loud).

## Input more blocks

The **more** row appears just under **Input** in the toolbox after you select **Input**. It has extra sensor blocks.

- **calibrate compass**: no longer needed, because the compass calibrates itself.
- **magnetic force (µT) x**: the magnetic field in micro-teslas along **x**, **y**, **z** or overall **strength**.
- **rotation (°) pitch**: how far the board is tipped, in degrees. Choose **pitch** (forward and back) or **roll** (side to side).
- **running time (ms)**: milliseconds since the program started.
- **running time (micros)**: microseconds since the program started.
- **on pin P0 released**: runs when you let go of pin **P0**, **P1** or **P2**.
- **set accelerometer range 1g**: how strong a movement the motion sensor can measure: **1g**, **2g**, **4g** or **8g**.

Under the **micro:bit (V2)** heading:

- **set loud sound threshold to 128**: how loud a noise must be (0 to 255) to count as a **loud** (or **quiet**) sound for **on loud sound**.

## Music category blocks: melody, tone and volume

**Music** (red, headphones icon) is the third category in the toolbox. It plays notes, tunes and sounds through the speaker. Its flyout groups the blocks under headings. These are the first three groups.

**Melody**
- **play melody ... at tempo 120 (bpm) until done**: plays your own 8-note tune from the melody editor.

**Tone**
- **play tone Middle C for 1 beat until done**: plays one note. Pick the note on a piano and the length in beats.
- **ring tone (Hz) Middle C**: plays a note until another sound starts or sounds stop.
- **rest for 1 beat**: silence for a number of beats.
- **Middle C**: a round note block for slots that need a note.

**Volume**
- **set volume 127**: loudness from 0 to 255.
- **volume**: the current volume.
- **stop all sounds**: stops every sound.

The last dropdown on **play** blocks is **until done** (the next block waits), **in background** (the next blocks run while it plays) or **looping in background** (it repeats).

## Music category blocks: tempo, built-in melodies and sounds

These blocks are further down the **Music** flyout (red, third category in the toolbox), under the **Tempo**, **Melody Advanced** and **micro:bit (V2)** headings.

**Tempo**
- **change tempo by (bpm) 20**: plays faster (or slower with a negative number).
- **set tempo to (bpm) 120**: beats per minute.
- **1 beat**: the length of a beat in milliseconds. Choose **1**, **1/2**, **1/4**, **1/8**, **1/16**, **2** or **4**.
- **tempo (bpm)**: the current tempo.

**Melody Advanced**
- **play dadadum in background**: plays a built-in tune, such as **birthday**, **entertainer**, **nyan**, **power up** or **jump down**.
- **stop melody all**: stops **all**, **foreground** or **background** melodies.
- **music on melody note played**: runs when a melody plays a note, starts, ends or repeats.

**micro:bit (V2)**
- **play sound giggle until done**: plays a sound effect: **giggle**, **happy**, **hello**, **mysterious**, **sad**, **slide**, **soaring**, **spring**, **twinkle** or **yawn**.
- **sound is playing**: true while a sound plays (hexagon).
- **set built-in speaker OFF**: turns the speaker **ON** or **OFF**.

A beat's length depends on the tempo. At the starting tempo of 120 beats per minute, one beat lasts half a second.

## LED category blocks

**LED** (dark purple, switch icon) is the fourth category. Its blocks control single lights on the 5 by 5 LED screen using **x** and **y**. **x** goes across, from 0 on the left to 4 on the right. **y** goes down, from 0 at the top to 4 at the bottom. Selecting an x or y number opens a slider from 0 to 4.

- **plot x 0 y 0**: turns one LED on.
- **toggle x 0 y 0**: switches one LED: on becomes off, off becomes on.
- **unplot x 0 y 0**: turns one LED off.
- **point x 0 y 0**: true if that LED is on (hexagon).
- **plot bar graph of 0 up to 0**: draws a bar graph of a value. With **up to 0**, the scale adjusts by itself.

**LED more** (the **more** row under **LED**):

- **plot x 0 y 0 brightness 255**: turns an LED on at a brightness from 0 to 255.
- **point x 0 y 0 brightness**: how bright that LED is, 0 to 255.
- **brightness**: the brightness of the whole screen.
- **set brightness 255**: sets the whole screen's brightness, 0 (off) to 255 (full).
- **led enable false**: turns the whole display off (**false**) or on (**true**).
- **stop animation**: stops scrolling text or numbers right away.
- **set display mode black and white**: choose **black and white** or **greyscale**.

## Radio category blocks

**Radio** (pink, signal bars icon) is the fifth category. It sends messages between micro:bits without wires. Micro:bits only hear each other when they use the same group number.

**Group**
- **radio set group 1**: chooses the group to talk on. Put it in **on start**.

**Send**
- **radio send number 0**: sends a number.
- **radio send value "name" = 0**: sends a name (up to 8 characters) and a number together.
- **radio send string ""**: sends some text.

**Receive**
- **on radio received receivedNumber**: runs when a number arrives. **receivedNumber** holds it.
- **on radio received name value**: runs when a name and value arrive.
- **on radio received receivedString**: runs when text arrives. **receivedString** holds it.
- **received packet signal strength**: facts about the last message: **signal strength**, **time** or **serial number**.

**Radio more** (the **more** row under **Radio**):

- **radio set transmit power 7**: how strong the signal is. 7 is the strongest.
- **radio set transmit serial number true**: also sends this board's serial number.
- **radio set frequency band 0**: changes the radio channel.
- **radio raise event from source MICROBIT_ID_BUTTON_A with value MICROBIT_EVT_ANY**: sends an event to nearby micro:bits.

On the simulator, a second board appears when your code uses the radio.

## Loops category blocks

**Loops** (green, circular arrow icon) is the sixth category. Loops repeat blocks.

- **repeat 4 times do**: runs the blocks inside a set number of times.
- **while false do**: runs the blocks inside again and again while a condition is true. Drop a hexagon block from **Logic** into the **false** slot.
- **for index from 0 to 4 do**: repeats while counting. **index** is 0 the first time, then 1, 2, 3 and 4 (five times in total).
- **for element value of list do**: runs once for each item in an array. **value** holds the item.
- **every 500 ms**: an event block that runs on a timer. Choose **100**, **200**, **500**, **1000** or **2000** ms.
- **break**: leaves the loop straight away.
- **continue**: skips the rest of this turn of the loop and starts the next one.
- **pause until true**: waits until a condition becomes true.

**repeat** and **for** go inside **on start**, **forever** or an event. **every 500 ms** sits on its own in the coding area, like **forever**.

## Logic category blocks

**Logic** (teal, crossing arrows icon) is the seventh category. It makes decisions. Its true/false blocks are hexagons (six-sided, pointy ends).

**Conditionals**
- **if true then**: runs the blocks inside only when the condition is true. The **+** at the bottom of the block adds an **else** part.
- **if true then else**: runs one group of blocks when true, the other when false. Here the **+** adds an **else if** part. The **−** next to **else** or an **else if** removes that part.

**Comparison**
- **0 = 0**: compares two numbers. The dropdown has **=**, **≠**, **<**, **≤**, **>** and **≥**.
- **0 < 0**: true if the first number is smaller (the same block with **<** chosen).
- **"" = ""**: compares two pieces of text.

**Boolean**
- **and**: true if both sides are true. The dropdown switches it to **or**.
- **or**: true if at least one side is true.
- **not**: flips true to false and false to true.
- **true**: the value true.
- **false**: the value false.

The **true** in **if true then** is a dropdown: you can switch it to **false**, or drop a comparison such as **0 = 0**, or an **Input** block such as **button A is pressed**, on top of it.

## Variables category blocks

**Variables** (red, three bars icon) is the eighth category. It starts with one button and shows blocks once you have made a variable.

- **Make a Variable...**: a button at the top of the flyout. It opens the **New variable name:** dialog. Type a name and select **Ok**.

After you make a variable (for example **score**), the flyout shows:

- **score**: a round block with the variable's current value. There is one for each variable.
- **set score to 0**: puts a value in the variable.
- **change score by 1**: adds to the variable. Use a negative number to subtract.

The dropdown on **set** and **change** chooses the variable. It also has **Rename variable...** and **Delete the "score" variable**.

Some blocks make their own variables: **index** and **value** in **Loops**, **list** in **Arrays**, **receivedNumber**, **receivedString**, **name** and **value** in **Radio**, and **sprite** in **Game**. They appear in the **Variables** flyout too.

## Math category blocks

**Math** (purple, calculator icon) is the ninth category. Its blocks are round and give back numbers (except one hexagon).

- **0 + 0**, **0 - 0**, **0 × 0**, **0 ÷ 0**: add, subtract, multiply and divide. The dropdown switches between **+**, **-**, **×**, **÷** and `**` (power, for example 2 `**` 3 is 8).
- **0**: a number block. Type any number.
- **remainder of 0 / 1**: what is left over after dividing.
- **min of 0 and 0**: the smaller number. The dropdown switches to **max** (the larger one).
- **absolute of 0**: the number without a minus sign.
- **square root 0**: the dropdown also has **sin**, **cos** and **tan** (angles in radians).
- **round 0**: rounds to a whole number. The dropdown also has **ceiling** (up), **floor** (down) and **truncate**.
- **pick random 0 to 10**: a random whole number between the two numbers, both included.
- **constrain 0 between 0 and 0**: keeps a number inside a range.
- **map 0 from low 0 high 1023 to low 0 high 4**: changes a number from one range to another.
- **pick random true or false**: a coin flip (hexagon).
- **convert 0 from degrees to radians**: for angles.
- **π**: a maths constant. The dropdown also has **e**, **ln(2)**, **ln(10)**, **log₂(e)**, **log₁₀(e)**, **√½** and **√2**.

## Functions category blocks

**Functions** (blue, f(x) icon) is under **Advanced**. Select **Advanced** near the bottom of the toolbox to show it. It is the first category that appears under **Advanced**.

- **Make a Function...**: a button at the top of the flyout. It opens the **Edit Function** dialog, where you name the function and add parameters with the **Boolean**, **Text**, **Number** and **Array** buttons.
- **function doSomething**: the function itself. It sits on its own in the coding area and holds the blocks the function runs. Codebit adds it to the coding area when you finish the dialog.
- **call doSomething**: runs the function. There is one **call** block for each function you have made, with its own name.
- **return**: stops the function, and can hold a value to send back. Nothing snaps under it. **call** and **return** appear only after you make a function.

Use a function when you need the same group of blocks in more than one place. Change the function once and every **call** uses the new version.

## Arrays category blocks

**Arrays** (orange, list icon) is under **Advanced**. An array is a list of values kept in one variable, such as a list of numbers or names. The first item is at position 0.

**Create**
- **set list to array of 0 1**: makes a list of numbers. Select **+** or **−** to add or remove items.
- **set text_list to array of "a" "b" "c"**: makes a list of text.
- **empty array**: a list with nothing in it.

**Read**
- **length of array list**: how many items are in the list.
- **list get value at 0**: the item at a position.
- **list get and remove value at 0**: takes out the item at a position and gives it back.
- **get and remove last value from list**: takes out the last item.
- **get and remove first value from list**: takes out the first item.
- **get random value from list**: a random item.

**Modify**
- **list set value at 0 to**: replaces the item at a position.
- **list add value to end**: adds an item at the end.
- **remove last value from list**: removes the last item.
- **remove first value from list**: removes the first item.
- **list insert at beginning**: adds an item at the start.
- **list insert at 0 value**: adds an item at a position.
- **list remove value at 0**: removes the item at a position.

**Operations**
- **list find index of**: the position of an item, or -1 if it is not there.
- **reverse list**: turns the list back to front.

## Text category blocks

**Text** (gold, "T" icon) is under **Advanced**. Text is any mix of letters, numbers and spaces, written between quotes like "Hello". Positions start at 0.

- **""**: a piece of text. Type inside the quotes.
- **length of "Hello"**: how many letters (including spaces) are in the text.
- **join "Hello" "World"**: sticks pieces of text together. Select **+** or **−** to add or remove pieces. Use it to make messages like "Score: " plus a number.
- **parse to number "123"**: turns text such as "123" into the number 123.
- **split "this" at " "**: cuts text into an array of pieces wherever the separator appears.
- **"this" includes ""**: true if the text contains the search text (hexagon).
- **"this" find index of ""**: where the search text starts, or -1 if it is not found.
- **"this" is empty**: true if the text has no letters (hexagon).
- **substring of "this" from 0 of length 10**: a part of the text.
- **compare "this" to ""**: 0 if both are the same, otherwise a number that says which comes first.
- **char from "this" at 0**: the letter at a position.
- **char code from "this" at 0**: the code number of the letter at a position.
- **convert 0 to text**: turns a number into text.
- **text from char code 0**: turns a code number into a letter.

## Game category blocks

**Game** (dark green, gamepad icon) is under **Advanced**. A sprite is one LED that moves around the screen.

- **set sprite to create sprite at x: 2 y: 2**: makes a sprite (pointing right) in the **sprite** variable.
- **delete sprite**: removes the sprite from the screen.
- **sprite is deleted**: true if it was deleted (hexagon).
- **sprite move by 1**: moves the sprite the way it faces.
- **sprite turn right by (°) 45**: turns the sprite **right** or **left**.
- **sprite change x by 1**: changes **x**, **y**, **direction**, **brightness** or **blink**.
- **sprite set x to 0**: sets one of those properties.
- **sprite x**: gives back a property (round block).
- **is sprite touching**: true if it shares an LED with the sprite in the slot.
- **is sprite touching edge**: true if it is at the edge of the screen.
- **sprite if on edge, bounce**: turns around at the edge.
- **remove life 1**, **add life 1**, **set life 3**: lives. At zero lives, game over.
- **set score 0**, **change score by 1**: the score.
- **start countdown (ms) 10000**: a game timer. The game ends when time runs out.
- **score**: the current score.
- **game over**: ends the game and shows the score.
- **is game over**, **is paused**, **is running**: true/false game checks.

**Game more**: **pause** stops the game drawing so you can show something else; **resume** starts it again.

## Images category blocks

**Images** (purple, picture icon) is under **Advanced**. An image is a picture for the LED screen that you can keep in a variable and show later, or scroll.

- **show image myImage at offset 0**: shows an image. The offset says which column to start from.
- **scroll image myImage with offset 1 and interval (ms) 200**: slides an image across the screen, moving 1 column every 200 milliseconds.
- **create image**: a 5 by 5 grid to draw an image. Select squares to turn them on.
- **create big image**: a 10 by 5 grid, two screens wide, good for scrolling.
- the round arrow picture block (North at first): gives the number of an arrow, 0 for North, then clockwise up to 7 for North West.
- **icon image heart**: one of the 40 icons as an image.
- **arrow image North**: one of the 8 arrows as an image.

To use an image: make a variable such as **myImage**, put **set myImage to** in **on start** with **create image** (or **icon image**) in its slot, then use **show image myImage at offset 0** or **scroll image** to display it.

## Pins category blocks

**Pins** (dark red, target icon) is under **Advanced**. Pins are the gold pads at the bottom of the micro:bit. They connect to lights, motors, sensors and buzzers.

- **digital read pin P0**: reads a pin as 0 (off) or 1 (on).
- **digital write pin P0 to 0**: sets a pin to 0 or 1 (slider 0 to 1).
- **analog read pin P0**: reads a pin as a number from 0 to 1023.
- **analog write pin P0 to 1023**: sets a pin to a level from 0 to 1023, for example to dim a light.
- **map 0 from low 0 high 1023 to low 0 high 4**: changes a number from one range to another.
- **analog set period pin P0 to (µs) 20000**: sets the pulse length for analog output.
- **set audio pin P0**: chooses which pin sound comes out of.
- **set audio pin enabled false**: turns sound on the pins on or off.

**Servo**
- **servo write pin P0 to 180**: turns a servo motor to an angle from 0 to 180 degrees.
- **servo set pulse pin P0 to (µs) 1500**: sets the servo's pulse width.

The pin dropdowns list **P0**, **P1**, **P2** and more pins. On the simulator, the pads labelled **0**, **1** and **2** are pins P0, P1 and P2.

## Pins more blocks

The **more** row appears just under **Pins** after you select **Pins** (under **Advanced**). These blocks are for advanced electronics.

- **digital pin P0** and **analog pin P0**: a round block that gives the pin itself.
- **set pull pin P0 to up**: sets the pin's pull to **up**, **down** or **none**.
- **analog pitch 0 for (ms) 0**: plays a tone on the pitch pin.
- **set pin P0 to emit edge events**: sends **edge**, **pulse**, **touch** or **none** events.
- **analog set pitch pin P0**: chooses the pitch pin.

**Pulse**
- **on pin P0 pulsed high**: runs when a pin gets a **high** or **low** pulse.
- **pulse duration (µs)**: how long the last pulse was.
- **pulse in (µs) pin P0 pulsed high**: measures a pulse.

**I2C**
- **i2c read number at address 0 of format Int8LE repeated false**: reads a number from a connected chip.
- **i2c write number at address 0 with value 0 of format Int8LE repeated false**: writes a number to it.

**SPI**
- **spi frequency 1000000**, **spi format bits 8 mode 3**, **spi write 0**, **spi set pins MOSI P0 MISO P0 SCK P0**: talk to SPI devices.

**micro:bit (V2)**
- **set P0 to touch mode capacitive**: sets **P0**, **P1**, **P2** or the **logo** to **capacitive** or **resistive** touch.

## Serial category blocks

**Serial** (navy, USB icon) is under **Advanced**. Serial sends text and numbers from the micro:bit to a computer, one line at a time. On the simulator, a **Show data Simulator** button appears under the board when your code uses serial.

- **serial write line ""**: sends text and starts a new line.
- **serial write number 0**: sends a number.
- **serial write value "x" = 0**: sends a name and a number, good for charts.
- **serial write string ""**: sends text without a new line.
- **serial write numbers**: sends a list of numbers (an array of 0 and 1 at first).
- **serial read line**: reads a line of text sent to the micro:bit.
- **serial read until new line ( )**: reads text until a chosen symbol, such as a comma.
- **serial on data received new line ( )**: runs when that symbol arrives.
- **serial read string**: reads whatever text has arrived.
- **serial redirect to TX P0 RX P1 at baud rate 115200**: uses pins instead of USB.
- **serial redirect to USB**: goes back to USB.

**Serial more**: **serial set tx buffer size to 32**, **serial set rx buffer size to 32**, **serial read buffer 0**, **serial write buffer**, **serial set write line padding to 0**, and under **Configuration**, **serial set baud rate 115200**.

## Control category blocks

**Control** (dark grey, stacked boxes icon) is the last category under **Advanced**. It has advanced blocks for timing and events.

- **wait for event from 0 with value 0**: waits until a certain event happens.
- **run in background**: runs the blocks inside at the same time as the rest of the program.
- **millis (ms)**: milliseconds since the micro:bit turned on.
- **reset**: restarts the micro:bit, like pressing its reset button.
- **wait (µs) 4**: a very short wait, in microseconds.
- **raise event from source MICROBIT_ID_BUTTON_A with value MICROBIT_EVT_ANY**: makes an event happen.
- **on event from MICROBIT_ID_BUTTON_A with value MICROBIT_EVT_ANY**: runs when that event happens.
- **event timestamp**: when the last event happened.
- **event value**: the value of the last event.

**Control more** (the **more** row under **Control**):

- **MICROBIT_EVT_ANY**: a round block for choosing an event value.
- **MICROBIT_ID_BUTTON_A**: a round block for choosing an event source.
- **device name**: a friendly name made from the board's serial number.
- **device serial number**: the board's unique number.

Most projects never need **Control**. **run in background** and **millis (ms)** are the most useful ones for beginners.

## Extensions and Advanced rows in the toolbox

Two rows near the bottom of the toolbox are not ordinary categories.

**Extensions** is the grey row with a plus-in-a-circle icon, just under **Math**. Selecting it opens the **Extensions** dialog instead of a flyout. Adding an extension there does not add new categories or blocks to the toolbox yet. Every block used in the Codebit guides and project recipes is already in the toolbox.

**Advanced** is the dark row with an arrow, under **Extensions**. Select it to show eight more categories below it:

1. **Functions**: make your own named groups of blocks.
2. **Arrays**: lists of values.
3. **Text**: work with words and letters.
4. **Game**: sprites, score and lives.
5. **Images**: pictures you can store and scroll.
6. **Pins**: electronics on the gold pins.
7. **Serial**: send data to a computer.
8. **Control**: advanced timing and events.

Select **Advanced** again to hide them. The arrow on the **Advanced** row points down when they are hidden and up when they are shown.
