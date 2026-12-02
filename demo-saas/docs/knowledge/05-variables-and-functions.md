# Variables and functions

## What is a variable?

A variable is a named box that holds a value, like a number or some text. Your program can put a value in the box, change it, and read it later.

Examples of variables you might make:

- **score** for points in a game,
- **steps** for a step counter,
- **lives** for how many tries are left,
- **name** for some text.

In Codebit you make and use variables with the **Variables** category (red) in the toolbox. There are three kinds of variable blocks:

- **set score to 0**: puts a value in the variable.
- **change score by 1**: adds to the value (use a negative number, like -1, to take away).
- **score** (a round block): gives back the value, so you can show it or use it in maths.

A variable keeps its value until your program changes it. When the program restarts, it starts again from the beginning, so set your variables in **on start**.

## Make a Variable...

Before you can use a variable, you create it and give it a name.

1. Select **Variables** (red) in the toolbox, between the simulator and the coding area.
2. At the top of the flyout, select the **Make a Variable...** button.
3. A dialog opens with the title **New variable name:**.
4. Type a name, for example `score`.
5. Select **Ok** (or press Enter).

The **Variables** flyout now shows new blocks for your variable:

- a round **score** block,
- **set score to 0**,
- **change score by 1**.

If you make more variables, each one gets its own round block, in A to Z order. The **set** and **change** blocks show the first variable and have a dropdown to choose another one.

Names can use letters, numbers and _. Spaces become _ and other symbols are left out. If the name is already taken, the dialog says "A variable named 'score' already exists." and the **Ok** button stays off. Choose a different name, or use the one you already have.

## set a variable to a value

**set item to 0** is in the **Variables** category. It puts a value into a variable, replacing whatever was there before. In your project it shows your own variable's name, for example **set score to 0**.

To use it:

1. Make a variable first with **Make a Variable...** in **Variables**.
2. Drag **set score to 0** into **on start** (or into an event block).
3. Select the dropdown to pick the variable, if you have more than one.
4. Select the **0** and type the starting value, or drop in a round block such as **pick random 1 to 6** from **Math**.

Good places for **set**:

- In **on start**, to give the variable its first value, such as **set score to 0** or **set lives to 3**.
- In an event, to reset it, such as **set steps to 0** inside **on button B pressed**.

Be careful: **set** inside **forever** runs again and again, so the variable keeps going back to the same value.

## change a variable by an amount

**change item by 1** is in the **Variables** category. It adds a number to a variable. In your project it shows your variable's name, for example **change score by 1**.

To use it:

1. Make a variable with **Make a Variable...**.
2. Drag **change score by 1** into an event, for example **on button A pressed** from **Input**.
3. Change **1** to how much you want to add, for example **10**.

To count down, use a negative number: **change score by -1** takes one away each time.

**change** is perfect for counters:

- a step counter: **change steps by 1** inside **on shake**,
- a game score: **change score by 1** when the player wins a point,
- a countdown: **change count by -1** inside a loop.

Remember to give the variable a starting value with **set** in **on start**, such as **set steps to 0**.

## Use a variable's value in other blocks

The round variable block, such as **score**, gives back the value stored in the variable. You plug it into a slot in another block.

To show a variable on the LED screen:

1. Drag **show number 0** from **Basic** into **forever** or an event.
2. Open **Variables** and drag the round **score** block.
3. Drop it on top of the **0** in **show number**. It snaps in.

Other ways to use a variable:

- in a comparison from **Logic**, like **score = 10**, inside **if then**,
- in maths from **Math**, like **score + 1**,
- in **show string** by using **join** from **Text** (under **Advanced**) to make "Score: " plus the number,
- in **radio send number** to send it to another micro:bit.

The round block always gives the value at that moment, so if the variable changes, the next time the block runs it shows the new value.

## Rename or delete a variable

You can rename a variable or delete it from the dropdown on any block that uses it, such as **set score to 0** or **change score by 1**.

To rename a variable:

1. Select the dropdown arrow next to the variable's name in a **set** or **change** block.
2. Choose **Rename variable...**.
3. A small box from your browser asks "Rename all 'score' variables to:". Type the new name.
4. Select **OK**. Every block that uses the variable updates.

To delete a variable:

1. Select the dropdown arrow next to the variable's name.
2. Choose **Delete the "score" variable**.
3. If blocks still use it, your browser asks you to confirm, for example "Delete 3 uses of the "score" variable?". Select **OK**.

Deleting a variable also deletes the blocks that use it. If you change your mind, select **Undo** at the bottom right of the editor.

## Tips for naming variables

Good names make programs easier to read, for you and for others.

- **Say what it holds.** `score`, `lives`, `steps` and `temperature` are better than `x` or `thing`.
- **Keep it short.** One or two words is plenty.
- **Use one word, no spaces.** For two words, join them and start the second with a capital letter, like `highScore` or `stepCount`. Names without spaces also look neat in the JavaScript and Python views.
- **Start with a letter.** Not with a number or a symbol.
- **Avoid the names of blocks**, such as `forever` or `pause`, so you don't get confused.
- **Use a new name for each variable.** Codebit will not make two variables with the same name.

