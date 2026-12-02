/**
 * Step-by-step tutorials: the six starter tutorials, the six micro:bit (V2) tutorials and the
 * "Intro to micro:bit" tour from the home page hero.
 */

import { PATTERNS, leds, program } from "./code";
import type { Tutorial } from "./types";

/* ------------------------------------------------------------------ */
/* Flashing Heart                                                      */
/* ------------------------------------------------------------------ */

const heart1 = program(`
basic.forever(function () {
${leds(1, PATTERNS.heart)}
})
`);

const heart2 = program(`
basic.forever(function () {
${leds(1, PATTERNS.heart)}
${leds(1, PATTERNS.blank)}
})
`);

const heart3 = program(`
basic.forever(function () {
${leds(1, PATTERNS.heart)}
    basic.pause(500)
${leds(1, PATTERNS.blank)}
    basic.pause(500)
})
`);

const heart4 = program(`
basic.forever(function () {
${leds(1, PATTERNS.heart)}
    basic.pause(500)
${leds(1, PATTERNS.blank)}
    basic.pause(500)
    basic.showIcon(IconNames.SmallHeart)
    basic.pause(500)
})
`);

const FLASHING_HEART: Tutorial = {
  id: "flashing-heart",
  title: "Flashing Heart",
  kind: "tutorial",
  art: "flashing-heart",
  ribbon: "New? Start Here!",
  description: "Make a heart that flashes on the LED screen. Your very first micro:bit program!",
  keywords: ["beginner", "leds", "show leds", "forever", "first"],
  steps: [
    {
      title: "Flashing Heart",
      markdown:
        "Let's code a heart that flashes on your micro:bit!\n\n" +
        "You will draw a picture with the LEDs, make it blink on and off, and then try it on the simulator.",
    },
    {
      title: "Draw a heart",
      markdown:
        "Open **Basic** and drag a **show leds** block into the **forever** block.\n\n" +
        "Click the little squares in **show leds** to turn LEDs on and draw a heart.",
      hintTs: heart1,
    },
    {
      title: "Make it flash",
      markdown:
        "From **Basic**, drag a second **show leds** block and snap it under the first one, inside **forever**.\n\n" +
        "Leave every square of the new block off, so the screen goes dark between hearts.",
      hintTs: heart2,
    },
    {
      title: "Slow it down",
      markdown:
        "Look at the simulator: your heart is flashing! Let's slow it down a little.\n\n" +
        "Open **Basic** and drag a **pause (ms)** block under each **show leds** block. Set both to **500**.",
      hintTs: heart3,
    },
    {
      title: "Add a small heart",
      markdown:
        "Open **Basic** and drag a **show icon** block under the last **pause (ms)**. " +
        "Click the picture in the block and choose the **small heart**.\n\n" +
        "Add one more **pause (ms)** set to **500** under it so you can see the small heart.",
      hintTs: heart4,
    },
    {
      title: "Download",
      markdown:
        "Have a micro:bit? Connect it to your computer with a USB cable and select **Download**.\n\n" +
        "Your heart will flash on the real micro:bit too. Great job!",
      hintTs: heart4,
    },
  ],
};

/* ------------------------------------------------------------------ */
/* Name Tag                                                            */
/* ------------------------------------------------------------------ */

const tag1 = program(`
basic.forever(function () {
    basic.showString("Hello!")
})
`);

const tag2 = program(`
basic.forever(function () {
    basic.showString("SAM")
})
`);

const tag3 = program(`
basic.forever(function () {
    basic.showString("SAM")
    basic.pause(1000)
})
`);

const tag4 = program(`
basic.forever(function () {
    basic.showString("SAM")
    basic.pause(1000)
    basic.showIcon(IconNames.Happy)
    basic.pause(1000)
})
`);

const NAME_TAG: Tutorial = {
  id: "name-tag",
  title: "Name Tag",
  kind: "tutorial",
  art: "name-tag",
  description: "Scroll your name across the LED screen and wear your micro:bit as a name tag.",
  keywords: ["text", "show string", "name", "scroll"],
  steps: [
    {
      title: "Name Tag",
      markdown: "Tell everyone who you are! In this tutorial your micro:bit will scroll your name over and over again.",
    },
    {
      title: "Scroll some text",
      markdown:
        "Open **Basic** and drag a **show string** block into the **forever** block.\n\n" +
        "Watch the simulator: the text **Hello!** scrolls across the screen.",
      hintTs: tag1,
    },
    {
      title: "Type your name",
      markdown:
        "Click on the **\"Hello!\"** text in the **show string** block and type your own name instead.\n\n" +
        "Short names scroll fastest, but any name works.",
      hintTs: tag2,
    },
    {
      title: "Take a break",
      markdown:
        "From **Basic**, drag a **pause (ms)** block under **show string**. " +
        "Click the number and set it to **1000** so there is a one second gap before your name scrolls again.",
      hintTs: tag3,
    },
    {
      title: "Add a picture",
      markdown:
        "Drag a **show icon** block from **Basic** under the **pause (ms)** and pick an icon you like, such as **happy**.\n\n" +
        "Add another **pause (ms)** set to **1000** after it.",
      hintTs: tag4,
    },
    {
      title: "Wear it",
      markdown:
        "Select **Download** and copy the program to your micro:bit. " +
        "Plug in a battery pack and clip your micro:bit to your shirt. Now everyone knows your name!",
      hintTs: tag4,
    },
  ],
};

