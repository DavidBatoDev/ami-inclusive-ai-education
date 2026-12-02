/**
 * Ready-made example projects. Each opens as a complete program with a short guided walkthrough.
 */

import { PATTERNS, leds, program } from "./code";
import type { Tutorial, TutorialStep } from "./types";

interface ExampleInit {
  id: string;
  title: string;
  description: string;
  code: string;
  steps: TutorialStep[];
  art?: string;
  v2?: boolean;
  keywords?: string[];
}

function example(init: ExampleInit): Tutorial {
  return {
    id: init.id,
    title: init.title,
    description: init.description,
    kind: "example",
    art: init.art ?? init.id,
    exampleTs: init.code,
    steps: init.steps.map((s) => ({ ...s, hintTs: s.hintTs ?? init.code })),
    ...(init.v2 ? { v2: true } : {}),
    ...(init.keywords ? { keywords: init.keywords } : {}),
  };
}

/* ------------------------------------------------------------------ */
/* Games                                                               */
/* ------------------------------------------------------------------ */

const ROCK_PAPER_SCISSORS = example({
  id: "rock-paper-scissors",
  title: "Rock Paper Scissors",
  description: "Shake your micro:bit to throw rock, paper or scissors, then play against a friend.",
  keywords: ["game", "random", "shake", "logic"],
  code: program(`
let hand = 0
input.onGesture(Gesture.Shake, function () {
    hand = randint(1, 3)
    if (hand == 1) {
${leds(2, PATTERNS.rock)}
    } else if (hand == 2) {
${leds(2, PATTERNS.paper)}
    } else {
${leds(2, PATTERNS.scissors)}
    }
})
`),
  steps: [
    {
      title: "Pick a hand",
      markdown:
        "When you shake the micro:bit, **on shake** from **Input** runs. " +
        "It stores a **pick random 1 to 3** from **Math** in the **hand** variable.",
    },
    {
      title: "Rock, paper or scissors",
      markdown:
        "An **if then else** block from **Logic** checks the number: **1** draws a rock, **2** a sheet of paper " +
        "and anything else a pair of scissors, each with **show leds**.",
    },
    {
      title: "Play!",
      markdown: "Select **SHAKE** on the simulator, or **Download** to your micro:bit and shake it at the same time as a friend.",
    },
  ],
});

const COIN_FLIPPER = example({
  id: "coin-flipper",
  title: "Coin Flipper",
  description: "Press A to flip a coin. The micro:bit spins it and lands on heads or tails.",
  keywords: ["game", "random", "boolean", "heads", "tails"],
  code: program(`
input.onButtonPressed(Button.A, function () {
    basic.showIcon(IconNames.Diamond)
    basic.showIcon(IconNames.SmallDiamond)
    basic.showIcon(IconNames.Diamond)
    basic.showIcon(IconNames.SmallDiamond)
    if (Math.randomBoolean()) {
        basic.showIcon(IconNames.Skull)
    } else {
        basic.showIcon(IconNames.Square)
    }
})
`),
  steps: [
    {
      title: "Spin the coin",
      markdown: "**on button A pressed** from **Input** shows the **diamond** and **small diamond** icons in turn, so the coin looks like it's spinning.",
    },
    {
      title: "Heads or tails",
      markdown:
        "**pick random true or false** from **Math** decides how the coin lands: " +
        "**true** shows heads (the **skull**), **false** shows tails (the **square**).",
    },
    {
      title: "Flip it",
      markdown: "Press **A** on the simulator to flip the coin. Call heads or tails before it lands!",
    },
  ],
});

const HOT_POTATO = example({
  id: "hot-potato",
  title: "Hot Potato",
  description: "Pass the micro:bit around before the timer runs out. Whoever holds it at the end loses!",
  keywords: ["game", "timer", "party", "while"],
  code: program(`
let timer = 0
input.onButtonPressed(Button.AB, function () {
    timer = randint(5, 15)
    basic.showIcon(IconNames.Chessboard)
    while (timer > 0) {
        timer += -1
        basic.pause(1000)
    }
    basic.showIcon(IconNames.Skull)
})
`),
  steps: [
    {
      title: "Start the timer",
      markdown:
        "Pressing **A+B** sets the **timer** variable to **pick random 5 to 15** seconds and shows the **chess board** icon, " +
        "so nobody knows when it will end.",
    },
    {
      title: "Count down",
      markdown:
        "A **while** loop from **Loops** keeps going while the timer is above **0**. " +
        "Each time it uses **change timer by -1** and a **pause (ms)** of **1000**.",
    },
    {
      title: "Too hot!",
      markdown: "When the loop ends, the **skull** appears. Press **A+B** on the simulator, then pass the micro:bit around as fast as you can.",
    },
  ],
});

