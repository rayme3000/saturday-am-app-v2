import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App.tsx';

// Prevent Chrome/Safari Google Translate & extensions from crashing React 19 DOM updates
if (typeof window !== "undefined" && typeof Node !== "undefined" && !(window as any).__amDomTranslateShieldInstalled) {
  (window as any).__amDomTranslateShieldInstalled = true;
  const origRemoveChild = Node.prototype.removeChild;
  Node.prototype.removeChild = function <T extends Node>(child: T): T {
    if (child && child.parentNode !== this) {
      return child;
    }
    return origRemoveChild.call(this, child) as T;
  };
  const origInsertBefore = Node.prototype.insertBefore;
  Node.prototype.insertBefore = function <T extends Node>(newNode: T, refNode: Node | null): T {
    if (refNode && refNode.parentNode !== this) {
      return this.appendChild(newNode) as T;
    }
    return origInsertBefore.call(this, newNode, refNode) as T;
  };
}

import './index.css';
import { registerSW } from 'virtual:pwa-register';
import { SeriesProvider } from './userSeriesData.tsx';

let isReaderCurrentlyOpen = false;
let pendingSwUpdate = false;

window.addEventListener('readerToggled', (e: any) => {
  isReaderCurrentlyOpen = Boolean(e?.detail?.isOpen);
  // If an update arrived while the fan was reading a chapter, apply it the moment they close the reader!
  if (!isReaderCurrentlyOpen && pendingSwUpdate) {
    pendingSwUpdate = false;
    updateSW(true);
  }
});

// Initializes the service worker with automatic background update polling & instant activation
const updateSW = registerSW({
  immediate: true,
  onNeedRefresh() {
    // If the user is actively inside the MangaReader, wait until they close the chapter
    if (isReaderCurrentlyOpen) {
      pendingSwUpdate = true;
      return;
    }
    // Otherwise, immediately activate the new Service Worker and reload into the fresh build
    updateSW(true);
  },
  onOfflineReady() {
    console.log('App is ready to work offline!');
  },
  onRegisteredSW(_swUrl, registration) {
    if (!registration) return;

    // 1. Check for updates every time the user brings the app/tab back to the foreground
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') {
        registration.update().catch(() => {});
      }
    });

    // 2. Also poll for new deployments every 15 minutes for long sessions
    setInterval(() => {
      if (navigator.onLine) {
        registration.update().catch(() => {});
      }
    }, 15 * 60 * 1000);
  }
});

// 3. Catch Vite chunk load errors (when a user clicks a lazy route after a new deploy) and auto-reload cleanly
window.addEventListener('vite:preloadError', () => {
  if (!isReaderCurrentlyOpen) {
    window.location.reload();
  }
});

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <SeriesProvider>
      <App />
    </SeriesProvider>
  </React.StrictMode>
);