/* ------------------------------------------------------------------ */
/* Smiley Buttons                                                      */
/* ------------------------------------------------------------------ */

const smiley1 = program(`
input.onButtonPressed(Button.A, function () {
})
`);

const smiley2 = program(`
input.onButtonPressed(Button.A, function () {
${leds(1, PATTERNS.smile)}
})
`);

const smiley3 = program(`
input.onButtonPressed(Button.A, function () {
${leds(1, PATTERNS.smile)}
})
input.onButtonPressed(Button.B, function () {
${leds(1, PATTERNS.frown)}
})
`);

const smiley4 = program(`
input.onButtonPressed(Button.A, function () {
${leds(1, PATTERNS.smile)}
})
input.onButtonPressed(Button.B, function () {
${leds(1, PATTERNS.frown)}
})
input.onGesture(Gesture.Shake, function () {
${leds(1, PATTERNS.silly)}
})
`);

const SMILEY_BUTTONS: Tutorial = {
  id: "smiley-buttons",
  title: "Smiley Buttons",
  kind: "tutorial",
  art: "smiley-buttons",
  description: "Press the buttons to show a smile or a frown, and shake your micro:bit for a silly face.",
  keywords: ["buttons", "input", "faces", "shake"],
  steps: [
    {
      title: "Smiley Buttons",
      markdown: "Your micro:bit has two buttons, **A** and **B**. Let's make each button show a different face!",
    },
    {
      title: "When button A is pressed",
      markdown: "Open **Input** and drag an **on button A pressed** block onto the workspace.",
      hintTs: smiley1,
    },
    {
      title: "Draw a smile",
      markdown:
        "Open **Basic** and drag a **show leds** block into **on button A pressed**.\n\n" +
        "Click the squares to draw a smiling face.",
      hintTs: smiley2,
    },
    {
      title: "Frown with button B",
      markdown:
        "Drag another **on button A pressed** block from **Input** onto the workspace. " +
        "Click the **A** dropdown and choose **B**.\n\n" +
        "Put a **show leds** block from **Basic** inside it and draw a frown.",
      hintTs: smiley3,
    },
    {
      title: "Shake for a silly face",
      markdown:
        "Open **Input** and drag an **on shake** block onto the workspace. " +
        "Add a **show leds** block from **Basic** inside it and draw a silly face.",
      hintTs: smiley4,
    },
    {
      title: "Try it",
      markdown:
        "On the simulator, press **A**, then **B**, then select **SHAKE**. " +
        "You should see all three faces.\n\n" +
        "Select **Download** to try it on your micro:bit.",
      hintTs: smiley4,
    },
  ],
};

/* ------------------------------------------------------------------ */
/* Dice                                                                */
/* ------------------------------------------------------------------ */

const dice1 = program(`
input.onGesture(Gesture.Shake, function () {
})
`);

const dice2 = program(`
input.onGesture(Gesture.Shake, function () {
    basic.showNumber(0)
})
`);

const dice3 = program(`
input.onGesture(Gesture.Shake, function () {
    basic.showNumber(randint(1, 6))
})
`);

const dice4 = program(`
input.onGesture(Gesture.Shake, function () {
    basic.showNumber(randint(1, 6))
    basic.pause(2000)
    basic.clearScreen()
})
`);

const DICE: Tutorial = {
  id: "dice",
  title: "Dice",
  kind: "tutorial",
  art: "dice",
  description: "Turn your micro:bit into a dice: shake it to roll a random number from 1 to 6.",
  keywords: ["random", "shake", "game", "numbers"],
  steps: [
    {
      title: "Dice",
      markdown: "Let's make a dice for your next board game. When you shake the micro:bit, it rolls a number from 1 to 6.",
    },
    {
      title: "When it is shaken",
      markdown: "Open **Input** and drag an **on shake** block onto the workspace.",
      hintTs: dice1,
    },
    {
      title: "Show a number",
      markdown: "From **Basic**, drag a **show number** block into **on shake**.",
      hintTs: dice2,
    },
    {
      title: "Pick a random number",
      markdown:
        "Open **Math** and drag a **pick random 0 to 10** block into the **0** of **show number**.\n\n" +
        "Change it to **pick random 1 to 6**, just like a real dice.",
      hintTs: dice3,
    },
    {
      title: "Clear the screen",
      markdown:
        "Open **Basic** and add a **pause (ms)** block set to **2000** under **show number**, " +
        "then a **clear screen** block. The number disappears after two seconds, ready for the next roll.",
      hintTs: dice4,
    },
    {
      title: "Roll the dice",
      markdown:
        "Select **SHAKE** on the simulator a few times. You get a new number every time!\n\n" +
        "Select **Download** and shake your real micro:bit to play.",
      hintTs: dice4,
    },
  ],
};

