import { Component, ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
}

/**
 * Route-level error boundary: a render crash in one page shows a recoverable
 * message instead of a blank white screen taking the whole app down.
 */
export default class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  componentDidCatch(error: unknown) {
    console.error('Page render error:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="max-w-xl mx-auto px-4 py-24 text-center">
          <p className="text-xl font-bold mb-2" style={{ color: 'var(--text-primary)' }}>
            Something went wrong
          </p>
          <p className="text-sm mb-6" style={{ color: 'var(--text-muted)' }}>
            The page hit an unexpected error. Reloading usually fixes it.
          </p>
          <button
            onClick={() => { this.setState({ hasError: false }); window.location.reload(); }}
            className="px-6 py-2.5 rounded-xl text-sm font-bold transition-[background-color,transform] active:scale-[0.96]"
            style={{
              background: 'var(--accent-gold-soft)',
              border: '1px solid var(--border-gold)',
              color: 'var(--accent-gold)',
            }}
          >
            Reload page
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}
