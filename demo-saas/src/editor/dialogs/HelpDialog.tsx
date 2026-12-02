import type { ReactNode } from "react";
import { CATEGORIES } from "../../blocks";
import type { CategoryId } from "../../contracts";
import { Modal, ModalButton } from "../../ui";

export type HelpTopic = "support" | "reference" | "blocks" | "javascript" | "python" | "hardware" | "buy" | "download";

/** Items of the header Help menu, in MakeCode order. */
export const HELP_MENU: readonly { topic: HelpTopic; label: string }[] = [
  { topic: "support", label: "Support" },
  { topic: "reference", label: "Reference" },
  { topic: "blocks", label: "Blocks" },
  { topic: "javascript", label: "JavaScript" },
  { topic: "python", label: "Python" },
  { topic: "hardware", label: "Hardware" },
  { topic: "buy", label: "Buy" },
];

const TITLES: Record<HelpTopic, string> = {
  support: "Support",
  reference: "Reference",
  blocks: "Blocks",
  javascript: "JavaScript",
  python: "Python",
  hardware: "Hardware",
  buy: "Buy a micro:bit",
  download: "Downloading your project",
};

const CATEGORY_HELP: Partial<Record<CategoryId, string>> = {
  basic: "Show numbers, text, icons and LED pictures; run code on start or forever; pause.",
  input: "React to buttons, gestures, pins and the touch logo; read light, temperature, compass, acceleration and sound.",
  music: "Play tones, melodies and built-in sounds; set the volume and the tempo.",
  led: "Turn single LEDs on and off, plot bar graphs and set the display brightness.",
  radio: "Send numbers, text and name/value pairs to other micro:bits in the same radio group.",
  loops: "Repeat code a number of times, while a condition is true, for each item of a list, or every few milliseconds.",
  logic: "Make decisions with if / else, compare values and combine true or false conditions.",
  variables: "Make variables to remember numbers, text and lists, then set or change them.",
  math: "Arithmetic, random numbers, rounding, minimum and maximum, square roots and trigonometry.",
  extensions: "Add blocks for extra hardware such as LED strips, servos and distance sensors.",
  functions: "Give a group of blocks a name and run it from anywhere, with optional parameters.",
  arrays: "Make lists, then read, add, remove, find or reverse their items.",
  text: "Join, split, search and convert pieces of text.",
  game: "Build LED games with sprites that move, turn, bounce and collide, plus score, lives and a countdown.",
  images: "Create 5x5 and 10x5 images and show or scroll them across the screen.",
  pins: "Read and write the edge connector pins as digital or analog values, drive servos, and use I2C and SPI.",
  serial: "Send and receive text and numbers over USB to talk to a computer.",
  control: "Run code in the background, raise and wait for events, reset, and read timing and device details.",
};

function SupportHelp() {
  return (
    <>
      <p className="mc-dialog-lead">Help with Codebit and your micro:bit projects.</p>
      <h3 className="ed-help__heading">Your projects</h3>
      <ul className="ed-help__list">
        <li>Every change is saved automatically in this browser. Open your projects again from the Home page.</li>
        <li>
          <strong>Settings &gt; Version History</strong> keeps snapshots of the open project, so you can go back to
          an earlier version.
        </li>
        <li>
          Use <strong>Download as File</strong> (the <strong>•••</strong> button next to Download) or the save button
          next to the project name to keep a copy on your computer.
        </li>
      </ul>
      <h3 className="ed-help__heading">If something does not work</h3>
      <ul className="ed-help__list">
        <li>Press the restart button under the simulator to run your program again from the start.</li>
        <li>A red message under the board explains errors while the program runs.</li>
        <li>In JavaScript and Python, problems are underlined in red. Point at the underline to read the message.</li>
        <li>
          <strong>Settings &gt; Reset</strong> deletes every project and setting in this browser, so download the
          projects you want to keep first.
        </li>
      </ul>
      <h3 className="ed-help__heading">Keyboard</h3>
      <ul className="ed-help__list">
        <li>
          <kbd>Ctrl</kbd> + <kbd>S</kbd> saves a copy of the project to your computer.
        </li>
        <li>
          <kbd>Ctrl</kbd> + <kbd>Z</kbd> and <kbd>Ctrl</kbd> + <kbd>Y</kbd> undo and redo.
        </li>
        <li>
          <kbd>Esc</kbd> closes menus, dialogs and the open toolbox drawer.
        </li>
      </ul>
    </>
  );
}