/* ------------------------------------------------------------------ */
/* Love Meter                                                          */
/* ------------------------------------------------------------------ */

const love1 = program(`
input.onPinPressed(TouchPin.P0, function () {
})
`);

const love2 = program(`
input.onPinPressed(TouchPin.P0, function () {
    basic.showNumber(randint(0, 100))
})
`);

const love3 = program(`
input.onPinPressed(TouchPin.P0, function () {
    basic.showNumber(randint(0, 100))
})
basic.showString("LOVE METER")
`);

const love4 = program(`
input.onPinPressed(TouchPin.P0, function () {
    basic.showNumber(randint(0, 100))
    basic.pause(1000)
    basic.clearScreen()
})
basic.showString("LOVE METER")
`);

const LOVE_METER: Tutorial = {
  id: "love-meter",
  title: "Love Meter",
  kind: "tutorial",
  art: "love-meter",
  description: "Is your micro:bit a good judge of love? Hold the pins to get a love score from 0 to 100.",
  keywords: ["pins", "touch", "random", "game"],
  steps: [
    {
      title: "Love Meter",
      markdown:
        "Let's build a love meter! Hold the **GND** pin with one hand and pin **0** with the other, " +
        "and the micro:bit shows a love score.",
    },
    {
      title: "When pin 0 is pressed",
      markdown:
        "Open **Input** and drag an **on pin P0 pressed** block onto the workspace.\n\n" +
        "The pin counts as pressed when electricity flows through your body from **GND** to pin **0**.",
      hintTs: love1,
    },
    {
      title: "Show a love score",
      markdown:
        "From **Basic**, drag a **show number** block into **on pin P0 pressed**.\n\n" +
        "Then open **Math** and drop a **pick random 0 to 10** block into it. Change **10** to **100**.",
      hintTs: love2,
    },
    {
      title: "Title screen",
      markdown: "Open **Basic** and drag a **show string** block into **on start**. Type **LOVE METER** in it.",
      hintTs: love3,
    },
    {
      title: "Clear the score",
      markdown:
        "Under **show number**, add a **pause (ms)** block from **Basic** set to **1000**, " +
        "and then a **clear screen** block.",
      hintTs: love4,
    },
    {
      title: "Try it",
      markdown:
        "Click pin **0** on the simulator to see your love score.\n\n" +
        "On a real micro:bit, select **Download**, then hold **GND** and pin **0** at the same time.",
      hintTs: love4,
    },
  ],
};

/* ------------------------------------------------------------------ */
/* Micro Chat                                                          */
/* ------------------------------------------------------------------ */

const chat1 = program(`
radio.setGroup(1)
`);

const chat2 = program(`
input.onButtonPressed(Button.A, function () {
    radio.sendString("Yo!")
})
radio.setGroup(1)
`);

const chat3 = program(`
input.onButtonPressed(Button.A, function () {
    radio.sendString("Yo!")
})
radio.onReceivedString(function (receivedString) {
    basic.showString(receivedString)
})
radio.setGroup(1)
`);

const chat4 = program(`
input.onButtonPressed(Button.A, function () {
    radio.sendString("Yo!")
})
input.onButtonPressed(Button.B, function () {
    radio.sendString("Bye")
})
radio.onReceivedString(function (receivedString) {
    basic.showString(receivedString)
})
radio.setGroup(1)
`);

const MICRO_CHAT: Tutorial = {
  id: "micro-chat",
  title: "Micro Chat",
  kind: "tutorial",
  art: "micro-chat",
  description: "Use the radio to send messages between two micro:bits.",
  keywords: ["radio", "messages", "two players", "send string"],
  steps: [
    {
      title: "Micro Chat",
      markdown:
        "Your micro:bit has a radio! Let's send messages from one micro:bit to another.\n\n" +
        "No second micro:bit? No problem: as soon as your code uses the radio, the simulator shows two boards.",
    },
    {
      title: "Pick a radio group",
      markdown:
        "Open **Radio** and drag a **radio set group** block into **on start**.\n\n" +
        "Micro:bits only hear each other when they use the same group number, like **1**.",
      hintTs: chat1,
    },
    {
      title: "Send a message",
      markdown:
        "Open **Input** and drag an **on button A pressed** block onto the workspace.\n\n" +
        "Then open **Radio**, drag a **radio send string** block inside it and type **Yo!**",
      hintTs: chat2,
    },
    {
      title: "Receive the message",
      markdown:
        "From **Radio**, drag an **on radio received receivedString** block onto the workspace.\n\n" +
        "Put a **show string** block from **Basic** inside it. " +
        "Then open **Variables** and drag **receivedString** into the **show string** block, " +
        "so it shows the message that arrived.",
      hintTs: chat3,
    },
    {
      title: "Say goodbye",
      markdown:
        "Drag another **on button A pressed** block from **Input**, change **A** to **B**, " +
        "and add a **radio send string** block from **Radio** with the text **Bye**.",
      hintTs: chat4,
    },
    {
      title: "Try it",
      markdown:
        "Press **A** on one simulated micro:bit. The message scrolls across the other one!\n\n" +
        "Download the program to two micro:bits to chat with a friend.",
      hintTs: chat4,
    },
  ],
};

