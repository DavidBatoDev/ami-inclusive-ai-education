import { Component, type ErrorInfo, type ReactNode } from "react";
import { ModalButton } from "../ui";
import { MainMenu } from "./MainMenu";

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  failed: boolean;
}

/** Last-resort screen when a page crashes or its code fails to load (e.g. after a new release). */
export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { failed: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { failed: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    if (import.meta.env.DEV) console.error(error, info.componentStack);
  }

  render(): ReactNode {
    if (!this.state.failed) return this.props.children;
    return (
      <div className="mc-loading-screen">
        <MainMenu right={null} />
        <main className="mc-error-screen">
          <h1 className="mc-error-screen__title">Something went wrong</h1>
          <p className="mc-error-screen__text">
            Codebit could not open this page. Your projects are safe in this browser. Reload to try again.
          </p>
          <div className="mc-error-screen__actions">
            <ModalButton variant="grey" onClick={() => window.location.assign("/")}>
              Go Home
            </ModalButton>
            <ModalButton variant="primary" icon="refresh" onClick={() => window.location.reload()}>
              Reload
            </ModalButton>
          </div>
        </main>
      </div>
    );
  }
}
