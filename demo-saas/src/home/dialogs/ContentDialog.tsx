import { CardArt } from "../../art";
import type { Tutorial } from "../../tutorials";
import { Icon, Modal, ModalButton } from "../../ui";
import { openContent } from "../actions";

export interface ContentDialogProps {
  item: Tutorial | null;
  onClose: () => void;
}

/** Details of a tutorial or example: picture on the left, description on the right, and the start button. */
export function ContentDialog({ item, onClose }: ContentDialogProps) {
  if (!item) return null;
  const isTutorial = item.kind === "tutorial";
  const start = () => {
    onClose();
    openContent(item);
  };
  const stepTitles = item.steps.slice(isTutorial ? 1 : 0).map((s) => s.title);
  return (
    <Modal
      open
      onClose={onClose}
      title={item.title}
      size="large"
      className="home-content-dialog"
      actions={
        <ModalButton variant="primary" icon="arrow-right" iconSide="right" onClick={start}>
          {isTutorial ? "Start Tutorial" : "Open Example"}
        </ModalButton>
      }
    >
      <div className="home-content">
        <div className="home-content__art">
          <CardArt motif={item.art} />
        </div>
        <div className="home-content__body">
          <p className="home-content__tags">
            <span className="home-tag home-tag--kind">
              <Icon name={isTutorial ? "graduation-cap" : "lightbulb"} size={14} />
              {isTutorial ? "Tutorial" : "Example"}
            </span>
            <span className="home-tag">
              {item.steps.length} {item.steps.length === 1 ? "step" : "steps"}
            </span>
            {item.v2 && <span className="home-tag home-tag--v2">micro:bit (V2)</span>}
          </p>
          <p className="home-content__description">{item.description}</p>
          {stepTitles.length > 0 && (
            <>
              <h3 className="home-content__heading">{isTutorial ? "What you'll do" : "How it works"}</h3>
              <ol className="home-content__steps">
                {stepTitles.map((title, i) => (
                  <li key={`${i}-${title}`}>{title}</li>
                ))}
              </ol>
            </>
          )}
        </div>
      </div>
    </Modal>
  );
}