/* ------------------------------------------------------------------ */
/* Pet Hamster (V2)                                                    */
/* ------------------------------------------------------------------ */

const hamster1 = program(`
basic.showIcon(IconNames.Asleep)
`);

const hamster2 = program(`
input.onLogoEvent(TouchButtonEvent.Pressed, function () {
    basic.showIcon(IconNames.Happy)
    music.play(music.builtinPlayableSoundEffect(soundExpression.giggle), music.PlaybackMode.UntilDone)
})
basic.showIcon(IconNames.Asleep)
`);

const hamster3 = program(`
input.onLogoEvent(TouchButtonEvent.Pressed, function () {
    basic.showIcon(IconNames.Happy)
    music.play(music.builtinPlayableSoundEffect(soundExpression.giggle), music.PlaybackMode.UntilDone)
    basic.showIcon(IconNames.Asleep)
})
basic.showIcon(IconNames.Asleep)
`);

const hamster4 = program(`
input.onLogoEvent(TouchButtonEvent.Pressed, function () {
    basic.showIcon(IconNames.Happy)
    music.play(music.builtinPlayableSoundEffect(soundExpression.giggle), music.PlaybackMode.UntilDone)
    basic.showIcon(IconNames.Asleep)
})
input.onGesture(Gesture.Shake, function () {
    basic.showIcon(IconNames.Surprised)
    music.play(music.builtinPlayableSoundEffect(soundExpression.hello), music.PlaybackMode.UntilDone)
    basic.showIcon(IconNames.Asleep)
})
basic.showIcon(IconNames.Asleep)
`);

const PET_HAMSTER: Tutorial = {
  id: "pet-hamster",
  title: "Pet Hamster",
  kind: "tutorial",
  art: "pet-hamster",
  v2: true,
  description: "Meet Pip, a pet hamster that giggles when you tickle the touch logo. Needs a micro:bit (V2).",
  keywords: ["v2", "logo", "touch", "sound", "pet"],
  steps: [
    {
      title: "Pet Hamster",
      markdown:
        "Meet **Pip**, your new pet hamster! Pip lives on the micro:bit (V2) and loves to be tickled " +
        "on the touch logo. Let's bring Pip to life.",
    },
    {
      title: "A sleepy hamster",
      markdown: "Open **Basic** and drag a **show icon** block into **on start**. Click the picture and choose **asleep**.",
      hintTs: hamster1,
    },
    {
      title: "Tickle the logo",
      markdown:
        "Open **Input** and find the **micro:bit (V2)** group. Drag an **on logo pressed** block onto the workspace.\n\n" +
        "Inside it, add a **show icon** block from **Basic** set to **happy**, then open **Music** and add a " +
        "**play sound giggle until done** block under it.",
      hintTs: hamster2,
    },
    {
      title: "Back to sleep",
      markdown:
        "Drag one more **show icon** block from **Basic** under the sound block and choose **asleep** again, " +
        "so Pip naps after giggling.",
      hintTs: hamster3,
    },
    {
      title: "Shake Pip awake",
      markdown:
        "Open **Input** and drag an **on shake** block onto the workspace. Inside it add:\n\n" +
        "- a **show icon** block set to **surprised**\n" +
        "- a **play sound** block from **Music** set to **hello**\n" +
        "- a **show icon** block set to **asleep**",
      hintTs: hamster4,
    },
    {
      title: "Play with Pip",
      markdown:
        "Click the touch logo on the simulator, then select **SHAKE**. Turn your sound on to hear Pip!\n\n" +
        "Select **Download** to put Pip on your micro:bit (V2).",
      hintTs: hamster4,
    },
  ],
};

/* ------------------------------------------------------------------ */
/* Countdown (V2)                                                      */
/* ------------------------------------------------------------------ */

const count1 = program(`
for (let index = 0; index <= 2; index++) {
}
`);

const count2 = program(`
for (let index = 0; index <= 2; index++) {
    basic.showNumber(3 - index)
}
`);

const count3 = program(`
for (let index = 0; index <= 2; index++) {
    basic.showNumber(3 - index)
    music.play(music.tonePlayable(262, music.beat(BeatFraction.Whole)), music.PlaybackMode.UntilDone)
}
`);