function ReferenceHelp() {
  // One row per real category ("more" rows and the Advanced toggle have no entry in CATEGORY_HELP).
  const rows = CATEGORIES.filter((c) => CATEGORY_HELP[c.id] !== undefined);
  return (
    <>
      <p className="mc-dialog-lead">What each toolbox category contains.</p>
      <ul className="ed-help__reference">
        {rows.map((c) => (
          <li key={c.id}>
            <span className="ed-help__swatch" style={{ color: c.color }} dangerouslySetInnerHTML={{ __html: c.icon }} />
            <span>
              <strong style={{ color: c.color }}>{c.name}</strong>
              <span className="ed-help__desc">{CATEGORY_HELP[c.id]}</span>
            </span>
          </li>
        ))}
      </ul>
      <p className="mc-dialog-note">
        Categories under <strong>Advanced</strong> appear when you expand it at the bottom of the toolbox.
      </p>
    </>
  );
}

function BlocksHelp() {
  return (
    <>
      <p className="mc-dialog-lead">Build programs by snapping blocks together.</p>
      <ul className="ed-help__list">
        <li>Pick a category in the toolbox, then drag a block onto the workspace. Blocks snap together when they line up.</li>
        <li>
          <strong>on start</strong> runs once when the micro:bit starts. <strong>forever</strong> repeats its blocks
          over and over. Event blocks like <strong>on button A pressed</strong> run when something happens.
        </li>
        <li>Click a number or a text field to change it, and the ▾ arrow to choose from a list.</li>
        <li>Drag a block back to the toolbox, or select it and press Delete, to remove it.</li>
        <li>Right-click a block or the workspace for more options, such as Duplicate and Format Code.</li>
        <li>Use Search at the top of the toolbox to find a block by name.</li>
        <li>The simulator restarts with your changes automatically.</li>
      </ul>
    </>
  );
}

function JavaScriptHelp() {
  return (
    <>
      <p className="mc-dialog-lead">Your blocks are a TypeScript (JavaScript) program.</p>
      <pre className="ed-help__code">
        <code>{"input.onButtonPressed(Button.A, function () {\n    basic.showIcon(IconNames.Heart)\n})\nbasic.forever(function () {\n    led.toggle(2, 2)\n    basic.pause(500)\n})"}</code>
      </pre>
      <ul className="ed-help__list">
        <li>
          Code is grouped in namespaces such as <code>basic</code>, <code>input</code>, <code>music</code>,{" "}
          <code>led</code> and <code>radio</code>. Type a dot after a namespace to see what it can do.
        </li>
        <li>Statements outside of any function run once at start, like the on start block.</li>
        <li>Choose a category in the toolbox and click a snippet to insert it at the cursor.</li>
        <li>
          When you switch back to Blocks, your code is converted. Code without a matching block appears as a grey
          JavaScript block, so nothing is lost.
        </li>
      </ul>
    </>
  );
}

function PythonHelp() {
  return (
    <>
      <p className="mc-dialog-lead">Write the same programs in Python.</p>
      <pre className="ed-help__code">
        <code>
          {"def on_button_pressed_a():\n    basic.show_icon(IconNames.HEART)\ninput.on_button_pressed(Button.A, on_button_pressed_a)\n\ndef on_forever():\n    led.toggle(2, 2)\n    basic.pause(500)\nbasic.forever(on_forever)"}
        </code>
      </pre>
      <ul className="ed-help__list">
        <li>
          Functions use <code>snake_case</code> names (<code>basic.show_number</code>) and enum values are written in
          capitals (<code>IconNames.HEART</code>).
        </li>
        <li>Event handlers are functions that you pass to the event, as above.</li>
        <li>Indent blocks of code with 4 spaces.</li>
        <li>Your Python is converted to JavaScript to run in the simulator, and back to blocks when you switch.</li>
      </ul>
    </>
  );
}

