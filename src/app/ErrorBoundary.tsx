import { Component, type JSX, type ReactNode } from 'react';

interface Props {
  readonly children: ReactNode;
  readonly label: string;
}

interface State {
  readonly failed: boolean;
}

/** Contains a render failure to one region and offers a reset. */
export class ErrorBoundary extends Component<Props, State> {
  override state: State = { failed: false };

  static getDerivedStateFromError(): State {
    return { failed: true };
  }

  override render(): JSX.Element {
    return this.state.failed ? this.fallback() : <>{this.props.children}</>;
  }

  private fallback(): JSX.Element {
    return (
      <div role="alert" className="rounded-xl border border-danger p-4">
        <p className="font-semibold">Something went wrong in {this.props.label}.</p>
        <button
          type="button"
          className="mt-2 min-h-11 rounded-lg border border-line px-4"
          onClick={() => {
            this.setState({ failed: false });
          }}
        >
          Reload this section
        </button>
      </div>
    );
  }
}