const REACTION_TIME = example({
  id: "reaction-time",
  title: "Reaction Time",
  description: "Wait for the target, then press B as fast as you can. How quick are your reactions?",
  keywords: ["game", "timer", "running time", "speed"],
  code: program(`
let start = 0
let waiting = false
input.onButtonPressed(Button.A, function () {
    basic.clearScreen()
    waiting = false
    basic.pause(randint(1000, 4000))
    basic.showIcon(IconNames.Target)
    start = input.runningTime()
    waiting = true
})
input.onButtonPressed(Button.B, function () {
    if (waiting) {
        waiting = false
        basic.showNumber(input.runningTime() - start)
    } else {
        basic.showIcon(IconNames.No)
    }
})
`),
  steps: [
    {
      title: "Get ready",
      markdown:
        "Press **A** to start. The screen clears and the program waits a random time with **pause (ms)** and **pick random**, " +
        "then shows the **target**.",
    },
    {
      title: "Measure the time",
      markdown:
        "When the target appears, **running time (ms)** from **Input** is saved in **start**. " +
        "Pressing **B** shows how many milliseconds passed since then.",
    },
    {
      title: "No cheating",
      markdown: "Press **B** too early and you get a cross instead. Try to beat 300 milliseconds!",
    },
  ],
});

const TUG_OF_LED = example({
  id: "tug-of-led",
  title: "Tug-Of-LED",
  description: "Two players pull an LED with buttons A and B. Drag it all the way to your side to win.",
  keywords: ["game", "two players", "plot", "buttons"],
  code: program(`
let rope = 2
input.onButtonPressed(Button.A, function () {
    rope += -1
})
input.onButtonPressed(Button.B, function () {
    rope += 1
})
basic.forever(function () {
    basic.clearScreen()
    led.plot(rope, 2)
    if (rope <= 0) {
        basic.showString("A")
        rope = 2
    } else if (rope >= 4) {
        basic.showString("B")
        rope = 2
    }
    basic.pause(100)
})
`),
  steps: [
    {
      title: "The rope",
      markdown: "The **rope** variable is the position of the LED, starting in the middle at **2**. **plot x y** from **Led** lights it up.",
    },
    {
      title: "Pull!",
      markdown: "Button **A** pulls the LED left with **change rope by -1**; button **B** pulls it right with **change rope by 1**.",
    },
    {
      title: "Who wins?",
      markdown:
        "When the LED reaches the edge, the winner's letter scrolls across and the rope goes back to the middle. " +
        "Press **A** and **B** quickly on the simulator to play.",
    },
  ],
});

const MAGIC_BUTTON_TRICK = example({
  id: "magic-button-trick",
  title: "Magic Button Trick",
  description: "Amaze your friends: the micro:bit only smiles when you secretly hold a magnet near it.",
  keywords: ["magic", "magnet", "compass", "trick"],
  code: program(`
input.onButtonPressed(Button.A, function () {
    if (input.magneticForce(Dimension.Strength) > 100) {
        basic.showIcon(IconNames.Happy)
    } else {
        basic.showIcon(IconNames.Sad)
    }
    basic.pause(1000)
    basic.clearScreen()
})
`),
  steps: [
    {
      title: "The secret",
      markdown:
        "**magnetic force (µT)** from **Input** measures magnets nearby. " +
        "A small magnet hidden in your hand makes the value jump above **100**.",
    },
    {
      title: "The trick",
      markdown:
        "When **A** is pressed, an **if then else** from **Logic** shows **happy** with the magnet and **sad** without it. " +
        "Only you know why!",
    },
  ],
});

const SNAP_THE_DOT = example({
  id: "snap-the-dot",
  title: "Snap the dot",
  description: "A dot bounces across the screen. Press A exactly when it's in the middle to score.",
  keywords: ["game", "sprite", "score", "timing"],
  code: program(`
let dot = game.createSprite(0, 2)
input.onButtonPressed(Button.A, function () {
    if (dot.get(LedSpriteProperty.X) == 2) {
        game.addScore(1)
    } else {
        game.gameOver()
    }
})
basic.forever(function () {
    dot.move(1)
    dot.ifOnEdgeBounce()
    basic.pause(200)
})
`),
  steps: [
    {
      title: "A bouncing dot",
      markdown:
        "**create sprite** from **Game** makes a dot. In **forever**, **move by 1** and **if on edge, bounce** " +
        "send it back and forth.",
    },
    {
      title: "Snap it",
      markdown:
        "Pressing **A** checks the dot's **x** position. In the middle (**2**) you **change score by 1**, " +
        "anywhere else it's **game over** and your score is shown.",
    },
  ],
});

const KAREL_THE_LED = example({
  id: "karel-the-led",
  title: "Karel the LED",
  description: "Steer Karel around the screen with the buttons and draw pictures with its trail.",
  keywords: ["drawing", "plot", "variables", "game"],
  code: program(`
let x = 0
let y = 0
let heading = 0
input.onButtonPressed(Button.A, function () {
    heading = (heading + 1) % 4
})
input.onButtonPressed(Button.B, function () {
    led.plot(x, y)
    if (heading == 0) {
        x = Math.min(x + 1, 4)
    } else if (heading == 1) {
        y = Math.min(y + 1, 4)
    } else if (heading == 2) {
        x = Math.max(x - 1, 0)
    } else {
        y = Math.max(y - 1, 0)
    }
    led.plot(x, y)
})
input.onGesture(Gesture.Shake, function () {
    basic.clearScreen()
    x = 0
    y = 0
    heading = 0
})
basic.forever(function () {
    led.toggle(x, y)
    basic.pause(300)
})
`),
  steps: [
    {
      title: "Where is Karel?",
      markdown: "Karel is the blinking LED. The **x** and **y** variables store its position and **toggle x y** from **Led** makes it blink.",
    },
    {
      title: "Turn and move",
      markdown:
        "Button **A** turns Karel: **heading** goes 0 (right), 1 (down), 2 (left), 3 (up). " +
        "Button **B** moves one step that way and leaves a lit LED behind.",
    },
    {
      title: "Draw something",
      markdown: "Can you draw a square or the letter **L**? Select **SHAKE** to clear the screen and start again.",
    },
  ],
});

