import { Spinner } from "../ui";
import { MainMenu } from "./MainMenu";

export interface LoadingScreenProps {
  /** Announced by screen readers (default "Loading editor"). */
  label?: string;
}

/** Shown while the editor bundle loads: the blue header and a centred grey spinner. */
export function LoadingScreen({ label = "Loading editor" }: LoadingScreenProps) {
  return (
    <div className="mc-loading-screen">
      <MainMenu right={null} />
      <main className="mc-loading-screen__body" aria-busy="true">
        <Spinner size={48} label={label} />
      </main>
    </div>
  );
}
