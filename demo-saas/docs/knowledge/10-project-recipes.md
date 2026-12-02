# Project recipes: step-by-step micro:bit builds

## How to use these project recipes

Each recipe builds one complete micro:bit project in Codebit, from an empty project to a working program.

How each recipe works:

1. Start a new project: on the Home page, select the purple **New Project** card, type the project name, and select **Create**.
2. Follow the numbered steps. Each step names the toolbox category (such as **Basic** or **Input**) and the exact block to drag (such as **show icon**). The toolbox is the column of categories between the simulator and the coding area.
3. Test your project on the simulator on the left side of the editor.
4. Check your work: select **JavaScript** at the top middle of the editor and compare your code with the JavaScript shown at the end of the recipe. Then select **Blocks** to go back.

Your code can be in a slightly different order from the recipe, depending on where your blocks sit in the coding area. That is fine: the program works the same.

If a recipe doesn't use the **forever** block, drag the empty **forever** back onto the toolbox to delete it. An empty **on start** can stay.

## Recipe: Flashing Heart

Make a heart that beats on the LED screen. This is the best first project.

1. On the Home page, select **New Project**, type `Flashing Heart` and select **Create**.
2. Select **Basic** in the toolbox.
3. Drag **show icon** into the **forever** block. It already shows a heart.
4. Select **Basic** again and drag a second **show icon** into **forever**, under the first one.
5. In the second **show icon**, select the heart picture and choose **small heart** from the icon grid.
6. Watch the simulator on the left: the big heart and the small heart swap again and again, like a heartbeat.

Make it your own:

- To slow it down, drag **pause (ms) 100** from **Basic** between the two blocks and choose **500**.
- Try other icons, such as **happy** and **surprised**.

The final JavaScript:

```javascript
basic.forever(function () {
    basic.showIcon(IconNames.Heart)
    basic.showIcon(IconNames.SmallHeart)
})
```

## Recipe: Name Tag (scroll your name)

Make a name tag that scrolls your name across the LED screen, again and again.

1. On the Home page, select **New Project**, type `Name Tag` and select **Create**.
2. Select **Basic** in the toolbox.
3. Drag **show string "Hello!"** into the **forever** block.
4. Select the word **Hello!** inside the block and type your name, for example `Ana`.
5. Watch the simulator: your name scrolls across the LED screen, one letter at a time, and starts again when it ends.

Make it your own:

- Add **show icon** from **Basic** under **show string** to show a heart after your name.
- Add a hobby: drag another **show string** and type something like `I love music`.
- A one-letter name doesn't scroll: it just shows the letter.

The final JavaScript (with your own name instead of Ana):

```javascript
basic.forever(function () {
    basic.showString("Ana")
})
```

## Recipe: Smiley Buttons

Press button A for a happy face, button B for a sad face, and shake for a confused face.

1. Select **New Project**, type `Smiley Buttons` and select **Create**.
2. Drag the empty **forever** block onto the toolbox to delete it.
3. Select **Input** and drag **on button A pressed** into the coding area.
4. Select **Basic** and drag **show icon** into **on button A pressed**. Select the heart and choose **happy**.
5. Select **Input** and drag another **on button A pressed** into the coding area. Change its **A** dropdown to **B**.
6. Drag **show icon** from **Basic** into it and choose **sad**.
7. Select **Input** and drag **on shake** into the coding area.
8. From **Basic**, drag **show icon** into **on shake** and choose **confused**. Under it, add **pause (ms) 100** and choose **1000**. Under that, add **clear screen**.
9. Test it: select **Button A** and **Button B** on the simulator, then select the **SHAKE** button that appears near the board.

The final JavaScript:

```javascript
input.onButtonPressed(Button.A, function () {
    basic.showIcon(IconNames.Happy)
})
input.onButtonPressed(Button.B, function () {
    basic.showIcon(IconNames.Sad)
})
input.onGesture(Gesture.Shake, function () {
    basic.showIcon(IconNames.Confused)
    basic.pause(1000)
    basic.clearScreen()
})
```

## Recipe: Dice (shake to roll)

Shake the micro:bit to roll a dice and show a random number from 1 to 6.