function HardwareHelp() {
  return (
    <>
      <p className="mc-dialog-lead">The BBC micro:bit is a pocket-sized computer with lots to explore.</p>
      <dl className="ed-help__specs">
        <dt>LED display</dt>
        <dd>25 red LEDs in a 5x5 grid show numbers, text and pictures. The display can also sense light level.</dd>
        <dt>Buttons</dt>
        <dd>Buttons A and B on the front can be pressed on their own or together (A+B).</dd>
        <dt>Touch logo</dt>
        <dd>The gold logo on the front is a touch sensor (micro:bit V2).</dd>
        <dt>Pins</dt>
        <dd>
          The edge connector has large rings for pins 0, 1 and 2, 3V and GND, plus smaller pins. Use them to read
          switches and sensors or to drive LEDs, buzzers and motors with crocodile clips.
        </dd>
        <dt>Accelerometer and compass</dt>
        <dd>Detect movement and gestures such as shake, tilt and free fall, and find the compass heading.</dd>
        <dt>Temperature</dt>
        <dd>An estimate of the air temperature, measured by the processor.</dd>
        <dt>Microphone and speaker</dt>
        <dd>The micro:bit V2 can hear sound levels and play sounds and melodies through its built-in speaker.</dd>
        <dt>Radio and Bluetooth</dt>
        <dd>micro:bits can send messages to each other by radio and connect to phones and tablets with Bluetooth.</dd>
        <dt>Power</dt>
        <dd>Power it from the micro USB socket or from a battery pack with 2 AAA batteries.</dd>
      </dl>
    </>
  );
}

function BuyHelp() {
  return (
    <>
      <p className="mc-dialog-lead">micro:bits are sold by electronics and education retailers around the world.</p>
      <ul className="ed-help__list">
        <li>Choose a micro:bit V2: it adds a speaker, a microphone and the touch logo.</li>
        <li>
          A <strong>Go kit</strong> includes the board, a micro USB cable and a battery holder for 2 AAA batteries,
          which is everything you need to start.
        </li>
        <li>Schools and clubs can buy class packs through education suppliers.</li>
        <li>
          Add-ons such as edge connector breakout boards, crocodile clips, LED strips and servos let you build bigger
          projects.
        </li>
      </ul>
      <p className="mc-dialog-note">You don't need a micro:bit to start: every program runs in the simulator.</p>
    </>
  );
}

function DownloadHelp() {
  return (
    <>
      <p className="mc-dialog-lead">Keep your projects safe and move them between computers.</p>
      <ol className="ed-help__list ed-help__list--numbered">
        <li>
          <strong>Download</strong> saves the project as a <code>microbit-&lt;name&gt;.json</code> file in your
          Downloads folder.
        </li>
        <li>
          To open it later, or on another computer, go to the Home page, select <strong>Import</strong> and choose the
          file.
        </li>
        <li>
          <strong>Connect Device</strong> pairs a micro:bit plugged into this computer with your browser using
          WebUSB (Chrome and Edge).
        </li>
      </ol>
      <p className="mc-dialog-note">
        If you hid the download steps, choose <strong>Download as File</strong> from the <strong>•••</strong> menu and
        turn off "Don't show this again" to see them again.
      </p>
    </>
  );
}

const CONTENT: Record<HelpTopic, () => ReactNode> = {
  support: SupportHelp,
  reference: ReferenceHelp,
  blocks: BlocksHelp,
  javascript: JavaScriptHelp,
  python: PythonHelp,
  hardware: HardwareHelp,
  buy: BuyHelp,
  download: DownloadHelp,
};

export interface HelpDialogProps {
  topic: HelpTopic | null;
  onClose(): void;
}

/** Help > Support / Reference / Blocks / JavaScript / Python / Hardware / Buy, and the download help. */
export function HelpDialog({ topic, onClose }: HelpDialogProps) {
  const Content = topic ? CONTENT[topic] : null;
  return (
    <Modal
      open={topic !== null}
      onClose={onClose}
      title={topic ? TITLES[topic] : ""}
      size="large"
      className="ed-help"
      actions={
        <ModalButton variant="primary" onClick={onClose}>
          Close
        </ModalButton>
      }
    >
      {Content && <Content />}
    </Modal>
  );
}