const count4 = program(`
for (let index = 0; index <= 2; index++) {
    basic.showNumber(3 - index)
    music.play(music.tonePlayable(262, music.beat(BeatFraction.Whole)), music.PlaybackMode.UntilDone)
}
basic.showIcon(IconNames.Yes)
music.play(music.tonePlayable(523, music.beat(BeatFraction.Double)), music.PlaybackMode.UntilDone)
`);

const count5 = program(`
input.onButtonPressed(Button.A, function () {
    for (let index = 0; index <= 2; index++) {
        basic.showNumber(3 - index)
        music.play(music.tonePlayable(262, music.beat(BeatFraction.Whole)), music.PlaybackMode.UntilDone)
    }
    basic.showIcon(IconNames.Yes)
    music.play(music.tonePlayable(523, music.beat(BeatFraction.Double)), music.PlaybackMode.UntilDone)
})
`);

const COUNTDOWN: Tutorial = {
  id: "countdown",
  title: "Countdown",
  kind: "tutorial",
  art: "countdown",
  v2: true,
  description: "Count down from 3 with numbers and beeps, then GO! Perfect for starting a race. Needs a micro:bit (V2).",
  keywords: ["v2", "loops", "music", "race", "speaker"],
  steps: [
    {
      title: "Countdown",
      markdown: "Ready, set... Let's code a countdown that beeps on the micro:bit (V2) speaker. Use it to start races and games!",
    },
    {
      title: "Repeat three times",
      markdown:
        "Open **Loops** and drag a **for index from 0 to 4** block into **on start**.\n\n" +
        "Change **4** to **2**. The loop runs for 0, 1 and 2: three times.",
      hintTs: count1,
    },
    {
      title: "Show the count",
      markdown:
        "From **Basic**, drag a **show number** block into the loop.\n\n" +
        "Open **Math**, drag a **0 - 0** block into **show number**, type **3** on the left, " +
        "and drag **index** from the loop into the right side. Now it shows 3, 2, 1.",
      hintTs: count2,
    },
    {
      title: "Beep",
      markdown:
        "Open **Music** and drag a **play tone Middle C for 1 beat until done** block under **show number**, " +
        "inside the loop.",
      hintTs: count3,
    },
    {
      title: "Go!",
      markdown:
        "Under the loop (not inside it), add a **show icon** block from **Basic** with the **yes** check mark.\n\n" +
        "Then add a **play tone** block from **Music**. Pick **High C** and set the beat to **2**.",
      hintTs: count4,
    },
    {
      title: "Start with button A",
      markdown:
        "Open **Input** and drag an **on button A pressed** block onto the workspace. " +
        "Move the loop and the blocks under it from **on start** into **on button A pressed**.",
      hintTs: count5,
    },
    {
      title: "Ready, set, go!",
      markdown:
        "Press **A** on the simulator and listen to your countdown.\n\n" +
        "Select **Download** to use it on your micro:bit (V2).",
      hintTs: count5,
    },
  ],
};

/* ------------------------------------------------------------------ */
/* Morse Chat (V2)                                                     */
/* ------------------------------------------------------------------ */

const morse1 = program(`
radio.setGroup(1)
`);

const morse2 = program(`
input.onLogoEvent(TouchButtonEvent.Pressed, function () {
    radio.sendNumber(0)
})
radio.setGroup(1)
`);

const morse3 = program(`
input.onLogoEvent(TouchButtonEvent.Pressed, function () {
    radio.sendNumber(0)
})
input.onLogoEvent(TouchButtonEvent.LongPressed, function () {
    radio.sendNumber(1)
})
radio.setGroup(1)
`);

const morse4 = program(`
input.onLogoEvent(TouchButtonEvent.Pressed, function () {
    radio.sendNumber(0)
})
input.onLogoEvent(TouchButtonEvent.LongPressed, function () {
    radio.sendNumber(1)
})
radio.onReceivedNumber(function (receivedNumber) {
    if (receivedNumber == 0) {
${leds(2, PATTERNS.dot)}
    } else {
${leds(2, PATTERNS.dash)}
    }
})
radio.setGroup(1)
`);

const morse5 = program(`
input.onLogoEvent(TouchButtonEvent.Pressed, function () {
    radio.sendNumber(0)
})
input.onLogoEvent(TouchButtonEvent.LongPressed, function () {
    radio.sendNumber(1)
})
radio.onReceivedNumber(function (receivedNumber) {
    if (receivedNumber == 0) {
${leds(2, PATTERNS.dot)}
        music.play(music.tonePlayable(523, music.beat(BeatFraction.Quarter)), music.PlaybackMode.UntilDone)
    } else {
${leds(2, PATTERNS.dash)}
        music.play(music.tonePlayable(523, music.beat(BeatFraction.Whole)), music.PlaybackMode.UntilDone)
    }
    basic.clearScreen()
})
radio.setGroup(1)
`);

