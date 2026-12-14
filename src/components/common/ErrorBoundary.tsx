import React from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: unknown): ErrorBoundaryState {
    const rawMsg = error instanceof Error ? error.message : String(error);
    let readable = rawMsg;
    try {
      const parsed = JSON.parse(rawMsg);
      if (parsed && parsed.error) {
        readable = `${parsed.operationType?.toUpperCase() || 'DATABASE'} error on ${parsed.path || 'unknown path'}: ${parsed.error}`;
      }
    } catch {
      // Keep raw error message if not JSON
    }
    return { hasError: true, message: readable };
  }

  componentDidCatch(error: unknown, info: React.ErrorInfo): void {
    console.error('Application ErrorBoundary caught error:', error, info);
  }

  handleReload = (): void => {
    this.setState({ hasError: false, message: '' });
    window.location.reload();
  };

  render(): React.ReactNode {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#F6F8F7] text-slate-900 flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-white border border-rose-200 rounded-2xl p-8 text-center space-y-5 shadow-xl">
            <div className="w-12 h-12 rounded-xl bg-rose-50 border border-rose-200 text-rose-600 flex items-center justify-center mx-auto">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <div className="space-y-2">
              <h1 className="text-xl font-extrabold tracking-tight text-slate-900">Something Went Wrong</h1>
              <p className="text-xs text-slate-600 leading-relaxed break-words">
                {this.state.message || 'An unexpected application error occurred.'}
              </p>
            </div>
            <button
              type="button"
              onClick={this.handleReload}
              className="px-5 py-2.5 bg-[#0A5C36] hover:bg-[#074227] text-white font-bold text-xs rounded-lg inline-flex items-center gap-2 cursor-pointer transition-colors"
            >
              <RefreshCw className="w-4 h-4" />
              Reload Portal
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