const CRASHY_BIRD = example({
  id: "crashy-bird",
  title: "Crashy bird",
  description: "Fly your bird up and down with A and B to dodge the pipes. How far can you get?",
  keywords: ["game", "sprite", "arcade", "score"],
  code: program(`
let bird = game.createSprite(0, 2)
let pipe = game.createSprite(4, randint(0, 4))
input.onButtonPressed(Button.A, function () {
    bird.change(LedSpriteProperty.Y, -1)
})
input.onButtonPressed(Button.B, function () {
    bird.change(LedSpriteProperty.Y, 1)
})
basic.forever(function () {
    if (pipe.get(LedSpriteProperty.X) == 0) {
        pipe.set(LedSpriteProperty.X, 4)
        pipe.set(LedSpriteProperty.Y, randint(0, 4))
        game.addScore(1)
    } else {
        pipe.change(LedSpriteProperty.X, -1)
    }
    if (bird.isTouching(pipe)) {
        game.gameOver()
    }
    basic.pause(400)
})
`),
  steps: [
    {
      title: "Bird and pipe",
      markdown: "Two sprites from **Game**: the **bird** on the left and a **pipe** that starts on the right at a random height.",
    },
    {
      title: "Fly",
      markdown: "Button **A** moves the bird up and **B** moves it down with **change y by**.",
    },
    {
      title: "Dodge",
      markdown:
        "In **forever**, the pipe moves left. When it reaches the edge it jumps back to the right and you score a point. " +
        "If the bird **is touching** the pipe, it's **game over**.",
    },
  ],
});

/* ------------------------------------------------------------------ */
/* Radio games                                                         */
/* ------------------------------------------------------------------ */

const MULTI_DICE = example({
  id: "multi-dice",
  title: "Multi Dice",
  description: "Roll dice with friends over the radio and see straight away who rolled higher.",
  keywords: ["radio", "dice", "random", "multiplayer"],
  code: program(`
let roll = 0
input.onGesture(Gesture.Shake, function () {
    roll = randint(1, 6)
    radio.sendNumber(roll)
    basic.showNumber(roll)
})
radio.onReceivedNumber(function (receivedNumber) {
    basic.pause(1000)
    if (receivedNumber < roll) {
        basic.showIcon(IconNames.Happy)
    } else if (receivedNumber > roll) {
        basic.showIcon(IconNames.Sad)
    } else {
        basic.showIcon(IconNames.Meh)
    }
})
radio.setGroup(3)
`),
  steps: [
    {
      title: "Roll and send",
      markdown: "Shaking rolls a number from 1 to 6, shows it and sends it to the other micro:bits with **radio send number**.",
    },
    {
      title: "Compare",
      markdown:
        "**on radio received** compares your friend's roll with yours: a smile if you rolled higher, a frown if lower, " +
        "and **meh** for a tie.",
    },
    {
      title: "Play",
      markdown: "Select **SHAKE** on both simulated boards. With real micro:bits, everyone must use radio group **3**.",
    },
  ],
});

const MOOD_RADIO = example({
  id: "mood-radio",
  title: "Mood Radio",
  description: "Share how you feel: press A to send a smile and B to send a frown to everyone nearby.",
  keywords: ["radio", "emotions", "send string"],
  code: program(`
input.onButtonPressed(Button.A, function () {
    radio.sendString("H")
    basic.showIcon(IconNames.Happy)
})
input.onButtonPressed(Button.B, function () {
    radio.sendString("S")
    basic.showIcon(IconNames.Sad)
})
radio.onReceivedString(function (receivedString) {
    if (receivedString == "H") {
        basic.showIcon(IconNames.Happy)
    } else if (receivedString == "S") {
        basic.showIcon(IconNames.Sad)
    }
})
radio.setGroup(2)
`),
  steps: [
    {
      title: "Send a mood",
      markdown: "Button **A** sends the letter **H** (happy) and button **B** sends **S** (sad) with **radio send string**.",
    },
    {
      title: "Show a mood",
      markdown: "**on radio received receivedString** turns the letter back into a face, so everyone sees how you feel.",
    },
  ],
});