1. Select **New Project**, type `Dice` and select **Create**.
2. Drag the empty **forever** block onto the toolbox to delete it.
3. Select **Input** and drag **on shake** into the coding area.
4. Select **Basic** and drag **show number 0** into **on shake**.
5. Select **Math** and drag **pick random 0 to 10**. Drop it on top of the **0** in **show number**.
6. In **pick random**, change **0** to `1` and **10** to `6`.
7. Test it: select the **SHAKE** button that appears near the simulator board. A number from 1 to 6 appears. Shake again for a new roll.

Make it your own:

- For a bigger dice, change 6 to 12 or 20.
- To show a roll animation first, add **show icon** with **diamond** and **pause (ms) 100** above **show number**.

The final JavaScript:

```javascript
input.onGesture(Gesture.Shake, function () {
    basic.showNumber(randint(1, 6))
})
```

## Recipe: Love Meter (touch a pin)

Touch pin 0 and the micro:bit shows a "love score" from 0 to 100. It is just for fun: the number is random!

1. Select **New Project**, type `Love Meter` and select **Create**.
2. Drag the empty **forever** block onto the toolbox to delete it.
3. Select **Input** and drag **on pin P0 pressed** into the coding area.
4. Select **Basic** and drag **show number 0** into **on pin P0 pressed**.
5. Select **Math** and drag **pick random 0 to 10** onto the **0** in **show number**.
6. Change **10** to `100`.
7. Test it: on the simulator, select the gold pad labelled **0** at the bottom left of the board. A number from 0 to 100 scrolls across the screen.

On a real micro:bit, one person holds the **GND** pin and the other person touches pin **0**, and you hold the free hands together.

Make it your own: add **show string "Hello!"** from **Basic** into **on start** and change the text to `LOVE METER`.

The final JavaScript:

```javascript
input.onPinPressed(TouchPin.P0, function () {
    basic.showNumber(randint(0, 100))
})
```

## Recipe: Micro Chat (radio messages)

Send a message from one micro:bit to another with the radio. Press A to send "Hi!".

1. Select **New Project**, type `Micro Chat` and select **Create**.
2. Drag the empty **forever** block onto the toolbox to delete it.
3. Select **Radio** and drag **radio set group 1** into **on start**. Both micro:bits must use the same group number.
4. Select **Input** and drag **on button A pressed** into the coding area.
5. Select **Radio** and drag **radio send string ""** into **on button A pressed**. Select the empty text and type `Hi!`.
6. Select **Radio** and drag **on radio received receivedString** into the coding area.
7. Select **Basic** and drag **show string "Hello!"** into **on radio received receivedString**.
8. Select **Variables** and drag the round **receivedString** block onto **"Hello!"** in **show string**.
9. Test it: a second board appears in the simulator. Select **Button A** on **micro:bit 1** and watch "Hi!" scroll on **micro:bit 2**.

The final JavaScript:

```javascript
radio.setGroup(1)
input.onButtonPressed(Button.A, function () {
    radio.sendString("Hi!")
})
radio.onReceivedString(function (receivedString) {
    basic.showString(receivedString)
})
```

## Recipe: Step Counter

Count your steps! Each shake adds one step, and the LED screen shows the total.

1. Select **New Project**, type `Step Counter` and select **Create**.
2. Select **Variables** and select **Make a Variable...**. Type `steps` and select **Ok**.
3. From **Variables**, drag **set steps to 0** into **on start**. The count starts at 0.
4. Select **Input** and drag **on shake** into the coding area.
5. From **Variables**, drag **change steps by 1** into **on shake**.
6. Select **Basic** and drag **show number 0** into **forever**.
7. From **Variables**, drag the round **steps** block onto the **0** in **show number**.
8. Test it: select the **SHAKE** button at the top left of the simulator board a few times. The number goes up by one each time.

On a real micro:bit, put it in your pocket or strap it to your shoe and walk around. Each step shakes the board.

Make it your own: add **on button A pressed** from **Input** with **set steps to 0** inside, to reset the count.

The final JavaScript:

```javascript
let steps = 0
basic.forever(function () {
    basic.showNumber(steps)
})
input.onGesture(Gesture.Shake, function () {
    steps += 1
})
```

## Recipe: Rock Paper Scissors

Shake to pick rock, paper or scissors at random.

