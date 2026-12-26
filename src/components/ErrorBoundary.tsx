import { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error.message || 'An unexpected error occurred.' };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('LawPath AI ErrorBoundary caught:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-[#F7F8FA] p-6 dark:bg-[#09111E]">
          <div className="max-w-md rounded-lg border border-slate-200 bg-white p-8 text-center dark:border-[#1E2D45] dark:bg-[#0F1A2C]">
            <h1 className="font-display text-2xl font-semibold text-[#0B1F3A] dark:text-white">
              Something went wrong
            </h1>
            <p className="mt-2 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
              {this.state.message.slice(0, 220)}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-5 rounded-md bg-[#0B1F3A] px-4 py-2 text-xs font-medium text-white dark:bg-[#B08D3B] dark:text-[#09111E]"
            >
              Reload LawPath AI
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
