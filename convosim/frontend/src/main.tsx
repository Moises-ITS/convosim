import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App';
import ErrorBoundary from './components/ErrorBoundary';
import { ToastProvider } from './components/ToastProvider';
import { captureFrontendError } from './lib/errorMonitor';
import './index.css';

window.addEventListener('error', (event) => {
  captureFrontendError({
    message: event.message,
    stack: event.error?.stack,
    context: { type: 'window.error' },
  });
});

window.addEventListener('unhandledrejection', (event) => {
  const reason = event.reason instanceof Error ? event.reason.message : String(event.reason);
  captureFrontendError({
    message: reason,
    stack: event.reason instanceof Error ? event.reason.stack : undefined,
    context: { type: 'window.unhandledrejection' },
  });
});

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <ErrorBoundary>
      <ToastProvider>
        <BrowserRouter>
          <App />
        </BrowserRouter>
      </ToastProvider>
    </ErrorBoundary>
  </React.StrictMode>
);