const TELE_POTATO = example({
  id: "tele-potato",
  title: "Tele-potato",
  description: "Hot potato over the radio: shake to throw the potato to another micro:bit before it explodes.",
  keywords: ["radio", "game", "timer", "party"],
  code: program(`
let potato = 0
radio.onReceivedNumber(function (receivedNumber) {
    potato = receivedNumber
})
input.onButtonPressed(Button.AB, function () {
    potato = randint(10, 20)
})
input.onGesture(Gesture.Shake, function () {
    if (potato > 0) {
        radio.sendNumber(potato)
        potato = -1
    }
})
radio.setGroup(1)
potato = -1
basic.forever(function () {
    if (potato == 0) {
        basic.showIcon(IconNames.Skull)
    } else if (potato > 0) {
        basic.showIcon(IconNames.Chessboard)
        potato += -1
    } else {
        basic.clearScreen()
    }
    basic.pause(1000)
})
`),
  steps: [
    {
      title: "Cook a potato",
      markdown: "Press **A+B** to start: **potato** becomes a random number of seconds between 10 and 20.",
    },
    {
      title: "Throw it",
      markdown:
        "Shaking sends the time left to the other micro:bit with **radio send number**, which then holds the potato. " +
        "Every second the time goes down by one.",
    },
    {
      title: "Boom",
      markdown: "Whoever holds the potato when it reaches **0** sees the **skull**. Try it with the two simulated boards!",
    },
  ],
});

const FIREFLIES = example({
  id: "fireflies",
  title: "Fireflies",
  description: "A swarm of micro:bit fireflies that slowly learn to flash at the same time, just like real ones.",
  keywords: ["radio", "nature", "synchronize", "swarm"],
  code: program(`
let clock = 0
radio.onReceivedNumber(function (receivedNumber) {
    clock += 1
})
radio.setGroup(12)
clock = randint(0, 7)
basic.forever(function () {
    clock += 1
    if (clock >= 8) {
        clock = 0
        radio.sendNumber(0)
        basic.showIcon(IconNames.SmallDiamond)
        basic.pause(200)
        basic.clearScreen()
    }
    basic.pause(100)
})
`),
  steps: [
    {
      title: "Each firefly has a clock",
      markdown: "The **clock** variable counts up in **forever**. When it reaches **8**, the firefly flashes and tells the others with the radio.",
    },
    {
      title: "Nudging the others",
      markdown:
        "When a firefly sees a flash, it moves its own clock forward a little. " +
        "After a while, all the fireflies flash together.",
    },
  ],
});

const HOT_OR_COLD = example({
  id: "hot-or-cold",
  title: "Hot or Cold",
  description: "Hide a micro:bit and find it with another one: the closer you get, the more LEDs light up.",
  keywords: ["radio", "signal strength", "hide and seek", "game"],
  code: program(`
let hider = false
input.onButtonPressed(Button.A, function () {
    hider = true
    basic.showIcon(IconNames.Ghost)
})
input.onButtonPressed(Button.B, function () {
    hider = false
    basic.clearScreen()
})
radio.onReceivedNumber(function (receivedNumber) {
    if (!(hider)) {
        led.plotBarGraph(Math.map(radio.receivedPacket(RadioPacketProperty.SignalStrength), -95, -42, 0, 9), 9)
    }
})
radio.setGroup(1)
radio.setTransmitPower(1)
basic.forever(function () {
    if (hider) {
        radio.sendNumber(0)
    }
    basic.pause(200)
})
`),
  steps: [
    {
      title: "Hide",
      markdown: "Press **A** on the micro:bit you hide. It keeps sending a radio signal at low power.",
    },
    {
      title: "Seek",
      markdown:
        "The seeker uses **received packet signal strength** from **Radio** and **plot bar graph** from **Led**: " +
        "the stronger the signal, the more LEDs light up. Warmer, warmer... hot!",
    },
  ],
});

const VOTING_MACHINE = example({
  id: "voting-machine",
  title: "Voting Machine",
  description: "Run a class vote: everyone presses A for yes or B for no, and the counter shows the totals.",
  keywords: ["radio", "vote", "count", "class"],
  code: program(`
let yes = 0
let no = 0
input.onButtonPressed(Button.A, function () {
    radio.sendString("yes")
    basic.showIcon(IconNames.Yes)
})
input.onButtonPressed(Button.B, function () {
    radio.sendString("no")
    basic.showIcon(IconNames.No)
})
radio.onReceivedString(function (receivedString) {
    if (receivedString == "yes") {
        yes += 1
    } else {
        no += 1
    }
})
input.onGesture(Gesture.Shake, function () {
    basic.showString("YES")
    basic.showNumber(yes)
    basic.showString("NO")
    basic.showNumber(no)
})
radio.setGroup(4)
`),
  steps: [
    {
      title: "Vote",
      markdown: "Press **A** to vote yes or **B** to vote no. Your vote travels over the radio as a short message.",
    },
    {
      title: "Count",
      markdown: "Every micro:bit counts the votes it hears in the **yes** and **no** variables. Shake to see the results.",
    },
  ],
});

/* ------------------------------------------------------------------ */
/* Fashion                                                             */
/* ------------------------------------------------------------------ */

const DUCT_TAPE_WALLET = example({
  id: "duct-tape-wallet",
  title: "Duct Tape Wallet",
  description: "Make a wallet out of duct tape with a micro:bit that guards your savings.",
  keywords: ["make", "craft", "fashion", "wallet"],
  code: program(`
input.onButtonPressed(Button.A, function () {
    basic.showString("SAVE IT!")
})
input.onGesture(Gesture.Shake, function () {
    basic.showIcon(IconNames.Angry)
    basic.pause(1000)
${leds(1, PATTERNS.dollar)}
})
${leds(0, PATTERNS.dollar)}
`),
  steps: [
    {
      title: "Build the wallet",
      markdown: "Fold strips of duct tape into a wallet with a pocket on the front for your micro:bit and a battery pack.",
    },
    {
      title: "Guard your money",
      markdown: "The wallet shows a dollar sign. Press **A** for a reminder, and if someone shakes it, it gets angry!",
    },
  ],
});