const MORSE_CHAT: Tutorial = {
  id: "morse-chat",
  title: "Morse Chat",
  kind: "tutorial",
  art: "morse-chat",
  v2: true,
  description: "Tap the touch logo to send secret Morse code dots and dashes over the radio. Needs a micro:bit (V2).",
  keywords: ["v2", "radio", "morse", "logo", "code"],
  steps: [
    {
      title: "Morse Chat",
      markdown:
        "Morse code sends messages with short signals (dots) and long signals (dashes). " +
        "Let's send them with the touch logo and the radio!",
    },
    {
      title: "Pick a radio group",
      markdown: "Open **Radio** and drag a **radio set group** block into **on start**. Keep the group at **1**.",
      hintTs: morse1,
    },
    {
      title: "Send a dot",
      markdown:
        "Open **Input** and, in the **micro:bit (V2)** group, drag an **on logo pressed** block onto the workspace.\n\n" +
        "From **Radio**, put a **radio send number** block inside it and leave the number at **0**. " +
        "In our code, 0 means a dot.",
      hintTs: morse2,
    },
    {
      title: "Send a dash",
      markdown:
        "Drag another **on logo pressed** block from **Input** and change **pressed** to **long pressed**.\n\n" +
        "Add a **radio send number** block and set it to **1**. That's our dash.",
      hintTs: morse3,
    },
    {
      title: "Dot or dash?",
      markdown:
        "From **Radio**, drag an **on radio received receivedNumber** block onto the workspace and put an " +
        "**if true then else** block from **Logic** inside it.\n\n" +
        "Drag a **0 = 0** comparison from **Logic** into the **if**, then put **receivedNumber** from **Variables** " +
        "on its left side. In **then**, draw a dot with **show leds**; in **else**, draw a dash.",
      hintTs: morse4,
    },
    {
      title: "Hear the code",
      markdown:
        "From **Music**, add a short **play tone** (**1/4** beat) after the dot and a long one (**1** beat) after the dash.\n\n" +
        "Finish with a **clear screen** block from **Basic** under the **if** block.",
      hintTs: morse5,
    },
    {
      title: "Send a message",
      markdown:
        "Tap the logo on one simulated micro:bit for a dot, and hold it down for a dash. Watch and listen to the other board!\n\n" +
        "Can you send **SOS**? It's dot dot dot, dash dash dash, dot dot dot.",
      hintTs: morse5,
    },
  ],
};

/* ------------------------------------------------------------------ */
/* Clap Lights (V2)                                                    */
/* ------------------------------------------------------------------ */

const clap1 = program(`
let lightsOn = false
lightsOn = false
`);

const clap2 = program(`
let lightsOn = false
input.onSound(DetectedSound.Loud, function () {
    lightsOn = !(lightsOn)
})
lightsOn = false
`);

const clap3 = program(`
let lightsOn = false
input.onSound(DetectedSound.Loud, function () {
    lightsOn = !(lightsOn)
    if (lightsOn) {
${leds(2, PATTERNS.full)}
    } else {
        basic.clearScreen()
    }
})
lightsOn = false
`);

const clap4 = program(`
let lightsOn = false
input.onSound(DetectedSound.Loud, function () {
    lightsOn = !(lightsOn)
    if (lightsOn) {
${leds(2, PATTERNS.full)}
    } else {
        basic.clearScreen()
    }
})
lightsOn = false
input.setSoundThreshold(SoundThreshold.Loud, 150)
`);

const CLAP_LIGHTS: Tutorial = {
  id: "clap-lights",
  title: "Clap Lights",
  kind: "tutorial",
  art: "clap-lights",
  v2: true,
  description: "Clap to turn the lights on and clap again to turn them off, using the microphone. Needs a micro:bit (V2).",
  keywords: ["v2", "microphone", "sound", "variables", "logic"],
  steps: [
    {
      title: "Clap Lights",
      markdown:
        "The micro:bit (V2) has a microphone that can hear loud sounds. " +
        "Let's make lights that switch on and off when you clap!",
    },
    {
      title: "Remember the lights",
      markdown:
        "Open **Variables**, select **Make a Variable...** and name it **lightsOn**.\n\n" +
        "Drag a **set lightsOn to 0** block into **on start**. Then open **Logic** and drop a **false** block " +
        "onto the **0**. The lights start off.",
      hintTs: clap1,
    },
    {
      title: "Flip the switch",
      markdown:
        "Open **Input** and, in the **micro:bit (V2)** group, drag an **on loud sound** block onto the workspace.\n\n" +
        "Inside it, add a **set lightsOn to** block from **Variables**. From **Logic**, drop a **not** block into it, " +
        "and put the **lightsOn** variable inside **not**. Every clap flips the switch.",
      hintTs: clap2,
    },
    {
      title: "Lights on or off",
      markdown:
        "Add an **if true then else** block from **Logic** under the **set** block and drop **lightsOn** into the condition.\n\n" +
        "In **then**, add **show leds** from **Basic** with every LED on. In **else**, add **clear screen**.",
      hintTs: clap3,
    },
    {
      title: "How loud is a clap?",
      markdown:
        "Open **Input**, click **more** and drag a **set loud sound threshold to** block into **on start**. " +
        "Set it to **150**, so talking doesn't switch the lights but a clap does.",
      hintTs: clap4,
    },
    {
      title: "Clap!",
      markdown:
        "On the simulator, drag the sound level slider up to make a loud sound. The lights switch on, then off again.\n\n" +
        "Select **Download** and clap near your micro:bit (V2).",
      hintTs: clap4,
    },
  ],
};

