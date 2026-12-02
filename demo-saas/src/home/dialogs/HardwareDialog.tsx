import { useId, useState } from "react";
import { getTutorial, type Tutorial } from "../../tutorials";
import { Icon, Modal, ModalButton, cx } from "../../ui";

export interface HardwareDialogProps {
  open: boolean;
  onClose: () => void;
  /** Opens the details of a related tutorial or example. */
  onTry: (t: Tutorial) => void;
}

interface Episode {
  title: string;
  text: string;
  /** Related tutorial or example id. */
  tryId?: string;
}

const EPISODES: readonly Episode[] = [
  {
    title: "The LED screen",
    text:
      "Twenty-five red LEDs sit in a 5 by 5 grid on the front. Each one can be on, off or anywhere in between, " +
      "which is enough for pictures, scrolling text and bar graphs. The same LEDs can also sense how bright it is around them.",
    tryId: "light-level-meter",
  },
  {
    title: "Buttons A and B",
    text:
      "Two push buttons on either side of the screen. Your code can react when one is pressed, check whether it is held down, " +
      "or wait for both to be pressed together as A+B.",
    tryId: "smiley-buttons",
  },
  {
    title: "The accelerometer",
    text:
      "A motion sensor that measures acceleration in three directions. It knows which way is down, how much the board is tilted, " +
      "and recognises gestures like shake, logo up and free fall.",
    tryId: "dice",
  },
  {
    title: "The compass",
    text:
      "A magnetometer that feels the Earth's magnetic field, so the micro:bit can tell which way it is facing. " +
      "It can also detect a magnet close by. Calibrate it first by tilting the board to fill the screen.",
    tryId: "compass",
  },
  {
    title: "The temperature sensor",
    text:
      "Built into the processor, it reports the temperature in degrees Celsius. " +
      "It measures the chip itself, so it reads a little warmer than the room while the micro:bit is busy.",
    tryId: "watch",
  },
  {
    title: "The radio",
    text:
      "A 2.4 GHz radio lets micro:bits send numbers and short messages to each other. " +
      "Boards only listen to their own radio group, so a whole class can play without getting mixed up.",
    tryId: "micro-chat",
  },
  {
    title: "Pins and the edge connector",
    text:
      "The gold strip along the bottom connects the micro:bit to the outside world. Pins 0, 1 and 2 can read buttons, " +
      "sensors and touch, or drive LEDs, motors and headphones. 3V and GND supply power.",
    tryId: "love-meter",
  },
  {
    title: "Speaker and microphone",
    text:
      "The micro:bit (V2) has a small speaker on the back for tones, melodies and sound effects, " +
      "and a microphone that measures sound level and hears loud claps.",
    tryId: "clap-lights",
  },
  {
    title: "The touch logo",
    text: "On the micro:bit (V2), the gold logo above the screen is a touch sensor. Tap it, hold it or let go to run code.",
    tryId: "pet-hamster",
  },
  {
    title: "The processor",
    text:
      "The brain of the micro:bit is a tiny 32-bit computer called a microcontroller. " +
      "When you download your program, it is stored here and starts running as soon as the board has power.",
    tryId: "flashing-heart",
  },
];

/** "Behind the hardware": a playlist of short explainers about each part of the micro:bit. */
export function HardwareDialog({ open, onClose, onTry }: HardwareDialogProps) {
  const uid = useId();
  const [expanded, setExpanded] = useState<number | null>(0);

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Behind the hardware"
      size="large"
      className="home-hardware"
      actions={
        <ModalButton variant="primary" onClick={onClose}>
          Done
        </ModalButton>
      }
    >
      <p className="mc-dialog-lead">
        What's inside a micro:bit? Each episode explains one part of the board and links to a project that uses it.
      </p>
      <ol className="home-playlist">
        {EPISODES.map((episode, i) => {
          const isOpen = expanded === i;
          const panelId = `${uid}-ep${i}`;
          const related = episode.tryId ? getTutorial(episode.tryId) : null;
          return (
            <li key={episode.title} className={cx("home-playlist__item", isOpen && "home-playlist__item--open")}>
              <button
                type="button"
                className="home-playlist__toggle"
                aria-expanded={isOpen}
                aria-controls={panelId}
                onClick={() => setExpanded(isOpen ? null : i)}
              >
                <span className="home-playlist__number" aria-hidden="true">
                  {i + 1}
                </span>
                <span className="home-playlist__title">{episode.title}</span>
                <Icon name={isOpen ? "chevron-up" : "chevron-down"} size={16} />
              </button>
              <div id={panelId} className="home-playlist__panel" hidden={!isOpen}>
                <p>{episode.text}</p>
                {related && (
                  <button
                    type="button"
                    className="home-link home-playlist__try"
                    onClick={() => {
                      onClose();
                      onTry(related);
                    }}
                  >
                    Try it: {related.title}
                  </button>
                )}
              </div>
            </li>
          );
        })}
      </ol>
    </Modal>
  );
}