const WATCH = example({
  id: "watch",
  title: "Watch",
  description: "Turn your micro:bit into a wrist watch that shows the time it has been running and the temperature.",
  keywords: ["make", "wearable", "temperature", "time"],
  code: program(`
input.onButtonPressed(Button.A, function () {
    basic.showNumber(Math.round(input.runningTime() / 60000))
    basic.showString("MIN")
})
input.onButtonPressed(Button.B, function () {
    basic.showNumber(input.temperature())
    basic.showString("C")
})
input.onGesture(Gesture.Shake, function () {
    basic.showIcon(IconNames.Heart)
})
basic.showIcon(IconNames.Happy)
`),
  steps: [
    {
      title: "Make a strap",
      markdown: "Cut a strip of card or fabric, attach the micro:bit and battery, and close it with tape or velcro.",
    },
    {
      title: "Check the watch",
      markdown:
        "Button **A** shows how many minutes the watch has been on (**running time (ms)** divided by **60000**). " +
        "Button **B** shows the **temperature (°C)**.",
    },
  ],
});

const STEP_COUNTER = example({
  id: "step-counter",
  title: "Step counter",
  description: "Count your steps: every shake of the micro:bit adds one. Clip it to your shoe and go for a walk!",
  keywords: ["make", "wearable", "shake", "count", "pedometer"],
  code: program(`
let steps = 0
input.onGesture(Gesture.Shake, function () {
    steps += 1
    basic.showNumber(steps)
})
input.onButtonPressed(Button.A, function () {
    steps = 0
    basic.showNumber(steps)
})
basic.showNumber(steps)
`),
  steps: [
    {
      title: "Count steps",
      markdown: "Each time the micro:bit is shaken, **change steps by 1** adds one and the total is shown.",
    },
    {
      title: "Reset",
      markdown: "Press **A** to set the counter back to **0**. Strap your micro:bit to your shoe and see how many steps you take.",
    },
  ],
});

const NAME_BADGE = example({
  id: "name-badge",
  title: "Name badge",
  description: "A badge that scrolls a greeting and your name, with a heart in between.",
  keywords: ["make", "wearable", "text", "name"],
  code: program(`
basic.forever(function () {
    basic.showString("HELLO, I AM")
    basic.showString("SAM")
    basic.showIcon(IconNames.Heart)
    basic.pause(1000)
})
`),
  steps: [
    {
      title: "Your name",
      markdown: "Click the text in the second **show string** block and type your own name.",
    },
    {
      title: "Wear it",
      markdown: "Hang the micro:bit and a battery pack on a lanyard. The badge greets everyone you meet.",
    },
  ],
});

/* ------------------------------------------------------------------ */
/* Music                                                               */
/* ------------------------------------------------------------------ */

const HACK_YOUR_HEADPHONES = example({
  id: "hack-your-headphones",
  title: "Hack Your Headphones",
  description: "Connect headphones with crocodile clips and play tunes from your micro:bit.",
  keywords: ["music", "melody", "headphones", "make"],
  code: program(`
input.onButtonPressed(Button.A, function () {
    music.play(music.builtInPlayableMelody(Melodies.Dadadadum), music.PlaybackMode.UntilDone)
})
input.onButtonPressed(Button.B, function () {
    music.play(music.builtInPlayableMelody(Melodies.Entertainer), music.PlaybackMode.UntilDone)
})
basic.showIcon(IconNames.EigthNote)
`),
  steps: [
    {
      title: "Wire it up",
      markdown:
        "Clip one crocodile clip from pin **0** to the tip of the headphone plug and another from **GND** to the base of the plug.",
    },
    {
      title: "Play",
      markdown: "Press **A** for one tune and **B** for another. Try other melodies in the **play** block from **Music**.",
    },
  ],
});

const BANANA_KEYBOARD = example({
  id: "banana-keyboard",
  title: "Banana Keyboard",
  description: "Make a piano out of bananas! Touch a banana to play a note.",
  keywords: ["music", "pins", "touch", "make", "fruit"],
  code: program(`
input.onPinPressed(TouchPin.P0, function () {
    music.play(music.tonePlayable(262, music.beat(BeatFraction.Quarter)), music.PlaybackMode.UntilDone)
})
input.onPinPressed(TouchPin.P1, function () {
    music.play(music.tonePlayable(330, music.beat(BeatFraction.Quarter)), music.PlaybackMode.UntilDone)
})
input.onPinPressed(TouchPin.P2, function () {
    music.play(music.tonePlayable(392, music.beat(BeatFraction.Quarter)), music.PlaybackMode.UntilDone)
})
basic.showIcon(IconNames.QuarterNote)
`),
  steps: [
    {
      title: "Connect the bananas",
      markdown: "Clip a banana to pins **0**, **1** and **2**. Hold the **GND** pin with your other hand while you play.",
    },
    {
      title: "Play notes",
      markdown: "Each **on pin pressed** block plays a different note: **Middle C**, **Middle E** and **Middle G**. Click the pins on the simulator to try it.",
    },
  ],
});

