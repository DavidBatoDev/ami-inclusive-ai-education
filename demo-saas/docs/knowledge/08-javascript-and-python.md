# JavaScript and Python views

## Switch between Blocks, JavaScript and Python

Every Codebit program can be shown three ways: as blocks, as JavaScript code, or as Python code. It is always the same program. You switch with the rounded switch in the middle of the blue top bar.

To see your program as JavaScript:

1. Select **JavaScript** in the switch at the top middle of the editor.
2. The coding area changes to a code editor with line numbers.

To see your program as Python:

1. Select the small down arrow on the right end of the switch, called **Choose a language**.
2. In the menu, choose **Python**.
3. The switch now shows **Python**, and the code editor shows Python code.

To go back to blocks, select **Blocks** on the left side of the switch.

The simulator keeps running while you switch. The toolbox stays in the same place between the simulator and the code. Switching views is a great way to learn how code works: build something with blocks, then look at the same program as JavaScript or Python.

## How your blocks turn into JavaScript

When you select **JavaScript**, Codebit writes your blocks as JavaScript code. Each block becomes a line of code.

For example, **forever** with **show icon** (heart) and **show icon** (small heart) inside becomes:

```javascript
basic.forever(function () {
    basic.showIcon(IconNames.Heart)
    basic.showIcon(IconNames.SmallHeart)
})
```

Some patterns to notice:

- The first word is the category: **Basic** blocks start with `basic.`, **Input** blocks with `input.`, **Music** with `music.`, **LED** with `led.`, **Radio** with `radio.`.
- Blocks inside a C-shaped block are indented by 4 spaces, between `function () {` and `})`.
- Blocks in **on start** have no wrapper. They are plain lines of code, outside any `function () {}`.
- The code follows where your blocks sit in the coding area: top to bottom, then left to right. **on start** sits at the top left of a new project, so its lines usually come first.
- Variables are created with `let`, for example `let score = 0`. There are no semicolons at the end of lines.
- **repeat 4 times** becomes `for (let index = 0; index < 4; index++) {`.

## Events and variables in JavaScript

Event blocks become a line that "registers" the event, with the blocks inside wrapped in `function () { }`.

For example, **set score to 0** in **on start**, plus **on button A pressed** with **change score by 1** and **show number score** inside, becomes:

```javascript
let score = 0
input.onButtonPressed(Button.A, function () {
    score += 1
    basic.showNumber(score)
})
```

What each part means:

- `let score = 0` is **set score to 0** from **on start**. It also creates the variable.
- `input.onButtonPressed(Button.A, ...)` is the **on button A pressed** block. `Button.A` is the **A** in its dropdown.
- `score += 1` is **change score by 1**.
- `basic.showNumber(score)` is **show number score**.

If you put the event block above **on start** in the coding area, the event comes first and the variable is declared at the very top instead.

Other events look similar: **on shake** is `input.onGesture(Gesture.Shake, function () {...})`, **on radio received receivedNumber** is `radio.onReceivedNumber(function (receivedNumber) {...})`, and **every 500 ms** is `loops.everyInterval(500, function () {...})`.

## How your blocks look in Python

Python is another popular coding language. Select the **Choose a language** arrow on the right of the switch at the top middle, then choose **Python** to see your blocks as Python.

The **forever** flashing heart looks like this in Python:

```python
def on_forever():
    basic.show_icon(IconNames.HEART)
    basic.show_icon(IconNames.SMALL_HEART)
basic.forever(on_forever)
```

And **on button A pressed** with **show icon** (happy) looks like this:

```python
def on_button_pressed_a():
    basic.show_icon(IconNames.HAPPY)
input.on_button_pressed(Button.A, on_button_pressed_a)
```

Differences from JavaScript:

- Names use small letters with underscores: `show_icon` instead of `showIcon`.
- Icon and option names are in capitals: `IconNames.HEART`, `Gesture.SHAKE`.
- The blocks inside an event go into a `def` function first. The next line hands that function to the event.
- Indentation (4 spaces) shows which lines belong inside. There are no curly brackets.
- `True` and `False` start with a capital letter.

## Edit code and switch back to Blocks

You can type and change code in the **JavaScript** or **Python** view. Your changes are saved automatically, and the simulator restarts to run the new code when you pause typing.

To change your program in code:

1. Select **JavaScript** (or choose **Python** from the **Choose a language** menu) at the top middle of the editor.
2. Select a spot in the code and type. For example, change `IconNames.Heart` to `IconNames.Happy`.
3. Watch the simulator run your change.
4. Select **Blocks** at the top middle to go back. Your change now shows as blocks, such as **show icon** with the **happy** face.