1. Make a **New Project** called `Rock Paper Scissors` and drag the empty **forever** onto the toolbox.
2. In **Variables**, select **Make a Variable...**, type `hand` and select **Ok**.
3. From **Input**, drag **on shake** into the coding area.
4. From **Variables**, drag **set hand to 0** into **on shake**. From **Math**, drop **pick random 0 to 10** on the **0**, and change it to **1** to **3**.
5. From **Logic**, drag **if true then else** under **set hand**. Select its **+** to add an **else if** part.
6. From **Logic**, drag **0 = 0** onto **true** in the **if** part. From **Variables**, drop **hand** on the left **0**. Type `1` on the right.
7. Right-click **hand = 1**, choose **Duplicate**, put the copy in the **else if** slot and type `2`.
8. From **Basic**, drag a **show icon** into each part: **small square** (rock) under **if**, **square** (paper) under **else if**, **scissors** under **else**.
9. Select **SHAKE** on the simulator to play.

The final JavaScript:

```javascript
let hand = 0
input.onGesture(Gesture.Shake, function () {
    hand = randint(1, 3)
    if (hand == 1) {
        basic.showIcon(IconNames.SmallSquare)
    } else if (hand == 2) {
        basic.showIcon(IconNames.Square)
    } else {
        basic.showIcon(IconNames.Scissors)
    }
})
```

## Recipe: Countdown timer

Press button A to count down from 10 to 1, then show a check mark.

1. Make a **New Project** called `Countdown` and drag the empty **forever** onto the toolbox.
2. In **Variables**, select **Make a Variable...**, type `count` and select **Ok**.
3. From **Input**, drag **on button A pressed** into the coding area.
4. From **Variables**, drag **set count to 0** into it and change **0** to `10`.
5. From **Loops**, drag **while false do** under **set count to 10**.
6. From **Logic**, drag **0 < 0** onto **false**. Change its **<** dropdown to **>**. From **Variables**, drop **count** on the left **0**. Leave the right side as **0**.
7. Inside **while**, add **show number 0** from **Basic** with **count** from **Variables** on the **0**.
8. Under it, add **pause (ms) 100** from **Basic** and choose **1000** (one second).
9. Under that, add **change count by 1** from **Variables** and change **1** to `-1`.
10. Under the whole **while** block (not inside it), add **show icon** from **Basic** and choose **yes**.
11. Select **Button A** on the simulator.

The final JavaScript:

```javascript
let count = 0
input.onButtonPressed(Button.A, function () {
    count = 10
    while (count > 0) {
        basic.showNumber(count)
        basic.pause(1000)
        count += -1
    }
    basic.showIcon(IconNames.Yes)
})
```

## Recipe: Thermometer

Show the temperature in degrees Celsius on the LED screen, again and again.

1. On the Home page, select **New Project**, type `Thermometer` and select **Create**.
2. Select **Basic** and drag **show number 0** into the **forever** block.
3. Select **Input** and drag **temperature (°C)** onto the **0** in **show number**.
4. Select **Basic** and drag **pause (ms) 100** under **show number**, inside **forever**. Choose **1000** so the reading updates every second.
5. Test it: a thermometer appears on the simulator board, near the top left. It starts at 21 °C. Drag it up and down, and watch the number on the LED screen change.

The micro:bit's temperature sensor is inside its chip, so on a real micro:bit the reading is close to the air temperature around the board.

Make it your own:

- Add **show string "Hello!"** from **Basic** after **show number** and change the text to `C`, so it shows "21 C".
- Use **if then** from **Logic** to show **sad** when it is colder than 10 degrees.

The final JavaScript:

```javascript
basic.forever(function () {
    basic.showNumber(input.temperature())
    basic.pause(1000)
})
```

## Recipe: Nightlight (light level)

Make a nightlight: when it gets dark, a bright square lights up on the LED screen. When it is bright, the screen turns off.

1. Select **New Project**, type `Nightlight` and select **Create**.
2. Select **Logic** and drag **if true then else** into the **forever** block.
3. From **Logic**, drag **0 < 0** onto the **true** in the **if** part.
4. Select **Input** and drag **light level** onto the left **0**. Type `50` in the right box. The condition now reads **light level < 50**.
5. Select **Basic** and drag **show icon** into the **then** part (under **if**). Select the heart and choose **square**.
6. Select **Basic** and drag **clear screen** into the **else** part.
7. Test it: a light level slider with a sun icon appears at the top left of the simulator board. It starts at 128 (bright), so the screen is off. Drag the slider down below 50 and the square lights up.

Light level goes from 0 (dark) to 255 (bright). Change 50 to pick when your nightlight turns on. For a brighter light, use **show leds** from **Basic** instead of **show icon** and select all 25 squares.