const GUITAR = example({
  id: "guitar",
  title: "Guitar",
  description: "Build a cardboard guitar: hold A to strum and tilt the micro:bit to change the note.",
  keywords: ["music", "accelerometer", "make", "tilt"],
  code: program(`
basic.forever(function () {
    if (input.buttonIsPressed(Button.A)) {
        music.ringTone(Math.map(input.acceleration(Dimension.Y), -1023, 1023, 131, 988))
    } else {
        music.stopAllSounds()
    }
    led.plotBarGraph(Math.abs(input.acceleration(Dimension.Y)), 1023)
})
`),
  steps: [
    {
      title: "Strum",
      markdown: "While **button A is pressed**, **ring tone (Hz)** from **Music** plays a note. Let go and **stop all sounds** makes it quiet.",
    },
    {
      title: "Change the note",
      markdown:
        "**map** turns the tilt from **acceleration (mg) y** into a pitch between **131** and **988** Hz. " +
        "Tilt the board on the simulator to play higher and lower.",
    },
  ],
});

/* ------------------------------------------------------------------ */
/* Toys                                                                */
/* ------------------------------------------------------------------ */

const INCHWORM = example({
  id: "inchworm",
  title: "Inchworm",
  description: "A cardboard inchworm that crawls along the table, powered by a servo motor.",
  keywords: ["servo", "robot", "make", "motor"],
  code: program(`
input.onButtonPressed(Button.A, function () {
    basic.showArrow(ArrowNames.East)
    for (let index = 0; index < 10; index++) {
        pins.servoWritePin(AnalogPin.P0, 0)
        basic.pause(500)
        pins.servoWritePin(AnalogPin.P0, 180)
        basic.pause(500)
    }
    basic.showIcon(IconNames.Happy)
})
pins.servoWritePin(AnalogPin.P0, 90)
basic.showIcon(IconNames.Happy)
`),
  steps: [
    {
      title: "Build the worm",
      markdown: "Attach a servo to pin **0** and fold a strip of cardboard into a worm with the servo in the middle.",
    },
    {
      title: "Crawl",
      markdown: "Press **A**: a **repeat 10 times** loop moves the servo from **0** to **180** degrees and back, so the worm humps along.",
    },
  ],
});

const MILK_CARTON_ROBOT = example({
  id: "milk-carton-robot",
  title: "Milk Carton Robot",
  description: "Turn an empty milk carton into a robot with a micro:bit face that talks and moves its mouth.",
  keywords: ["robot", "servo", "make", "recycle"],
  code: program(`
input.onButtonPressed(Button.A, function () {
${leds(1, PATTERNS.openMouth)}
    pins.servoWritePin(AnalogPin.P0, 0)
    music.play(music.builtInPlayableMelody(Melodies.PowerUp), music.PlaybackMode.UntilDone)
    pins.servoWritePin(AnalogPin.P0, 90)
    basic.showIcon(IconNames.Happy)
})
input.onButtonPressed(Button.B, function () {
    basic.showIcon(IconNames.Surprised)
    basic.pause(1000)
    basic.showIcon(IconNames.Happy)
})
basic.showIcon(IconNames.Asleep)
`),
  steps: [
    {
      title: "Build the robot",
      markdown: "Cut a window in the carton for the micro:bit face and fix a servo with a cardboard jaw to pin **0**.",
    },
    {
      title: "Wake it up",
      markdown: "Press **A** to make the robot open its mouth and play a sound. Press **B** to surprise it.",
    },
  ],
});

const ROBOT_UNICORN = example({
  id: "robot-unicorn",
  title: "Robot Unicorn",
  description: "A unicorn with a micro:bit heart that shakes its head and shows a sparkling rainbow of icons.",
  keywords: ["robot", "servo", "make", "unicorn"],
  code: program(`
input.onGesture(Gesture.Shake, function () {
    for (let index = 0; index < 3; index++) {
        pins.servoWritePin(AnalogPin.P0, 45)
        basic.pause(300)
        pins.servoWritePin(AnalogPin.P0, 135)
        basic.pause(300)
    }
    pins.servoWritePin(AnalogPin.P0, 90)
})
basic.forever(function () {
    basic.showIcon(IconNames.Heart)
    basic.showIcon(IconNames.Diamond)
    basic.showIcon(IconNames.Butterfly)
})
`),
  steps: [
    {
      title: "Sparkle",
      markdown: "In **forever**, the unicorn shows a heart, a diamond and a butterfly, one after the other.",
    },
    {
      title: "Shake its head",
      markdown: "Shake the micro:bit and the servo on pin **0** turns the unicorn's head left and right three times.",
    },
  ],
});

