# on start, forever and events

## What the on start block does

**on start** is a blue block in the **Basic** category. Every new Codebit project already has one in the coding area, at the top left.

Blocks inside **on start** run one time, when the program starts. On the simulator, the program starts again every time you change your code or select **Restart the simulator** (circular arrow) under the board.

Use **on start** for things that should happen once at the beginning:

- show a welcome message, for example **show string "Hello!"**,
- set a variable to its first value, for example **set score to 0**,
- choose a radio group with **radio set group 1**,
- create a game sprite with **set sprite to create sprite at x: 2 y: 2**.

Blocks in **on start** run from top to bottom. When the last one finishes, **on start** is done. It does not repeat. If you want something to keep happening, put it in **forever** instead.

One **on start** block is all you need. If you deleted it by mistake, drag a new one from **Basic**.

## What the forever block does

**forever** is a blue block in the **Basic** category. Every new project already has one in the coding area, to the right of **on start**.

Blocks inside **forever** run from top to bottom, and then start again from the top, over and over, for as long as the micro:bit is on.

Use **forever** for things that should keep happening:

- an animation, such as a heart that flashes,
- checking a sensor again and again, such as **light level** or **temperature (°C)**,
- moving a game sprite across the screen.

For example, a flashing heart:

1. Drag **show icon** from **Basic** into **forever** and keep the heart.
2. Drag another **show icon** under it and choose **small heart**.

The two pictures now swap again and again.

**forever** starts after **on start** has finished. While **forever** is running, events like **on button A pressed** still work. Add a **pause (ms)** block inside **forever** if things happen too fast to see.

## on start or forever: which one should I use?

Ask yourself: "Should this happen once, or again and again?"

- **Once, at the beginning** → put it in **on start**. Examples: show a welcome message, set **score** to 0, set the radio group, create a game sprite.
- **Again and again** → put it in **forever**. Examples: an animation, reading a sensor, moving a sprite, checking whether a button is held down.
- **Only when something happens** → use an event block from **Input**, such as **on button A pressed** or **on shake**. Examples: show a smile when A is pressed, roll a dice when the micro:bit is shaken.

A common mistake is putting a picture in **on start** and wondering why it never changes. **on start** only runs once. Another common mistake is putting **set score to 0** in **forever**, which keeps resetting the score.

You do not have to use both blocks. If you do not need one of them, you can leave it empty or delete it. An empty **on start** or **forever** does nothing.

## What is an event block?

An event block runs the blocks inside it when something happens. That "something" is the event. Examples: a button is pressed, the micro:bit is shaken, or a radio message arrives.

Event blocks look like **forever**: they have a flat top and a C-shaped mouth that holds other blocks. They sit on their own in the coding area. You never put an event block inside another block.

The most-used event blocks are:

- **on button A pressed** in **Input** (button A, B or A+B),
- **on shake** in **Input** (shake, tilt and other gestures),
- **on pin P0 pressed** in **Input** (touching a gold pin),
- **on logo pressed** in **Input**, under **micro:bit (V2)**,
- **on loud sound** in **Input**, under **micro:bit (V2)**,
- **on radio received receivedNumber** in **Radio**,
- **every 500 ms** in **Loops** (a timer).

Use only one block for each event. For example, put everything that should happen when A is pressed inside a single **on button A pressed** block. If there are two, only the one lower down in the coding area works.

## on button A pressed

**on button A pressed** is in the **Input** category (magenta). It runs the blocks inside it each time button A is pressed and let go.

To use it:

1. Select **Input** in the toolbox.
2. Drag **on button A pressed** into an empty part of the coding area.
3. Put blocks inside it, for example **show icon** with a **happy** face from **Basic**.
4. Test it: select **Button A** on the left side of the simulator board.

The dropdown lets you choose which button:

- **A**: the button on the left of the LED screen.
- **B**: the button on the right of the LED screen.
- **A+B**: both buttons pressed together. On the simulator, a small extra button labelled **A+B** appears on the board when your code uses it.

To react to both A and B, use two blocks: one **on button A pressed** and a second one changed to **B**.

To check whether a button is being held down right now, use the hexagon block **button A is pressed** inside an **if** block instead.

## on shake and other gestures

**on shake** is in the **Input** category. It runs the blocks inside it when the micro:bit is shaken.

To use it:

1. Select **Input** in the toolbox.
2. Drag **on shake** into the coding area.
3. Put blocks inside, for example **show number** with **pick random 1 to 6** for a dice.
4. Test it: select the white **SHAKE** button that appears at the top left of the simulator board when your code uses shake.

The dropdown has other movements, called gestures: **shake**, **logo up**, **logo down**, **screen up**, **screen down**, **tilt left**, **tilt right**, **free fall**, **3g**, **6g** and **8g**. "Logo up" means the micro:bit is held upright with the logo at the top. **3g**, **6g** and **8g** mean very strong bumps.

On the simulator, when your code uses a gesture other than shake, a small **gesture** dropdown appears under the board. Choose a gesture from it, such as **tilt left**, to make it happen.

