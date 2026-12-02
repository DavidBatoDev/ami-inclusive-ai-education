import { APP_VERSION } from "../app/dialogs";
import { Icon } from "../ui";

export type FooterDialog = "language" | "terms" | "privacy" | "about";

export interface HomeFooterProps {
  onOpenDialog: (dialog: FooterDialog) => void;
}

/** Slim footer row under the galleries. */
export function HomeFooter({ onOpenDialog }: HomeFooterProps) {
  return (
    <footer className="home-footer">
      <nav className="home-footer__links" aria-label="Footer">
        <button type="button" className="home-footer__link" onClick={() => onOpenDialog("language")}>
          <Icon name="globe" size={14} />
          <span>Language</span>
        </button>
        <button type="button" className="home-footer__link" onClick={() => onOpenDialog("terms")}>
          Terms of Use
        </button>
        <button type="button" className="home-footer__link" onClick={() => onOpenDialog("privacy")}>
          Privacy
        </button>
        <button
          type="button"
          className="home-footer__link home-footer__version"
          aria-label={`Version ${APP_VERSION}`}
          onClick={() => onOpenDialog("about")}
        >
          {APP_VERSION}
        </button>
      </nav>
    </footer>
  );
}
