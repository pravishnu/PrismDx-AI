import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';

// Intercept global fetch to automatically forward JWT cryptographic session tokens
try {
  const originalFetch = window.fetch;
  Object.defineProperty(window, 'fetch', {
    configurable: true,
    writable: true,
    value: async function (input: RequestInfo | URL, init?: RequestInit) {
      let isApiCall = false;
      if (typeof input === "string") {
        isApiCall = input.startsWith("/api/");
      } else if (input instanceof URL) {
        isApiCall = input.pathname.startsWith("/api/");
      } else if (input && typeof input === "object" && "url" in input) {
        isApiCall = (input as Request).url.startsWith("/api/");
      }

      if (isApiCall) {
        const token = localStorage.getItem("biopredict_session_token") || 
                      localStorage.getItem("biopredict-token") || 
                      localStorage.getItem("biopredict_token");
        if (token) {
          init = init || {};
          const headers = new Headers(init.headers || {});
          if (!headers.has("Authorization")) {
            headers.set("Authorization", `Bearer ${token}`);
          }
          init.headers = headers;
        }
      }
      return originalFetch.call(window, input, init);
    }
  });
} catch (error) {
  console.warn("Global fetch interception not supported in this environment, falling back to default fetch:", error);
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