To check whether a gesture is happening right now, use the hexagon block **is shake gesture** in **Input** inside an **if** block.

## on pin P0 pressed (touching the pins)

**on pin P0 pressed** is in the **Input** category. It runs the blocks inside it when you touch pin 0, one of the gold pads at the bottom of the micro:bit.

On a real micro:bit, you hold the **GND** pin with one hand and touch pin **0** with the other, so a tiny current flows through you. On the simulator, just select the gold pad labelled **0** at the bottom of the board.

To use it:

1. Select **Input** in the toolbox.
2. Drag **on pin P0 pressed** into the coding area.
3. Put blocks inside, for example **show number** with **pick random 0 to 100** for a love meter.
4. Select pad **0** on the simulator board to test.

The first dropdown picks the pin: **P0**, **P1** or **P2**. The second dropdown picks **pressed** or **released**. **released** runs when you let go of the pin. Input's **more** row also has an **on pin P0 released** block.

## on logo pressed (micro:bit V2)

**on logo pressed** is in the **Input** category, under the heading **micro:bit (V2)**. It runs the blocks inside it when you touch the logo on the front of the micro:bit. The logo is the oval with two dots at the top middle of the board. The newer micro:bit (V2) has a touch sensor in its logo.

To use it:

1. Select **Input** in the toolbox and scroll down to the **micro:bit (V2)** heading.
2. Drag **on logo pressed** into the coding area.
3. Put blocks inside, for example **show icon** with **surprised**.
4. Select the logo at the top middle of the simulator board to test.

The dropdown has four choices:

- **pressed**: touched and let go.
- **released**: when you let go.
- **touched**: as soon as you touch it.
- **long pressed**: touched and held for a while.

To check whether the logo is being touched right now, use the hexagon block **logo is pressed**.

## on loud sound (micro:bit V2)

**on loud sound** is in the **Input** category, under the heading **micro:bit (V2)**. It runs the blocks inside it when the micro:bit's microphone hears a loud noise, like a clap. The newer micro:bit (V2) has a built-in microphone.

To use it:

1. Select **Input** and scroll down to the **micro:bit (V2)** heading.
2. Drag **on loud sound** into the coding area.
3. Put blocks inside, for example **show icon** with **surprised**.
4. On the simulator, a sound level slider with a microphone icon appears on the right side of the board. Drag it up high to make a "loud sound".

The dropdown can change **loud** to **quiet**, which runs when it becomes quiet again.

To choose how loud "loud" is, use **set loud sound threshold to 128** in Input's **more** row. The **sound level** block (0 is silent, 255 is very loud) tells you the current loudness.

## on radio received

The **on radio received** blocks are in the **Radio** category (pink). They run the blocks inside them when this micro:bit gets a radio message from another micro:bit.

There are three versions, one for each kind of message:

- **on radio received receivedNumber**: for a number sent with **radio send number 0**.
- **on radio received receivedString**: for text sent with **radio send string ""**.
- **on radio received name value**: for a name and a number sent with **radio send value "name" = 0**.

The word in the block, such as **receivedNumber**, is a variable that holds the message. To use it, open the **Variables** category and drag the round **receivedNumber** block into a slot, for example into **show number**.

Both micro:bits must use the same group. Put **radio set group 1** in **on start** on each one.

On the simulator, a second micro:bit appears when your code uses the radio, so you can test sending and receiving.

## every 500 ms (a timer event)

**every 500 ms** is in the **Loops** category (green). It runs the blocks inside it again and again, on a timer. With the default value it runs every 500 milliseconds, which is two times every second.

To use it:

1. Select **Loops** in the toolbox.
2. Drag **every 500 ms** into the coding area. Like an event block, it sits on its own.
3. Put blocks inside, for example **toggle x 0 y 0** from **LED** to blink one light.
4. Change the time with the dropdown: **100**, **200**, **500**, **1000** or **2000** milliseconds. 1000 ms is 1 second.

**every 500 ms** is different from **forever**. **forever** starts again as soon as its blocks finish. **every 500 ms** waits for the timer, so it keeps a steady beat. Use it for clocks, timers and blinking lights.

## How events and forever run together

A program can have **on start**, **forever** and several event blocks all at the same time. Here is the order things happen:

1. When the program starts, **on start** runs first, from top to bottom, one time.
2. Then **forever** starts and repeats.
3. Event blocks wait. When their event happens, such as button A being pressed, their blocks run.

While **forever** is repeating, events still work. The micro:bit takes turns between them very quickly, so it looks like they run at the same time. Blocks such as **pause (ms)**, **show string** and **show number** give other blocks a chance to run.

Things to know:

- If **forever** and an event both draw on the LED screen, the newest picture wins, and **forever** may draw over it soon after.
- If an event takes a long time, such as a long **show string**, pressing the button again during it may be missed.
- Use one block per event. If there are two **on button A pressed** blocks, only the one lower down in the coding area runs.
