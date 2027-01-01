import React, {Component, ReactNode} from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = {hasError: false, errorMessage: ''};
  }

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      errorMessage: error.message || 'An unexpected error occurred.',
    };
  }

  componentDidCatch(error: Error): void {
    console.error('heykoko error boundary caught:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#0F1115] text-[#F2F0EC] flex items-center justify-center p-6">
          <div className="w-full max-w-md rounded-2xl bg-[#161920] border border-white/10 p-6">
            <h1 className="font-display text-xl font-semibold">Something went wrong</h1>
            <p className="mt-2 text-sm text-[#9AA0AD] break-words">
              {this.state.errorMessage.slice(0, 260)}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-5 px-4 py-2.5 rounded-xl bg-[#F5A623] text-[#111317] text-sm font-semibold hover:bg-[#FFBE4D] transition-colors cursor-pointer"
            >
              Reload heykoko
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
