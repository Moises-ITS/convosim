import { Component, ErrorInfo, ReactNode } from 'react';
import { captureFrontendError } from '../lib/errorMonitor';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

export default class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo): void {
    console.error('Unhandled UI error', error, errorInfo);
    captureFrontendError({
      message: error.message,
      stack: error.stack,
      context: { componentStack: errorInfo.componentStack },
    });
  }

  private reset = (): void => {
    this.setState({ hasError: false });
    window.location.assign('/scenarios');
  };

  render() {
    if (this.state.hasError) {
      return (
        <div style={{ display: 'grid', placeItems: 'center', minHeight: '100vh', padding: 24 }}>
          <div className="card" style={{ maxWidth: 480, width: '100%', textAlign: 'center' }}>
            <h1 style={{ marginBottom: 10, fontSize: 22 }}>Something went wrong</h1>
            <p className="muted" style={{ marginBottom: 16 }}>
              The app ran into an unexpected issue. You can safely reload and continue.
            </p>
            <button type="button" className="btn-primary" onClick={this.reset}>
              Reload app
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
