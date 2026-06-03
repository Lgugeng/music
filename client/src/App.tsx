import { Component, type ReactNode } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import PlayerPage from './pages/PlayerPage';
import ImportPage from './pages/ImportPage';
import SettingsPage from './pages/SettingsPage';
import { AudioProvider } from './hooks/useAudio';

// [M13] Error Boundary
class ErrorBoundary extends Component<{ children: ReactNode }, { hasError: boolean; error: string }> {
  constructor(props: { children: ReactNode }) {
    super(props);
    this.state = { hasError: false, error: '' };
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error: error.message };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    console.error('ErrorBoundary caught:', error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="h-full flex items-center justify-center bg-bg-primary p-6">
          <div className="text-center max-w-sm">
            <h1 className="text-xl font-bold text-white mb-3">出错了</h1>
            <p className="text-text-secondary text-sm mb-4">{this.state.error}</p>
            <button
              onClick={() => {
                this.setState({ hasError: false, error: '' });
                window.location.href = '/player';
              }}
              className="btn-primary px-6 py-2"
            >
              返回播放器
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

export default function App() {
  return (
    <BrowserRouter>
      <ErrorBoundary>
        <AudioProvider>
          <div className="h-full bg-bg-primary">
            <Routes>
              <Route path="/" element={<Navigate to="/player" replace />} />
              <Route path="/player" element={<PlayerPage />} />
              <Route path="/import" element={<ImportPage />} />
              <Route path="/settings" element={<SettingsPage />} />
            </Routes>
          </div>
        </AudioProvider>
      </ErrorBoundary>
    </BrowserRouter>
  );
}
