import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import { isNative } from './api';
import '@fontsource-variable/google-sans-flex/wght.css';
import './styles.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

// Offline-Cache für die Web-App (nur über HTTPS bzw. localhost möglich)
if ('serviceWorker' in navigator && window.isSecureContext && !isNative && import.meta.env.PROD) {
  navigator.serviceWorker.register('/sw.js').catch(() => undefined);
}