const TWO_PLAYER_MAZE = example({
  id: "two-player-maze",
  title: "Two Player Maze",
  description: "Race a friend through a foil maze. Touch the walls and you hear about it!",
  keywords: ["game", "pins", "make", "two players"],
  code: program(`
input.onPinPressed(TouchPin.P1, function () {
    basic.showString("1")
    music.play(music.builtInPlayableMelody(Melodies.PowerUp), music.PlaybackMode.InBackground)
})
input.onPinPressed(TouchPin.P2, function () {
    basic.showString("2")
    music.play(music.builtInPlayableMelody(Melodies.PowerUp), music.PlaybackMode.InBackground)
})
input.onPinPressed(TouchPin.P0, function () {
${leds(1, PATTERNS.wall)}
    music.play(music.builtInPlayableMelody(Melodies.Wawawawaa), music.PlaybackMode.InBackground)
    basic.clearScreen()
})
`),
  steps: [
    {
      title: "Make the maze",
      markdown:
        "Draw a maze on cardboard. Cover the walls with foil connected to pin **0**, and put foil finish pads on pins **1** and **2**.",
    },
    {
      title: "Race",
      markdown: "Each player holds **GND** and races a metal pointer through the maze. Touch a wall and you hear a sad trombone; reach your pad to win!",
    },
  ],
});

/* ------------------------------------------------------------------ */
/* Science                                                             */
/* ------------------------------------------------------------------ */

const TIMING_GATES = example({
  id: "timing-gates",
  title: "Timing Gates",
  description: "Measure how fast a toy car travels between two foil gates.",
  keywords: ["science", "speed", "pins", "measure"],
  code: program(`
let t0 = 0
let t1 = 0
input.onPinPressed(TouchPin.P0, function () {
    t0 = input.runningTime()
    led.plot(0, 0)
})
input.onPinPressed(TouchPin.P1, function () {
    t1 = input.runningTime()
    led.plot(4, 0)
    basic.showNumber(t1 - t0)
})
`),
  steps: [
    {
      title: "Build the gates",
      markdown: "Make two gates from foil that a car closes as it drives through. Connect the first to pin **0** and the second to pin **1**.",
    },
    {
      title: "Time the car",
      markdown:
        "Each gate saves the **running time (ms)**. The second gate shows the difference: the milliseconds the car needed. " +
        "Divide the distance by the time to get the speed.",
    },
  ],
});

const SOIL_MOISTURE = example({
  id: "soil-moisture",
  title: "Soil Moisture",
  description: "Push two nails into a plant pot and measure how wet the soil is.",
  keywords: ["science", "plants", "analog", "sensor"],
  code: program(`
let reading = 0
basic.forever(function () {
    pins.analogWritePin(AnalogPin.P1, 1023)
    reading = pins.analogReadPin(AnalogPin.P0)
    pins.analogWritePin(AnalogPin.P1, 0)
    led.plotBarGraph(reading, 1023)
    if (input.buttonIsPressed(Button.A)) {
        basic.showNumber(reading)
    }
    basic.pause(1000)
})
`),
  steps: [
    {
      title: "The sensor",
      markdown: "Clip one nail to pin **0** and the other to pin **1**, then push both into the soil a few centimetres apart.",
    },
    {
      title: "Measure",
      markdown:
        "Pin **1** sends a little current, and **analog read pin P0** measures how much gets through. " +
        "Wet soil conducts better, so the number goes up.",
    },
    {
      title: "Read it",
      markdown: "The bar graph shows the moisture. Hold **A** to see the exact number. On the simulator, click pin **0** to change the reading.",
    },
  ],
});

const PLANT_WATERING = example({
  id: "plant-watering",
  title: "Plant Watering",
  description: "Water your plant automatically when the soil gets too dry.",
  keywords: ["science", "plants", "pump", "automation"],
  code: program(`
let moisture = 0
basic.forever(function () {
    moisture = pins.analogReadPin(AnalogPin.P0)
    led.plotBarGraph(moisture, 1023)
    if (moisture < 400) {
        pins.digitalWritePin(DigitalPin.P2, 1)
        basic.pause(1000)
        pins.digitalWritePin(DigitalPin.P2, 0)
    }
    basic.pause(2000)
})
`),
  steps: [
    {
      title: "Check the soil",
      markdown: "Every two seconds the program reads the soil sensor on pin **0** and shows it as a bar graph.",
    },
    {
      title: "Water it",
      markdown: "If the reading is below **400**, **digital write pin P2 to 1** switches the water pump on for one second.",
    },
  ],
});

/* ------------------------------------------------------------------ */
/* Tools                                                               */
/* ------------------------------------------------------------------ */

const STOPWATCH = example({
  id: "stopwatch",
  title: "Stopwatch",
  description: "Press A to start and B to stop. The micro:bit shows how many seconds went by.",
  keywords: ["tool", "time", "timer", "seconds"],
  code: program(`
let start = 0
let running = false
input.onButtonPressed(Button.A, function () {
    start = input.runningTime()
    running = true
    basic.showIcon(IconNames.Yes)
})
input.onButtonPressed(Button.B, function () {
    if (running) {
        running = false
        basic.showNumber(Math.round((input.runningTime() - start) / 1000))
    }
})
basic.showIcon(IconNames.Square)
`),
  steps: [
    {
      title: "Start",
      markdown: "Button **A** saves the **running time (ms)** in **start** and shows a check mark.",
    },
    {
      title: "Stop",
      markdown: "Button **B** subtracts **start** from the time now and divides by **1000** to show whole seconds.",
    },
  ],
});