Some blocks make variables for you, with names already chosen:

- **index** in **for index from 0 to 4** in **Loops**,
- **value** and **list** in **for element value of list** and the **Arrays** blocks,
- **receivedNumber**, **receivedString**, **name** and **value** in the **Radio** blocks,
- **sprite** in the **Game** blocks.

You can use these like any other variable from the **Variables** category.

## What is a function?

A function is a group of blocks with a name. You build the group once, and then run it from anywhere in your program with one **call** block. Functions save you from copying the same blocks again and again.

For example, you could make a function called **celebrate** that shows a happy face, plays a sound and adds a point. Then you can call **celebrate** from **on button A pressed**, from **on shake** and from anywhere else.

Functions are in the **Functions** category. To find it, select **Advanced** near the bottom of the toolbox. **Functions** is the first category that appears under it, in blue with an f(x) icon.

The **Functions** flyout has:

- the **Make a Function...** button, to create a new function,
- after you make a function: one **call** block for each function, such as **call celebrate**, and a **return** block.

The function block itself is not in the flyout. **Make a Function...** puts it straight into the coding area.

## Make a Function...

To create a function:

1. Select **Advanced** in the toolbox, then select **Functions**.
2. Select the **Make a Function...** button at the top of the flyout.
3. The **Edit Function** dialog opens. A preview at the top shows "function doSomething".
4. In the **Function name** box, replace **doSomething** with your own name, for example `celebrate`.
5. To give the function inputs, use the buttons under **Add a parameter**: **Text**, **Boolean**, **Number** or **Array**. You can skip this for a simple function.
6. Select the green **Done** button.

A **function celebrate** block now sits in the coding area, under your other blocks. Like **forever**, it has a C-shaped mouth.

7. Drag the blocks you want into the function, for example **show icon** with **happy** and **change score by 1**.

The function does nothing on its own. It only runs when a **call celebrate** block runs. You can rename the function later by selecting its name on the function block.

**Done** stays off while there is a problem, such as an empty name, a reserved word, or a name another function already has. A message under the buttons explains what to fix. Press Esc to close the dialog without making a function.

## call a function

A **call** block runs a function. After you make a function, the **Functions** flyout shows a call block for it, such as **call celebrate**.

To call a function:

1. Select **Advanced**, then **Functions** in the toolbox.
2. Drag **call celebrate** into the place where the function should run, for example inside **on button A pressed** or **forever**.
3. Run the program. When the **call** block runs, all the blocks inside the function run, from top to bottom. Then the program goes back to the block after **call**.

You can use as many **call** blocks as you like, in different places. If you change the blocks inside the function, every **call** uses the new version. That is why functions are handy: fix it once, and it is fixed everywhere.

If the function has parameters, the **call** block has a slot for each one. Put a value in each slot, such as a number.

## Function parameters

A parameter is an input you give a function when you call it. It lets one function do slightly different things each time.

For example, a function **flash** with a Number parameter called **times** could blink the screen that many times. **call flash 3** blinks three times and **call flash 5** blinks five times.

To add a parameter:

1. Open the **Edit Function** dialog with **Make a Function...** in **Functions** (under **Advanced**).
2. Under **Add a parameter**, select **Text**, **Boolean** (true or false), **Number** or **Array** (a list of numbers). A new parameter row appears with a ready-made name such as **num**, **text**, **bool** or **list**.
3. Type your own name in the row, such as `times`. The **×** at the end of a row removes it.
4. Select **Done**.

The parameter names appear on the function block, after its name. Inside the function, use a parameter like a variable: its round block, such as **times**, shows up in the **Variables** flyout. For example, put **times** into **repeat 4 times** from **Loops** instead of the **4**.

When you call the function, fill in each parameter's slot on the **call** block.

The function block also has small **+** and **−** buttons to add or remove parameters later.

## return a value from a function

The **return** block is in the **Functions** category (under **Advanced**). It stops the function straight away and can send a value back to the place that called it.

You can use **return** in two ways:

- **Stop early.** Put an empty **return** inside an **if** block in your function. When the condition is true, the function stops and the rest of its blocks are skipped.
- **Give back an answer.** Put a value in the **return** slot, such as a number or a variable. For example, a function **double** with a Number parameter **n** could **return n × 2**.

**return** only belongs inside a function block. Put it as the last block of the function, or inside an **if** in the function. Nothing can snap under it.

The **call** blocks in the **Functions** flyout are puzzle-shaped, so in the Blocks view you can't drop a function's answer into a round slot such as **show number**. Instead, use **set** inside the function to put the answer in a variable, then use that variable. (A function call written in the JavaScript view as a value does show as a round **call** block.)

Tip: if you are new to functions, start without **return**. Simple functions that just do something, like **celebrate**, are the most useful ones.
