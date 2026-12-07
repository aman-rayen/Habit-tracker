import React from 'react';
import { Leaf } from 'lucide-react';
import { Button } from '../ui/primitives';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  state: State = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error?.message || 'Unexpected error occurred.' };
  }

  componentDidCatch(error: Error) {
    console.error('Verdant ErrorBoundary caught:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#F7F4EA] flex items-center justify-center p-6">
          <div className="max-w-md w-full rounded-2xl bg-[#FCFBF6] border border-[#E4DFCF] p-8 text-center">
            <div className="h-12 w-12 rounded-2xl bg-[#E8F0E5] text-[#34483C] flex items-center justify-center mx-auto mb-4">
              <Leaf className="h-6 w-6" />
            </div>
            <h1 className="text-xl font-semibold text-[#223027] font-display">
              Something went out of rhythm
            </h1>
            <p className="text-sm text-[#5C6B61] mt-2 leading-relaxed">
              Your saved data is safe in local cache and cloud storage. Reload to restore your workspace.
            </p>
            <Button className="mt-6" onClick={() => window.location.reload()}>
              Reload Verdant
            </Button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