Tips for editing code:

- Keep the 4-space indentation inside `function () {` and `})`, or under `def` in Python.
- Watch your brackets `( )`, curly brackets `{ }` and quotes `" "`. Every one you open needs a matching close.
- Spelling and capital letters matter: `basic.showIcon` works, `basic.showicon` does not.

If you make a mistake, select **Undo** at the bottom right, or press Ctrl+Z.

## Unable to convert to Blocks: when the code has a mistake

If your code has a mistake, such as a missing bracket, Codebit can't turn it back into blocks. When you select **Blocks**, a dialog called **Unable to convert to Blocks** opens. It says, for example, "We can't show your code as blocks because it has an error at line 3: ...".

It has two buttons:

- **Stay in JavaScript** (or **Stay in Python**): closes the dialog and jumps to the line with the mistake, so you can fix it. Then select **Blocks** again.
- **Discard and go to Blocks**: throws away your code changes and goes back to the blocks you had before.

The same check happens when you switch from **JavaScript** to **Python**. If the code has a mistake, the dialog is called **Unable to convert to Python** and only has **Stay in JavaScript**.

While you type, mistakes are underlined in red. Hold your mouse over the red line to read the message.

## When code can't become blocks (grey code blocks)

Most code turns back into blocks when you select **Blocks**. But if you typed code that works but has no matching block, Codebit can't show it as a normal block.

When that happens, Codebit does not throw your code away. Instead, the code that has no block appears as a grey block with the code written on it. Its description says "JavaScript code that cannot be shown as blocks. Edit it in the JavaScript view."

What you can do with a grey code block:

- Leave it. It still runs in the simulator, just like before.
- Move it around like any other block.
- Change it: select **JavaScript** at the top middle, edit that code, then select **Blocks** again.
- Delete it if you don't need it.

Everything that does match a block, such as **show icon** or **on button A pressed**, still appears as a normal coloured block.

If a whole project can't be shown as blocks when you open it, Codebit opens it in the **JavaScript** view and says so in a message.

## The toolbox in JavaScript and Python view

The toolbox stays in the same place, between the simulator and the code, when you are in the **JavaScript** or **Python** view. It works a little differently.

When you select a category, such as **Basic**, a dark panel opens with a list of code snippets instead of blocks. Each snippet has:

- a coloured button with the name of the function and darker parts for its inputs, like **show number** **value** or **show string** **Hello!**,
- a short description underneath, like "Scroll a number on the screen."

To add a snippet to your code:

1. In the code view, select the place in your code where the new line should go.
2. Select a category in the toolbox, for example **Basic**.
3. Select a snippet's coloured button, for example **show string**. The code is added at your cursor and the panel closes. You can also drag the snippet into the code.
4. Change the values, for example replace `"Hello!"` with your own words.

In the **Python** view, snippets are added as Python. The **Search...** box at the top of the toolbox works in code view too.

## Typing help in the code view

The code view helps you as you type.

- **Suggestions (JavaScript):** type the name of a category followed by a dot, such as `basic.` or `input.`, and a list of everything in that category appears. Use the arrow keys to pick one and press Enter or Tab to add it. The **Python** view does not show this list, so use the toolbox snippets there.
- **Red underlines:** mistakes are underlined in red in both languages. Hold your mouse over the line to read the message.
- **Colours:** words like `function` and `let` are blue, text in quotes is dark red, and numbers are green.
- **Line numbers:** each line has a number on the left. Error messages under the simulator use these numbers, for example "Line 3: ...".
- **Current line:** the line you are working on has a light blue-grey background.

Use **Zoom In** and **Zoom Out** at the bottom right of the editor to make the code bigger or smaller. Ctrl+S saves a copy of the project to your computer, like **Save**.

Tip: if you are not sure how to write something, build it with blocks first, then switch to **JavaScript** or **Python** to see the code.

## The Explorer bar in code view

In the **JavaScript** and **Python** views, a bar labelled **Explorer** appears in the left column, under the simulator. It has a small arrow on its right end.

Select **Explorer** to open or close it. It lists the two files of your project:

- **main.ts** in the JavaScript view, or **main.py** in the Python view: your program. This is the file you normally edit.
- **README.md**: a short description of the project. It is marked "read only", so you can look at it but not change it.

Select a file name to show it in the code editor. Select **main.ts** (or **main.py**) to go back to your program. If you add a toolbox snippet while **README.md** is showing, Codebit switches back to your program first.

The **Explorer** bar does not appear in the **Blocks** view. Select **Blocks** at the top middle of the editor to go back to building with blocks.