The final JavaScript:

```javascript
basic.forever(function () {
    if (input.lightLevel() < 50) {
        basic.showIcon(IconNames.Square)
    } else {
        basic.clearScreen()
    }
})
```

## Recipe: Compass (an arrow that points north)

Make an arrow that always points north.

1. Make a **New Project** called `Compass`.
2. In **Variables**, select **Make a Variable...**, type `degrees` and select **Ok**.
3. From **Variables**, drag **set degrees to 0** into **forever**. From **Input**, drop **compass heading (°)** on the **0**.
4. From **Logic**, drag **if true then else** under it. Select the **+** twice to get two **else if** parts.
5. From **Logic**, drag **or** onto **true** in the **if** part. Put a **0 < 0** in each side: **degrees < 45** and, with **<** changed to **>**, **degrees > 315**.
6. Build **degrees < 135** in the first **else if** and **degrees < 225** in the second, the same way.
7. From **Basic**, drag **show arrow North** into each part: **North** (if), **West** (first else if), **South** (second else if), **East** (else).
8. Test it: drag the red needle of the compass dial at the top right of the simulator board.

The final JavaScript:

```javascript
let degrees = 0
basic.forever(function () {
    degrees = input.compassHeading()
    if (degrees < 45 || degrees > 315) {
        basic.showArrow(ArrowNames.North)
    } else if (degrees < 135) {
        basic.showArrow(ArrowNames.West)
    } else if (degrees < 225) {
        basic.showArrow(ArrowNames.South)
    } else {
        basic.showArrow(ArrowNames.East)
    }
})
```

## Recipe: Music player (play a melody on a button)

Press A to play a tune and show a music note. Press B to stop.

1. Make a **New Project** called `Music Player`.
2. Drag the empty **forever** block onto the toolbox to delete it.
3. Select **Input** and drag **on button A pressed** into the coding area.
4. Select **Basic** and drag **show icon** into it. Choose **quarter note**.
5. Select **Music**. Scroll down to the **Melody Advanced** heading and drag **play dadadum in background** under **show icon**.
6. Select **dadadum** and choose **birthday** from the list.
7. Select **Input** and drag another **on button A pressed** into the coding area. Change **A** to **B**.
8. Select **Music** and drag **stop all sounds** (under the **Volume** heading) into it.
9. Select **Basic** and drag **clear screen** under **stop all sounds**.
10. Test it: select **Button A** on the simulator to play, and **Button B** to stop. If you hear nothing, select **Unmute audio** under the board.

Try other tunes, such as **nyan** or **power up**.

The final JavaScript:

```javascript
input.onButtonPressed(Button.A, function () {
    basic.showIcon(IconNames.QuarterNote)
    music.play(music.builtInPlayableMelody(Melodies.Birthday), music.PlaybackMode.InBackground)
})
input.onButtonPressed(Button.B, function () {
    music.stopAllSounds()
    basic.clearScreen()
})
```

## Recipe: Reaction game with a game sprite

A dot bounces left and right. Press A when it is in the middle column to score. Miss, and the game is over.

1. Make a **New Project** called `Reaction Game`.
2. Select **Advanced**, then **Game**. Drag **set sprite to create sprite at x: 2 y: 2** into **on start**. Change **x** to **0**.
3. From **Game**, drag **sprite move by 1** into **forever**. Under it, add **sprite if on edge, bounce** from **Game**.
4. From **Basic**, add **pause (ms) 100** under them; choose **200**.
5. From **Input**, drag **on button A pressed** into the coding area, under the other blocks.
6. From **Logic**, drag **if true then else** into it, then **0 = 0** onto **true**.
7. From **Game**, drop the round **sprite x** block on the left **0**. Type `2` on the right.
8. From **Game**, drag **change score by 1** into the **then** part and **game over** into the **else** part.
9. Test it: select **Button A** when the dot is in the middle. Select **Restart the simulator** to play again.

Harder? Change **200** to **100**.

The final JavaScript:

```javascript
let sprite = game.createSprite(0, 2)
basic.forever(function () {
    sprite.move(1)
    sprite.ifOnEdgeBounce()
    basic.pause(200)
})
input.onButtonPressed(Button.A, function () {
    if (sprite.get(LedSpriteProperty.X) == 2) {
        game.addScore(1)
    } else {
        game.gameOver()
    }
})
```