const LEVEL = example({
  id: "level",
  title: "Level",
  description: "A spirit level: the dot moves as you tilt, and a target appears when the micro:bit is flat.",
  keywords: ["tool", "tilt", "rotation", "accelerometer"],
  code: program(`
let roll = 0
let pitch = 0
basic.forever(function () {
    roll = input.rotation(Rotation.Roll)
    pitch = input.rotation(Rotation.Pitch)
    if (Math.abs(roll) < 5 && Math.abs(pitch) < 5) {
        basic.showIcon(IconNames.Target)
    } else {
        basic.clearScreen()
        led.plot(Math.round(Math.map(Math.constrain(roll, -30, 30), -30, 30, 4, 0)), Math.round(Math.map(Math.constrain(pitch, -30, 30), -30, 30, 4, 0)))
    }
    basic.pause(100)
})
`),
  steps: [
    {
      title: "Measure the tilt",
      markdown: "**rotation (°)** from **Input** gives the **roll** (left and right) and **pitch** (forward and back) in degrees.",
    },
    {
      title: "Move the bubble",
      markdown:
        "**constrain** and **map** turn each angle into a column and row from 0 to 4, and **plot x y** draws the bubble. " +
        "When both angles are almost 0, you see the target: perfectly level!",
    },
  ],
});

const COMPASS = example({
  id: "compass",
  title: "Compass",
  description: "Shows N, E, S or W depending on which way the micro:bit is pointing.",
  keywords: ["tool", "compass", "direction", "north"],
  code: program(`
let heading = 0
basic.forever(function () {
    heading = input.compassHeading()
    if (heading < 45 || heading > 315) {
        basic.showString("N")
    } else if (heading < 135) {
        basic.showString("E")
    } else if (heading < 225) {
        basic.showString("S")
    } else {
        basic.showString("W")
    }
})
`),
  steps: [
    {
      title: "Read the heading",
      markdown: "**compass heading (°)** from **Input** gives a number from 0 to 359: 0 is north, 90 east, 180 south and 270 west.",
    },
    {
      title: "Show the direction",
      markdown: "An **if** block from **Logic** picks the letter closest to the heading. Turn the compass on the simulator to try it.",
    },
  ],
});

const PLOT_ACCELERATION = example({
  id: "plot-acceleration",
  title: "Plot Acceleration",
  description: "Draw a live graph of how the micro:bit moves, on the LEDs and in the data viewer.",
  keywords: ["tool", "graph", "serial", "accelerometer", "data"],
  code: program(`
basic.forever(function () {
    led.plotBarGraph(input.acceleration(Dimension.X), 1023)
    serial.writeValue("x", input.acceleration(Dimension.X))
    basic.pause(100)
})
`),
  steps: [
    {
      title: "Measure movement",
      markdown: "**acceleration (mg) x** from **Input** tells how fast the micro:bit is speeding up sideways. **plot bar graph** shows it on the LEDs.",
    },
    {
      title: "Graph it",
      markdown: "**serial write value** sends each reading to the computer. Open the data viewer under the simulator to see the live chart.",
    },
  ],
});

const LIGHT_LEVEL_METER = example({
  id: "light-level-meter",
  title: "Light Level Meter",
  description: "Measure how bright it is: the brighter the light, the more LEDs light up.",
  keywords: ["tool", "light", "sensor", "bar graph"],
  code: program(`
input.onButtonPressed(Button.A, function () {
    basic.showNumber(input.lightLevel())
})
basic.forever(function () {
    led.plotBarGraph(input.lightLevel(), 255)
})
`),
  steps: [
    {
      title: "Sense the light",
      markdown: "The LEDs can also measure light. **light level** from **Input** gives a number from **0** (dark) to **255** (bright).",
    },
    {
      title: "Show it",
      markdown: "**plot bar graph** fills the screen to match. Press **A** for the exact number, and use the light slider on the simulator to try it.",
    },
  ],
});

/** Every example, grouped the way the home page shows them. */
export const EXAMPLE_LIST: Tutorial[] = [
  ROCK_PAPER_SCISSORS,
  COIN_FLIPPER,
  HOT_POTATO,
  REACTION_TIME,
  TUG_OF_LED,
  MAGIC_BUTTON_TRICK,
  SNAP_THE_DOT,
  KAREL_THE_LED,
  CRASHY_BIRD,
  MULTI_DICE,
  MOOD_RADIO,
  TELE_POTATO,
  FIREFLIES,
  HOT_OR_COLD,
  VOTING_MACHINE,
  DUCT_TAPE_WALLET,
  WATCH,
  STEP_COUNTER,
  NAME_BADGE,
  HACK_YOUR_HEADPHONES,
  BANANA_KEYBOARD,
  GUITAR,
  INCHWORM,
  MILK_CARTON_ROBOT,
  ROBOT_UNICORN,
  TWO_PLAYER_MAZE,
  TIMING_GATES,
  SOIL_MOISTURE,
  PLANT_WATERING,
  STOPWATCH,
  LEVEL,
  COMPASS,
  PLOT_ACCELERATION,
  LIGHT_LEVEL_METER,
];
