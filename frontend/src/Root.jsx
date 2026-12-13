import { lazy, StrictMode, Suspense, useEffect, useState } from 'react';
import App from './App.jsx';
import { LanguageProvider } from './lib/i18n.jsx';
import { SiteProvider } from './lib/site.jsx';
import { AuthProvider } from './lib/auth.jsx';

// The pop-up messages library is not needed to show a page: load it once the page is running.
const Toaster = lazy(() => import('sonner').then((m) => ({ default: m.Toaster })));

function Toasts() {
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);
  if (!ready) return null;
  return (
    <Suspense fallback={null}>
      <Toaster position="top-center" richColors closeButton toastOptions={{ style: { fontFamily: 'Mukta, sans-serif', fontSize: '0.95rem' } }} />
    </Suspense>
  );
}

/** The whole app below the router. Shared by the browser entry (main.jsx) and the server entry (entry-server.jsx). */
export default function Root() {
  return (
    <StrictMode>
      <LanguageProvider>
        <SiteProvider>
          <AuthProvider>
            <App />
            <Toasts />
          </AuthProvider>
        </SiteProvider>
      </LanguageProvider>
    </StrictMode>
  );
}
