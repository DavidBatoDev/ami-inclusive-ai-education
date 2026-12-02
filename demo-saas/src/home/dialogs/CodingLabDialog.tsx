import { CardArt } from "../../art";
import { getTutorial, type Tutorial } from "../../tutorials";
import { Icon, Modal, ModalButton } from "../../ui";
import { startTutorial } from "../actions";

export interface CodingLabDialogProps {
  open: boolean;
  onClose: () => void;
}

interface Activity {
  id: string;
  minutes: number;
}

const ACTIVITIES: readonly Activity[] = [
  { id: "flashing-heart", minutes: 10 },
  { id: "name-tag", minutes: 10 },
  { id: "dice", minutes: 15 },
  { id: "micro-chat", minutes: 20 },
];

/** "micro:bit Coding Lab": how to run a one-hour lab session, with the four activities to work through. */
export function CodingLabDialog({ open, onClose }: CodingLabDialogProps) {
  const activities = ACTIVITIES.map((a) => ({ ...a, tutorial: getTutorial(a.id) })).filter(
    (a): a is Activity & { tutorial: Tutorial } => a.tutorial !== null,
  );
  const start = (t: Tutorial) => {
    onClose();
    startTutorial(t);
  };
  const first = activities[0]?.tutorial;

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="micro:bit Coding Lab"
      size="large"
      className="home-lab"
      actions={
        first ? (
          <ModalButton variant="primary" icon="arrow-right" iconSide="right" onClick={() => start(first)}>
            Start the first activity
          </ModalButton>
        ) : undefined
      }
    >
      <p className="mc-dialog-lead">
        The Coding Lab is a one-hour session for beginners. Work through the four activities in order: each one adds a new idea.
      </p>
      <ol className="mc-steps home-lab__rules">
        <li>
          <span className="mc-steps__icon" aria-hidden="true">
            <Icon name="user" size={20} />
          </span>
          <span>Work in pairs. One person drags the blocks, the other reads the steps, then swap for the next activity.</span>
        </li>
        <li>
          <span className="mc-steps__icon" aria-hidden="true">
            <Icon name="play" size={20} />
          </span>
          <span>Test every change in the simulator on the left of the editor before you move on.</span>
        </li>
        <li>
          <span className="mc-steps__icon" aria-hidden="true">
            <Icon name="download" size={20} />
          </span>
          <span>
            Have a micro:bit? Select <strong>Download</strong> at the end of each activity and try it for real.
          </span>
        </li>
      </ol>
      <h3 className="home-lab__heading">Activities</h3>
      <ul className="home-lab__list">
        {activities.map(({ tutorial, minutes }, i) => (
          <li key={tutorial.id} className="home-lab__activity">
            <span className="home-lab__thumb" aria-hidden="true">
              <CardArt motif={tutorial.art} />
            </span>
            <span className="home-lab__text">
              <span className="home-lab__title">
                {i + 1}. {tutorial.title}
              </span>
              <span className="home-lab__meta">
                About {minutes} minutes · {tutorial.description}
              </span>
            </span>
            <button
              type="button"
              className="home-tool-btn"
              aria-label={`Start ${tutorial.title}`}
              onClick={() => start(tutorial)}
            >
              Start
            </button>
          </li>
        ))}
      </ul>
    </Modal>
  );
}
