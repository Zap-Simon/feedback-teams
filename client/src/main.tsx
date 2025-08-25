import React from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import "./index.css";

// Error boundary component for handling crashes
class ErrorBoundary extends React.Component<{children: React.ReactNode}, {hasError: boolean}> {
  constructor(props: {children: React.ReactNode}) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(error: any) {
    return { hasError: true };
  }

  componentDidCatch(error: any, errorInfo: any) {
    console.error('App crashed:', error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div style={{ padding: '20px', textAlign: 'center' }}>
          <h2>Something went wrong</h2>
          <p>Please refresh the page or contact support.</p>
          <button onClick={() => window.location.reload()}>Reload</button>
        </div>
      );
    }

    return this.props.children;
  }
}

// Initialize Teams SDK if available
const initializeTeams = () => {
  try {
    // Check if Teams SDK is available
    if (typeof (window as any).microsoftTeams !== 'undefined') {
      (window as any).microsoftTeams.initialize();
      console.log('Teams SDK initialized');
    }
  } catch (error) {
    console.warn('Teams SDK initialization failed:', error);
  }
};

// Start the app
const startApp = () => {
  try {
    initializeTeams();
    const root = document.getElementById("root");
    if (!root) {
      throw new Error('Root element not found');
    }
    createRoot(root).render(
      <ErrorBoundary>
        <App />
      </ErrorBoundary>
    );
  } catch (error) {
    console.error('Failed to start app:', error);
    document.body.innerHTML = `
      <div style="padding: 20px; text-align: center;">
        <h2>Failed to load app</h2>
        <p>Error: ${(error as Error).message || 'Unknown error'}</p>
        <button onclick="window.location.reload()">Reload</button>
      </div>
    `;
  }
};

startApp();