/* ------------------------------------------------------------------ */
/* Blow Away (V2)                                                      */
/* ------------------------------------------------------------------ */

const blow1 = program(`
basic.showIcon(IconNames.Ghost)
`);

const blow2 = program(`
input.onSound(DetectedSound.Loud, function () {
})
basic.showIcon(IconNames.Ghost)
`);

const blow3 = program(`
input.onSound(DetectedSound.Loud, function () {
    music.play(music.builtinPlayableSoundEffect(soundExpression.soaring), music.PlaybackMode.InBackground)
    basic.clearScreen()
})
basic.showIcon(IconNames.Ghost)
`);

const blow4 = program(`
input.onSound(DetectedSound.Loud, function () {
    music.play(music.builtinPlayableSoundEffect(soundExpression.soaring), music.PlaybackMode.InBackground)
    basic.clearScreen()
    basic.pause(2000)
    basic.showIcon(IconNames.Ghost)
})
basic.showIcon(IconNames.Ghost)
`);

const BLOW_AWAY: Tutorial = {
  id: "blow-away",
  title: "Blow Away",
  kind: "tutorial",
  art: "blow-away",
  v2: true,
  description: "A ghost is haunting your micro:bit! Blow into the microphone to blow it away. Needs a micro:bit (V2).",
  keywords: ["v2", "microphone", "ghost", "sound"],
  steps: [
    {
      title: "Blow Away",
      markdown: "Oh no, a ghost has moved into your micro:bit! Luckily, ghosts hate wind. Let's blow it away with the microphone.",
    },
    {
      title: "Haunt the screen",
      markdown: "Open **Basic** and drag a **show icon** block into **on start**. Click the picture and choose the **ghost**.",
      hintTs: blow1,
    },
    {
      title: "Listen for wind",
      markdown:
        "Open **Input** and, in the **micro:bit (V2)** group, drag an **on loud sound** block onto the workspace.\n\n" +
        "Blowing on the microphone sounds very loud to the micro:bit.",
      hintTs: blow2,
    },
    {
      title: "Whoosh!",
      markdown:
        "Open **Music** and drag a **play sound** block into **on loud sound**. Choose **soaring** and **in background**.\n\n" +
        "Then add a **clear screen** block from **Basic**: the ghost is gone!",
      hintTs: blow3,
    },
    {
      title: "It's back!",
      markdown:
        "Ghosts never stay away for long. From **Basic**, add a **pause (ms)** block set to **2000** " +
        "and another **show icon** block with the **ghost**.",
      hintTs: blow4,
    },
    {
      title: "Blow it away",
      markdown:
        "On the simulator, drag the sound level slider up to blow the ghost away.\n\n" +
        "Select **Download** and blow on the microphone of your micro:bit (V2). It's next to the touch logo.",
      hintTs: blow4,
    },
  ],
};

/* ------------------------------------------------------------------ */
/* Cat Napping (V2)                                                    */
/* ------------------------------------------------------------------ */

const cat1 = program(`
basic.forever(function () {
    if (true) {
    } else {
    }
})
`);

const cat2 = program(`
basic.forever(function () {
    if (input.lightLevel() < 50) {
    } else {
    }
})
`);

const cat3 = program(`
basic.forever(function () {
    if (input.lightLevel() < 50) {
        basic.showIcon(IconNames.Asleep)
        music.play(music.builtinPlayableSoundEffect(soundExpression.yawn), music.PlaybackMode.UntilDone)
    } else {
    }
})
`);

const cat4 = program(`
basic.forever(function () {
    if (input.lightLevel() < 50) {
        basic.showIcon(IconNames.Asleep)
        music.play(music.builtinPlayableSoundEffect(soundExpression.yawn), music.PlaybackMode.UntilDone)
    } else {
${leds(2, PATTERNS.cat)}
    }
})
`);

