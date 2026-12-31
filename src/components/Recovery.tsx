import { Component, type ReactNode } from "react";
import { PreviewNotice } from "../config";

// Keep session invalidation mounted even if a private screen fails to render.
export class Recovery extends Component<{
  children: ReactNode;
  signOut?: () => void;
  // React.lazy caches a failed module load until the document reloads.
  reloadOnRetry?: boolean;
}> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    document.title = "skn id";
    document.querySelector<HTMLElement>(".recoveryPage")?.focus();
  }
  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <main
        className="onboard recoveryPage"
        tabIndex={-1}
        aria-labelledby="recoveryTitle"
      >
        <PreviewNotice />
        <section className="card recovery">
          <h1 id="recoveryTitle">We couldn’t open this screen</h1>
          <p>
            Try again. If the problem continues, keep your saved information and
            report the issue to the skn id team.
          </p>
          <button
            className="primary"
            onClick={() => {
              if (this.props.reloadOnRetry) location.reload();
              else this.setState({ failed: false });
            }}
          >
            Try again
          </button>
          {this.props.signOut && (
            <button className="link" onClick={this.props.signOut}>
              Sign out
            </button>
          )}
        </section>
      </main>
    );
  }
}