const CAT_NAPPING: Tutorial = {
  id: "cat-napping",
  title: "Cat Napping",
  kind: "tutorial",
  art: "cat-napping",
  v2: true,
  description: "Make a cat that wakes up in the light and yawns off to sleep in the dark. Needs a micro:bit (V2).",
  keywords: ["v2", "light level", "sensor", "cat", "sound"],
  steps: [
    {
      title: "Cat Napping",
      markdown:
        "Cats love to nap somewhere dark. The micro:bit's LEDs can measure light, " +
        "so let's make a cat that falls asleep when the lights go down.",
    },
    {
      title: "Day or night?",
      markdown: "Open **Logic** and drag an **if true then else** block into the **forever** block.",
      hintTs: cat1,
    },
    {
      title: "Is it dark?",
      markdown:
        "From **Logic**, drag a **0 < 0** comparison into the **if**.\n\n" +
        "Open **Input**, drop **light level** on the left side and type **50** on the right side.",
      hintTs: cat2,
    },
    {
      title: "Sleepy cat",
      markdown:
        "In the **then** part, add a **show icon** block from **Basic** with the **asleep** face.\n\n" +
        "Then open **Music** and add a **play sound** block set to **yawn**.",
      hintTs: cat3,
    },
    {
      title: "Awake cat",
      markdown: "In the **else** part, add a **show leds** block from **Basic** and draw a cat face with pointy ears.",
      hintTs: cat4,
    },
    {
      title: "Lights out",
      markdown:
        "On the simulator, drag the light level slider all the way down. Your cat yawns and falls asleep. " +
        "Slide it up again to wake it.\n\n" +
        "Select **Download** and cover your micro:bit (V2) with your hand to try it for real.",
      hintTs: cat4,
    },
  ],
};

/* ------------------------------------------------------------------ */
/* Intro to micro:bit                                                  */
/* ------------------------------------------------------------------ */

const intro1 = program(`
basic.showIcon(IconNames.Heart)
`);

const intro2 = program(`
basic.showIcon(IconNames.Heart)
basic.forever(function () {
    basic.showString("Hi!")
})
`);

const intro3 = program(`
input.onButtonPressed(Button.A, function () {
    basic.showNumber(1)
})
basic.showIcon(IconNames.Heart)
basic.forever(function () {
    basic.showString("Hi!")
})
`);

const intro4 = program(`
input.onButtonPressed(Button.A, function () {
    basic.showNumber(1)
})
input.onGesture(Gesture.Shake, function () {
    basic.showIcon(IconNames.Surprised)
})
basic.showIcon(IconNames.Heart)
basic.forever(function () {
    basic.showString("Hi!")
})
`);

const intro5 = program(`
input.onButtonPressed(Button.A, function () {
    basic.showNumber(1)
    music.play(music.tonePlayable(262, music.beat(BeatFraction.Whole)), music.PlaybackMode.UntilDone)
})
input.onGesture(Gesture.Shake, function () {
    basic.showIcon(IconNames.Surprised)
})
basic.showIcon(IconNames.Heart)
basic.forever(function () {
    basic.showString("Hi!")
})
`);

const INTRO_MICROBIT: Tutorial = {
  id: "intro-microbit",
  title: "Intro to micro:bit",
  kind: "tutorial",
  art: "intro-microbit",
  description: "A quick tour of the micro:bit: the LED screen, the buttons, the motion sensor and sound.",
  keywords: ["beginner", "tour", "overview", "hardware"],
  steps: [
    {
      title: "Intro to micro:bit",
      markdown:
        "Welcome! The micro:bit is a tiny computer with lights, buttons, sensors and a radio. " +
        "This quick tour shows you how to code each part.",
    },
    {
      title: "The LED screen",
      markdown:
        "The front of the micro:bit has 25 red LEDs in a 5 by 5 grid.\n\n" +
        "Open **Basic** and drag a **show icon** block into **on start**. The simulator shows a heart.",
      hintTs: intro1,
    },
    {
      title: "Scroll some text",
      markdown: "From **Basic**, drag a **show string** block into **forever** and type **Hi!** into it.",
      hintTs: intro2,
    },
    {
      title: "The buttons",
      markdown:
        "Open **Input** and drag an **on button A pressed** block onto the workspace.\n\n" +
        "Put a **show number** block from **Basic** inside it and change the number to **1**.",
      hintTs: intro3,
    },
    {
      title: "The motion sensor",
      markdown:
        "The micro:bit can feel when it moves. Open **Input** and drag an **on shake** block onto the workspace.\n\n" +
        "Add a **show icon** block from **Basic** and pick the **surprised** face.",
      hintTs: intro4,
    },
    {
      title: "Make some noise",
      markdown:
        "Open **Music** and drag a **play tone Middle C for 1 beat until done** block into **on button A pressed**, " +
        "under **show number**.",
      hintTs: intro5,
    },
    {
      title: "Try everything",
      markdown:
        "Press **A** and select **SHAKE** on the simulator. You've used the screen, a button, the motion sensor and the speaker!\n\n" +
        "Select **Download** to send your program to a real micro:bit.",
      hintTs: intro5,
    },
  ],
};

/** Every step-by-step tutorial. */
export const TUTORIAL_LIST: Tutorial[] = [
  FLASHING_HEART,
  NAME_TAG,
  SMILEY_BUTTONS,
  DICE,
  LOVE_METER,
  MICRO_CHAT,
  PET_HAMSTER,
  COUNTDOWN,
  MORSE_CHAT,
  CLAP_LIGHTS,
  BLOW_AWAY,
  CAT_NAPPING,
  INTRO_MICROBIT,
];
